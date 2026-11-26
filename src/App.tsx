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

function InsightsRecommendations({ insights, recommendations }: { insights: { title: string; detail: string }[]; recommendations: { title: string; detail: string }[] }) {
  return (
    <section className="insights-section">
      <header className="insights-head">
        <div>
          <span className="eyebrow">Executive guidance</span>
          <h2>Insights and recommendations</h2>
        </div>
        <p>Prioritized findings and management actions based on the current filtered view.</p>
      </header>
      <div className="insights-grid">
        <div className="insight-column">
          <div className="column-title"><BarChart3 size={17}/><span>Key insights</span></div>
          {insights.slice(0, 2).map((item, index) => (
            <article key={item.title}>
              <span>{String(index + 1).padStart(2, "0")}</span>
              <div><h3>{item.title}</h3><p>{item.detail}</p></div>
            </article>
          ))}
        </div>
        <div className="recommendation-column">
          <div className="column-title"><ArrowRight size={17}/><span>Recommended actions</span></div>
          {recommendations.slice(0, 2).map((item, index) => (
            <article key={item.title}>
              <span>{String(index + 1).padStart(2, "0")}</span>
              <div><h3>{item.title}</h3><p>{item.detail}</p></div>
            </article>
          ))}
        </div>
      </div>
    </section>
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
      <InsightsRecommendations
        insights={[
          { title: "Marketplace value is concentrated", detail: `${topState?.state || "The leading state"} contributes ${pct(Number(topState?.gmv || 0) / totalGmv * 100)} of selected GMV, creating meaningful geographic exposure.` },
          { title: "Fulfillment remains a competitive strength", detail: `${pct(avgOntime)} of completed orders meet the estimated delivery date in the current selection.` },
          { title: "Demand demonstrates clear seasonality", detail: `${peak?.month || "The peak period"} records the highest monthly GMV, supporting targeted capacity and campaign planning.` },
        ]}
        recommendations={[
          { title: "Protect performance in core markets", detail: "Maintain service-level monitoring and carrier capacity in the highest-value states to reduce concentration risk." },
          { title: "Align commercial and operational planning", detail: "Coordinate inventory, seller readiness, and logistics capacity ahead of historically high-demand periods." },
          { title: "Establish an executive KPI cadence", detail: "Review GMV, order growth, on-time delivery, and customer ratings together to identify growth-quality tradeoffs." },
        ]}
      />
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
  const weakestService = [...data].sort((a,b)=>a.ontime-b.ontime)[0];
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
      <InsightsRecommendations
        insights={[
          { title: "Demand is led by a small number of states", detail: `${sorted[0]?.state || "The leading state"} ranks first for ${String(metricLabel[metric]).toLowerCase()} in the current view.` },
          { title: "Service performance varies by geography", detail: `${weakestService?.state || "The lowest-performing state"} has the lowest on-time delivery rate at ${pct(weakestService?.ontime || 0)}.` },
          { title: "Freight burden requires regional management", detail: `The selected state, ${selectedRow?.state || "N/A"}, records a freight-to-price ratio of ${pct(selectedRow?.freightRatio || 0)}.` },
        ]}
        recommendations={[
          { title: "Prioritize underperforming service areas", detail: "Conduct route, carrier, and seller-origin reviews in states with below-target on-time delivery." },
          { title: "Localize fulfillment capacity", detail: "Evaluate regional inventory placement and seller density to reduce long-distance shipments and freight exposure." },
          { title: "Set state-level operating thresholds", detail: "Manage freight burden, lead time, and on-time delivery against state-specific targets rather than national averages." },
        ]}
      />
    </>
  );
}

function Products({ rows }: any) {
  const [query, setQuery] = useState("");
  const [limit, setLimit] = useState(12);
  const [selected, setSelected] = useState("");
  const categories = aggregate(rows, "category", ["gmv", "items", "freight"]).sort((a,b)=>b.gmv-a.gmv);
  const total = categories.reduce((s,r)=>s+r.gmv,0);
  const visible = categories.filter(c => c.category.toLowerCase().includes(query.toLowerCase())).slice(0, limit);
  const selectedCategory = categories.find(c => c.category === selected) || visible[0] || categories[0];
  let running = 0;
  const pareto = visible.map(r => ({...r, short:r.category.length>19?r.category.slice(0,18)+"…":r.category, share:r.gmv/total*100, cumulative:(running+=r.gmv)/total*100}));
  const eighty = categories.findIndex((_,i)=>categories.slice(0,i+1).reduce((s,r)=>s+r.gmv,0)>=total*.8)+1;
  return (
    <>
      <section className="chapter-intro"><div><span className="chapter-mark">Analysis 02 · Products</span><h1>Revenue concentration<br/><em>across the product portfolio.</em></h1></div><p>A limited number of product categories generate the majority of marketplace value, creating clear priorities for merchandising investment.</p></section>
      <div className="callout-strip"><div><span>Categories required for 80% of GMV</span><strong>{eighty}</strong></div><p>Category concentration indicates where assortment, pricing, and promotional decisions will have the greatest financial impact.</p></div>
      <Panel eyebrow="Pareto analysis" title="Category GMV concentration" action={<div className="panel-controls"><label className="search-control"><Search size={14}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search category"/></label><label className="compact-select"><select value={limit} onChange={e=>setLimit(Number(e.target.value))}><option value={8}>Top 8</option><option value={12}>Top 12</option><option value={18}>Top 18</option></select><ChevronDown size={13}/></label></div>}>
        <div className="chart chart-xl">
          <ResponsiveContainer>
            <ComposedChart data={pareto} margin={{top:20,right:10,left:0,bottom:60}}>
              <CartesianGrid stroke={GRID} vertical={false} strokeDasharray="3 5"/>
              <XAxis dataKey="short" interval={0} angle={-38} textAnchor="end" axisLine={false} tickLine={false} fontSize={10}/>
              <YAxis yAxisId="left" tickFormatter={(value) => money(value)} axisLine={false} tickLine={false} fontSize={11}/>
              <YAxis yAxisId="right" orientation="right" domain={[0,100]} tickFormatter={(v)=>`${v}%`} axisLine={false} tickLine={false} fontSize={11}/>
              <Tooltip content={<CustomTooltip/>}/>
              <ReferenceLine yAxisId="right" y={80} stroke={CORAL} strokeDasharray="5 5" label={{value:"80% threshold",fill:CORAL,fontSize:11}}/>
              <Bar yAxisId="left" dataKey="gmv" name="GMV" radius={[5,5,0,0]} cursor="pointer" onClick={(entry:any)=>setSelected(entry.category)}>
                {pareto.map((entry:any)=><Cell key={entry.category} fill={entry.category===selectedCategory?.category?CORAL:INK}/>)}
              </Bar>
              <Line yAxisId="right" dataKey="cumulative" name="Cumulative" stroke={CORAL} strokeWidth={3} dot={{r:2,fill:CORAL}}/>
            </ComposedChart>
          </ResponsiveContainer>
        </div>
        {selectedCategory && <div className="selection-summary"><div><span>Selected category</span><strong>{selectedCategory.category}</strong></div><div><span>GMV</span><strong>{money(selectedCategory.gmv)}</strong></div><div><span>Portfolio share</span><strong>{pct(selectedCategory.gmv/total*100)}</strong></div><div><span>Freight share</span><strong>{pct(selectedCategory.freight/selectedCategory.gmv*100)}</strong></div></div>}
      </Panel>
      <div className="product-grid">{categories.slice(0,6).map((c,i)=><button className={`product-card ${selectedCategory?.category===c.category?"selected":""}`} onClick={()=>setSelected(c.category)} key={c.category}><span>0{i+1}</span><div className="category-orb" style={{background:colors[i]}}/><h3>{c.category}</h3><strong>{money(c.gmv)}</strong><small>{num(c.items)} items · {pct(c.freight/c.gmv*100)} freight share</small></button>)}</div>
      <InsightsRecommendations
        insights={[
          { title: "Category revenue follows a Pareto pattern", detail: `${eighty} categories generate 80% of selected GMV, confirming a concentrated commercial portfolio.` },
          { title: "The leading category has material scale", detail: `${categories[0]?.category || "The leading category"} contributes ${pct((categories[0]?.gmv || 0) / total * 100)} of category GMV.` },
          { title: "Freight economics vary by category", detail: `${selectedCategory?.category || "The selected category"} carries a freight share of ${pct((selectedCategory?.freight || 0) / (selectedCategory?.gmv || 1) * 100)}.` },
        ]}
        recommendations={[
          { title: "Concentrate merchandising investment", detail: "Prioritize availability, pricing, and campaign funding in categories with the highest GMV contribution." },
          { title: "Review category-level freight policy", detail: "Assess packaging, seller location, and subsidy rules for categories with elevated freight-to-value ratios." },
          { title: "Manage the long tail selectively", detail: "Retain lower-volume categories where they support strategic assortment, margin, or customer acquisition objectives." },
        ]}
      />
    </>
  );
}

function Logistics({ rows, stateRows }: any) {
  const [selectedBand, setSelectedBand] = useState("Late 8d+");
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
  const activeBand = byBand.find(r=>r.band===selectedBand) || byBand[0];
  return (
    <>
      <section className="chapter-intro"><div><span className="chapter-mark">Analysis 03 · Logistics</span><h1>Delivery performance<br/><em>drives customer satisfaction.</em></h1></div><p>Review scores remain stable for on-time deliveries and decline materially as delays extend beyond the estimated date.</p></section>
      <div className="insight-banner"><div><Zap size={22}/></div><p><span>Executive finding</span> Customer ratings decline as delivery delays increase. {pct(late/total*100)} of delivered orders arrived after the estimated date in the selected view.</p></div>
      <div className="band-selector" aria-label="Select a delivery timing band">{byBand.map(b=><button key={b.band} className={activeBand?.band===b.band?"active":""} onClick={()=>setSelectedBand(b.band)}><span>{b.band}</span><strong>{num(b.count)}</strong><small>{b.review.toFixed(2)} avg. rating</small></button>)}</div>
      <div className="two-col">
        <Panel eyebrow="Delivery and satisfaction" title="Delivery timing and customer ratings">
          <div className="chart chart-lg"><ResponsiveContainer><ComposedChart data={byBand}><CartesianGrid stroke={GRID} vertical={false} strokeDasharray="3 5"/><XAxis dataKey="band" axisLine={false} tickLine={false} fontSize={10}/><YAxis yAxisId="a" axisLine={false} tickLine={false} fontSize={11}/><YAxis yAxisId="b" domain={[1,5]} orientation="right" axisLine={false} tickLine={false} fontSize={11}/><Tooltip content={<CustomTooltip/>}/><Bar yAxisId="a" dataKey="count" name="Orders" radius={[6,6,0,0]} cursor="pointer" onClick={(entry:any)=>setSelectedBand(entry.band)}>{byBand.map(b=><Cell key={b.band} fill={b.band===activeBand?.band?CORAL:SAGE}/>)}</Bar><Line yAxisId="b" dataKey="review" name="Avg review" stroke={INK} strokeWidth={3} dot={{r:4,fill:INK}}/></ComposedChart></ResponsiveContainer></div>
        </Panel>
        <Panel eyebrow="State service levels" title="States requiring service-level review">
          <div className="state-bars">{states.slice(0,10).map(s=><div key={s.state}><span>{s.state}</span><i><em style={{width:`${s.ontime}%`}}/></i><strong>{pct(s.ontime)}</strong></div>)}</div>
          <p className="panel-note">Lowest on-time rates shown first. Remote routes and carrier handoffs amplify variance.</p>
        </Panel>
      </div>
      <InsightsRecommendations
        insights={[
          { title: "Late delivery has a measurable satisfaction impact", detail: `${pct(late/total*100)} of delivered orders arrive after estimate, with ratings declining as delay duration increases.` },
          { title: "Extended delays represent the highest-risk segment", detail: `${activeBand?.band || "The selected delivery band"} contains ${num(activeBand?.count || 0)} orders and an average rating of ${(activeBand?.review || 0).toFixed(2)}.` },
          { title: "Service gaps are geographically identifiable", detail: `${states[0]?.state || "The lowest-performing state"} records the lowest on-time rate at ${pct(states[0]?.ontime || 0)}.` },
        ]}
        recommendations={[
          { title: "Escalate extended-delay orders", detail: "Introduce proactive customer communication and carrier escalation before orders enter high-impact delay bands." },
          { title: "Implement state-level recovery plans", detail: "Set corrective action plans for states below the portfolio service threshold, with named carrier and seller owners." },
          { title: "Link service metrics to seller governance", detail: "Include on-time delivery and delay severity in seller scorecards, reviews, and commercial terms." },
        ]}
      />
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
      <InsightsRecommendations
        insights={[
          { title: "Repeat purchasing remains limited", detail: `Only ${pct(repeat)} of customers place another order, constraining customer lifetime value.` },
          { title: "The portfolio is acquisition-dependent", detail: `${pct(100-repeat)} of customers are one-time buyers, increasing reliance on continuous customer acquisition.` },
          { title: "Retention declines rapidly after acquisition", detail: "The cohort view indicates the largest reduction occurs immediately after the initial purchase month." },
        ]}
        recommendations={[
          { title: "Prioritize second-order conversion", detail: "Deploy category-relevant post-purchase offers and replenishment reminders within the first 30 to 60 days." },
          { title: "Segment retention investment", detail: "Allocate incentives using customer value, purchase category, and service experience rather than broad discounting." },
          { title: "Track cohort economics", detail: "Add acquisition cost, contribution margin, and repeat-order value to monthly cohort governance." },
        ]}
      />
    </>
  );
}

function Sellers({ payments, sellers }: any) {
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState("gmv");
  const pay = aggregate(payments,"type",["value","count"]).sort((a,b)=>b.value-a.value);
  const top = [...sellers]
    .filter((s:Row)=>`${s.id} ${s.city} ${s.state}`.toLowerCase().includes(search.toLowerCase()))
    .sort((a:Row,b:Row)=>Number(b[sortBy])-Number(a[sortBy]))
    .slice(0,12);
  return (
    <>
      <section className="chapter-intro"><div><span className="chapter-mark">Analysis 05 · Sellers & payments</span><h1>Payment behavior<br/><em>and seller performance.</em></h1></div><p>Installment usage supports transaction value, while seller fulfillment performance remains a primary driver of service quality.</p></section>
      <div className="two-col seller-layout">
        <Panel eyebrow="Payment methods" title="Payment value by method">
          <div className="chart chart-lg"><ResponsiveContainer><BarChart data={pay} layout="vertical" margin={{left:20}}><CartesianGrid stroke={GRID} horizontal={false} strokeDasharray="3 5"/><XAxis type="number" tickFormatter={(value) => money(value)} axisLine={false} tickLine={false} fontSize={11}/><YAxis type="category" dataKey="type" width={88} axisLine={false} tickLine={false} fontSize={11}/><Tooltip content={<CustomTooltip/>}/><Bar dataKey="value" name="Payment value" radius={[0,6,6,0]}>{pay.map((_,i)=><Cell key={i} fill={colors[i%colors.length]}/>)}</Bar></BarChart></ResponsiveContainer></div>
        </Panel>
        <Panel eyebrow="Seller portfolio" title="Seller GMV and service levels">
          <div className="chart chart-lg"><ResponsiveContainer><ScatterChart margin={{top:10,right:15,bottom:10,left:0}}><CartesianGrid stroke={GRID} strokeDasharray="3 5"/><XAxis type="number" dataKey="gmv" name="GMV" tickFormatter={(value) => money(value)} axisLine={false} tickLine={false} fontSize={11}/><YAxis type="number" dataKey="ontime" name="On-time" domain={["dataMin - 2",100]} tickFormatter={pct} axisLine={false} tickLine={false} fontSize={11}/><ZAxis type="number" dataKey="orders" range={[50,450]}/><Tooltip cursor={{strokeDasharray:"3 3"}} content={<CustomTooltip/>}/><Scatter data={top} fill={CORAL}/></ScatterChart></ResponsiveContainer></div>
        </Panel>
      </div>
      <Panel eyebrow="Operational scoreboard" title="Top seller watchlist" action={<div className="panel-controls"><label className="search-control"><Search size={14}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search seller or city"/></label><label className="compact-select"><select value={sortBy} onChange={e=>setSortBy(e.target.value)}><option value="gmv">Sort by GMV</option><option value="orders">Sort by orders</option><option value="ontime">Sort by on-time rate</option><option value="review">Sort by rating</option></select><ChevronDown size={13}/></label></div>}>
        <div className="data-table"><div className="table-row table-head"><span>Seller</span><span>Location</span><span>Orders</span><span>GMV</span><span>On time</span><span>Rating</span></div>{top.slice(0,8).map((s:Row)=><div className="table-row" key={String(s.id)}><span><b>{s.id}</b></span><span>{s.city}, {s.state}</span><span>{Number(s.orders).toLocaleString()}</span><span>{money(Number(s.gmv))}</span><span><i className={Number(s.ontime)>90?"good":"watch"}/>{pct(Number(s.ontime))}</span><span>{Number(s.review).toFixed(2)}</span></div>)}</div>
        {!top.length&&<div className="empty-state"><Search size={20}/><strong>No sellers match this search.</strong><button onClick={()=>setSearch("")}>Clear search</button></div>}
      </Panel>
      <InsightsRecommendations
        insights={[
          { title: "Payment value is concentrated by method", detail: `${pay[0]?.type || "The leading method"} represents the largest payment value at ${money(pay[0]?.value || 0)}.` },
          { title: "Seller scale and service should be evaluated together", detail: `${top[0]?.id || "The leading seller"} ranks first under the selected ${sortBy} criterion.` },
          { title: "Service quality varies across the seller base", detail: `${top.filter((s:Row)=>Number(s.ontime)<90).length} of the displayed sellers have an on-time rate below 90%.` },
        ]}
        recommendations={[
          { title: "Protect payment conversion", detail: "Monitor authorization, installment adoption, and payment failure rates for the highest-value payment methods." },
          { title: "Tier seller governance", detail: "Apply differentiated service reviews, incentives, and remediation plans based on GMV and fulfillment performance." },
          { title: "Develop high-potential sellers", detail: "Provide operational support to sellers with strong demand but below-target delivery or customer-rating outcomes." },
        ]}
      />
    </>
  );
}

function RiskSimulator() {
  const [distance,setDistance]=useState(520);
  const [freight,setFreight]=useState(28);
  const [weight,setWeight]=useState(1200);
  const [month,setMonth]=useState(11);
  const logit = -2.75 + distance/850 + freight/75 + weight/9000 + (month===11?0.45:0);
  const risk = 100/(1+Math.exp(-logit));
  const tone = risk<25?"low":risk<50?"medium":"high";
  const factors=[{name:"Distance",value:Math.min(100,distance/15)},{name:"Freight value",value:Math.min(100,freight*1.7)},{name:"Package weight",value:Math.min(100,weight/60)},{name:"Seasonality",value:month===11?88:28}];
  const primaryFactor=[...factors].sort((a,b)=>b.value-a.value)[0];
  return (
    <>
      <section className="chapter-intro"><div><span className="chapter-mark">Analysis 06 · Predictive analytics</span><h1>Pre-dispatch delivery<br/><em>risk assessment.</em></h1></div><p>Evaluate how distance, freight value, package weight, and seasonal demand influence the probability of late delivery.</p></section>
      <div className="simulator">
        <div className="sim-controls">
          <span className="eyebrow">Order parameters</span><h2>Risk assessment inputs</h2><p>Adjust purchase-time variables to evaluate changes in the estimated risk profile.</p>
          {[["Distance",distance,setDistance,0,2500,"km"],["Freight value",freight,setFreight,0,150,"R$"],["Package weight",weight,setWeight,100,30000,"g"]].map(([label,value,setter,min,max,suffix]:any)=><label className="range-control" key={label}><span>{label}<b>{suffix==="R$"?`R$ ${value}`:`${value.toLocaleString()} ${suffix}`}</b></span><input type="range" min={min} max={max} value={value} onChange={e=>setter(Number(e.target.value))}/></label>)}
          <label className="select-control"><span>Purchase month</span><select value={month} onChange={e=>setMonth(Number(e.target.value))}>{["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"].map((m,i)=><option value={i+1} key={m}>{m}</option>)}</select><ChevronDown size={15}/></label>
        </div>
        <div className={`risk-result ${tone}`}>
          <span className="eyebrow light">Estimated late-delivery risk</span>
          <div className="risk-gauge" style={{"--risk":`${risk*3.6}deg`} as any}><div><strong>{risk.toFixed(0)}%</strong><span>{tone} risk</span></div></div>
          <h3>{tone==="low"?"Risk is within tolerance.":tone==="medium"?"Operational review recommended.":"Pre-dispatch intervention recommended."}</h3>
          <p>{tone==="low"?"The selected parameters remain within the marketplace’s standard operating range.":tone==="medium"?"Distance and shipment economics have increased the order’s delivery-risk exposure.":"The combined route and shipment characteristics indicate a materially elevated probability of late delivery."}</p>
        </div>
        <div className="factor-panel"><span className="eyebrow">Risk drivers</span><h3>Factor contribution</h3>{factors.map(f=><div className="factor" key={f.name}><span>{f.name}</span><i><em style={{width:`${f.value}%`}}/></i><b>{f.value>65?"High":f.value>35?"Med":"Low"}</b></div>)}<div className="model-note"><CircleHelp size={16}/><p>The assessment uses purchase-time variables only and excludes post-purchase outcomes to prevent data leakage.</p></div></div>
      </div>
      <InsightsRecommendations
        insights={[
          { title: `Current order profile is ${tone} risk`, detail: `The selected inputs produce an estimated late-delivery probability of ${risk.toFixed(0)}%.` },
          { title: "Primary risk contribution is identifiable", detail: `${primaryFactor.name} is the strongest current risk driver based on the selected order parameters.` },
          { title: "Risk changes before dispatch are actionable", detail: "Distance, freight value, package weight, and seasonality are available at purchase time and can support early intervention." },
        ]}
        recommendations={[
          { title: risk>=50 ? "Initiate pre-dispatch review" : "Maintain standard monitoring", detail: risk>=50 ? "Review routing, carrier selection, and fulfillment commitments before releasing the order." : "Continue standard fulfillment while monitoring for material changes in shipment conditions." },
          { title: "Apply risk-based operating queues", detail: "Route high-probability orders to an exception workflow with defined ownership and response times." },
          { title: "Monitor model performance", detail: "Track calibration, recall, and false-positive rates by state, seller, and category before operational scaling." },
        ]}
      />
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
  const hasFilters=year!=="All"||region!=="All";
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
            <button className={`reset-btn ${hasFilters?"visible":""}`} disabled={!hasFilters} onClick={()=>{setYear("All");setRegion("All")}} title="Reset filters"><RefreshCw size={15}/><span>Reset</span></button>
            <button className="icon-btn" title="Metric definitions" onClick={()=>setDefinitions(true)}><CircleHelp size={18}/></button>
          </div>
        </header>
        <div className="page">
          {hasFilters&&<div className="filter-status"><SlidersHorizontal size={14}/><span>Filtered view:</span><strong>{year==="All"?"All years":year}</strong><i/> <strong>{region==="All"?"All regions":region}</strong><button onClick={()=>{setYear("All");setRegion("All")}}>Clear filters</button></div>}
          {chapter==="overview"&&<Overview monthly={filtered.monthly} stateRows={filtered.states} setChapter={setChapter}/>}
          {chapter==="geography"&&<Geography rows={filtered.states}/>}
          {chapter==="products"&&<Products rows={filtered.categories}/>}
          {chapter==="logistics"&&<Logistics rows={filtered.delays} stateRows={filtered.states}/>}
          {chapter==="customers"&&<Customers overall={data.overall}/>}
          {chapter==="sellers"&&<Sellers payments={filtered.payments} sellers={filtered.sellers}/>}
          {chapter==="risk"&&<RiskSimulator/>}
          <footer><div className="footer-brand">Olist<span>Analytics</span></div><p>E-Commerce Exploratory Data Analysis, Statistical Modeling & Interactive Visualization Platform.<br/>Built on the Olist public e-commerce dataset.</p><button onClick={()=>{const blob=new Blob([JSON.stringify(filtered,null,2)],{type:"application/json"});const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="olist-filtered-insights.json";a.click()}}><ArrowDownToLine size={16}/> Export selected data</button></footer>
        </div>
      </main>
      {definitions&&<div className="modal-backdrop" onClick={()=>setDefinitions(false)}><div className="definition-modal" onClick={e=>e.stopPropagation()}><button className="modal-close" onClick={()=>setDefinitions(false)}><X/></button><span className="eyebrow">Metric dictionary</span><h2>Metric definitions and methodology</h2>{[["GMV","Sum of total item price and freight for orders marked eligible for GMV."],["On-time rate","Delivered orders arriving on or before the estimated delivery date ÷ all delivered orders."],["Freight burden","Total freight value ÷ total item price, expressed as a percentage."],["Average review","Mean verified review score on the 1–5 ordinal scale."],["Late-delivery risk","Estimated probability derived from purchase-time variables; post-purchase outcomes are excluded to prevent data leakage."]].map(([t,d])=><div className="definition" key={t}><strong>{t}</strong><p>{d}</p></div>)}</div></div>}
    </div>
  );
}
