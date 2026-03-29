import express from 'express';
import cors from 'cors';
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PROMPTS_REVENUE_SYSTEM_FILE = path.join(__dirname, 'revenue_system.md');
const PROMPTS_REVENUE_UIUX_FILE = path.join(__dirname, 'revenue_uiux.md');
const PROMPTS_HR_SYSTEM_FILE = path.join(__dirname, 'hr_system.md');
const PROMPTS_HR_UIUX_FILE = path.join(__dirname, 'hr_uiux.md');
const HISTORY_FILE = path.join(__dirname, 'chat_history.json');

const app = express();
app.use(cors());
app.use(express.json());

app.get('/api/sync', async (req, res) => {
  try {
    const promptSystem = fs.readFileSync(PROMPTS_REVENUE_SYSTEM_FILE, 'utf-8');
    const promptUIUX = fs.readFileSync(PROMPTS_REVENUE_UIUX_FILE, 'utf-8');
    // NotebookLM MCP 서버 연동 (로컬 CLI 명령어를 통해 Stdio 방식으로 접속)
    const transport = new StdioClientTransport({
      command: "notebooklm-mcp", 
      args: []
    });

    const client = new Client(
      { name: "dashboard-client", version: "1.0.0" },
      { capabilities: {} }
    );

    console.log("Connecting to NotebookLM MCP...");
    await client.connect(transport);
    console.log("Connected!");

    // --- (신규) 구글 드라이브(시트) 소스 자동 동기화 ---
    console.log("Checking for syncable Google Drive sources...");
    const listResult = await client.callTool({
      name: "source_list_drive",
      arguments: {
        notebook_id: "0b44481a-4f6d-4e7f-9e23-9ae4ab346a57"
      }
    }, undefined, { timeout: 300000 });
    
    const rawListOutput = listResult.content[0].text;
    console.log("Raw List Output length:", rawListOutput.length);
    let sourcesData;
    try {
      sourcesData = JSON.parse(rawListOutput.replace(/^[^{[]*/, '').replace(/[^}\]]*$/, ''));
    } catch (e) {
      console.error("Failed to parse list result:", rawListOutput.substring(0, 100));
      sourcesData = { syncable_sources: [], other_sources: [] };
    }

    // Google Sheets는 API 응답에서 other_sources(word_doc)로 표기되지만 동기화가 가능함.
    // 그러므로 syncable_sources와 other_sources 둘 다 ID를 수집하여 모두 동기화 시도합니다.
    const allSources = [
      ...(sourcesData.syncable_sources || []),
      ...(sourcesData.other_sources || [])
    ];
    const syncableIds = allSources.map(src => src.id);

    if (syncableIds.length > 0) {
      console.log(`Found ${syncableIds.length} sources. Attempting sync...`);
      await client.callTool({
        name: "source_sync_drive",
        arguments: {
          source_ids: syncableIds,
          confirm: true
        }
      }, undefined, { timeout: 300000 });
      console.log("Successfully synced Drive sources.");
    } else {
      console.log("No syncable Drive sources found (Make sure it's added as a Google Drive link, not a file upload).");
    }
    // ----------------------------------------------------

    // 수주/매출 시스템 및 UI 데이터 질의 (promptSystem + promptUIUX 합쳐서 질의하거나 분리)
    console.log("Fetching Revenue System data from NotebookLM...");
    const revenueResult = await client.callTool({
      name: "notebook_query",
      arguments: {
        notebook_id: "0b44481a-4f6d-4e7f-9e23-9ae4ab346a57",
        query: `${promptSystem}\n\n위 요구사항에 맞춰 데이터를 JSON으로 추출해줘.`,
        timeout: 300
      }
    }, undefined, { timeout: 300000 });

    console.log("Fetching Sales Report Analysis from NotebookLM...");
    const reportResult = await client.callTool({
      name: "notebook_query",
      arguments: {
        notebook_id: "0b44481a-4f6d-4e7f-9e23-9ae4ab346a57",
        query: `${promptUIUX}\n\n위 UI 요구사항에 맞는 수주/매출 성장세 분석 리포트(마크다운)와 시각화 데이터를 JSON으로 추출해줘.`,
        timeout: 300
      }
    }, undefined, { timeout: 300000 });

    console.log("Fetching HR data from NotebookLM...");
    const hrSystemPrompt = fs.readFileSync(PROMPTS_HR_SYSTEM_FILE, 'utf-8');
    const hrResult = await client.callTool({
      name: "notebook_query",
      arguments: {
        notebook_id: "0b44481a-4f6d-4e7f-9e23-9ae4ab346a57",
        query: `${hrSystemPrompt}\n\n위 요구사항에 맞춰 조직 현황 데이터를 JSON으로 추출해줘.`,
        timeout: 300
      }
    }, undefined, { timeout: 300000 });

    // 연결 종료
    transport.close();

    // 결과 응답 안전 파싱 (npm 경고문자 등 예외처리)
    const cleanOutputString = (str) => {
      try {
        return JSON.parse(str.replace(/^[^{[]*/, '').replace(/[^}\]]*$/, ''));
      } catch (e) {
        console.error("Failed to parse JSON result:", str.substring(0, 50));
        return { answer: "" };
      }
    };

    const dashboardParsed = cleanOutputString(reportResult.content[0].text);
    
    const finalParse = (text) => {
      try {
        if (!text) return {};
        // 1. MarkDown 코드 블록 기호 제거
        let cleaned = text.replace(/```json/g, '').replace(/```/g, '').trim();
        
        // 2. 실제 JSON 데이터 부분만 추출 ({ 또는 [ 로 시작해서 } 또는 ] 로 끝나는 구간)
        const firstBrace = cleaned.indexOf('{');
        const firstBracket = cleaned.indexOf('[');
        const lastBrace = cleaned.lastIndexOf('}');
        const lastBracket = cleaned.lastIndexOf(']');
        
        if (firstBrace !== -1 && lastBrace !== -1) {
            cleaned = cleaned.substring(firstBrace, lastBrace + 1);
        } else if (firstBracket !== -1 && lastBracket !== -1) {
            cleaned = cleaned.substring(firstBracket, lastBracket + 1);
        }
        
        // 3. 줄바꿈 및 특수문자 정리
        cleaned = cleaned.replace(/\n/g, ' ').replace(/\r/g, ' ');
        
        return JSON.parse(cleaned);
      } catch (e) {
        console.error("Final parse failed. Error:", e.message, "Raw Text snippet:", text.substring(0, 100));
        return {};
      }
    };

    const finalRevenue = finalParse(revenueResult.content[0].text);
    const finalReport = finalParse(reportResult.content[0].text);
    const finalHr = finalParse(hrResult.content[0].text);

    res.json({ 
        success: true, 
        dashboard: { ...finalReport, ...finalRevenue }, // 수주/매출 탭 데이터
        hr: finalHr // HR 탭 데이터 복구
    });

  } catch (error) {
    console.error("Sync Error:", error);
    res.status(500).json({ success: false, error: String(error) });
  }
});

const PORT = 3001;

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

    const transport = new StdioClientTransport({
      command: "notebooklm-mcp", 
      args: []
    });
    const client = new Client(
      { name: "dashboard-client", version: "1.0.0" },
      { capabilities: {} }
    );
    await client.connect(transport);

    const chatResult = await client.callTool({
      name: "notebook_query",
      arguments: {
        notebook_id: "0b44481a-4f6d-4e7f-9e23-9ae4ab346a57",
        query: query,
        timeout: 120
      }
    }, undefined, { timeout: 120000 });

    transport.close();
    
    let answerText = chatResult.content[0].text;
    try {
      const parsed = JSON.parse(answerText.replace(/^[^{[]*/, '').replace(/[^}\]]*$/, ''));
      if (parsed.answer) answerText = parsed.answer;
    } catch (e) {
      // ignore JSON parse error for plain text
    }

    history.push({ role: 'ai', text: answerText });
    fs.writeFileSync(HISTORY_FILE, JSON.stringify(history, null, 2), 'utf-8');

    res.json({ success: true, answer: answerText });
  } catch (error) {
    console.error("Chat Error:", error);
    res.status(500).json({ success: false, error: String(error) });
  }
});

app.listen(PORT, () => {
  console.log(`Backend API Server running at http://localhost:${PORT}`);
});
