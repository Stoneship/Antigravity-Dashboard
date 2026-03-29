import express from 'express';
import cors from 'cors';
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const HISTORY_FILE = path.join(__dirname, 'chat_history.json');

const app = express();
app.use(cors());
app.use(express.json());

// NotebookLM 쿼리 실행 (단일 쿼리, 단순화 버전)
async function queryNotebookLM(query) {
  const transport = new StdioClientTransport({
    command: "notebooklm-mcp",
    args: []
  });
  const client = new Client(
    { name: "dashboard-client", version: "1.0.0" },
    { capabilities: {} }
  );
  await client.connect(transport);
  console.log("[MCP] Connected");

  const result = await client.callTool({
    name: "notebook_query",
    arguments: {
      notebook_id: "0b44481a-4f6d-4e7f-9e23-9ae4ab346a57",
      query: query,
      timeout: 300
    }
  }, undefined, { timeout: 300000 });

  transport.close();
  console.log("[MCP] Disconnected");
  
  // MCP가 {"status":"success","answer":"{ 실제 JSON }"} 형태로 반환함
  // answer 필드를 추출하여 실제 데이터만 반환
  const rawText = result.content[0].text;
  console.log("[MCP] Raw text preview:", rawText.substring(0, 200));
  
  try {
    const wrapper = JSON.parse(rawText);
    if (wrapper && wrapper.answer) {
      console.log("[MCP] Unwrapped answer field from MCP response");
      return wrapper.answer; // 실제 JSON 데이터
    }
  } catch(e) {
    // rawText 자체가 JSON이 아닌 경우 그대로 반환
  }
  return rawText;
}

async function syncNotebookSources(client, notebookId) {
  try {
    console.log("[MCP] Fetching Notebook sources to sync...");
    const listRes = await client.callTool({
      name: "notebook_get",
      arguments: { notebook_id: notebookId }
    });
    
    const rawList = listRes.content[0].text;
    // UUID 형식 추출 (노트북 ID 제외)
    const allUuids = [...rawList.matchAll(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/g)].map(m => m[0]);
    const sourceIds = [...new Set(allUuids)].filter(id => id !== notebookId);

    if (sourceIds.length > 0) {
      console.log(`[MCP] Requesting sync for ${sourceIds.length} sources...`);
      await client.callTool({
        name: "source_sync_drive",
        arguments: { source_ids: sourceIds, confirm: true }
      }, undefined, { timeout: 60000 });
      console.log("[MCP] Source sync complete. Waiting 2 seconds for processing...");
      await new Promise(r => setTimeout(r, 2000));
    } else {
      console.log("[MCP] No sources found to sync.");
    }
  } catch(e) {
    console.error("[MCP] Warning: Source sync failed (or not drive sources):", e.message);
  }
}

// 텍스트에서 JSON 블록만 안전하게 추출
function safeParseJSON(text) {
  if (!text) return null;
  // 마크다운 코드블록 제거: ```json ... ```
  const codeBlockMatch = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  let jsonStr = codeBlockMatch ? codeBlockMatch[1] : text;
  // 첫 { 에서 마지막 } 사이만 추출
  const firstBrace = jsonStr.indexOf('{');
  const lastBrace = jsonStr.lastIndexOf('}');
  if (firstBrace === -1 || lastBrace === -1) return null;
  jsonStr = jsonStr.substring(firstBrace, lastBrace + 1);
  
  // AI가 빈 배열 값을 남긴 경우 방어 처리: "key": , → "key": [],
  jsonStr = jsonStr.replace(/:\s*,/g, ': null,');
  // "key": \n  } 같은 패턴도 처리
  jsonStr = jsonStr.replace(/:\s*\n(\s*[}\]])/g, ': null\n$1');
  
  try {
    return JSON.parse(jsonStr);
  } catch(e) {
    console.error("[Parse] Failed:", e.message, "| text preview:", jsonStr.substring(0, 500));
    return null;
  }
}

app.get('/api/sync', async (req, res) => {
  try {
    const query = `
너는 SDV시스템실의 수주/매출 데이터 분석 AI다. 역할: Strategic Intelligence AI.
아래 노트북 소스를 분석해서 다음 JSON 형식으로만 응답해라.
절대로 마크다운 설명글이나 코드블록 없이 순수 JSON만 출력할 것.

[데이터 추출 규칙]
1. "2026년 예상 수주/매출액" 키워드 하단 테이블 참조:
   - h1.order: 상반기 수주 '목표','실적' 행 (SS1~SS4 합계)
   - h1.revenue: 상반기 매출 '목표','실적','예상(확률반영)' 행
   - annual.order: 연간 수주 '목표','실적','예상(확률반영)' 행
   - annual.revenue: 연간 매출 '목표','실적','예상(확률반영)' 행
2. "2026_PJT" 섹션: 모든 프로젝트 행을 빠짐없이 추출
3. "매출관리" 시트: 팀별(SS1~SS4) 1~12월 누적 매출
4. status 판별: 달성률 80%+ = normal, 60~79% = warning, 60%미만 = critical
5. 숫자는 단위(백만원/억) 제거하고 순수 숫자(억원 단위)로
6. #REF! 또는 빈 값은 0으로 처리

{
  "h1": {
    "order": {
      "kpi": {
        "Total": { "target": 0, "actual": 0, "expected": 0, "remaining": 0 },
        "SS1": { "target": 0, "actual": 0, "expected": 0, "status": "normal" },
        "SS2": { "target": 0, "actual": 0, "expected": 0, "status": "warning" },
        "SS3": { "target": 0, "actual": 0, "expected": 0, "status": "critical" },
        "SS4": { "target": 0, "actual": 0, "expected": 0, "status": "critical" }
      }
    },
    "revenue": {
      "kpi": {
        "Total": { "target": 0, "actual": 0, "expected": 0, "remaining": 0 },
        "SS1": { "target": 0, "actual": 0, "expected": 0, "status": "normal" },
        "SS2": { "target": 0, "actual": 0, "expected": 0, "status": "warning" },
        "SS3": { "target": 0, "actual": 0, "expected": 0, "status": "critical" },
        "SS4": { "target": 0, "actual": 0, "expected": 0, "status": "warning" }
      }
    }
  },
  "annual": {
    "order": {
      "kpi": {
        "Total": { "target": 0, "actual": 0, "expected": 0, "remaining": 0 },
        "SS1": { "target": 0, "actual": 0, "expected": 0, "status": "normal" },
        "SS2": { "target": 0, "actual": 0, "expected": 0, "status": "normal" },
        "SS3": { "target": 0, "actual": 0, "expected": 0, "status": "critical" },
        "SS4": { "target": 0, "actual": 0, "expected": 0, "status": "warning" }
      }
    },
    "revenue": {
      "kpi": {
        "Total": { "target": 0, "actual": 0, "expected": 0, "remaining": 0 },
        "SS1": { "target": 0, "actual": 0, "expected": 0, "status": "normal" },
        "SS2": { "target": 0, "actual": 0, "expected": 0, "status": "normal" },
        "SS3": { "target": 0, "actual": 0, "expected": 0, "status": "critical" },
        "SS4": { "target": 0, "actual": 0, "expected": 0, "status": "warning" }
      }
    }
  },
  "monthlyRevenue": {
    "labels": ["1월","2월","3월","4월","5월","6월","7월","8월","9월","10월","11월","12월"],
    "SS1": [0,0,0,0,0,0,0,0,0,0,0,0],
    "SS2": [0,0,0,0,0,0,0,0,0,0,0,0],
    "SS3": [0,0,0,0,0,0,0,0,0,0,0,0],
    "SS4": [0,0,0,0,0,0,0,0,0,0,0,0]
  },
  "projects": [
    { "id": 1, "name": "프로젝트명", "status": 6, "pm": "이름", "workers": ["담당자"], "progress": 0 }
  ],
  "trend": {
    "labels": ["2024","2025","2026(E)"],
    "orderBar": [0, 0, 0],
    "revenueLine": [0, 0, 0]
  },
  "feed": [
    { "type": "critical", "title": "리스크 제목", "desc": "리스크 내용" },
    { "type": "cyan", "title": "제안 제목", "desc": "제안 내용" }
  ],
  "contracts": [
    { "year": 2024, "amount": "금액", "mm": 0, "tools": { "MATLAB": 0, "STATIC": 0 } }
  ]
}
`;

    const notebookId = "0b44481a-4f6d-4e7f-9e23-9ae4ab346a57";

    const attemptSyncAndQuery = async (retryCount = 0) => {
      let transport;
      try {
        // 1. 단일 MCP 연결 시작
        transport = new StdioClientTransport({
          command: "notebooklm-mcp",
          args: []
        });
        const client = new Client(
          { name: "dashboard-client", version: "1.0.0" },
          { capabilities: {} }
        );
        await client.connect(transport);
        console.log(`[Sync] MCP Connected (Retry: ${retryCount})`);

        // 2. 소스 동기화 먼저 실행 (모든 구글 드라이브 문서 갱신)
        await syncNotebookSources(client, notebookId);

        // 3. 갱신된 노트북 기반으로 쿼리 날리기
        console.log("[Sync] Starting data extraction query...");
        const result = await client.callTool({
          name: "notebook_query",
          arguments: { notebook_id: notebookId, query: query, timeout: 300 }
        }, undefined, { timeout: 300000 });

        const rawText = result.content[0].text;
        
        // MCP가 간혹 {"status":"error","error":"Authentication expired..."} 형태를 리턴하기도 함
        if (rawText.includes("Authentication expired")) {
            throw new Error("Authentication expired");
        }

        transport.close();
        console.log("[Sync] MCP Disconnected");
        return rawText;

      } catch (err) {
        if (transport) transport.close();
        const msg = String(err);
        if (msg.includes("Authentication expired") || msg.includes("RPC Error 16")) {
          if (retryCount === 0) {
            console.log("[Sync] Auth expired detected. Auto-refreshing tokens...");
            try {
              // 권한 갱신 전용 커넥션
              const rTransport = new StdioClientTransport({ command: "notebooklm-mcp", args: [] });
              const rClient = new Client({ name: "auth-refresher", version: "1.0.0" }, { capabilities: {} });
              await rClient.connect(rTransport);
              await rClient.callTool({ name: "refresh_auth", arguments: {} });
              rTransport.close();
              console.log("[Sync] refresh_auth complete! Retrying main sync sequence...");
              // 1회 재도전
              return await attemptSyncAndQuery(1);
            } catch (re) {
              console.error("[Sync] Auto refresh_auth failed:", re);
              throw err; // 리프레시 실패 시 원본 오류 다시 던지기
            }
          }
        }
        throw err;
      }
    };

    const rawText = await attemptSyncAndQuery(0);

    console.log("[Sync] Raw response length:", rawText.length);
    console.log("[Sync] Raw response preview:", rawText.substring(0, 500));

    // 결과를 파일에 저장 (디버깅용)
    fs.writeFileSync(path.join(__dirname, 'last_sync_raw.txt'), rawText, 'utf-8');

    // 4. JSON 추출 시도
    let parsed = safeParseJSON(rawText);
    if (!parsed) {
      try {
         const wrapper = JSON.parse(rawText);
         if (wrapper && wrapper.answer) parsed = safeParseJSON(wrapper.answer);
      } catch(e) {}
    }

    if (!parsed) {
      console.error("[Sync] JSON parse failed. Raw text saved to last_sync_raw.txt");
      return res.json({ success: false, error: "JSON parsing failed. Check last_sync_raw.txt", rawText: rawText.substring(0, 1000) });
    }

    if (parsed && parsed.status === "error") {
      console.error("[Sync] MCP returned error:", parsed.error);
       return res.json({ success: false, error: parsed.error });
    }

    console.log("[Sync] Successfully parsed dashboard data.");
    res.json({ success: true, dashboard: parsed });

  } catch (error) {
    console.error("[Sync] Error:", String(error));
    res.status(500).json({ success: false, error: String(error) });
  }
});

app.get('/api/chat/history', (req, res) => {
  try {
    if (fs.existsSync(HISTORY_FILE)) {
      const history = JSON.parse(fs.readFileSync(HISTORY_FILE, 'utf-8'));
      res.json({ success: true, history });
    } else {
      res.json({ success: true, history: [] });
    }
  } catch (err) {
    res.status(500).json({ success: false, error: String(err) });
  }
});

app.post('/api/chat', async (req, res) => {
  try {
    const { query } = req.body;
    let history = [];
    if (fs.existsSync(HISTORY_FILE)) {
      history = JSON.parse(fs.readFileSync(HISTORY_FILE, 'utf-8'));
    }
    history.push({ role: 'user', text: query });
    fs.writeFileSync(HISTORY_FILE, JSON.stringify(history, null, 2), 'utf-8');

    const answer = await queryNotebookLM(query);
    history.push({ role: 'assistant', text: answer });
    fs.writeFileSync(HISTORY_FILE, JSON.stringify(history, null, 2), 'utf-8');

    res.json({ success: true, answer });
  } catch (error) {
    console.error("[Chat] Error:", error);
    res.status(500).json({ success: false, error: String(error) });
  }
});

const PORT = 3001;
app.listen(PORT, () => {
  console.log(`Backend API Server running at http://localhost:${PORT}`);
});
