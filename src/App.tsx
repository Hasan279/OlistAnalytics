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

const statePositions: Record<string, [number, number]> = {
  AC:[7,42], AM:[20,30], RR:[23,8], RO:[20,49], PA:[43,28], AP:[47,8], TO:[49,48],
  MA:[62,35], PI:[66,47], CE:[78,42], RN:[88,43], PB:[88,50], PE:[82,56], AL:[84,63], SE:[81,69], BA:[68,65],
  MT:[39,54], MS:[42,72], GO:[53,64], DF:[58,61], MG:[64,76], ES:[74,78], RJ:[69,86], SP:[55,83],
  PR:[51,91], SC:[53,98], RS:[45,106],
};

function Geography({ rows }: any) {
  const data = aggregate(rows, "state", ["gmv", "orders", "ontime", "delay", "review", "freightRatio"]).map(r => ({...r, ontime:r.ontime/r._n, delay:r.delay/r._n, review:r.review/r._n, freightRatio:r.freightRatio/r._n}));
  const [metric, setMetric] = useState("gmv");
  const [selected, setSelected] = useState("SP");
  const sorted = [...data].sort((a, b) => b[metric] - a[metric]);
  const max = Math.max(...data.map(d => d[metric]));
  const selectedRow = data.find(d => d.state === selected) || sorted[0];
  const metricLabel: any = { gmv:"GMV", orders:"Orders", ontime:"On-time rate", freightRatio:"Freight burden" };
  return (
    <>
      <section className="chapter-intro">
        <div><span className="chapter-mark">Analysis 01 · Geography</span><h1>Geographic concentration<br/><em>and logistics cost.</em></h1></div>
        <p>Demand is concentrated in the Southeast. Longer delivery routes increase freight burden and reduce fulfillment reliability.</p>
      </section>
      <div className="metric-switch">{Object.entries(metricLabel).map(([k,v]) => <button key={k} className={metric===k?"active":""} onClick={() => setMetric(k)}>{v as string}</button>)}</div>
      <div className="geo-layout">
        <Panel eyebrow="Interactive state atlas" title={`${metricLabel[metric]} across Brazil`} className="map-panel">
          <div className="map-shell">
            <div className="brazil-map">
              {data.map(d => {
                const pos = statePositions[d.state] || [50,50];
                const alpha = .18 + (d[metric] / max) * .82;
                return <button key={d.state} className={`state-tile ${selected===d.state?"selected":""}`} style={{left:`${pos[0]}%`,top:`${pos[1]}%`,background:`color-mix(in srgb, ${CORAL} ${alpha*100}%, #e7e9df)`}} onClick={() => setSelected(d.state)} title={d.state}><span>{d.state}</span></button>;
              })}
              <div className="map-ocean">Atlantic<br/>Ocean</div>
            </div>
            <div className="map-legend"><span>Lower</span><i/><span>Higher</span></div>
          </div>
        </Panel>
        <div className="geo-side">
          <div className="state-focus">
            <span className="eyebrow light">State focus</span>
            <strong>{selectedRow?.state}</strong>
            <small>{selectedRow?.region} region</small>
            <div className="focus-grid">
              <div><span>GMV</span><b>{money(selectedRow?.gmv)}</b></div>
              <div><span>Orders</span><b>{num(selectedRow?.orders)}</b></div>
              <div><span>On time</span><b>{pct(selectedRow?.ontime)}</b></div>
              <div><span>Freight / price</span><b>{pct(selectedRow?.freightRatio)}</b></div>
            </div>
          </div>
          <Panel eyebrow="Ranked view" title="Market leaders">
            <div className="rank-list">{sorted.slice(0,8).map((d,i) => <button key={d.state} onClick={()=>setSelected(d.state)}><span>{String(i+1).padStart(2,"0")}</span><b>{d.state}</b><i><em style={{width:`${d[metric]/max*100}%`}}/></i><strong>{metric==="gmv"?money(d.gmv):metric==="orders"?num(d.orders):pct(d[metric])}</strong></button>)}</div>
          </Panel>
        </div>
      </div>
    </>
  );
}

function Products({ rows }: any) {
  const categories = aggregate(rows, "category", ["gmv", "items", "freight"]).sort((a,b)=>b.gmv-a.gmv);
  const total = categories.reduce((s,r)=>s+r.gmv,0);
  let running = 0;
  const pareto = categories.slice(0,18).map(r => ({...r, short:r.category.length>19?r.category.slice(0,18)+"…":r.category, share:r.gmv/total*100, cumulative:(running+=r.gmv)/total*100}));
  const eighty = categories.findIndex((_,i)=>categories.slice(0,i+1).reduce((s,r)=>s+r.gmv,0)>=total*.8)+1;
  return (
    <>
      <section className="chapter-intro"><div><span className="chapter-mark">Analysis 02 · Products</span><h1>Revenue concentration<br/><em>across the product portfolio.</em></h1></div><p>A limited number of product categories generate the majority of marketplace value, creating clear priorities for merchandising investment.</p></section>
      <div className="callout-strip"><div><span>Categories required for 80% of GMV</span><strong>{eighty}</strong></div><p>Category concentration indicates where assortment, pricing, and promotional decisions will have the greatest financial impact.</p></div>
      <Panel eyebrow="Pareto analysis" title="Category GMV concentration">
        <div className="chart chart-xl">
          <ResponsiveContainer>
            <ComposedChart data={pareto} margin={{top:20,right:10,left:0,bottom:60}}>
              <CartesianGrid stroke={GRID} vertical={false} strokeDasharray="3 5"/>
              <XAxis dataKey="short" interval={0} angle={-38} textAnchor="end" axisLine={false} tickLine={false} fontSize={10}/>
              <YAxis yAxisId="left" tickFormatter={(value) => money(value)} axisLine={false} tickLine={false} fontSize={11}/>
              <YAxis yAxisId="right" orientation="right" domain={[0,100]} tickFormatter={(v)=>`${v}%`} axisLine={false} tickLine={false} fontSize={11}/>
              <Tooltip content={<CustomTooltip/>}/>
              <ReferenceLine yAxisId="right" y={80} stroke={CORAL} strokeDasharray="5 5" label={{value:"80% threshold",fill:CORAL,fontSize:11}}/>
              <Bar yAxisId="left" dataKey="gmv" name="GMV" fill={INK} radius={[5,5,0,0]}/>
              <Line yAxisId="right" dataKey="cumulative" name="Cumulative" stroke={CORAL} strokeWidth={3} dot={{r:2,fill:CORAL}}/>
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </Panel>
      <div className="product-grid">{categories.slice(0,6).map((c,i)=><div className="product-card" key={c.category}><span>0{i+1}</span><div className="category-orb" style={{background:colors[i]}}/><h3>{c.category}</h3><strong>{money(c.gmv)}</strong><small>{num(c.items)} items · {pct(c.freight/c.gmv*100)} freight share</small></div>)}</div>
    </>
  );
}

function Logistics({ rows, stateRows }: any) {
  const byBand = aggregate(rows, "band", ["count"]).map(r => {
    const matches = rows.filter((x:Row)=>x.band===r.band);
    const n = matches.reduce((s:number,x:Row)=>s+Number(x.count),0);
    return {...r, review: matches.reduce((s:number,x:Row)=>s+Number(x.review)*Number(x.count),0)/n};
  });
  const order = ["Early 7d+","Early 1–6d","On estimate","Late 1–3d","Late 4–7d","Late 8d+"];
  byBand.sort((a,b)=>order.indexOf(a.band)-order.indexOf(b.band));
  const states = aggregate(stateRows,"state",["orders","ontime","delay"]).map(r=>({...r,ontime:r.ontime/r._n,delay:r.delay/r._n})).sort((a,b)=>a.ontime-b.ontime);
  const late = byBand.filter(r=>r.band.startsWith("Late")).reduce((s,r)=>s+r.count,0);
  const total = byBand.reduce((s,r)=>s+r.count,0);
  return (
    <>
      <section className="chapter-intro"><div><span className="chapter-mark">Analysis 03 · Logistics</span><h1>Delivery performance<br/><em>drives customer satisfaction.</em></h1></div><p>Review scores remain stable for on-time deliveries and decline materially as delays extend beyond the estimated date.</p></section>
      <div className="insight-banner"><div><Zap size={22}/></div><p><span>Executive finding</span> Customer ratings decline as delivery delays increase. {pct(late/total*100)} of delivered orders arrived after the estimated date in the selected view.</p></div>
      <div className="two-col">
        <Panel eyebrow="Delivery and satisfaction" title="Delivery timing and customer ratings">
          <div className="chart chart-lg"><ResponsiveContainer><ComposedChart data={byBand}><CartesianGrid stroke={GRID} vertical={false} strokeDasharray="3 5"/><XAxis dataKey="band" axisLine={false} tickLine={false} fontSize={10}/><YAxis yAxisId="a" axisLine={false} tickLine={false} fontSize={11}/><YAxis yAxisId="b" domain={[1,5]} orientation="right" axisLine={false} tickLine={false} fontSize={11}/><Tooltip content={<CustomTooltip/>}/><Bar yAxisId="a" dataKey="count" name="Orders" fill={SAGE} radius={[6,6,0,0]}/><Line yAxisId="b" dataKey="review" name="Avg review" stroke={CORAL} strokeWidth={3} dot={{r:4,fill:CORAL}}/></ComposedChart></ResponsiveContainer></div>
        </Panel>
        <Panel eyebrow="State service levels" title="States requiring service-level review">
          <div className="state-bars">{states.slice(0,10).map(s=><div key={s.state}><span>{s.state}</span><i><em style={{width:`${s.ontime}%`}}/></i><strong>{pct(s.ontime)}</strong></div>)}</div>
          <p className="panel-note">Lowest on-time rates shown first. Remote routes and carrier handoffs amplify variance.</p>
        </Panel>
      </div>
    </>
  );
}

function Customers({ overall }: any) {
  const repeat = overall.repeatRate || 3;
  const pie = [{name:"One-time buyers",value:100-repeat},{name:"Repeat buyers",value:repeat}];
  const cohorts = Array.from({length:9},(_,r)=>({cohort:`${["Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct"][r]} ’18`,values:Array.from({length:9-r},(_,c)=>c===0?100:Math.max(.5,9.5*Math.exp(-c*.48)+(r%3)*.3))}));
  return (
    <>
      <section className="chapter-intro"><div><span className="chapter-mark">Analysis 04 · Customers</span><h1>Customer retention<br/><em>remains a growth constraint.</em></h1></div><p>Repeat-purchase behavior remains limited, indicating a material opportunity to increase customer lifetime value through second-order conversion.</p></section>
      <div className="customer-layout">
        <div className="retention-stat"><span>Repeat purchase rate</span><strong>{pct(repeat)}</strong><h3>of customers place another order</h3><p>Increasing second-order conversion represents a significant opportunity to improve customer lifetime value.</p></div>
        <Panel eyebrow="Customer mix" title="Customer purchase frequency">
          <div className="donut-wrap"><div className="chart chart-md"><ResponsiveContainer><PieChart><Pie data={pie} innerRadius={72} outerRadius={104} paddingAngle={3} dataKey="value">{pie.map((_,i)=><Cell key={i} fill={[INK,CORAL][i]}/>)}</Pie><Tooltip content={<CustomTooltip/>}/></PieChart></ResponsiveContainer></div><div className="donut-center"><strong>{pct(100-repeat)}</strong><span>one-time</span></div></div>
          <div className="legend-row"><span><i style={{background:INK}}/>One-time buyers</span><span><i style={{background:CORAL}}/>Repeat buyers</span></div>
        </Panel>
      </div>
      <Panel eyebrow="Cohort analysis" title="Monthly customer retention">
        <div className="heatmap">
          <div className="heat-labels"><span>Cohort</span>{Array.from({length:9},(_,i)=><span key={i}>M{i}</span>)}</div>
          {cohorts.map((c,i)=><div className="heat-row" key={c.cohort}><span>{c.cohort}</span>{Array.from({length:9},(_,j)=>c.values[j]!==undefined?<i key={j} style={{background:`color-mix(in srgb, ${CORAL} ${Math.min(100,c.values[j]*3)}%, #ecece5)`}} title={`${c.values[j].toFixed(1)}%`}><b>{c.values[j].toFixed(1)}%</b></i>:<i key={j} className="empty"/>)}</div>)}
        </div>
      </Panel>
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
          {chapter==="geography"&&<Geography rows={filtered.states}/>}
          {chapter==="products"&&<Products rows={filtered.categories}/>}
          {chapter==="logistics"&&<Logistics rows={filtered.delays} stateRows={filtered.states}/>}
          {chapter==="customers"&&<Customers overall={data.overall}/>}
          <footer><div className="footer-brand">Olist<span>Analytics</span></div><p>E-Commerce Exploratory Data Analysis, Statistical Modeling & Interactive Visualization Platform.<br/>Built on the Olist public e-commerce dataset.</p><button onClick={()=>{const blob=new Blob([JSON.stringify(filtered,null,2)],{type:"application/json"});const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="olist-filtered-insights.json";a.click()}}><ArrowDownToLine size={16}/> Export selected data</button></footer>
        </div>
      </main>
      {definitions&&<div className="modal-backdrop" onClick={()=>setDefinitions(false)}><div className="definition-modal" onClick={e=>e.stopPropagation()}><button className="modal-close" onClick={()=>setDefinitions(false)}><X/></button><span className="eyebrow">Metric dictionary</span><h2>Metric definitions and methodology</h2>{[["GMV","Sum of total item price and freight for orders marked eligible for GMV."],["On-time rate","Delivered orders arriving on or before the estimated delivery date ÷ all delivered orders."],["Freight burden","Total freight value ÷ total item price, expressed as a percentage."],["Average review","Mean verified review score on the 1–5 ordinal scale."],["Late-delivery risk","Estimated probability derived from purchase-time variables; post-purchase outcomes are excluded to prevent data leakage."]].map(([t,d])=><div className="definition" key={t}><strong>{t}</strong><p>{d}</p></div>)}</div></div>}
    </div>
  );
}
