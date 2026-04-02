import React, { useState, useEffect } from 'react';
import { 
  Activity, Zap, ShieldAlert, Cpu, Database, Server, Settings, Disc, AlertCircle, TrendingUp, DollarSign
} from 'lucide-react';
import {
  Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend, Filler,
  BarElement, BarController, ArcElement, DoughnutController, LineController
} from 'chart.js';
import { Bar, Doughnut, Line, Chart } from 'react-chartjs-2';

ChartJS.register(
  CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend, Filler,
  BarElement, BarController, ArcElement, DoughnutController, LineController
);

// ── Count-up 애니메이션 (단순 버전 — re-render 최소화)
const useCountUp = (endValueRaw, duration = 900, key = 0) => {
  const [count, setCount] = useState(0);
  const endValue = Number(endValueRaw) || 0;
  useEffect(() => {
    let start = null;
    let raf;
    const step = (ts) => {
      if (!start) start = ts;
      const progress = Math.min((ts - start) / duration, 1);
      const easing = 1 - Math.pow(1 - progress, 4); // easeOutQuart: 종반부 감속이 자연스럽고 부드러움
      setCount(progress === 1 ? endValue : easing * endValue);
      if (progress < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [endValue, duration, key]);
  return count;
};


// ──────────────── Mock Data (실제 NotebookLM 데이터 기반) ────────────────
const mockData = {
  h1: {
    order: { kpi: {
      Total: { target: 71.32, actual: 60.90, expected: 61.20, remaining: 10.42 },
      SS1:   { target: 26.10, actual: 14.95, expected: 14.95, status: 'critical' },
      SS2:   { target: 16.76, actual: 19.39, expected: 19.68, status: 'normal' },
      SS3:   { target: 20.36, actual: 15.77, expected: 15.77, status: 'warning' },
      SS4:   { target: 8.11,  actual: 10.80, expected: 10.80, status: 'normal' }
    }},
    revenue: { kpi: {
      Total: { target: 47.98, actual: 9.61, expected: 35.35, remaining: 38.37 },
      SS1:   { target: 17.90, actual: 2.83, expected: 10.64, status: 'critical' },
      SS2:   { target: 12.34, actual: 2.59, expected: 12.35, status: 'critical' },
      SS3:   { target: 12.81, actual: 2.44, expected: 12.35, status: 'critical' },
      SS4:   { target: 4.33,  actual: 1.74, expected: 5.72,  status: 'critical' }
    }}
  },
  annual: {
    order: { kpi: {
      Total: { target: 101.89, actual: 60.90, expected: 61.20, remaining: 40.99 },
      SS1:   { target: 37.28, actual: 14.95, expected: 14.95, status: 'critical' },
      SS2:   { target: 23.94, actual: 19.39, expected: 19.68, status: 'normal' },
      SS3:   { target: 29.08, actual: 15.77, expected: 15.77, status: 'critical' },
      SS4:   { target: 11.60, actual: 10.80, expected: 10.80, status: 'normal' }
    }},
    revenue: { kpi: {
      Total: { target: 88.17, actual: 29.69, expected: 70.08, remaining: 58.48 },
      SS1:   { target: 33.02, actual: 12.09, expected: 16.84, status: 'critical' },
      SS2:   { target: 22.75, actual: 10.34, expected: 22.61, status: 'critical' },
      SS3:   { target: 23.85, actual: 2.65,  expected: 20.60, status: 'critical' },
      SS4:   { target: 8.56,  actual: 4.61,  expected: 10.03, status: 'critical' }
    }}
  },
  monthlyRevenue: {
    labels: ['1월','2월','3월','4월','5월','6월','7월','8월','9월','10월','11월','12월'],
    // 실적: 2026년 H1 실적 기준 (SS1:12.09억, SS2:10.34억, SS3:2.65억, SS4:4.61억)
    // 매출관리시트 월별 SS별 실적 (백만월)
    actual: {
      // SS1: 1월 1,434.4 / 2월 1,434.4 → 실치 기준
      // 서비스 매출 빈칸 = 미발생 → 2월까지만 실적
      SS1: [2.20, 2.03, null, null, null, null, null, null, null, null, null, null],
      SS2: [0.86, 1.31, null, null, null, null, null, null, null, null, null, null],
      SS3: [1.49, 1.44, null, null, null, null, null, null, null, null, null, null],
      SS4: [0.07, 0.14, null, null, null, null, null, null, null, null, null, null],
    },
    // 월별 예상: 연간 예상매출(70.08억) 기준 각 팀 월 배분
    // SS1:16.84/12=1.40, SS2:22.61/12=1.88, SS3:20.60/12=1.72, SS4:10.03/12=0.84
    expected: {
      SS1: [1.40, 1.40, 1.40, 1.40, 1.40, 1.40, 1.40, 1.40, 1.40, 1.40, 1.40, 1.40],
      SS2: [1.88, 1.88, 1.88, 1.88, 1.88, 1.88, 1.88, 1.88, 1.88, 1.88, 1.88, 1.88],
      SS3: [1.72, 1.72, 1.72, 1.72, 1.72, 1.72, 1.72, 1.72, 1.72, 1.72, 1.72, 1.72],
      SS4: [0.84, 0.84, 0.84, 0.84, 0.84, 0.84, 0.84, 0.84, 0.84, 0.84, 0.84, 0.84],
    },
    // 레거시 (fallback)
    SS1: [2.20, 2.03, null, null, null, null, null, null, null, null, null, null],
    SS2: [0.86, 1.31, null, null, null, null, null, null, null, null, null, null],
    SS3: [1.49, 1.44, null, null, null, null, null, null, null, null, null, null],
    SS4: [0.07, 0.14, null, null, null, null, null, null, null, null, null, null]
  },
  projects: [
    { id:1,  code:'Q2 CY2026',      name:'VPCS1.1 Base 양산 확대 검증', status:2, pm:'홍수범', team:'SS2', workers:[],
      client:'현대케피코', dept:'EV차량제어개발팀', mm:18, contractAmt:'2.97억',
      startDate:'2026-06-01', endDate:'2027-12-31' },
    { id:2,  code:'(발급 예정)',      name:'HCU 제어로직 SW 검증(26년) - 모델 검증', status:6, pm:'정고성', team:'SS1',
      workers:['정고성','권영동','주해원','김재강','황지원','조재혁','이혜윤'],
      client:'현대케피코', dept:'HEV차량제어개발팀', mm:78, contractAmt:'12.89억',
      startDate:'2026-03-03', endDate:'2027-02-28' },
    { id:3,  code:'(발급 예정)',      name:'HCU 제어로직 SW 검증(26년) - 코드 검증', status:6, pm:'정고성', team:'SS1',
      workers:['김선우'],
      client:'현대케피코', dept:'HEV차량제어개발팀', mm:12, contractAmt:'2.06억',
      startDate:'2026-03-03', endDate:'2027-02-28' },
    { id:4,  code:'(발급 예정)',      name:'VCU 제어로직 SW 검증(26년) - VPC1.1 모델정적', status:6, pm:'시종진', team:'SS1',
      workers:['이미솔'],
      client:'현대케피코', dept:'EV차량제어개발팀', mm:12, contractAmt:'1.91억',
      startDate:'2026-03-03', endDate:'2027-02-28' },
    { id:5,  code:'(발급 예정)',      name:'VCU 제어로직 SW 검증(26년) - VPC1.1 모델동적', status:6, pm:'송현지', team:'SS4',
      workers:['김연희','김지환','변다솔'],
      client:'현대케피코', dept:'EV차량제어개발팀', mm:60, contractAmt:'10.05억',
      startDate:'2026-03-03', endDate:'2027-02-28' },
    { id:6,  code:'(발급 예정)',      name:'VCU 제어로직 SW 검증(26년) - VPC1.1 기능안전', status:6, pm:'김양수', team:'SS3',
      workers:['유효정','박혜민','이서영(인턴)'],
      client:'현대케피코', dept:'EV차량제어개발팀', mm:48, contractAmt:'8.99억',
      startDate:'2026-03-03', endDate:'2027-02-28' },
    { id:7,  code:'(발급 예정)',      name:'VCU 제어로직 SW 검증(26년) - 앱디자인 유지보수', status:6, pm:'이민현', team:'SS2',
      workers:['김민석'],
      client:'현대케피코', dept:'EV차량제어개발팀', mm:24, contractAmt:'3.72억',
      startDate:'2026-03-03', endDate:'2027-02-28' },
    { id:8,  code:'(발급 예정)',      name:'VCU 제어로직 SW 검증(26년) - VPC1.2 모델정적', status:6, pm:'시종진', team:'SS2',
      workers:['이명준'],
      client:'현대케피코', dept:'EV차량제어개발팀', mm:18, contractAmt:'2.99억',
      startDate:'2026-03-03', endDate:'2027-02-28' },
    { id:9,  code:'(발급 예정)',      name:'VCU 제어로직 SW 검증(26년) - VPC1.2 모델동적', status:6, pm:'김서진', team:'SS2',
      workers:['권희진','박민하','최서희','성재협(인턴)'],
      client:'현대케피코', dept:'EV차량제어개발팀', mm:36, contractAmt:'6.03억',
      startDate:'2026-03-03', endDate:'2027-02-28' },
    { id:10, code:'(발급 예정)',      name:'VCU 제어로직 SW 검증(26년) - VPC1.2 기능안전', status:6, pm:'오준식B', team:'SS3',
      workers:['김하영','임병은'],
      client:'현대케피코', dept:'EV차량제어개발팀', mm:36, contractAmt:'6.78억',
      startDate:'2026-03-03', endDate:'2027-02-28' },
    { id:11, code:'(발급 예정)',      name:'VCU 제어로직 SW 검증(26년) - 코드 검증', status:6, pm:'홍수범', team:'SS1',
      workers:['박예진B','김도엽'],
      client:'현대케피코', dept:'EV차량제어개발팀', mm:24, contractAmt:'4.12억',
      startDate:'2026-03-03', endDate:'2027-02-28' },
    { id:12, code:'서비스_2603_04', name:'SCU 제어기 모델 단위 검증', status:6, pm:'송현지', team:'SS4',
      workers:['김동환'],
      client:'현대케피코', dept:'전자제어개발팀', mm:4.5, contractAmt:'0.75억',
      startDate:'2026-03-03', endDate:'2026-07-17' },
    { id:13, code:'정부과제_2601_07', name:'SDV용 전자 플랫폼 검증을 위한 통합제어기 개발 4차 년도', status:6, pm:'홍수범', team:'SS2',
      workers:[],
      client:'베이리스', dept:'전략기획팀', mm:5, contractAmt:'0.62억',
      startDate:'2026-01-05', endDate:'2026-12-31' },
    { id:14, code:'서비스_2507_12', name:'자율주행 협조제어 개발 - 기능안전 Part6 대응', status:6, pm:'김양수', team:'SS3',
      workers:['김두희','박가은'],
      client:'현대케피코', dept:'EV차량제어개발팀', mm:30, contractAmt:'6.23억',
      startDate:'2025-07-01', endDate:'2027-03-31' },
    { id:15, code:'서비스_2507_13', name:'자율주행 협조제어 개발 - 정기 펌웨어 대응', status:6, pm:'홍수범', team:'SS3',
      workers:['최서희'],
      client:'현대케피코', dept:'EV차량제어개발팀', mm:18, contractAmt:'3.77억',
      startDate:'2025-07-01', endDate:'2027-03-31' },
    { id:16, code:'서비스_2504_16', name:'VPC1.1 기반 중국향 EREV SW 검증 및 HIL 배포 검증 - 정적', status:6, pm:'홍수범', team:'SS2',
      workers:['박주현B(인턴)'],
      client:'현대케피코', dept:'EV차량제어개발팀', mm:22, contractAmt:'3.98억',
      startDate:'2025-04-16', endDate:'2026-12-30' },
    { id:17, code:'서비스_2504_17', name:'VPC1.1 기반 중국향 EV SW 검증 및 HIL 배포 검증 - 정적', status:6, pm:'홍수범', team:'SS4',
      workers:['홍수범'],
      client:'현대케피코', dept:'EV차량제어개발팀', mm:9, contractAmt:'1.76억',
      startDate:'2025-04-16', endDate:'2026-09-30' },
    { id:18, code:'서비스_2503_07', name:'25년 VCU 제어로직 SW 검증 - 기능안전 Part6 대응', status:7, pm:'김양수', team:'SS3',
      workers:['김양수','권용균','오준식B','유효정','권혁주','박혜민','김동환'],
      client:'현대케피코', dept:'EV차량제어개발팀', mm:72, contractAmt:'14.11억',
      startDate:'2025-03-03', endDate:'2026-02-28' },
    { id:19, code:'서비스_2503_06', name:'25년 VCU 제어로직 SW 검증 - 정기 펌웨어 대응', status:7, pm:'홍수범', team:'SS2',
      workers:['홍수범','시종진','이민현','송현지','김연희','김지환','변다솔'],
      client:'현대케피코', dept:'EV차량제어개발팀', mm:96, contractAmt:'16.08억',
      startDate:'2025-03-03', endDate:'2026-02-28' },
    { id:20, code:'서비스_2503_11', name:'VPC-S1.2 기능안전 Part6 대응', status:7, pm:'김양수', team:'SS3',
      workers:['임병은','김도엽'],
      client:'현대케피코', dept:'EV차량제어개발팀', mm:24, contractAmt:'4.67억',
      startDate:'2025-03-03', endDate:'2026-02-28' },
    { id:21, code:'서비스_2501_11', name:'25년 HCU 제어로직 SW 검증', status:7, pm:'정고성', team:'SS1',
      workers:['장은서','김서진','권영동','주해원','박예진B','김재강','권희진','황지원','조재혁','김선우','이혜윤','김하영','김민석','박민하','이미솔'],
      client:'현대케피코', dept:'HEV차량제어개발팀', mm:194, contractAmt:'32.08억',
      startDate:'2025-01-01', endDate:'2026-12-31' },
    { id:22, code:'Q1 CY2026',      name:'표준화 기법을 적용한 시스템 아키텍처 작성 및 SW 요구사항 명세', status:8, pm:'정고성', team:'SS1',
      workers:[],
      client:'현대케피코', dept:'프로젝트관리팀', mm:15, contractAmt:'2.10억',
      startDate:'2026-01-30', endDate:'2026-06-19' },
    { id:23, code:'Q1 CY2026',      name:'VPC-S 1.2 HEV 파생 B04 차종 SW검증', status:8, pm:'정고성', team:'SS1',
      workers:[],
      client:'현대케피코', dept:'HEV차량제어개발팀', mm:72, contractAmt:'12.33억',
      startDate:'2026-01-01', endDate:'2026-12-31' },
  ],
  trend: {
    labels: ['2023','2024','2025','2026(E)'],
    orderBar:    [41.13, 43.18, 87.51, 63.22],
    // 연도별 KPI인정액 (2026_Dashboard 기준): 2023→45.93억, 2024→48.95억, 2025→73.47억, 2026→예상매출 70.08억
    revenueLine: [45.93, 48.95, 73.47, 70.08]
  },
  feed: [
    { type:'critical', title:'전 팀 매출 목표 달성 리스크', desc:'상반기 및 연간 매출 달성률이 전 팀 모두 60% 미만으로 Critical 상태. 추가 매출원 확보가 시급합니다.' },
    { type:'cyan',     title:'수주 실적 관리 제안', desc:'SS2와 SS4의 수주 달성률은 우수하나, SS1과 SS3은 Critical 상태. 영업 파이프라인 재점검이 필요합니다.' }
  ],
  contracts: [
    // 구글시트 계약관리 탭 기준 실제 데이터 (단위: 억)
    { year:2023, amount:'41.13억', mm:220,   headcount:29, projects:9,
      tools:{ MATLAB:0,  STATIC:0, MI:0,  MV:0,  CV:0,  CT:0,  FIT:0 },
      service:41.13, toolCost:0.00, ownTool:0.00, porting:0.00 },
    { year:2024, amount:'43.18억', mm:261,   headcount:32, projects:11,
      tools:{ MATLAB:20, STATIC:3, MI:8,  MV:15, CV:11, CT:5,  FIT:0 },
      service:39.74, toolCost:0.00, ownTool:3.29, porting:0.15 },
    { year:2025, amount:'87.51억', mm:496,   headcount:34, projects:11,
      tools:{ MATLAB:43, STATIC:7, MI:5,  MV:27, CV:26, CT:16, FIT:0 },
      service:67.96, toolCost:8.33, ownTool:10.35, porting:0.87 },
    { year:2026, amount:'60.90억', mm:357.5, headcount:37, projects:6,
      tools:{ MATLAB:30, STATIC:3, MI:4,  MV:20, CV:19, CT:8,  FIT:2 },
      service:49.89, toolCost:5.86, ownTool:5.56, porting:0.00 },
  ],
  // 연도별 매출 KPI 인정액 상세 (2026_Dashboard 기준, 단위:억)
  revenueDetail: [
    { year:2023, total:45.93, service:42.54, toolCost:0.00, ownTool:3.40, government:0.00, distribute:0.00 },
    { year:2024, total:48.95, service:40.40, toolCost:0.00, ownTool:3.44, government:0.60, distribute:0.00 },
    { year:2025, total:73.47, service:56.96, toolCost:8.33, ownTool:9.11, government:0.87, distribute:-1.80 },
    { year:2026, total:70.08, service:0.00,  toolCost:0.00, ownTool:0.00, government:0.00, distribute:0.00 },  // 2026년도 예상매출
  ]
};

// 배열/구조 안전 처리
const sanitizeDashboard = (data) => {
  if (!data) return {};
  const arr12 = [0,0,0,0,0,0,0,0,0,0,0,0];
  if (data.monthlyRevenue) {
    ['SS1','SS2','SS3','SS4'].forEach(t => {
      if (!Array.isArray(data.monthlyRevenue[t])) data.monthlyRevenue[t] = arr12;
    });
  }
  if (data.trend) {
    if (!Array.isArray(data.trend.orderBar))    data.trend.orderBar    = [0,0,0];
    if (!Array.isArray(data.trend.revenueLine)) data.trend.revenueLine = [0,0,0];
    if (!Array.isArray(data.trend.barSeries))   data.trend.barSeries   = [0,0,0];
    if (!Array.isArray(data.trend.lineSeries))  data.trend.lineSeries  = [0,0,0];
  }
  ['h1','annual'].forEach(period => {
    if (!data[period]) return;
    ['order','revenue'].forEach(type => {
      if (!data[period][type]) data[period][type] = { kpi: { Total:{target:0,actual:0,expected:0,remaining:0} } };
    });
  });
  if (!Array.isArray(data.projects))  data.projects  = [];
  if (!Array.isArray(data.feed))      data.feed      = [];
  if (!Array.isArray(data.contracts)) data.contracts = [];
  // contracts.amount를 문자열로
  data.contracts = data.contracts.map(c => ({
    ...c,
    amount: typeof c.amount === 'number' ? `${c.amount}억` : c.amount
  }));
  return data;
};

// ──── 모듈 레벨 헬퍼 (KpiRow/MiniGauge 리마운트 방지용) ────
const _rateColorDual = (r, accent) => {
  if (accent === '#10B981') return r >= 80 ? '#34D399' : r >= 60 ? '#10B981' : '#DC143C';
  return r >= 80 ? '#00FFFF' : r >= 60 ? '#FFBF00' : '#DC143C';
};
const _makeDonutDual = (pct, color) => ({
  labels:['달성','잔여'],
  datasets:[{ data:[Math.min(pct,100), Math.max(0,100-pct)],
    backgroundColor:[color,'rgba(255,255,255,0.06)'], borderWidth:0 }]
});
const _donutDual = { rotation:-90, circumference:180, maintainAspectRatio:false, cutout:'72%',
  animation: { duration: 0 }, plugins:{ legend:{display:false}, tooltip:{enabled:false} } };
const _donutDualInner = { ..._donutDual, cutout:'80%' };

// ── KpiRow: 모듈 레벨로 분리 → 부모 리렌더 시 언마운트 없음 ──
function KpiRow({ label, icon: Icon, accentColor, accentDim, actRate, expRate, actAnim, expAnim, data }) {
  const actColor = _rateColorDual(actRate, accentColor);
  return (
    <div style={{ background:`rgba(${accentDim},0.04)`, border:`1px solid rgba(${accentDim},0.18)`, borderRadius:'13px', padding:'0.45rem 0.9rem' }}>
      <div style={{ display:'flex', alignItems:'center', gap:'6px', marginBottom:'0.25rem' }}>
        <Icon size={14} color={accentColor}/>
        <span style={{ fontSize:'0.85rem', color:accentColor, fontFamily:'Jura', letterSpacing:'1.5px', fontWeight:700 }}>{label}</span>
        <span style={{ marginLeft:'auto', fontSize:'0.85rem', color:'#c0c3cc', fontWeight:700 }}>목표 <strong style={{color:'#e0e2eb', fontSize:'0.95rem'}}>{data?.target||0}</strong><span style={{fontSize:'0.72rem',color:'#666'}}> 억</span></span>
      </div>
      <div style={{ display:'flex', alignItems:'center', gap:'0.8rem', marginBottom:'0.35rem' }}>
        <div style={{ position:'relative', width:'105px', height:'56px', flexShrink:0 }}>
          <Doughnut data={_makeDonutDual(expAnim, accentColor+'44')} options={_donutDual}/>
          <div style={{ position:'absolute', inset:0 }}>
            <Doughnut data={_makeDonutDual(actAnim, actColor)} options={_donutDualInner}/>
          </div>
          <div style={{ position:'absolute', bottom:'0px', left:'50%', transform:'translateX(-50%)', textAlign:'center', lineHeight:1 }}>
            <span style={{ fontSize:'1.05rem', fontWeight:900, fontFamily:'Jura', color:actColor, textShadow:`0 0 10px ${actColor}99`, whiteSpace:'nowrap' }}>{actAnim.toFixed(1)}%</span>
          </div>
        </div>
        <div style={{ flex:1, display:'flex', flexDirection:'column', gap:'0.3rem' }}>
          <div style={{ display:'flex', alignItems:'baseline', gap:'6px' }}>
            <span style={{ fontSize:'0.7rem', color:'var(--text-muted)', letterSpacing:'0.5px', fontFamily:'Jura', minWidth:'28px' }}>실적</span>
            <span style={{ fontSize:'1.25rem', fontWeight:900, fontFamily:'Jura', color:actColor, textShadow:`0 0 8px ${actColor}88`, lineHeight:1 }}>{actAnim.toFixed(1)}%</span>
            <span style={{ fontSize:'0.72rem', color:actColor, opacity:0.75 }}>{data?.actual||0}억</span>
          </div>
          <div style={{ display:'flex', alignItems:'baseline', gap:'6px' }}>
            <span style={{ fontSize:'0.7rem', color:'var(--text-muted)', letterSpacing:'0.5px', fontFamily:'Jura', minWidth:'28px' }}>예상</span>
            <span style={{ fontSize:'1.25rem', fontWeight:900, fontFamily:'Jura', color:accentColor, opacity:0.72, textShadow:`0 0 6px ${accentColor}55`, lineHeight:1 }}>{expAnim.toFixed(1)}%</span>
            <span style={{ fontSize:'0.72rem', color:'#7a7d8a' }}>{data?.expected||0}억</span>
          </div>
        </div>
      </div>
      <div style={{ display:'flex', justifyContent:'flex-end', marginTop:'0.2rem' }}>
        <span style={{ fontSize:'0.8rem', color:'var(--text-muted)' }}>잔여 <strong style={{color:'#DC143C', fontSize:'0.88rem'}}>{(Number(data?.remaining)||0).toFixed(1)}억</strong></span>
      </div>
    </div>
  );
}

// ──────────────── Dual Gauge 컴포넌트 ────────────────
function DualGauge({ orderData, revenueData, periodKey = 0 }) {
  const orderActualRate   = (Number(orderData?.actual||0)   / Math.max(Number(orderData?.target||1),1)) * 100;
  const orderExpectedRate = (Number(orderData?.expected||0) / Math.max(Number(orderData?.target||1),1)) * 100;
  const revActualRate     = (Number(revenueData?.actual||0)   / Math.max(Number(revenueData?.target||1),1)) * 100;
  const revExpectedRate   = (Number(revenueData?.expected||0) / Math.max(Number(revenueData?.target||1),1)) * 100;
  const oActAnim = useCountUp(orderActualRate,   1200, periodKey);
  const oExpAnim = useCountUp(orderExpectedRate, 1200, periodKey);
  const rActAnim = useCountUp(revActualRate,     1200, periodKey);
  const rExpAnim = useCountUp(revExpectedRate,   1200, periodKey);
  return (
    <div style={{ display:'flex', flexDirection:'column', gap:'0.4rem', marginTop:'0.4rem' }}>
      <KpiRow label="수주 (ORDER)" icon={TrendingUp} accentColor='#10B981' accentDim='16,185,129'
        actRate={orderActualRate} expRate={orderExpectedRate} actAnim={oActAnim} expAnim={oExpAnim} data={orderData}/>
      <KpiRow label="매출 (REVENUE)" icon={DollarSign} accentColor='#FFBF00' accentDim='255,191,0'
        actRate={revActualRate} expRate={revExpectedRate} actAnim={rActAnim} expAnim={rExpAnim} data={revenueData}/>
    </div>
  );
}

// ──────────────── 팀 카드 컴포넌트 (반원 게이지) ────────────────
function TeamCard({ team, orderData, revenueData, animKey = 0 }) {
  const od = orderData   || { target:0, actual:0, expected:0, status:'normal' };
  const rd = revenueData || { target:0, actual:0, expected:0, status:'normal' };

  const orderActRate  = od.target > 0 ? (od.actual   / od.target) * 100 : 0;
  const orderExpRate  = od.target > 0 ? Math.min((od.expected / od.target) * 100, 100) : 0;
  const revActRate    = rd.target > 0 ? (rd.actual   / rd.target) * 100 : 0;
  const revExpRate    = rd.target > 0 ? Math.min((rd.expected / rd.target) * 100, 100) : 0;

  // animKey(periodKey): 기간 전환 및 탭 전환 시 0부터 카운트업 재시작
  const oActAnim = useCountUp(orderActRate, 1200, animKey);
  const oExpAnim = useCountUp(orderExpRate, 1200, animKey);
  const rActAnim = useCountUp(revActRate,   1200, animKey);
  const rExpAnim = useCountUp(revExpRate,   1200, animKey);

  // ── 상태 계산: 예상 달성률 기준 동적 판정 ──
  const calcStatus = (expRate) => expRate >= 80 ? 'normal' : expRate >= 60 ? 'warning' : 'critical';
  const orderStatus = calcStatus(orderExpRate);
  const revStatus   = calcStatus(revExpRate);

  // 카드 헤더: 수주/매출 중 더 나쁜 상태 표시
  const worstStatus = [orderStatus, revStatus].includes('critical') ? 'critical'
    : [orderStatus, revStatus].includes('warning') ? 'warning' : 'normal';
  const statusClass = { normal:'led-cyan', warning:'led-amber', critical:'led-crimson' };
  const rateColor = (r) => r >= 80 ? '#34D399' : r >= 60 ? '#FFBF00' : '#DC143C';

  const donutOpts = {
    rotation:-90, circumference:180, maintainAspectRatio:false, cutout:'70%',
    // 탭 전환 시 Chart.js 자체 전환 애니메이션 차단
    animation: { duration: 0 },
    plugins:{ legend:{display:false}, tooltip:{enabled:false} }
  };
  const makeDonut = (pct, solidColor) => ({
    labels:['달성','잔여'],
    datasets:[{ data:[Math.min(pct,100), Math.max(0, 100-pct)],
      backgroundColor:[solidColor, 'rgba(255,255,255,0.05)'], borderWidth:0 }]
  });

  // 수주: 정상=시안, 경고=앰버, 위기=크림슨 / 매출: 정상=앰버, 경고=앰버, 위기=크림슨
  const odAccent = orderStatus==='normal' ? '#00FFFF' : orderStatus==='warning' ? '#FFBF00' : '#DC143C';
  const rdAccent = revStatus==='normal'   ? '#FFBF00' : revStatus==='warning'   ? '#FFBF00' : '#DC143C';
  const odRem    = Math.max(0, (Number(od.target)||0) - (Number(od.actual)||0));
  const rdRem    = Math.max(0, (Number(rd.target)||0) - (Number(rd.actual)||0));

// ── MiniGauge: 모듈 레벨로 분리 → 부모 리렌더 시 언마운트 없음 ──
const _rateColorTeam = (r) => r >= 80 ? '#34D399' : r >= 60 ? '#FFBF00' : '#DC143C';
const _makeDonutTeam = (pct, color) => ({
  labels:['달성','잔여'],
  datasets:[{ data:[Math.min(pct,100), Math.max(0,100-pct)],
    backgroundColor:[color,'rgba(255,255,255,0.05)'], borderWidth:0 }]
});
const _donutTeam      = { rotation:-90, circumference:180, maintainAspectRatio:false, cutout:'70%', animation: { duration: 0 }, plugins:{ legend:{display:false}, tooltip:{enabled:false} } };
const _donutTeamInner = { ..._donutTeam, cutout:'80%' };

function MiniGauge({ label, Icon, acColor, actRate, expRate, actAnim, expAnim, actual, expected, target, remaining }) {
  const actC = _rateColorTeam(actRate);
  return (
    <div style={{ display:'flex', flexDirection:'column', alignItems:'center', gap:'4px', flex:1, minWidth:0 }}>
      <div style={{ display:'flex', alignItems:'center', gap:'4px' }}>
        <Icon size={11} color={acColor} />
        <span style={{ fontSize:'0.75rem', color: acColor, fontFamily:'Jura', letterSpacing:'1.2px', fontWeight:800, textTransform:'uppercase' }}>{label}</span>
      </div>
      <div style={{ position:'relative', width:'100%', paddingBottom:'38%' }}>
        <div style={{ position:'absolute', inset:0 }}>
          <Doughnut data={_makeDonutTeam(expAnim, acColor+'55')} options={_donutTeam}/>
        </div>
        <div style={{ position:'absolute', inset:0 }}>
          <Doughnut data={_makeDonutTeam(actAnim, actC)} options={_donutTeamInner}/>
        </div>
        <div style={{ position:'absolute', bottom:'-8%', left:'50%', transform:'translateX(-50%)', textAlign:'center', lineHeight:1 }}>
          <span data-text={`${actAnim.toFixed(1)}%`}
            style={{ fontSize:'0.78rem', fontWeight:900, fontFamily:'Jura', color: actC, textShadow:`0 0 7px ${actC}99`, whiteSpace:'nowrap' }}
          >{actAnim.toFixed(1)}%</span>
        </div>
      </div>
      <div style={{ display:'flex', flexDirection:'column', gap:'2px', width:'100%', padding:'0 2px' }}>
        <div style={{ display:'flex', justifyContent:'space-between', alignItems:'baseline', background:'rgba(255,255,255,0.04)', borderRadius:'5px', padding:'2px 5px' }}>
          <span style={{ fontSize:'0.62rem', color:'#7a7d8a', fontFamily:'Jura', fontWeight:700, whiteSpace:'nowrap' }}>목표</span>
          <span style={{ fontSize:'0.78rem', fontWeight:900, fontFamily:'Jura', color:'#c0c3cc', flex:1, textAlign:'right', marginLeft:'4px', whiteSpace:'nowrap' }}>{Number(target||0).toFixed(1)}<span style={{fontSize:'0.55rem', opacity:0.65}}>억</span></span>
        </div>
        <div style={{ display:'flex', justifyContent:'space-between', alignItems:'baseline', padding:'1px 5px' }}>
          <span style={{ fontSize:'0.62rem', color:'#7a7d8a', fontFamily:'Jura', fontWeight:700, whiteSpace:'nowrap' }}>실적</span>
          <span style={{ fontSize:'0.78rem', fontWeight:900, fontFamily:'Jura', color: actC, flex:1, textAlign:'right', marginLeft:'4px', whiteSpace:'nowrap' }}>{Number(actual||0).toFixed(1)}<span style={{fontSize:'0.55rem', opacity:0.65}}>억</span></span>
        </div>
        <div style={{ display:'flex', justifyContent:'space-between', alignItems:'baseline', padding:'1px 5px' }}>
          <span style={{ fontSize:'0.62rem', color:'#7a7d8a', fontFamily:'Jura', fontWeight:700, whiteSpace:'nowrap' }}>예상</span>
          <span style={{ fontSize:'0.78rem', fontWeight:700, fontFamily:'Jura', color: acColor, opacity:0.9, flex:1, textAlign:'right', marginLeft:'4px', whiteSpace:'nowrap' }}>{Number(expected||0).toFixed(1)}<span style={{fontSize:'0.55rem', opacity:0.65}}>억</span></span>
        </div>
        <div style={{ display:'flex', justifyContent:'space-between', alignItems:'baseline', padding:'1px 5px' }}>
          <span style={{ fontSize:'0.62rem', color:'#7a7d8a', fontFamily:'Jura', fontWeight:700, whiteSpace:'nowrap' }}>잔여</span>
          <span style={{ fontSize:'0.78rem', fontWeight:900, fontFamily:'Jura', color:'#F87171', flex:1, textAlign:'right', marginLeft:'4px', whiteSpace:'nowrap' }}>{Number(remaining||0).toFixed(1)}<span style={{fontSize:'0.55rem', opacity:0.65}}>억</span></span>
        </div>
      </div>
    </div>
  );
}

  return (
    <div className="team-card" style={{ padding:'0.7rem 0.75rem', gap:'0.5rem', overflow:'hidden' }}>
      {/* 헤더 */}
      <div style={{
        display:'flex', justifyContent:'space-between', alignItems:'center',
        paddingBottom:'0.4rem', borderBottom:'1px solid rgba(255,255,255,0.07)'
      }}>
        <span style={{
          fontWeight:900, fontFamily:'Jura', fontSize:'1.1rem',
          letterSpacing:'2.5px', color:'#e0e2eb'
        }}>{team}</span>
        <span className={`led-badge ${statusClass[worstStatus]}`} style={{ fontSize:'0.68rem' }}>
          {worstStatus.toUpperCase()}
        </span>
      </div>
      {/* 수주 | 매출 — 좌우 배치 */}
      <div style={{ display:'flex', gap:'6px', paddingTop:'0.2rem' }}>
        <MiniGauge
          label="수주" Icon={TrendingUp} acColor={odAccent}
          actRate={orderActRate} expRate={orderExpRate}
          actAnim={oActAnim} expAnim={oExpAnim}
          target={od.target} actual={od.actual} expected={od.expected} remaining={odRem}
        />
        <div style={{ width:'1px', background:'rgba(255,255,255,0.07)', alignSelf:'stretch', flexShrink:0 }}/>
        <MiniGauge
          label="매출" Icon={DollarSign} acColor={rdAccent}
          actRate={revActRate} expRate={revExpRate}
          actAnim={rActAnim} expAnim={rExpAnim}
          target={rd.target} actual={rd.actual} expected={rd.expected} remaining={rdRem}
        />
      </div>
    </div>
  );
}




// ──────────────── 메인 App ────────────────
export default function App() {
  const [period, setPeriod] = useState('h1');
  const [activeTab, setActiveTab] = useState('area');
  const [waveTeam, setWaveTeam] = useState('Total'); // 매출 추이 팀 필터
  const [glitchKey, setGlitchKey] = useState(0);    // 탭/팀 재렌더 트리거
  const [droppedSelected, setDroppedSelected] = useState(false);
  const [appData, setAppData] = useState(mockData);
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncStatus, setSyncStatus] = useState('idle');
  const [glitchClass, setGlitchClass] = useState('initial-glitch-1'); // CSS 교차 토글 클래스
  const [waveClass, setWaveClass]     = useState('wave-switch-1');    // 매출 추이 파도 애니메이션 토글
  const [periodKey, setPeriodKey]     = useState(0);         // 게이지 카운트업 트리거 (기간·탭 전환 시)

  useEffect(() => {
    document.body.classList.toggle('grayscale-mode', droppedSelected);
  }, [droppedSelected]);

  const handleSync = async () => {
    setIsSyncing(true); setSyncStatus('idle');
    try {
      const res = await fetch('http://localhost:3001/api/sync');
      const data = await res.json();
      if (data.success && data.dashboard) {
        const clean = sanitizeDashboard(data.dashboard);
        setAppData(prev => ({ ...prev, ...clean }));
        setSyncStatus('ok');
      } else {
        console.error('[Sync Error]', data.error);
        setSyncStatus('error');
      }
    } catch(e) {
      console.error('Sync failed', e); setSyncStatus('error');
    } finally { setIsSyncing(false); }
  };

  const periodData = appData?.[period] || mockData[period];
  const orderKpi   = periodData?.order?.kpi   || mockData[period].order.kpi;
  const revenueKpi = periodData?.revenue?.kpi || mockData[period].revenue.kpi;

  const badgeMap = {
    2: { label:'미시작',   class:'led-gray'    },
    6: { label:'진행중',   class:'led-cyan'    },
    7: { label:'정상종료', class:'led-amber'   },
    8: { label:'DROPPED',  class:'led-crimson' }
  };

  const mRev = appData?.monthlyRevenue || mockData.monthlyRevenue;
  const labels = mRev?.labels || mockData.monthlyRevenue.labels;

  // 실적 / 예상 데이터 추출
  const actSS1 = mRev?.actual?.SS1 || mRev?.SS1 || [];
  const actSS2 = mRev?.actual?.SS2 || mRev?.SS2 || [];
  const actSS3 = mRev?.actual?.SS3 || mRev?.SS3 || [];
  const actSS4 = mRev?.actual?.SS4 || mRev?.SS4 || [];
  const expSS1 = mRev?.expected?.SS1 || mRev?.SS1 || [];
  const expSS2 = mRev?.expected?.SS2 || mRev?.SS2 || [];
  const expSS3 = mRev?.expected?.SS3 || mRev?.SS3 || [];
  const expSS4 = mRev?.expected?.SS4 || mRev?.SS4 || [];

  // ── waveTeam 기반 areaData 동적 계산 ──
  // 팀 색상 테이블
  const TEAM_COLORS = {
    SS1: { solid:'#00FFFF', fillAct:'rgba(0,255,255,0.60)', fillExp:'rgba(0,255,255,0.18)', borderExp:'rgba(0,255,255,0.5)' },
    SS2: { solid:'#3fb950', fillAct:'rgba(63,185,80,0.60)',  fillExp:'rgba(63,185,80,0.18)',  borderExp:'rgba(63,185,80,0.5)' },
    SS3: { solid:'#DC143C', fillAct:'rgba(220,20,60,0.55)',  fillExp:'rgba(220,20,60,0.18)',  borderExp:'rgba(220,20,60,0.5)' },
    SS4: { solid:'#FFBF00', fillAct:'rgba(255,191,0,0.60)',  fillExp:'rgba(255,191,0,0.18)',  borderExp:'rgba(255,191,0,0.5)' },
  };
  const ACT_MAP  = { SS1:actSS1, SS2:actSS2, SS3:actSS3, SS4:actSS4 };
  const EXP_MAP  = { SS1:expSS1, SS2:expSS2, SS3:expSS3, SS4:expSS4 };
  const TEAMS = ['SS1','SS2','SS3','SS4'];

  // 누적 계산 헬퍼: 실적 없는 달은 null 처리
  const makeCumAct = (actArr) => {
    let cum = 0;
    return labels.map((_, i) => {
      if (actArr[i] === null || actArr[i] === undefined) return null;
      cum += actArr[i] || 0;
      return Math.round(cum * 100) / 100;
    });
  };
  const makeCumExp = (expArr) => {
    let cum = 0;
    return labels.map((_, i) => { cum += expArr[i] || 0; return Math.round(cum*100)/100; });
  };

  // waveTeam에 따른 데이터셋 구성
  const buildAreaDatasets = () => {
    // ── 팀별 단일 bar 데이터셋: 실적/예상을 하나로 합쳐 월별 막대 위치를 일정하게 유지
    const makeTeamBar = (t) => {
      const c = TEAM_COLORS[t];
      return {
        type:'bar', label:`${t} 실적`,
        data: labels.map((_, i) => {
          const act = ACT_MAP[t][i];
          return (act !== null && act !== undefined) ? act : EXP_MAP[t][i];
        }),
        backgroundColor: labels.map((_, i) => {
          const act = ACT_MAP[t][i];
          return (act !== null && act !== undefined) ? c.fillAct : c.fillExp;
        }),
        borderColor: labels.map((_, i) => {
          const act = ACT_MAP[t][i];
          return (act !== null && act !== undefined) ? c.solid : c.borderExp;
        }),
        borderWidth: labels.map((_, i) => {
          const act = ACT_MAP[t][i];
          return (act !== null && act !== undefined) ? 1.5 : 1;
        }),
        borderRadius: 3, order: 2,
      };
    };

    if (waveTeam === 'Total') {
      // Total: 4팀 각각 단일 bar (실적=진함, 예상=연함) + 누적선
      const cumExpTotal = makeCumExp(labels.map((_, i) =>
        TEAMS.reduce((s,t) => s+(EXP_MAP[t][i]||0), 0)));
      const cumActTotal = makeCumAct(labels.map((_, i) => {
        const vals = TEAMS.map(t => ACT_MAP[t][i]);
        if (vals.every(v => v === null || v === undefined)) return null;
        return vals.reduce((s,v) => s+(v||0), 0);
      }));
      return [
        ...TEAMS.map(t => makeTeamBar(t)),
        { type:'line', label:'누적 예상', data:cumExpTotal, borderColor:'rgba(255,255,255,0.75)',
          borderWidth:2, borderDash:[5,4], pointRadius:3, pointBackgroundColor:'rgba(255,255,255,0.9)',
          fill:false, tension:0.35, spanGaps:true, order:1, yAxisID:'y2' },
        { type:'line', label:'누적 실적', data:cumActTotal, borderColor:'#FFD700',
          borderWidth:2.5, pointRadius:4, pointBackgroundColor:'#FFD700',
          pointBorderColor:'#fff', pointBorderWidth:1, fill:false, tension:0.35, spanGaps:false, order:0, yAxisID:'y2' },
      ];
    } else {
      // 단일팀: 단일 bar + 누적선
      const t = waveTeam;
      const expData = EXP_MAP[t];
      const actData = ACT_MAP[t];
      return [
        makeTeamBar(t),
        { type:'line', label:'누적 예상', data:makeCumExp(expData), borderColor:'rgba(255,255,255,0.75)',
          borderWidth:2, borderDash:[5,4], pointRadius:3, pointBackgroundColor:'rgba(255,255,255,0.9)',
          fill:false, tension:0.35, spanGaps:true, order:1, yAxisID:'y2' },
        { type:'line', label:'누적 실적', data:makeCumAct(actData), borderColor:'#FFD700',
          borderWidth:2.5, pointRadius:4, pointBackgroundColor:'#FFD700',
          pointBorderColor:'#fff', pointBorderWidth:1, fill:false, tension:0.35, spanGaps:false, order:0, yAxisID:'y2' },
      ];
    }
  };

  const areaData = { labels, datasets: buildAreaDatasets() };

  const areaOpts = {
    responsive: true, maintainAspectRatio: false,
    interaction: { mode:'index', intersect:false },
    animation: { duration:700, easing:'easeInOutQuart' },
    plugins: {
      legend: { labels: { color:'#8A8D98', font:{ size:10 }, boxWidth:14, padding:8,
        filter: item => waveTeam==='Total' ? !item.text.match(/^SS\d 예상$/) : true
      }},
      tooltip: {
        backgroundColor:'#111', titleColor:'#fff', bodyColor:'#E0E2EB', borderColor:'#333', borderWidth:1,
        callbacks: { label: ctx => `${ctx.dataset.label}: ${ctx.parsed.y != null ? ctx.parsed.y.toFixed(2) : '-'}억` }
      }
    },
    scales: {
      y: {
        stacked: false,
        min: 0,
        max: 2.5,
        grid: { color:'rgba(255,255,255,0.06)' },
        ticks: {
          color:'#8A8D98', font:{ size:10 },
          callback: v => `${v}억`,
          stepSize: 0.5,
        },
        title: { display:true, text:'월별(억)', color:'#666', font:{ size:9 } }
      },
      y2: {
        position: 'right',
        min: 0,
        ...(waveTeam !== 'Total' ? { max: 25 } : {}),
        grid: { drawOnChartArea: false },
        ticks: {
          color:'rgba(255,215,0,0.6)', font:{ size:9 },
          callback: v => `${v}억`,
          ...(waveTeam !== 'Total' ? { stepSize: 5 } : {}),
        },
        title: { display:true, text:'누적(억)', color:'rgba(255,215,0,0.5)', font:{ size:9 } }
      },
      x: { grid:{ display:false }, ticks:{ color:'#8A8D98', font:{ size:10 } } }
    },
    datasets: {
      bar: {
        barPercentage: 0.82,
        categoryPercentage: 0.85,
      }
    }
  };


  // 성장 트렌드 데이터
  const trendRaw  = appData?.trend || mockData.trend;
  const contracts = appData?.contracts || mockData.contracts;
  const orderBar  = trendRaw?.orderBar    || trendRaw?.barSeries    || [0,0,0];
  const revLine   = trendRaw?.revenueLine || trendRaw?.lineSeries   || [0,0,0];
  const mmData     = contracts.map(c => c.mm || 0);

  // 인당 수주/매출 (2026_Dashboard 기준, 단위:억, 순서: 2023/2024/2025/2026)
  // 2026 인당수주 = 실제 수주합 60.90억 / 37명 = 1.65억
  const perCapOrder   = [1.85, 1.69, 2.57, 1.65];  // 인당 수주
  const perCapRevenue = [1.58, 1.53, 2.16, 1.89];  // 인당 매출 (KPI인정액/인원)

  const trendData = {
    labels: trendRaw?.labels || ['2023','2024','2025','2026(E)'],
    datasets: [
      { type:'bar',  label:'수주금액(억)', data:orderBar,   backgroundColor:'rgba(0,255,255,0.22)', borderColor:'#00FFFF', borderWidth:1.5, borderRadius:5, order:2 },
      { type:'bar',  label:'매출 금액(억)', data:revLine, backgroundColor:'rgba(255,191,0,0.18)', borderColor:'#FFBF00', borderWidth:1.5, borderRadius:5, order:2 },
      { type:'line', label:'계약 M/M',  data:mmData, borderColor:'#10B981', borderWidth:2.5, pointRadius:6,
        pointBackgroundColor:'#10B981', pointBorderColor:'#fff', pointBorderWidth:1.5,
        fill:false, tension:0.3, yAxisID:'y2', order:0 },
    ]
  };
  const trendOpts = {
    responsive:true, maintainAspectRatio:false,
    plugins:{
      legend:{ labels:{ color:'#8A8D98', font:{size:11} } },
      tooltip:{ backgroundColor:'#111', bodyColor:'#E0E2EB', borderColor:'#333', borderWidth:1 }
    },
    scales:{
      // 자연 스케일: 막대는 정상 높이, 계약 M/M 선은 order:0으로 막대 레이어 위에 렌더링
      y:{ grid:{ color:'rgba(255,255,255,0.05)' },
          ticks:{ color:'#8A8D98', callback: v=>`${v}억` },
          suggestedMax:100 },
      y2:{ position:'right', grid:{ drawOnChartArea:false },
           min:0, suggestedMax:600,
           ticks:{ color:'#10B981', callback: v=>`${v}M` } },
      x:{ grid:{ display:false }, ticks:{ color:'#8A8D98' } }
    }
  };

  // 인당 수주/매출 차트 데이터
  const perCapData = {
    labels: trendRaw?.labels || ['2024','2025','2026(E)'],
    datasets: [
      { type:'bar',  label:'인당 수주(억/인)', data:perCapOrder,   backgroundColor:'rgba(0,255,255,0.25)', borderColor:'#00FFFF', borderWidth:1.5, borderRadius:5 },
      { type:'bar',  label:'인당 매출(억/인)', data:perCapRevenue, backgroundColor:'rgba(255,191,0,0.22)', borderColor:'#FFBF00', borderWidth:1.5, borderRadius:5 },
    ]
  };
  const perCapOpts = {
    responsive:true, maintainAspectRatio:false,
    plugins:{
      legend:{ labels:{ color:'#8A8D98', font:{size:11}, boxWidth:12 } },
      tooltip:{ backgroundColor:'#111', bodyColor:'#E0E2EB', borderColor:'#333', borderWidth:1,
        callbacks:{ label: ctx => `${ctx.dataset.label}: ${ctx.parsed.y?.toFixed(2)}억` }
      }
    },
    scales:{
      y:{ grid:{ color:'rgba(255,255,255,0.05)' }, ticks:{ color:'#8A8D98', callback: v=>`${v}억` } },
      x:{ grid:{ display:false }, ticks:{ color:'#8A8D98' } }
    }
  };

  return (
    <div className="app-container">

      {/* ── LEFT PANEL ── */}
      <section className="panel-left glass-panel fade-in" style={{ overflow:'hidden', padding:'1rem 1.2rem' }}>
        <h2 className="section-title"><Activity size={18}/> STATUS CORE</h2>

        <div className="quantum-toggle" style={{ marginBottom:'0.6rem' }}>
          <button id="btn-h1"     className={`q-btn ${period==='h1'?'active':''}`}
            onClick={()=>{ 
              if(period!=='h1'){ 
                setPeriod('h1'); 
                setPeriodKey(k=>k+1); 
                setGlitchClass(prev => prev === 'initial-glitch-1' ? 'initial-glitch-2' : 'initial-glitch-1'); 
              } 
            }}
            style={{padding:'0.45rem 0.5rem',fontSize:'0.85rem'}}>H1 상반기</button>
          <button id="btn-annual" className={`q-btn ${period==='annual'?'active':''}`}
            onClick={()=>{ 
              if(period!=='annual'){ 
                setPeriod('annual'); 
                setPeriodKey(k=>k+1); 
                setGlitchClass(prev => prev === 'initial-glitch-1' ? 'initial-glitch-2' : 'initial-glitch-1'); 
              } 
            }}
            style={{padding:'0.45rem 0.5rem',fontSize:'0.85rem'}}>Annual 연간</button>
        </div>

        {/* 스크롤 가능한 내부 영역 */}
        <div style={{ flex:1, overflowY:'auto' }}>
          <div className={glitchClass} style={{ display:'flex', flexDirection:'column', gap:'0.5rem' }}>
            {/* 수주/매출 Dual 게이지 */}
            <DualGauge orderData={orderKpi?.Total} revenueData={revenueKpi?.Total} periodKey={periodKey}/>

            {/* 팀별 카드 */}
            <h3 style={{
              fontSize:'0.82rem', color:'#8A8D98', letterSpacing:'1px', textTransform:'uppercase',
              marginTop:'1.1rem', paddingTop:'0.8rem',
              borderTop:'1px solid rgba(255,255,255,0.09)'
            }}>TEAM SENSORS</h3>
            <div className="team-grid">
              {['SS1','SS2','SS3','SS4'].map(t => (
                <TeamCard key={t} team={t}
                  orderData={orderKpi?.[t]}
                  revenueData={revenueKpi?.[t]}
                  animKey={periodKey}/>
              ))}
            </div>
          </div>
        </div>{/* /scroll-inner */}
      </section>

      {/* ── CENTER PANEL ── */}
      <section className="panel-center glass-panel fade-in" style={{ animationDelay:'0.1s' }}>
        {/* DEEP DIVE MATRIX 제목 + SYNC 버튼 인라인 또는 우측 */}
        <div style={{ display:'flex', alignItems:'center', marginBottom:'1rem' }}>
          <h2 className="section-title" style={{ marginBottom:0 }}><Database size={18}/> DEEP DIVE MATRIX</h2>
          <div style={{ marginLeft:'auto', display:'flex', alignItems:'center', gap:'8px' }}>
            {syncStatus==='ok'    && <span style={{fontSize:'0.68rem',color:'var(--neon-cyan)',whiteSpace:'nowrap'}}>✓ 동기화 완료</span>}
            {syncStatus==='error' && <span style={{fontSize:'0.68rem',color:'var(--crimson)',whiteSpace:'nowrap'}}>✗ 오류</span>}
            <button id="sync-btn" onClick={handleSync} disabled={isSyncing}
              style={{
                fontFamily:'Jura', fontSize:'0.75rem', fontWeight:900, letterSpacing:'3px',
                padding:'6px 22px', borderRadius:'6px', cursor: isSyncing ? 'not-allowed' : 'pointer',
                background: isSyncing
                  ? 'rgba(255,255,255,0.04)'
                  : 'linear-gradient(135deg, rgba(255,255,255,0.1) 0%, rgba(255,255,255,0.06) 100%)',
                border: isSyncing ? '1px solid rgba(255,255,255,0.2)' : '1.5px solid rgba(255,255,255,0.75)',
                color: isSyncing ? 'rgba(255,255,255,0.3)' : '#ffffff',
                boxShadow: isSyncing ? 'none' : '0 0 16px rgba(255,255,255,0.2), 0 0 5px rgba(255,255,255,0.1), inset 0 0 8px rgba(255,255,255,0.05)',
                textShadow: isSyncing ? 'none' : '0 0 10px rgba(255,255,255,0.7)',
                transition:'all 0.3s',
                animation: isSyncing ? 'none' : 'sync-pulse 2.4s ease-in-out infinite',
              }}>
              {isSyncing ? '···' : 'SYNC'}
            </button>
          </div>
        </div>
        <div className="center-tabs">
          <button id="tab-area"  className={`tab-btn ${activeTab==='area'?'active':''}`}  onClick={()=>{ setActiveTab('area');  setGlitchKey(k=>k+1); setPeriodKey(k=>k+1); }}>매출 추이 (Waves)</button>
          <button id="tab-grid"  className={`tab-btn ${activeTab==='grid'?'active':''}`}  onClick={()=>{ setActiveTab('grid');  setGlitchKey(k=>k+1); setPeriodKey(k=>k+1); }}>프로젝트 그리드</button>
          <button id="tab-trend" className={`tab-btn ${activeTab==='trend'?'active':''}`} onClick={()=>{ setActiveTab('trend'); setGlitchKey(k=>k+1); setPeriodKey(k=>k+1); }}>성장 트렌드</button>
        </div>

        <div style={{ flex:1, position:'relative', minHeight:0 }}>

          {activeTab==='area' && (
            <div className="fade-in" style={{ height:'100%', display:'flex', flexDirection:'column' }}>
              {/* 팀 선택 버튼 — 밝고 크게 재설계 */}
              <div style={{
                display:'flex', alignItems:'center', gap:'6px', marginBottom:'10px',
                padding:'6px 8px',
                background:'rgba(255,255,255,0.03)',
                borderRadius:'8px',
                border:'1px solid rgba(255,255,255,0.1)',
              }}>
                <span style={{
                  fontSize:'0.65rem', color:'#888', fontFamily:'Jura',
                  letterSpacing:'2px', textTransform:'uppercase',
                  marginRight:'2px', whiteSpace:'nowrap', fontWeight:600,
                }}>TEAM ▶</span>
                {['Total','SS1','SS2','SS3','SS4'].map(t => {
                  const palette = {
                    Total: { on:'#ffffff', glow:'rgba(255,255,255,0.6)', bg:'rgba(255,255,255,0.15)' },
                    SS1:   { on:'#00FFFF', glow:'rgba(0,255,255,0.5)',   bg:'rgba(0,255,255,0.18)' },
                    SS2:   { on:'#4ade80', glow:'rgba(74,222,128,0.5)',  bg:'rgba(74,222,128,0.18)'},
                    SS3:   { on:'#ff4d6d', glow:'rgba(255,77,109,0.5)',  bg:'rgba(255,77,109,0.18)'},
                    SS4:   { on:'#fbbf24', glow:'rgba(251,191,36,0.5)',  bg:'rgba(251,191,36,0.18)'},
                  }[t];
                  const isActive = waveTeam === t;
                  return (
                    <button key={t}
                      onClick={() => {
                        if(waveTeam !== t) {
                          setWaveTeam(t);
                          setWaveClass(prev => prev === 'wave-switch-1' ? 'wave-switch-2' : 'wave-switch-1');
                        }
                      }}
                      style={{
                        fontFamily:'Jura', fontWeight: isActive ? 800 : 600,
                        fontSize:'0.82rem',
                        padding:'5px 16px',
                        borderRadius:'6px',
                        cursor:'pointer',
                        letterSpacing: isActive ? '2px' : '1px',
                        transition:'all 0.2s ease',
                        background: isActive ? palette.bg : 'transparent',
                        border: `1.5px solid ${isActive ? palette.on : 'rgba(255,255,255,0.18)'}`,
                        color: isActive ? palette.on : '#7a7d8a',
                        boxShadow: isActive
                          ? `0 0 18px ${palette.glow}, inset 0 0 10px ${palette.bg}`
                          : 'none',
                        textShadow: isActive ? `0 0 12px ${palette.on}` : 'none',
                        transform: isActive ? 'translateY(-1px) scale(1.04)' : 'scale(1)',
                        minWidth:'46px',
                      }}>
                      {t}
                    </button>
                  );
                })}
                <span style={{
                  marginLeft:'auto', fontSize:'0.65rem', fontFamily:'Jura',
                  color: waveTeam==='Total' ? '#aaa' : {
                    SS1:'#00FFFF',SS2:'#4ade80',SS3:'#ff4d6d',SS4:'#fbbf24'
                  }[waveTeam],
                  letterSpacing:'1.5px', whiteSpace:'nowrap', fontWeight:600,
                }}>
                  {waveTeam === 'Total' ? 'ALL TEAMS' : `${waveTeam} UNIT`}
                </span>
              </div>
              {/* 차트 */}
              <div style={{ flex:1, position:'relative' }} className={waveClass}>
                <Chart type='bar' data={areaData} options={areaOpts}/>
              </div>
            </div>
          )}

          {activeTab==='grid' && (
            <div className="fade-in" style={{ height:'100%', overflowY:'auto' }}>
              <table className="data-table">
                <thead><tr>
                  <th style={{width:'90px',minWidth:'80px'}}>프로젝트코드</th>
                  <th style={{maxWidth:'160px'}}>프로젝트명</th>
                  <th style={{width:'58px'}}>상태</th>
                  <th style={{width:'42px'}}>팀</th>
                  <th style={{width:'50px'}}>PM</th>
                  <th style={{width:'78px'}}>투입인원</th>
                  <th style={{width:'108px'}}>진행률</th>
                </tr></thead>
                <tbody>
                  {(appData?.projects || mockData.projects).map((p,idx) => {
                    const workers = p?.workers || [];
                    // 날짜 기반 진행률 (2026-03-26 기준)
                    let pct;
                    if (p?.startDate && p?.endDate) {
                      const today = new Date('2026-03-26');
                      const s = new Date(p.startDate);
                      const e = new Date(p.endDate);
                      const total = e - s;
                      const elapsed = Math.min(today - s, total);
                      pct = total > 0 ? Math.max(0, Math.min((elapsed / total) * 100, 130)) : 0;
                    } else {
                      pct = Number(p?.progress || 0);
                    }
                    const barC = p?.status===8?'var(--crimson)':pct>=80?'var(--neon-cyan)':pct>=50?'var(--amber)':'var(--crimson)';
                    return (
                      <tr key={p?.id||idx}
                        onClick={()=>{ if(p?.status===8) setDroppedSelected(v=>!v); }}
                        style={{ cursor: 'default', verticalAlign:'top' }}>
                        {/* 프로젝트코드 */}
                        <td style={{color:'var(--neon-cyan)',fontFamily:'Jura',fontSize:'0.72rem',paddingTop:'8px',whiteSpace:'nowrap'}}>{p?.code || String(p?.id||idx).padStart(3,'0')}</td>
                        {/* 프로젝트명 hover → 고객사/부서/M·M/금액 tooltip */}
                        <td style={{ color: p?.status===8?'var(--crimson)':p?.status===7?'var(--text-muted)':'#e0e2eb',
                          fontWeight:600, fontSize:'0.8rem', whiteSpace:'normal', wordBreak:'break-word', lineHeight:'1.35',
                          maxWidth:'160px', padding:'5px 8px', position:'relative' }}>
                          <div style={{ position:'relative', width:'100%' }}
                            onMouseEnter={e=>{
                              const t=e.currentTarget.querySelector('.proj-tooltip');
                              if(!t) return;
                              const rect=e.currentTarget.getBoundingClientRect();
                              const spaceBelow=window.innerHeight - rect.bottom;
                              if(spaceBelow < 180){
                                t.style.top='auto'; t.style.bottom='calc(100% + 4px)';
                              } else {
                                t.style.bottom='auto'; t.style.top='calc(100% + 4px)';
                              }
                              t.style.display='block';
                            }}
                            onMouseLeave={e=>{const t=e.currentTarget.querySelector('.proj-tooltip');if(t)t.style.display='none';}}>
                            <span style={{cursor:'default'}}>{p?.name||'Unknown'}</span>
                            {(p?.client||p?.dept) && (
                              <div className="proj-tooltip" style={{
                                display:'none', position:'absolute', zIndex:9999,
                                top:'calc(100% + 4px)', bottom:'auto', left:0,
                                background:'rgba(5,10,25,0.98)', border:'1px solid rgba(16,185,129,0.35)',
                                borderRadius:'10px', padding:'10px 14px', minWidth:'180px',
                                boxShadow:'0 6px 24px rgba(0,0,0,0.85)',
                                pointerEvents:'none', whiteSpace:'nowrap'
                              }}>
                                <div style={{fontSize:'0.65rem',color:'#10B981',marginBottom:'6px',fontFamily:'Jura',letterSpacing:'1px'}}>PROJECT INFO</div>
                                {[['고객사',p?.client],['고객부서',p?.dept],['M/M',p?.mm!=null?`${p.mm} M/M`:null],['수주금액',p?.contractAmt]]
                                  .filter(([,v])=>v)
                                  .map(([k,v])=>(
                                  <div key={k} style={{display:'flex',gap:'10px',alignItems:'baseline',padding:'2px 0',borderBottom:'1px solid rgba(255,255,255,0.04)'}}>
                                    <span style={{fontSize:'0.65rem',color:'var(--text-muted)',minWidth:'46px'}}>{k}</span>
                                    <span style={{fontSize:'0.78rem',color:'#e0e2eb',fontWeight:600}}>{v}</span>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        </td>
                        <td style={{paddingTop:'8px'}}><span className={`led-badge ${badgeMap[p?.status]?.class||'led-gray'}`}>{badgeMap[p?.status]?.label||'?'}</span></td>
                        <td style={{paddingTop:'6px',textAlign:'center'}}>
                          {p?.team && (
                            <span style={{
                              display:'inline-block', padding:'2px 7px',
                              borderRadius:'6px', fontSize:'0.72rem', fontWeight:800,
                              fontFamily:'Jura', letterSpacing:'1px',
                              background: p.team==='SS1'?'rgba(0,255,255,0.12)':p.team==='SS2'?'rgba(63,185,80,0.12)':p.team==='SS3'?'rgba(220,20,60,0.12)':'rgba(255,191,0,0.12)',
                              color: p.team==='SS1'?'var(--neon-cyan)':p.team==='SS2'?'#3fb950':p.team==='SS3'?'var(--crimson)':'var(--amber)',
                              border: `1px solid ${p.team==='SS1'?'rgba(0,255,255,0.3)':p.team==='SS2'?'rgba(63,185,80,0.3)':p.team==='SS3'?'rgba(220,20,60,0.3)':'rgba(255,191,0,0.3)'}`,
                            }}>{p.team}</span>
                          )}
                        </td>
                        <td style={{color:'var(--text-muted)',fontSize:'0.78rem',paddingTop:'8px',whiteSpace:'nowrap'}}>{p?.pm||'-'}</td>
                        {/* 투입인원 - hover tooltip */}
                        <td style={{paddingTop:'6px'}}>
                          <div style={{ position:'relative', display:'inline-block' }}
                            onMouseEnter={e=>{
                              const t=e.currentTarget.querySelector('.worker-tooltip');
                              if(!t) return;
                              const rect=e.currentTarget.getBoundingClientRect();
                              const spaceAbove=rect.top;
                              const spaceBelow=window.innerHeight - rect.bottom;
                              if(spaceAbove > 80 && spaceAbove > spaceBelow){
                                t.style.bottom='calc(100% + 6px)'; t.style.top='auto';
                              } else {
                                t.style.top='calc(100% + 6px)'; t.style.bottom='auto';
                              }
                              t.style.display='block';
                            }}
                            onMouseLeave={e=>{const t=e.currentTarget.querySelector('.worker-tooltip');if(t)t.style.display='none';}}>                            <div className="avatar-stack" style={{cursor:'pointer'}}>
                              {workers.slice(0,3).map((w,i)=><div className="avatar" key={i} title={w}>{w.charAt(0)}</div>)}
                              {workers.length>3&&<div className="avatar" style={{fontSize:'0.55rem',background:'rgba(255,255,255,0.1)'}}>+{workers.length-3}</div>}
                              {workers.length===0&&<span style={{fontSize:'0.7rem',color:'#444'}}>-</span>}
                            </div>
                            {workers.length>0&&(
                              <div className="worker-tooltip" style={{
                                display:'none', position:'absolute', zIndex:9999,
                                bottom:'calc(100% + 6px)', top:'auto', left:'50%', transform:'translateX(-50%)',
                                background:'rgba(10,15,30,0.97)', border:'1px solid rgba(0,255,255,0.3)',
                                borderRadius:'8px', padding:'8px 12px', minWidth:'120px',
                                boxShadow:'0 4px 20px rgba(0,0,0,0.8)',
                                pointerEvents:'none', whiteSpace:'nowrap'
                              }}>
                                <div style={{fontSize:'0.65rem',color:'var(--neon-cyan)',marginBottom:'4px',letterSpacing:'1px',fontFamily:'Jura'}}>투입인원 {workers.length}명</div>
                                {workers.map((w,i)=>(
                                  <div key={i} style={{fontSize:'0.75rem',color:'#e0e2eb',padding:'1px 0',display:'flex',alignItems:'center',gap:'6px'}}>
                                    <span style={{width:'6px',height:'6px',borderRadius:'50%',background:'var(--neon-cyan)',display:'inline-block',flexShrink:0}}/>
                                    {w}
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        </td>
                        {/* 진행률 */}
                        <td style={{minWidth:'100px',paddingTop:'8px'}}>
                          <div style={{ display:'flex', alignItems:'center', gap:'6px' }}>
                            <div style={{ flex:1, height:'5px', background:'rgba(255,255,255,0.08)', borderRadius:'3px', overflow:'hidden' }}>
                              <div style={{ width:`${Math.min(pct,100)}%`, height:'100%', background:barC, borderRadius:'3px', transition:'width 1s ease' }}/>
                            </div>
                            <span style={{fontSize:'0.75rem',color:'var(--text-muted)',minWidth:'42px',textAlign:'right'}}>{pct.toFixed(1)}%</span>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

          )}
          {activeTab==='trend' && (
            <div className="fade-in" style={{ height:'100%', display:'flex', flexDirection:'column', gap:'0.6rem', overflow:'hidden' }}>
              {/* 상단: 수주/매출/M/M 차트 */}
              <div style={{ flex:'0 0 42%', minHeight:0 }}>
                <Chart type='bar' data={trendData} options={trendOpts}/>
              </div>
              {/* 하단: 연도별 수주 성장 상세 테이블 — 2026→2025→2024→2023 역순 */}
              <div style={{ flex:1, overflowY:'auto' }}>
                <div style={{ fontSize:'0.75rem', color:'var(--neon-cyan)', letterSpacing:'1px', marginBottom:'0.5rem', fontFamily:'Jura', fontWeight:700 }}>📋 연도별 수주 성장 상세</div>
                <table className="data-table" style={{
                  width:'100%', fontSize:'0.69rem', tableLayout:'fixed', borderCollapse:'collapse'
                }}>
                  <colgroup>
                    <col style={{width:'60px'}}/>{/* 연도 */}
                    <col style={{width:'34px'}}/>{/* PJT수 */}
                    <col style={{width:'38px'}}/>{/* M/M */}
                    <col style={{width:'52px'}}/>{/* 수주액 */}
                    <col style={{width:'48px'}}/>{/* 서비스 */}
                    <col style={{width:'44px'}}/>{/* 상용도구 */}
                    <col style={{width:'44px'}}/>{/* 자사도구 */}
                    <col style={{width:'40px'}}/>{/* 포팅비 */}
                    <col style={{width:'36px'}}/>{/* MATLAB */}
                    <col style={{width:'36px'}}/>{/* STATIC */}
                    <col style={{width:'26px'}}/>{/* MI */}
                    <col style={{width:'26px'}}/>{/* MV */}
                    <col style={{width:'26px'}}/>{/* CV */}
                    <col style={{width:'26px'}}/>{/* CT */}
                    <col style={{width:'26px'}}/>{/* FIT */}
                  </colgroup>
                  <thead><tr>
                    <th style={{padding:'5px 4px',whiteSpace:'nowrap'}}>연도</th>
                    <th style={{padding:'5px 4px',textAlign:'center'}}>PJT</th>
                    <th style={{padding:'5px 4px',textAlign:'right'}}>M/M</th>
                    <th style={{padding:'5px 4px',textAlign:'right'}}>수주액<br/><span style={{opacity:0.6}}>(억)</span></th>
                    <th style={{padding:'5px 4px',textAlign:'right'}}>서비스<br/><span style={{opacity:0.6}}>(억)</span></th>
                    <th style={{padding:'5px 4px',textAlign:'right'}}>상용<br/>도구</th>
                    <th style={{padding:'5px 4px',textAlign:'right'}}>자사<br/>도구</th>
                    <th style={{padding:'5px 4px',textAlign:'right'}}>포팅비</th>
                    <th style={{padding:'5px 4px',textAlign:'center',lineHeight:1.2}}>MAT<br/>LAB</th>
                    <th style={{padding:'5px 4px',textAlign:'center',lineHeight:1.2}}>STA<br/>TIC</th>
                    <th style={{padding:'5px 4px',textAlign:'center'}}>MI</th>
                    <th style={{padding:'5px 4px',textAlign:'center'}}>MV</th>
                    <th style={{padding:'5px 4px',textAlign:'center'}}>CV</th>
                    <th style={{padding:'5px 4px',textAlign:'center'}}>CT</th>
                    <th style={{padding:'5px 4px',textAlign:'center'}}>FIT</th>
                  </tr></thead>
                  <tbody>
                    {[...(appData?.contracts || mockData.contracts)].reverse().map((c,i) => (
                      <tr key={i}>
                        <td style={{color:'var(--neon-cyan)',fontFamily:'Jura',fontWeight:800,padding:'5px 4px',whiteSpace:'nowrap'}}>
                          {c?.year===2026 ? '2026(E)' : c?.year}
                        </td>
                        <td style={{textAlign:'center',color:'#e0e2eb',fontWeight:700,padding:'5px 4px'}}>{c?.projects ?? '-'}</td>
                        <td style={{textAlign:'right',color:'#10B981',padding:'5px 4px'}}>{c?.mm ?? '-'}</td>
                        <td style={{textAlign:'right',color:'#e0e2eb',fontWeight:700,padding:'5px 4px'}}>{typeof c?.amount==='string'?c.amount.replace('억',''):c?.amount ?? '-'}</td>
                        <td style={{textAlign:'right',color:'#e0e2eb',padding:'5px 4px'}}>{c?.service?.toFixed(1) ?? '-'}</td>
                        <td style={{textAlign:'right',color:'var(--amber)',padding:'5px 4px'}}>{c?.toolCost?.toFixed(1) ?? '-'}</td>
                        <td style={{textAlign:'right',color:'#3fb950',padding:'5px 4px'}}>{c?.ownTool?.toFixed(1) ?? '0.0'}</td>
                        <td style={{textAlign:'right',color:'var(--crimson)',padding:'5px 4px'}}>{c?.porting?.toFixed(2) ?? '0.00'}</td>
                        <td style={{textAlign:'center',color:'#00FFFF',padding:'5px 4px'}}>{c?.tools?.MATLAB ?? 0}</td>
                        <td style={{textAlign:'center',color:'#3fb950',padding:'5px 4px'}}>{c?.tools?.STATIC ?? 0}</td>
                        <td style={{textAlign:'center',color:'var(--text-muted)',padding:'5px 4px'}}>{c?.tools?.MI ?? 0}</td>
                        <td style={{textAlign:'center',color:'var(--text-muted)',padding:'5px 4px'}}>{c?.tools?.MV ?? 0}</td>
                        <td style={{textAlign:'center',color:'var(--text-muted)',padding:'5px 4px'}}>{c?.tools?.CV ?? 0}</td>
                        <td style={{textAlign:'center',color:'var(--text-muted)',padding:'5px 4px'}}>{c?.tools?.CT ?? 0}</td>
                        <td style={{textAlign:'center',color:'var(--text-muted)',padding:'5px 4px'}}>{c?.tools?.FIT ?? 0}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                {/* 연도별 매출 성장 상세 테이블 */}
                <div style={{ fontSize:'0.75rem', color:'var(--amber)', letterSpacing:'1px', margin:'1.2rem 0 0.5rem', fontFamily:'Jura', fontWeight:700 }}>📊 연도별 매출 성장 상세</div>
                <table className="data-table" style={{ width:'100%', fontSize:'0.69rem' }}>
                  <thead><tr>
                    <th>연도</th>
                    <th>매출액(억)</th>
                    <th>서비스(억)</th>
                    <th>상용도구(억)</th>
                    <th>자사도구(억)</th>
                    <th>정부과제(억)</th>
                    <th>타부서분배(억)</th>
                  </tr></thead>
                  <tbody>
                    {[...(appData?.revenueDetail || mockData.revenueDetail || [])].reverse().map((r,i) => (
                      <tr key={i}>
                        <td style={{color:'var(--amber)',fontFamily:'Jura',fontWeight:800}}>
                          {r?.year===2026 ? '2026(E)' : r?.year}
                        </td>
                        <td style={{textAlign:'right',color:'#FFBF00',fontWeight:700}}>{r?.total?.toFixed(2) ?? '-'}</td>
                        <td style={{textAlign:'right',color:'#e0e2eb'}}>{r?.service?.toFixed(2) ?? '-'}</td>
                        <td style={{textAlign:'right',color:'var(--amber)'}}>{r?.toolCost?.toFixed(2) ?? '-'}</td>
                        <td style={{textAlign:'right',color:'#3fb950'}}>{r?.ownTool?.toFixed(2) ?? '-'}</td>
                        <td style={{textAlign:'right',color:'var(--neon-cyan)'}}>{r?.government?.toFixed(2) ?? '-'}</td>
                        <td style={{textAlign:'right',color:'var(--crimson)'}}>{r?.distribute?.toFixed(2) ?? '-'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* ── RIGHT PANEL ── */}
      <section className="panel-right glass-panel fade-in" style={{ animationDelay:'0.2s' }}>
        <h2 className="section-title" data-text="A.I PRECOGNITION" style={{ fontSize:'1.05rem', color:'#fff' }}>
          <Cpu size={17} color="var(--neon-cyan)"/> A.I PRECOGNITION
        </h2>
        {/* AI 타임라인 — 스크롤 영역 */}
        <div style={{ flex:'0 0 auto', overflowY:'auto', paddingRight:'0.3rem' }}>
          <div className="timeline">
            {activeTab === 'area' && (() => {
              const rd = appData?.annual?.revenue?.kpi || mockData.annual.revenue.kpi;
              const ss3Rate = ((rd.SS3?.actual / rd.SS3?.target)*100).toFixed(1);
              const totRate = ((rd.Total?.actual / rd.Total?.target)*100).toFixed(1);
              const ss1Rate = ((rd.SS1?.actual / rd.SS1?.target)*100).toFixed(1);
              return [
                { type:'critical', title:'전 팀 매출 목표 달성 리스크',
                  desc:`연간 매출 달성률 ${totRate}% — 상반기 실적 기준 전 팀 모두 60% 미만으로 Critical 상태. 추가 매출원 확보가 시급합니다.` },
                { type:'critical', title:`SS3 매출 심각 (${ss3Rate}%)`,
                  desc:`SS3 실적 ${rd.SS3?.actual}억으로 목표 ${rd.SS3?.target}억 대비 가장 낮은 달성률. 조기 매출인식 방안 검토 필요.` },
                { type:'amber', title:'SS1 수익성 집중 관리',
                  desc:`SS1 매출 달성률 ${ss1Rate}%. 하반기 매출 집중 구조로 H1 수치 부진. 마일스톤 조기 이행 권고.` },
              ];

            })().map((item,idx) => (
              <div className="timeline-item" key={idx}>
                <div className={`timeline-dot ${item.type==='critical'?'crimson':item.type==='amber'?'amber':'cyan'}`}/>
                <div className="timeline-content">
                  <h4 style={{color:item.type==='critical'?'var(--crimson)':item.type==='amber'?'var(--amber)':'var(--neon-cyan)'}}>
                    {item.type==='critical'&&<ShieldAlert size={12} style={{marginRight:'4px',verticalAlign:'text-bottom'}}/>}
                    {item.type==='amber'&&<AlertCircle size={12} style={{marginRight:'4px',verticalAlign:'text-bottom'}}/>}
                    {item.type==='cyan'&&<Zap size={12} style={{marginRight:'4px',verticalAlign:'text-bottom'}}/>}
                    {item.title}
                  </h4>
                  <p>{item.desc}</p>
                </div>
              </div>
            ))}
            {activeTab === 'grid' && (() => {
              const projs = appData?.projects || mockData.projects;
              const actv = projs.filter(p=>p.status===6).length;
              const drpd = projs.filter(p=>p.status===8).length;
              const done = projs.filter(p=>p.status===7).length;
              const drpdAmt = projs.filter(p=>p.status===8).reduce((s,p)=>s+parseFloat((p.contractAmt||'0').replace(/[^0-9.]/g,'')),0).toFixed(2);
              return [
                { type:'amber', title:`진행 중 ${actv}건 / DROPPED ${drpd}건`,
                  desc:`전체 ${projs.length}개 프로젝트 중 진행 중 ${actv}건, 정상종료 ${done}건, DROPPED ${drpd}건. 손실액 약 ${drpdAmt}억.` },
                { type:'critical', title:'DROPPED 프로젝트 리스크',
                  desc:`Q1 CY2026 프로젝트 2건 DROPPED. 동일 고객사(현대케피코) 후속 수주 파이프라인 즉시 점검 필요.` },
                { type:'amber', title:'팀별 리소스 편중 리스크',
                  desc:`SS1(HCU 검증)에 리소스 집중 편중. SS3 소수 프로젝트로 매출 기여 제한. 균형잡힌 수주 분배 전략 권고.` },
              ];

            })().map((item,idx) => (
              <div className="timeline-item" key={idx}>
                <div className={`timeline-dot ${item.type==='critical'?'crimson':item.type==='amber'?'amber':'cyan'}`}/>
                <div className="timeline-content">
                  <h4 style={{color:item.type==='critical'?'var(--crimson)':item.type==='amber'?'var(--amber)':'var(--neon-cyan)'}}>
                    {item.type==='critical'&&<ShieldAlert size={12} style={{marginRight:'4px',verticalAlign:'text-bottom'}}/>}
                    {item.type==='amber'&&<AlertCircle size={12} style={{marginRight:'4px',verticalAlign:'text-bottom'}}/>}
                    {item.type==='cyan'&&<Zap size={12} style={{marginRight:'4px',verticalAlign:'text-bottom'}}/>}
                    {item.title}
                  </h4>
                  <p>{item.desc}</p>
                </div>
              </div>
            ))}
            {activeTab === 'trend' && [
              { type:'amber', title:'2026(E) 수주 감소 추세',
                desc:`2025년 87.51억 대비 2026년 63.22억(E)으로 약 27.8% 감소 전망. 구조적 둔화.` },
              { type:'critical', title:'인당 수주 하락 리스크',
                desc:`인당 수주: 2025년 2.57억 → 2026년 1.65억(△35.8%). 인원 증가 대비 수주 감소로 생산성 지표 악화.` },
              { type:'cyan', title:'매출 성장 지속성 기회',
                desc:`인당 매출 2023→2025 지속 성장(1.58→2.16억). 2026년 예상 1.89억은 안정적 수준.` },
            ].map((item,idx) => (
              <div className="timeline-item" key={idx}>
                <div className={`timeline-dot ${item.type==='critical'?'crimson':item.type==='amber'?'amber':'cyan'}`}/>
                <div className="timeline-content">
                  <h4 style={{color:item.type==='critical'?'var(--crimson)':item.type==='amber'?'var(--amber)':'var(--neon-cyan)'}}>
                    {item.type==='critical'&&<ShieldAlert size={12} style={{marginRight:'4px',verticalAlign:'text-bottom'}}/>}
                    {item.type==='amber'&&<AlertCircle size={12} style={{marginRight:'4px',verticalAlign:'text-bottom'}}/>}
                    {item.type==='cyan'&&<Zap size={12} style={{marginRight:'4px',verticalAlign:'text-bottom'}}/>}
                    {item.title}
                  </h4>
                  <p>{item.desc}</p>
                </div>
              </div>
            ))}
          </div>{/* /timeline */}
          {/* 타임라인 끝 */}
        </div>  {/* /scroll area */}

        {/* 📊 요약 테이블 — AI 섹션 하단, flex:1로 남은 공간 채우며 상단 밀착 */}
        <div style={{ flex:1, paddingTop:'0.3rem', borderTop:'1px solid rgba(255,255,255,0.07)', overflowY:'auto' }}>
          {activeTab === 'area' && (() => {
            const rd = appData?.annual?.revenue?.kpi || mockData.annual.revenue.kpi;
            return (
              <>
                <h3 style={{
                  fontSize:'0.72rem', color:'var(--amber)', marginBottom:'0.35rem',
                  letterSpacing:'1px', textTransform:'uppercase', display:'flex', alignItems:'center', gap:'4px'
                }}>
                  <DollarSign size={11}/> 매출 현황 요약
                </h3>
                <table className="data-table" style={{
                  width:'100%', fontSize:'0.62rem',
                  background:'rgba(0,0,0,0.25)', borderRadius:'6px',
                }}>
                  <thead><tr>
                    <th style={{padding:'3px 4px'}}>팀</th>
                    <th style={{padding:'3px 4px',textAlign:'right'}}>목표</th>
                    <th style={{padding:'3px 4px',textAlign:'right'}}>실적</th>
                    <th style={{padding:'3px 4px',textAlign:'right'}}>예상</th>
                    <th style={{padding:'3px 4px',textAlign:'right'}}>달성률</th>
                  </tr></thead>
                  <tbody>
                    {['Total','SS1','SS2','SS3','SS4'].map(t => {
                      const r = rd[t];
                      const rate = (r?.actual / r?.target * 100).toFixed(1);
                      const col = rate >= 50 ? '#3fb950' : rate >= 30 ? 'var(--amber)' : 'var(--crimson)';
                      return (
                        <tr key={t}>
                          <td style={{color:'var(--neon-cyan)',fontFamily:'Jura',fontWeight:t==='Total'?700:400,padding:'2px 4px'}}>{t}</td>
                          <td style={{textAlign:'right',padding:'2px 4px'}}>{r?.target}</td>
                          <td style={{textAlign:'right',color:'#FFBF00',fontWeight:700,padding:'2px 4px'}}>{r?.actual}</td>
                          <td style={{textAlign:'right',color:'#8A8D98',padding:'2px 4px'}}>{r?.expected}</td>
                          <td style={{textAlign:'right',color:col,fontWeight:700,padding:'2px 4px'}}>{rate}%</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </>
            );
          })()}

          {activeTab === 'grid' && (() => {
            const projs = appData?.projects || mockData.projects;
            const today = new Date('2026-03-28'); // 현재 날짜 기준
            const MS_DAY = 86400000;

            // 진행률 계산 (status===6 진행 중인 과제만)
            const withProgress = projs
              .filter(p => p.status === 6 && p.startDate && p.endDate)
              .map(p => {
                const s = new Date(p.startDate), e = new Date(p.endDate);
                const total = e - s;
                const elapsed = today - s;
                const pct = Math.min(100, Math.max(0, (elapsed / total) * 100));
                return { ...p, pct };
              });

            // 착수 예정: 아직 시작 안 했고(today < startDate) 30일 이내
            const aboutToStart = projs.filter(p => {
              if (!p.startDate) return false;
              const s = new Date(p.startDate);
              const diff = (s - today) / MS_DAY;
              return diff >= 0 && diff <= 30;
            });

            // 종료 예정: 진행 중(status===6)이고 30일 이내 종료
            const aboutToEnd = projs.filter(p => {
              if (!p.endDate || p.status !== 6) return false;
              const e = new Date(p.endDate);
              const diff = (e - today) / MS_DAY;
              return diff >= 0 && diff <= 30;
            });

            // 진행률 45~55% 과제
            const midProgress = withProgress.filter(p => p.pct >= 45 && p.pct <= 55);

            const Row = ({p, badge, badgeColor, info}) => (
              <tr>
                <td style={{padding:'2px 3px',whiteSpace:'nowrap'}}>
                  <span style={{
                    display:'inline-block', padding:'1px 5px',
                    borderRadius:'3px', fontSize:'0.56rem', fontWeight:700,
                    color:badgeColor,
                    background:`${badgeColor}18`, border:`1px solid ${badgeColor}44`,
                  }}>{badge}</span>
                </td>
                <td style={{padding:'2px 3px',fontSize:'0.6rem',
                  overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap',
                  color:'#ccc'}} title={p.name}>{p.name}</td>
                <td style={{textAlign:'center',padding:'2px 3px',whiteSpace:'nowrap'}}>
                  <span style={{
                    padding:'0 4px', borderRadius:'3px', fontSize:'0.56rem', fontWeight:700,
                    background: p.team==='SS1'?'rgba(0,255,255,0.12)':p.team==='SS2'?'rgba(63,185,80,0.12)':p.team==='SS3'?'rgba(220,20,60,0.12)':'rgba(255,191,0,0.12)',
                    color: p.team==='SS1'?'#00FFFF':p.team==='SS2'?'#3fb950':p.team==='SS3'?'#DC143C':'#FFBF00',
                  }}>{p.team}</span>
                </td>
                <td style={{textAlign:'right',padding:'2px 3px',fontSize:'0.58rem',
                  color:'#888',whiteSpace:'nowrap',fontFamily:'Jura'}}>{info}</td>
              </tr>
            );

            return (
              <>
                {/* ① 상태별 개수 카드 */}
                <h3 style={{
                  fontSize:'0.7rem', color:'var(--neon-cyan)', marginTop:'0',
                  marginBottom:'0.35rem', letterSpacing:'1px', textTransform:'uppercase',
                  display:'flex', alignItems:'center', gap:'4px'
                }}>
                  <Server size={11}/> 프로젝트 현황 요약
                </h3>
                <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr 1fr', gap:'5px', marginBottom:'0.55rem' }}>
                  {[
                    { label:'진행 중', count: projs.filter(p=>p.status===6).length, color:'#00FFFF', bg:'rgba(0,255,255,0.07)', border:'rgba(0,255,255,0.22)' },
                    { label:'정상종료', count: projs.filter(p=>p.status===7).length, color:'#8A8D98', bg:'rgba(255,255,255,0.04)', border:'rgba(255,255,255,0.10)' },
                    { label:'DROPPED', count: projs.filter(p=>p.status===8).length, color:'#DC143C', bg:'rgba(220,20,60,0.07)', border:'rgba(220,20,60,0.22)' },
                  ].map(s => (
                    <div key={s.label} style={{
                      background:s.bg, border:`1px solid ${s.border}`,
                      borderRadius:'7px', padding:'5px 4px', textAlign:'center'
                    }}>
                      <div style={{ fontSize:'1.25rem', fontWeight:900, fontFamily:'Jura', color:s.color, lineHeight:1 }}>{s.count}</div>
                      <div style={{ fontSize:'0.57rem', color:'#666', marginTop:'2px', letterSpacing:'0.5px' }}>{s.label}</div>
                    </div>
                  ))}
                </div>

                {/* ② 주요 과제 동향 목록 */}
                <div style={{ fontSize:'0.61rem', color:'#555', letterSpacing:'0.5px', marginBottom:'0.22rem', fontFamily:'Jura' }}>
                  ▸ 주요 과제 동향
                </div>
                <table className="data-table" style={{
                  width:'100%', fontSize:'0.60rem',
                  background:'rgba(0,0,0,0.18)', borderRadius:'6px', tableLayout:'fixed'
                }}>
                  <colgroup>
                    <col style={{width:'52px'}}/>
                    <col style={{width:'auto'}}/>
                    <col style={{width:'34px'}}/>
                    <col style={{width:'38px'}}/>
                  </colgroup>
                  <thead><tr>
                    <th style={{padding:'3px 3px',textAlign:'left'}}>구분</th>
                    <th style={{padding:'3px 3px',textAlign:'left'}}>과제명</th>
                    <th style={{padding:'3px 3px',textAlign:'center'}}>팀</th>
                    <th style={{padding:'3px 3px',textAlign:'right'}}>일정/진행</th>
                  </tr></thead>
                  <tbody>
                    {aboutToStart.length === 0 && aboutToEnd.length === 0 && midProgress.length === 0 && (
                      <tr><td colSpan={4} style={{textAlign:'center',color:'#555',padding:'6px'}}>
                        해당 과제 없음
                      </td></tr>
                    )}
                    {aboutToStart.map(p => {
                      const daysLeft = Math.ceil((new Date(p.startDate) - today) / MS_DAY);
                      return (
                        <Row key={`s${p.id}`} p={p} badge="착수예정" badgeColor="#4ade80"
                          info={daysLeft === 0 ? '오늘' : `D-${daysLeft}`}/>
                      );
                    })}
                    {aboutToEnd.map(p => {
                      const daysLeft = Math.ceil((new Date(p.endDate) - today) / MS_DAY);
                      return (
                        <Row key={`e${p.id}`} p={p} badge="종료예정" badgeColor="#fbbf24"
                          info={daysLeft === 0 ? '오늘' : `D-${daysLeft}`}/>
                      );
                    })}
                    {midProgress.map(p => (
                      <Row key={`m${p.id}`} p={p} badge="50%근접" badgeColor="#00FFFF"
                        info={`${p.pct.toFixed(0)}%`}/>
                    ))}
                  </tbody>
                </table>
              </>
            );
          })()}

          {activeTab === 'trend' && (
            <>
              <h3 style={{fontSize:'0.82rem',color:'var(--neon-cyan)',marginTop:'0.4rem',marginBottom:'0.6rem',letterSpacing:'1px',textTransform:'uppercase'}}>
                <TrendingUp size={12} style={{verticalAlign:'text-bottom',marginRight:'6px'}}/> 연도별 인당 수주/매출
              </h3>
              <table className="data-table" style={{background:'rgba(0,0,0,0.3)',borderRadius:'8px',fontSize:'0.65rem',width:'100%'}}>
                <thead><tr>
                  <th style={{padding:'4px 6px'}}>연도</th>
                  <th style={{padding:'4px 6px'}}>인원</th>
                  <th style={{padding:'4px 6px'}}>인당수주</th>
                  <th style={{padding:'4px 6px'}}>인당매출</th>
                </tr></thead>
                <tbody>
                  {[...(appData?.contracts||mockData.contracts)].reverse().map((c,i) => {
                    const oi = (appData?.contracts||mockData.contracts).length - 1 - i;
                    return <tr key={i}>
                      <td style={{color:'var(--neon-cyan)',fontFamily:'Jura',fontWeight:800,padding:'4px 6px'}}>
                        {c?.year===2026?'2026(E)':(c?.year||'-')}
                      </td>
                      <td style={{textAlign:'center',color:'var(--amber)',fontWeight:700,padding:'4px 6px'}}>{c?.headcount??'-'}명</td>
                      <td style={{textAlign:'right',color:'#00FFFF',fontWeight:700,padding:'4px 6px'}}>{perCapOrder[oi]?.toFixed(2)??'-'}억</td>
                      <td style={{textAlign:'right',color:'#FFBF00',fontWeight:700,padding:'4px 6px'}}>{perCapRevenue[oi]?.toFixed(2)??'-'}억</td>
                    </tr>;
                  })}
                </tbody>
              </table>
            </>
          )}
        </div>
      </section>
    </div>
  );
}
