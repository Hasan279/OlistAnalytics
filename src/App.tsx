import { useEffect, useMemo, useState } from "react";
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, ComposedChart,
  Legend, Line, Pie, PieChart, ReferenceLine, ResponsiveContainer,
  Scatter, ScatterChart, Tooltip, XAxis, YAxis, ZAxis,
} from "recharts";
import {
  ArrowDownToLine, ArrowRight, BarChart3, Boxes, BrainCircuit,
  ChevronDown, CircleHelp, CreditCard, Gauge, Globe2, LayoutDashboard,
  Menu, PackageCheck, RefreshCw, Search, SlidersHorizontal, Sparkles,
  Store, TrendingUp, Truck, Users, X, Zap,
} from "lucide-react";

type Row = Record<string, string | number>;
type DashboardData = {
  meta: { range: string; states: string[]; regions: string[]; stateRegions: Record<string, string> };
  overall: Record<string, number>;
  monthly: Row[];
  states: Row[];
  categories: Row[];
  delays: Row[];
  payments: Row[];
  sellers: Row[];
  status: { name: string; value: number }[];
};

const INK = "#17352f";
const CORAL = "#ef6a4c";
const SAGE = "#87a98f";
const GOLD = "#e5b84b";
const BLUE = "#4b7f8f";
const GRID = "#dfe2d9";
const colors = [CORAL, INK, GOLD, BLUE, SAGE, "#9d7bb0"];

const chapters = [
  { id: "overview", label: "Executive overview", icon: LayoutDashboard, kicker: "Summary" },
  { id: "geography", label: "Geographic performance", icon: Globe2, kicker: "Analysis 01" },
  { id: "products", label: "Product performance", icon: Boxes, kicker: "Analysis 02" },
  { id: "logistics", label: "Delivery performance", icon: Truck, kicker: "Analysis 03" },
  { id: "customers", label: "Customer retention", icon: Users, kicker: "Analysis 04" },
  { id: "sellers", label: "Seller & payment performance", icon: Store, kicker: "Analysis 05" },
  { id: "risk", label: "Delivery risk analysis", icon: BrainCircuit, kicker: "Analysis 06" },
];

const money = (n: number, compact = true) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "BRL", notation: compact ? "compact" : "standard", maximumFractionDigits: compact ? 1 : 0 }).format(n || 0);
const num = (n: number) => new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 }).format(n || 0);
const pct = (n: number) => `${(n || 0).toFixed(1)}%`;

function CustomTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div className="chart-tooltip">
      <div className="tooltip-label">{label}</div>
      {payload.map((p: any) => (
        <div className="tooltip-row" key={p.dataKey}>
          <i style={{ background: p.color }} />
          <span>{p.name}</span>
          <strong>{p.dataKey === "gmv" || p.dataKey === "value" ? money(p.value) : p.dataKey === "ontime" || p.dataKey === "share" || p.dataKey === "cumulative" ? pct(p.value) : Number(p.value).toLocaleString()}</strong>
        </div>
      ))}
    </div>
  );
}

function Panel({ title, eyebrow, action, children, className = "" }: { title: string; eyebrow?: string; action?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <section className={`panel ${className}`}>
      <header className="panel-head">
        <div>{eyebrow && <span className="eyebrow">{eyebrow}</span>}<h3>{title}</h3></div>
        {action}
      </header>
      {children}
    </section>
  );
}

function Kpi({ label, value, note, icon: Icon, tone = "green" }: any) {
  return (
    <div className={`kpi tone-${tone}`}>
      <div className="kpi-icon"><Icon size={18} /></div>
      <span>{label}</span>
      <strong>{value}</strong>
      <small>{note}</small>
    </div>
  );
}

function aggregate(rows: Row[], key: string, metrics: string[]) {
  const out = new Map<string, any>();
  rows.forEach((r) => {
    const k = String(r[key]);
    if (!out.has(k)) out.set(k, { [key]: k, _n: 0 });
    const item = out.get(k);
    item._n += 1;
    metrics.forEach((m) => item[m] = (item[m] || 0) + Number(r[m] || 0));
  });
  return Array.from(out.values());
}

function Overview({ monthly, stateRows, setChapter }: any) {
  const trend = aggregate(monthly, "month", ["gmv", "orders"]).sort((a, b) => a.month.localeCompare(b.month));
  const totalGmv = monthly.reduce((s: number, r: Row) => s + Number(r.gmv), 0);
  const totalOrders = monthly.reduce((s: number, r: Row) => s + Number(r.orders), 0);
  const avgReview = monthly.reduce((s: number, r: Row) => s + Number(r.review) * Number(r.orders), 0) / totalOrders;
  const avgOntime = monthly.reduce((s: number, r: Row) => s + Number(r.ontime) * Number(r.orders), 0) / totalOrders;
  const topState = [...stateRows].sort((a: Row, b: Row) => Number(b.gmv) - Number(a.gmv))[0];
  const peak = [...trend].sort((a, b) => b.gmv - a.gmv)[0];
  return (
    <>
      <section className="story-hero">
        <div className="hero-copy">
          <span className="chapter-mark">Executive performance overview</span>
          <h1>Marketplace growth<br/><em>and delivery performance.</em></h1>
          <p>Consolidated analysis of gross merchandise value, order volume, fulfillment reliability, and customer satisfaction across Brazil.</p>
          <button className="primary-btn" onClick={() => setChapter("geography")}>View geographic analysis <ArrowRight size={17} /></button>
        </div>
        <div className="hero-orbit" aria-label="Marketplace summary">
          <div className="orbit-ring ring-one" />
          <div className="orbit-ring ring-two" />
          <div className="orbit-core"><span>GMV</span><strong>{money(totalGmv)}</strong><small>{totalOrders.toLocaleString()} orders</small></div>
          <div className="orbit-note note-a"><Truck size={15}/><span>On time</span><b>{pct(avgOntime)}</b></div>
          <div className="orbit-note note-b"><Sparkles size={15}/><span>Peak month</span><b>{peak?.month}</b></div>
          <div className="orbit-note note-c"><Globe2 size={15}/><span>Top market</span><b>{topState?.state}</b></div>
        </div>
      </section>
      <div className="kpi-grid">
        <Kpi label="Gross merchandise value" value={money(totalGmv)} note="eligible order value" icon={TrendingUp} tone="green" />
        <Kpi label="Orders placed" value={num(totalOrders)} note="across 27 states" icon={PackageCheck} tone="coral" />
        <Kpi label="Average order value" value={money(totalGmv / totalOrders, false)} note="including freight" icon={CreditCard} tone="gold" />
        <Kpi label="On-time delivery rate" value={pct(avgOntime)} note="of completed orders" icon={Truck} tone="blue" />
        <Kpi label="Average review" value={`${avgReview.toFixed(2)} / 5`} note="verified feedback" icon={Sparkles} tone="sage" />
      </div>
      <div className="layout-main">
        <Panel eyebrow="Performance trend" title="Monthly GMV and order volume" action={<span className="micro-badge">Monthly GMV + orders</span>}>
          <div className="chart chart-lg">
            <ResponsiveContainer>
              <ComposedChart data={trend} margin={{ top: 12, right: 8, left: 0, bottom: 0 }}>
                <defs><linearGradient id="gmvFade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={CORAL} stopOpacity=".38"/><stop offset="1" stopColor={CORAL} stopOpacity=".02"/></linearGradient></defs>
                <CartesianGrid stroke={GRID} vertical={false} strokeDasharray="3 5" />
                <XAxis dataKey="month" tickFormatter={(v) => v.slice(2).replace("-", "·")} axisLine={false} tickLine={false} fontSize={11} />
                <YAxis yAxisId="left" tickFormatter={(v) => money(v)} axisLine={false} tickLine={false} fontSize={11} />
                <YAxis yAxisId="right" orientation="right" tickFormatter={num} axisLine={false} tickLine={false} fontSize={11} />
                <Tooltip content={<CustomTooltip />} />
                <Area yAxisId="left" type="monotone" dataKey="gmv" name="GMV" stroke={CORAL} strokeWidth={2.5} fill="url(#gmvFade)" />
                <Line yAxisId="right" type="monotone" dataKey="orders" name="Orders" stroke={INK} strokeWidth={2} dot={false} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </Panel>
        <aside className="story-card">
          <span className="eyebrow light">Key finding</span>
          <div className="story-number">01</div>
          <h3>Revenue is geographically concentrated.</h3>
          <p><strong>{topState?.state}</strong> alone generated {pct(Number(topState?.gmv) / totalGmv * 100)} of selected GMV. Growth was national; its center of gravity was not.</p>
          <button onClick={() => setChapter("geography")}>View geographic performance <ArrowRight size={16}/></button>
        </aside>
      </div>
    </>
  );
}

export function App() {
  const [data,setData]=useState<DashboardData|null>(null);
  const [chapter,setChapter]=useState("overview");
  const [year,setYear]=useState("All");
  const [region,setRegion]=useState("All");
  const [mobileNav,setMobileNav]=useState(false);
  const [definitions,setDefinitions]=useState(false);
  useEffect(()=>{ fetch("/data/dashboard.json").then(r=>r.json()).then(setData); },[]);
  const filtered = useMemo(()=>{
    if(!data) return null;
    const match=(r:Row)=> (year==="All"||r.year===year)&&(region==="All"||r.region===region);
    return {monthly:data.monthly.filter(match),states:data.states.filter(match),categories:data.categories.filter(r=>year==="All"||r.year===year),delays:data.delays.filter(match),payments:data.payments.filter(r=>year==="All"||r.year===year),sellers:data.sellers.filter(r=>year==="All"||r.year===year)};
  },[data,year,region]);
  useEffect(()=>{window.scrollTo({top:0,behavior:"smooth"});setMobileNav(false)},[chapter]);
  if(!data||!filtered) return <div className="loading"><div className="loader-mark">O</div><span>Loading marketplace analytics…</span></div>;
  const active=chapters.find(c=>c.id===chapter)!;
  return (
    <div className="app-shell">
      <aside className={`sidebar ${mobileNav?"open":""}`}>
        <div className="brand"><div>O</div><span><b>Olist</b>Analytics</span><button onClick={()=>setMobileNav(false)}><X/></button></div>
        <nav>{chapters.map((c,i)=><button key={c.id} className={chapter===c.id?"active":""} onClick={()=>setChapter(c.id)}><c.icon size={18}/><span><small>{c.kicker}</small>{c.label}</span><em>{String(i).padStart(2,"0")}</em></button>)}</nav>
        <div className="side-foot"><span><i/>Data ready</span><small>Source: Olist public dataset<br/>{data.meta.range}</small></div>
      </aside>
      <main>
        <header className="topbar">
          <button className="mobile-menu" onClick={()=>setMobileNav(true)}><Menu/></button>
          <div className="crumb"><span>Olist Analytics Platform</span><b>/</b><strong>{active.label}</strong></div>
          <div className="global-filters">
            <label><span>Year</span><select value={year} onChange={e=>setYear(e.target.value)}><option>All</option><option>2016</option><option>2017</option><option>2018</option></select><ChevronDown size={13}/></label>
            <label><span>Region</span><select value={region} onChange={e=>setRegion(e.target.value)}><option>All</option>{data.meta.regions.map(r=><option key={r}>{r}</option>)}</select><ChevronDown size={13}/></label>
            <button className="icon-btn" title="Metric definitions" onClick={()=>setDefinitions(true)}><CircleHelp size={18}/></button>
          </div>
        </header>
        <div className="page">
          {chapter==="overview"&&<Overview monthly={filtered.monthly} stateRows={filtered.states} setChapter={setChapter}/>}
          <footer><div className="footer-brand">Olist<span>Analytics</span></div><p>E-Commerce Exploratory Data Analysis, Statistical Modeling & Interactive Visualization Platform.<br/>Built on the Olist public e-commerce dataset.</p><button onClick={()=>{const blob=new Blob([JSON.stringify(filtered,null,2)],{type:"application/json"});const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="olist-filtered-insights.json";a.click()}}><ArrowDownToLine size={16}/> Export selected data</button></footer>
        </div>
      </main>
      {definitions&&<div className="modal-backdrop" onClick={()=>setDefinitions(false)}><div className="definition-modal" onClick={e=>e.stopPropagation()}><button className="modal-close" onClick={()=>setDefinitions(false)}><X/></button><span className="eyebrow">Metric dictionary</span><h2>Metric definitions and methodology</h2>{[["GMV","Sum of total item price and freight for orders marked eligible for GMV."],["On-time rate","Delivered orders arriving on or before the estimated delivery date ÷ all delivered orders."],["Freight burden","Total freight value ÷ total item price, expressed as a percentage."],["Average review","Mean verified review score on the 1–5 ordinal scale."],["Late-delivery risk","Estimated probability derived from purchase-time variables; post-purchase outcomes are excluded to prevent data leakage."]].map(([t,d])=><div className="definition" key={t}><strong>{t}</strong><p>{d}</p></div>)}</div></div>}
    </div>
  );
}
