"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

const ADMIN_UID = "66a86d97-2e73-4e76-ad7c-2f9fe91eea99";
const cities = ["Hyderabad", "Goa", "Bengaluru"];
const statuses = ["new", "contacted", "follow_up_required", "site_visit_scheduled", "site_visit_completed", "booking_confirmed", "not_interested", "cancelled"];
type Property = { id: string | number; title: string | null; slug: string | null; location_city: string | null; is_featured: boolean | null; is_trending: boolean | null };
type Builder = { id: string; is_active: boolean };
type WhatsAppDay = { day: string; clicks: number };
type PropertyDailyStat = { day: string; property_id: string; views: number; whatsapp_clicks: number };
type RequestRow = { id: string; city: string | null; status: string | null; created_at: string; follow_up_date: string | null; visit_date?: string | null; property_name?: string | null; property_id?: string | null; marketing_source?: string | null; utm_source?: string | null; utm_medium?: string | null; utm_campaign?: string | null };
const day = (d: Date) => new Intl.DateTimeFormat("en-CA", {timeZone:"Asia/Kolkata",year:"numeric",month:"2-digit",day:"2-digit"}).format(d);
const label = (s: string) => s.replace(/_/g," ").replace(/\b\w/g,c=>c.toUpperCase());
const marketingLabels: Record<string,string> = {
  instagram:"Instagram",facebook:"Facebook",google:"Google",whatsapp:"WhatsApp",
  meta:"Meta",linkedin:"LinkedIn",youtube:"YouTube",bing:"Bing",
  other_campaign:"Other campaign",other_referral:"Other referral",
  direct_or_unknown:"Direct / unknown",unknown:"Not recorded"
};
const marketingLabel=(source:string)=>marketingLabels[source]||label(source);
const panel = "rounded-2xl border border-border-main bg-card p-5 shadow-sm sm:p-6";
async function readAll<T>(table: string, columns: string, sales = false): Promise<T[]> {
  const rows: T[] = [];
  for (let offset = 0; ; ) {
    let query = supabase.from(table).select(columns).order("id", {ascending:true});
    if (sales) query = query.eq("listing_type", "buy");
    const {data,error} = await query.range(offset,offset+499);
    if(error) throw new Error(`${table}: ${error.message}`);
    if(!data?.length) return rows;
    rows.push(...(data as unknown as T[]));
    offset += data.length;
  }
}
async function readPropertyStats(today: string): Promise<{rows:PropertyDailyStat[];error:string}> {
  try {
    const rows: PropertyDailyStat[] = [];
    for(let offset=0;;){
      const {data,error}=await supabase.from("property_daily_stats")
        .select("day,property_id,views,whatsapp_clicks")
        .lte("day",today)
        .order("day",{ascending:true})
        .order("property_id",{ascending:true})
        .range(offset,offset+499);
      if(error) throw new Error(error.message);
      if(!data?.length) break;
      rows.push(...data.map(row=>({day:row.day,property_id:String(row.property_id),views:Number(row.views)||0,whatsapp_clicks:Number(row.whatsapp_clicks)||0})));
      offset+=data.length;
    }
    return {rows,error:""};
  } catch(err){
    return {rows:[],error:err instanceof Error?err.message:"Unable to load property analytics."};
  }
}
export default function AnalyticsPage() {
  const router = useRouter();
  const [properties,setProperties] = useState<Property[]>([]);
  const [builders,setBuilders] = useState<Builder[]>([]);
  const [enquiries,setEnquiries] = useState<RequestRow[]>([]);
  const [visits,setVisits] = useState<RequestRow[]>([]);
  const [whatsapp,setWhatsapp] = useState<WhatsAppDay[]>([]);
  const [whatsappError,setWhatsappError] = useState("");
  const [propertyStats,setPropertyStats] = useState<PropertyDailyStat[]>([]);
  const [propertyStatsError,setPropertyStatsError] = useState("");
  const [propertySort,setPropertySort] = useState<"views"|"clicks">("views");
  const [loading,setLoading] = useState(true);
  const [error,setError] = useState("");
  const [refresh,setRefresh] = useState(0);
  const [referenceTime,setReferenceTime] = useState(0);
  const [range,setRange] = useState("all");
  const [city,setCity] = useState("");
  const [hideTestCampaigns,setHideTestCampaigns] = useState(false);
  useEffect(()=>{
    let cancelled = false;
    async function load(){
      try {
        const {data:{user},error:authError} = await supabase.auth.getUser();
        if(cancelled) return;
        if(authError || !user){router.replace("/gupta/login");return;}
        if(user.id!==ADMIN_UID) throw new Error("Access denied. Administrator account required.");
        const now = Date.now();
        const [p,b,e,v,w,ps] = await Promise.all([
          readAll<Property>("properties","id,title,slug,location_city,is_featured,is_trending",true),
          readAll<Builder>("builders","id,is_active"),
          readAll<RequestRow>("property_enquiries","id,city,status,created_at,follow_up_date,marketing_source,utm_source,utm_medium,utm_campaign"),
          readAll<RequestRow>("site_visit_requests","id,city,status,created_at,follow_up_date,visit_date,property_id,property_name,marketing_source,utm_source,utm_medium,utm_campaign"),
          supabase.from("whatsapp_daily_stats").select("day,clicks")
            .gte("day",day(new Date(now-30*86400000)))
            .lte("day",day(new Date(now))).order("day",{ascending:true}),
          readPropertyStats(day(new Date(now)))
        ]);
        if(!cancelled){
          setReferenceTime(now);setProperties(p);setBuilders(b);setEnquiries(e);setVisits(v);
          setPropertyStats(ps.rows);setPropertyStatsError(ps.error);
          if(w.error){
            setWhatsapp([]);setWhatsappError(w.error.message);
          }else{
            setWhatsapp((w.data || []).map(row=>({day:row.day,clicks:Number(row.clicks)})));
            setWhatsappError("");
          }
        }
      } catch(err){if(!cancelled)setError(err instanceof Error?err.message:"Unable to load analytics.");}
      finally{if(!cancelled)setLoading(false);}
    }
    void load();return()=>{cancelled=true;};
  },[router,refresh]);
  const today=day(new Date(referenceTime));
  const whatsappTrend=Array.from({length:7},(_,i)=>{
    const date=day(new Date(referenceTime-(6-i)*86400000));
    return {date,clicks:whatsapp.find(row=>row.day===date)?.clicks||0};
  });
  const whatsappToday=whatsapp.find(row=>row.day===today)?.clicks||0;
  const whatsappWeek=whatsappTrend.reduce((sum,row)=>sum+row.clicks,0);
  const whatsappMonth=whatsapp.filter(row=>row.day.slice(0,7)===today.slice(0,7)).reduce((sum,row)=>sum+row.clicks,0);
  const whatsappMax=Math.max(1,...whatsappTrend.map(row=>row.clicks));
  const whatsappMetrics=[
    {name:"WhatsApp clicks today",value:whatsappToday},
    {name:"WhatsApp clicks (last 7 days)",value:whatsappWeek},
    {name:"WhatsApp clicks (this month)",value:whatsappMonth}
  ];
  const cutoff=range==="all"?"":day(new Date(referenceTime-(Number(range)-1)*86400000));
  const cityMatch=(value:string|null)=>!city||value===city;
  const filter=(r:RequestRow)=>cityMatch(r.city)&&(!cutoff||day(new Date(r.created_at))>=cutoff);
  const p=properties.filter(r=>cityMatch(r.location_city));
  const e=enquiries.filter(filter),v=visits.filter(filter);
  const isTestCampaign=(row:RequestRow)=>/^test(?:_|-|$)/i.test(row.utm_campaign||"");
  const marketingRows=e.filter(row=>!hideTestCampaigns||!isTestCampaign(row));
  const marketingVisits=v.filter(row=>!hideTestCampaigns||!isTestCampaign(row));
  const totalMarketingRequests=marketingRows.length+marketingVisits.length;
  type Counts = {enquiries:number;visits:number;count:number};
  const sourceMap=new Map<string,Counts>();
  const campaignMap=new Map<string,Counts & {name:string;source:string;medium:string}>();
  let attributedEnquiries=0, attributedVisits=0;
  for(const [rows,kind] of [[marketingRows,"enquiries"],[marketingVisits,"visits"]] as const){
    for(const row of rows){
      const source=row.marketing_source||"unknown";
      const counts=sourceMap.get(source)||{enquiries:0,visits:0,count:0};
      counts[kind]++; counts.count++;
      sourceMap.set(source,counts);
      if(source!=="unknown"&&source!=="direct_or_unknown"){
        if(kind==="enquiries") attributedEnquiries++; else attributedVisits++;
      }
      if(row.utm_campaign){
        const campaignSource=row.utm_source||marketingLabel(source);
        const medium=row.utm_medium||"Unspecified";
        const key=JSON.stringify([campaignSource,medium,row.utm_campaign]);
        const current=campaignMap.get(key)||{name:row.utm_campaign,source:campaignSource,medium,enquiries:0,visits:0,count:0};
        current[kind]++; current.count++;
        campaignMap.set(key,current);
      }
    }
  }
  const marketingSources=Array.from(sourceMap,([source,counts])=>({source,name:marketingLabel(source),...counts})).sort((a,b)=>b.count-a.count||a.name.localeCompare(b.name));
  const marketingCampaigns=Array.from(campaignMap.values()).sort((a,b)=>b.count-a.count||a.name.localeCompare(b.name));
  const testCampaignCount=[...e,...v].filter(isTestCampaign).length;
  const marketingMetrics=[
    {name:"Property enquiries in report",value:marketingRows.length},
    {name:"Site visit requests in report",value:marketingVisits.length},
    {name:"Enquiries with a recorded source",value:attributedEnquiries},
    {name:"Visits with a recorded source",value:attributedVisits},
    {name:"Campaigns with requests",value:marketingCampaigns.length}
  ];
  const visitPropertyMap=new Map<string,{name:string;city:string;count:number}>();
  for(const row of marketingVisits){
    const name=row.property_name||"Unspecified property";
    const cityName=row.city||"Unspecified";
    const key=row.property_id||JSON.stringify([name,cityName]);
    const current=visitPropertyMap.get(key)||{name,city:cityName,count:0};
    current.count++;
    visitPropertyMap.set(key,current);
  }
  const topVisitProperties=Array.from(visitPropertyMap,([id,row])=>({id,...row})).sort((a,b)=>b.count-a.count||a.name.localeCompare(b.name));
  const propertyIds=new Set(p.map(item=>String(item.id)));
  const totalsByProperty=new Map<string,{views:number;clicks:number}>();
  for(const stat of propertyStats){
    if(!propertyIds.has(stat.property_id)||(cutoff&&stat.day<cutoff)||stat.day>today)continue;
    const previous=totalsByProperty.get(stat.property_id)||{views:0,clicks:0};
    totalsByProperty.set(stat.property_id,{views:previous.views+stat.views,clicks:previous.clicks+stat.whatsapp_clicks});
  }
  const propertyPerformance=p.map(item=>{
    const total=totalsByProperty.get(String(item.id))||{views:0,clicks:0};
    return {id:String(item.id),title:item.title||"Untitled property",slug:item.slug,city:item.location_city,...total};
  }).filter(item=>item.views>0||item.clicks>0)
    .sort((a,b)=>propertySort==="views"?b.views-a.views||b.clicks-a.clicks||a.title.localeCompare(b.title):b.clicks-a.clicks||b.views-a.views||a.title.localeCompare(b.title));
  const totalPropertyViews=propertyPerformance.reduce((sum,row)=>sum+row.views,0);
  const totalPropertyClicks=propertyPerformance.reduce((sum,row)=>sum+row.clicks,0);
  const cityPerformance=Array.from(new Set(propertyPerformance.map(row=>row.city||"Unspecified"))).map(name=>{
    const rows=propertyPerformance.filter(row=>(row.city||"Unspecified")===name);
    return {name,views:rows.reduce((sum,row)=>sum+row.views,0),clicks:rows.reduce((sum,row)=>sum+row.clicks,0)};
  }).sort((a,b)=>b.views-a.views||b.clicks-a.clicks);
  const propertyMetrics=[
    {name:"Property page views",value:totalPropertyViews},
    {name:"Property WhatsApp clicks",value:totalPropertyClicks},
    {name:"Properties with activity",value:propertyPerformance.length}
  ];
  const booked=e.filter(r=>r.status==="booking_confirmed").length;
  const conversion=e.length?booked/e.length*100:0;
  const terminal=(r:RequestRow)=>["booking_confirmed","not_interested","cancelled","site_visit_completed"].includes(r.status||"");
  const upcoming=visits.filter(r=>cityMatch(r.city)&&!!r.visit_date&&r.visit_date>=today&&!terminal(r)).sort((a,b)=>(a.visit_date||"").localeCompare(b.visit_date||""));
  const followups=[...enquiries,...visits].filter(r=>cityMatch(r.city)&&!!r.follow_up_date&&r.follow_up_date<=today&&!terminal(r));
  const months=Array.from({length:6},(_,i)=>{const d=new Date(`${today}T12:00:00+05:30`);d.setUTCDate(1);d.setUTCMonth(d.getUTCMonth()-5+i);const key=d.toISOString().slice(0,7);return {key,name:d.toLocaleDateString("en-IN",{month:"short",year:"2-digit",timeZone:"Asia/Kolkata"}),count:enquiries.filter(r=>cityMatch(r.city)&&day(new Date(r.created_at)).slice(0,7)===key).length};});
  const maxMonth=Math.max(1,...months.map(m=>m.count));
  const distribution=cities.map(c=>({name:c==="Bengaluru"?"Bangalore":c,count:p.filter(r=>r.location_city===c).length}));
  const other=p.filter(r=>!cities.includes(r.location_city||"")).length;
  if(other)distribution.push({name:"Other / Unspecified",count:other});
  const statusCounts=Array.from(new Set([...statuses,...e.map(r=>r.status||"new")])).map(s=>({name:label(s),count:e.filter(r=>(r.status||"new")===s).length}));
  const metrics=[{name:"Total Properties",value:p.length},{name:"Active Builders (All Cities)",value:builders.filter(b=>b.is_active).length},{name:"Featured Properties",value:p.filter(r=>r.is_featured).length},{name:"Trending Properties",value:p.filter(r=>r.is_trending).length},{name:"Property Enquiries",value:e.length},{name:"Site Visit Requests",value:v.length},{name:"Confirmed Booking Enquiries",value:booked},{name:"Enquiry Conversion Rate",value:`${conversion.toFixed(1)}%`},{name:"Upcoming Visit Requests",value:upcoming.length},{name:"Follow-ups Due",value:followups.length}];
  function refreshAnalytics(){
    setLoading(true);setError("");setRefresh(n=>n+1);
  }
  function exportCSV(){
    const rows=[["Metric","Value"],["City",city||"All cities"],["Request date range",range==="all"?"All time":`${range} days`],...metrics.map(m=>[m.name,String(m.value)]),...(whatsappError?[["WhatsApp stats","Unavailable"]]:whatsappMetrics.map(m=>[m.name+" (all cities)",String(m.value)])),...(propertyStatsError?[["Property performance","Unavailable"]]:[...propertyMetrics.map(m=>[m.name,String(m.value)]),...propertyPerformance.flatMap(m=>[[`Property views - ${m.title} (${m.city||"Unspecified"})`,String(m.views)],[`Property WhatsApp clicks - ${m.title} (${m.city||"Unspecified"})`,String(m.clicks)]])]),...marketingMetrics.map(m=>[m.name,String(m.value)]),["Marketing test campaigns",hideTestCampaigns?"Excluded":"Included"],...marketingSources.flatMap(m=>[[`Marketing source - ${m.name} - enquiries`,String(m.enquiries)],[`Marketing source - ${m.name} - site visits`,String(m.visits)]]),...marketingCampaigns.flatMap(m=>[[`Campaign - ${m.name} (${m.source} / ${m.medium}) - enquiries`,String(m.enquiries)],[`Campaign - ${m.name} (${m.source} / ${m.medium}) - site visits`,String(m.visits)]]),...topVisitProperties.map(m=>[`Site visit requests - ${m.name} (${m.city})`,String(m.count)]),...distribution.map(m=>[`Properties - ${m.name}`,String(m.count)]),...months.map(m=>[`Enquiries - ${m.key}`,String(m.count)]),...statusCounts.map(m=>[`Enquiry status - ${m.name}`,String(m.count)])];
    const csv=rows.map(row=>row.map(value=>'"'+value.replace(/^[=+\-@\t\r]/,"'$&").replace(/"/g,'""')+'"').join(",")).join("\r\n");
    const url=URL.createObjectURL(new Blob(["\uFEFF",csv],{type:"text/csv;charset=utf-8;"}));const a=document.createElement("a");a.href=url;a.download=`raon-analytics-${today}.csv`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  return <main className="min-h-screen bg-background px-4 py-8 text-foreground sm:px-8">
    <div className="mx-auto max-w-7xl space-y-6">
      <header className="rounded-2xl bg-brand-navy p-6 text-white sm:p-8">
        <p className="text-xs font-semibold tracking-widest text-brand-yellow">RAON ESTATE ADMIN</p>
        <h1 className="mt-3 font-serif text-3xl sm:text-4xl">Business Analytics</h1>
        <p className="mt-2 text-sm text-white/80">Property inventory, customer demand and follow-up performance.</p>
        <div className="mt-5 flex flex-wrap gap-3"><Link href="/gupta" className="rounded-lg border border-white/40 px-4 py-2 text-sm">Back to Dashboard</Link><Link href="/gupta/enquiries" className="rounded-lg bg-brand-yellow px-4 py-2 text-sm font-semibold text-brand-navy">Manage Enquiries</Link></div>
      </header>
      {loading?<p role="status" className={panel}>Loading analytics...</p>:error?<div role="alert" className={panel}><p className="text-red-700">{error}</p><button onClick={()=>refreshAnalytics()} className="btn-primary mt-4">Retry</button></div>:<>
        <section className={`${panel} flex flex-wrap items-end gap-4`}>
          <label className="text-sm">City<select value={city} onChange={ev=>setCity(ev.target.value)} className="mt-2 block rounded-lg border border-border-main bg-background p-3"><option value="">All Cities</option>{cities.map(c=><option key={c} value={c}>{c==="Bengaluru"?"Bangalore":c}</option>)}</select></label>
          <label className="text-sm">Date range<select value={range} onChange={ev=>setRange(ev.target.value)} className="mt-2 block rounded-lg border border-border-main bg-background p-3"><option value="all">All time</option><option value="1">Today</option><option value="7">Last 7 days</option><option value="30">Last 30 days</option></select></label>
          <button onClick={()=>refreshAnalytics()} className="btn-outline">Refresh</button><button onClick={exportCSV} className="btn-green">Export CSV</button>
          <p className="w-full text-xs text-muted">Date filter applies to enquiry and visit request creation dates, marketing performance and property performance. Inventory, general WhatsApp statistics, monthly enquiry trend, upcoming visits and due follow-ups use their own time scopes. Dates use IST.</p>
        </section>
        <section className="grid grid-cols-2 gap-3 lg:grid-cols-5">{metrics.map(m=><div key={m.name} className={panel}><p className="text-sm text-muted">{m.name}</p><p className="mt-3 text-3xl font-bold text-brand-navy">{m.value}</p></div>)}</section>
        <section className={panel}>
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h2 className="font-serif text-2xl">Marketing Performance</h2>
              <p className="mt-2 text-sm text-muted">Property enquiries and site visit request submissions · {city||"All cities"} · {range==="all"?"All recorded dates":range==="1"?"Today":`Last ${range} days`} · IST</p>
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={hideTestCampaigns} onChange={event=>setHideTestCampaigns(event.target.checked)} className="h-4 w-4 accent-[#087D23]"/>
              Hide test campaigns ({testCampaignCount})
            </label>
          </div>
          <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {marketingMetrics.map(metric=><div key={metric.name} className="rounded-xl border border-border-main bg-background p-4"><p className="text-sm text-muted">{metric.name}</p><p className="mt-2 text-3xl font-bold text-brand-navy">{metric.value.toLocaleString("en-IN")}</p></div>)}
          </div>
          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            <div className="min-w-0">
              <h3 className="font-serif text-xl">Requests by source</h3>
              {!marketingSources.length?<p className="mt-3 text-sm text-muted">No enquiries or site visits for the selected filters.</p>:<div className="mt-4 space-y-4">
                {marketingSources.map(row=><div key={row.source}>
                  <div className="mb-1.5 flex items-baseline justify-between gap-2 text-sm"><span className="min-w-0 break-words">{row.name}</span><strong className="shrink-0">{row.count} <span className="font-normal text-xs text-muted">({(row.count/totalMarketingRequests*100).toFixed(0)}%)</span></strong></div>
                  <div className="flex h-2.5 overflow-hidden rounded-full bg-background"><div className="h-full bg-brand-green-dark" style={{width:`${row.enquiries/totalMarketingRequests*100}%`}}/><div className="h-full bg-brand-navy" style={{width:`${row.visits/totalMarketingRequests*100}%`}}/></div><p className="mt-1 text-xs text-muted">{row.enquiries} enquiries · {row.visits} site visits</p>
                </div>)}
              </div>}
            </div>
            <div className="min-w-0">
              <h3 className="font-serif text-xl">Top campaigns</h3>
              {!marketingCampaigns.length?<p className="mt-3 text-sm text-muted">No tagged campaign requests for the selected filters.</p>:<div className="mt-3 divide-y divide-border-main">
                {marketingCampaigns.slice(0,15).map(row=><div key={JSON.stringify([row.source,row.medium,row.name])} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0"><p className="break-words text-sm font-semibold">{row.name}</p><p className="break-words text-xs text-muted">{row.source} · {row.medium}</p></div>
                  <div className="shrink-0 text-right"><strong className="text-brand-navy">{row.count.toLocaleString("en-IN")}</strong><p className="text-xs text-muted">{row.enquiries} enquiries · {row.visits} visits</p></div>
                </div>)}
              </div>}
              {marketingCampaigns.length>15&&<p className="mt-2 text-xs text-muted">Showing top 15. Export CSV for all campaigns.</p>}
            </div>
          </div>
          <div className="mt-6 border-t border-border-main pt-5">
            <h3 className="font-serif text-xl">Most requested properties — site visits</h3>
            {!topVisitProperties.length?<p className="mt-3 text-sm text-muted">No site visit requests for the selected filters.</p>:<div className="mt-3 divide-y divide-border-main">
              {topVisitProperties.slice(0,15).map(row=><div key={row.id} className="flex items-center justify-between gap-3 py-3">
                <div className="min-w-0"><p className="break-words text-sm font-semibold">{row.name}</p><p className="text-xs text-muted">{row.city}</p></div>
                <div className="shrink-0 text-right"><strong className="text-brand-navy">{row.count.toLocaleString("en-IN")}</strong><p className="text-xs text-muted">Visit requests</p></div>
              </div>)}
            </div>}
            {topVisitProperties.length>15&&<p className="mt-2 text-xs text-muted">Showing top 15. Export CSV for all properties.</p>}
          </div>
          <p className="mt-5 text-xs leading-relaxed text-muted">Older records may be marked Not recorded. Direct / unknown means no identifiable source was available. Counts are submissions, not unique customers, completed visits or confirmed sales. Green bars represent enquiries; navy bars represent site visit requests. The marketing-only test filter hides campaigns named test, test_* or test-* in both reports; it does not remove records or change other dashboard totals.</p>
        </section>
        <section className={panel}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-serif text-2xl">WhatsApp Analytics</h2>
            <span className="rounded-full bg-background px-3 py-1 text-xs text-muted">All cities · IST</span>
          </div>
          <p className="mt-2 text-sm text-muted">Recorded button clicks, not confirmed enquiries or unique visitors. These totals are independent of the city and request date filters above.</p>
          {whatsappError ? (
            <p role="alert" className="mt-4 text-sm text-red-700">WhatsApp statistics unavailable: {whatsappError}</p>
          ) : (
            <>
              <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
                {whatsappMetrics.map(metric=>(
                  <div key={metric.name} className="rounded-xl border border-border-main bg-background p-4">
                    <p className="text-sm text-muted">{metric.name}</p>
                    <p className="mt-2 text-3xl font-bold text-brand-navy">{metric.value.toLocaleString("en-IN")}</p>
                  </div>
                ))}
              </div>
              <h3 className="mt-6 text-sm font-semibold">Daily clicks — last 7 days</h3>
              <div className="mt-4 flex h-44 items-end gap-2 sm:gap-4">
                {whatsappTrend.map(row=>(
                  <div key={row.date} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-2" aria-label={row.date+": "+row.clicks+" clicks"}>
                    <span className="text-sm font-semibold">{row.clicks}</span>
                    <div className="w-full rounded-t-md bg-brand-green-dark" style={{height:`${row.clicks/whatsappMax*70}%`,minHeight:row.clicks?4:0}}/>
                    <span className="whitespace-nowrap text-xs">{row.date.slice(8,10)}/{row.date.slice(5,7)}</span>
                  </div>
                ))}
              </div>
            </>
          )}
        </section>
        <section className={panel}>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="font-serif text-2xl">Property Performance</h2>
              <p className="mt-2 text-sm text-muted">Current sale listings · {city||"All cities"} · {range==="all"?"All recorded dates":range==="1"?"Today":`Last ${range} days`} · IST</p>
            </div>
            <label className="text-sm">Rank by
              <select value={propertySort} onChange={event=>setPropertySort(event.target.value==="clicks"?"clicks":"views")} className="ml-2 rounded-lg border border-border-main bg-background p-2"><option value="views">Page views</option><option value="clicks">WhatsApp clicks</option></select>
            </label>
          </div>
          {propertyStatsError ? <p className="mt-4 text-sm text-red-700" role="alert">Property analytics unavailable: {propertyStatsError}</p> : <>
            <div className="mt-5 grid gap-3 sm:grid-cols-3">
              {propertyMetrics.map(metric=><div key={metric.name} className="rounded-xl border border-border-main bg-background p-4"><p className="text-sm text-muted">{metric.name}</p><p className="mt-2 text-3xl font-bold text-brand-navy">{metric.value.toLocaleString("en-IN")}</p></div>)}
            </div>
            <h3 className="mt-6 font-serif text-xl">Top properties</h3>
            {propertyPerformance.length===0?<p className="mt-3 text-sm text-muted">No recorded property activity for the selected filters.</p>:<div className="mt-3 divide-y divide-border-main">
              {propertyPerformance.slice(0,15).map((row,index)=><div key={row.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3 py-3 sm:grid-cols-[minmax(0,1fr)_110px_130px] sm:items-center">
                <div className="min-w-0"><p className="text-xs text-muted">#{index+1} · {row.city||"Unspecified"}</p>{row.slug?<Link className="break-words font-medium text-brand-navy hover:underline" href={"/properties/"+encodeURIComponent(row.slug)} target="_blank" rel="noopener noreferrer">{row.title}</Link>:<p className="break-words font-medium">{row.title}</p>}</div>
                <div className="text-right text-sm"><strong>{row.views.toLocaleString("en-IN")}</strong><p className="text-xs text-muted">Views</p></div>
                <div className="col-start-2 text-right text-sm sm:col-start-auto"><strong className="text-brand-green-dark">{row.clicks.toLocaleString("en-IN")}</strong><p className="text-xs text-muted">WhatsApp clicks</p></div>
              </div>)}
            </div>}
            {propertyPerformance.length>15&&<p className="mt-2 text-xs text-muted">Showing top 15 of {propertyPerformance.length}. Export CSV for the complete list.</p>}
            {!city&&cityPerformance.length>0&&<div className="mt-6 border-t border-border-main pt-5">
              <h3 className="font-serif text-xl">City-wise interest</h3>
              <div className="mt-3 grid gap-3 sm:grid-cols-3">{cityPerformance.map(row=><div key={row.name} className="rounded-xl border border-border-main p-3"><p className="font-semibold">{row.name==="Bengaluru"?"Bangalore":row.name}</p><p className="mt-1 text-sm text-muted">{row.views.toLocaleString("en-IN")} views · {row.clicks.toLocaleString("en-IN")} WhatsApp clicks</p></div>)}</div>
            </div>}
            <p className="mt-5 text-xs text-muted">Views are recorded page loads, not unique people. WhatsApp clicks are not confirmed messages. Property-specific clicks are already included in the general WhatsApp counter; do not add the two totals.</p>
          </>}
        </section>
        <div className="grid gap-6 lg:grid-cols-2">
          <section className={panel}><h2 className="font-serif text-2xl">Monthly Enquiries</h2><p className="mt-1 text-xs text-muted">Last six calendar months, including current month</p><div className="mt-6 flex h-56 items-end gap-2 sm:gap-4">{months.map(m=><div key={m.key} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-2"><span className="text-sm font-semibold">{m.count}</span><div className="w-full rounded-t-md bg-brand-green-dark" style={{height:`${m.count/maxMonth*75}%`,minHeight:m.count?4:0}}/><span className="whitespace-nowrap text-xs">{m.name}</span></div>)}</div></section>
          <section className={panel}><h2 className="font-serif text-2xl">City-wise Properties</h2><div className="mt-6 space-y-5">{distribution.map(m=><div key={m.name}><div className="mb-2 flex justify-between text-sm"><span>{m.name}</span><strong>{m.count}</strong></div><div className="h-3 overflow-hidden rounded-full bg-background"><div className="h-full rounded-full bg-brand-navy" style={{width:`${p.length?m.count/p.length*100:0}%`}}/></div></div>)}</div></section>
          <section className={panel}><h2 className="font-serif text-2xl">Enquiry Status Breakdown</h2><p className="mt-1 text-xs text-muted">Current status, not historical funnel stages</p><div className="mt-6 space-y-4">{statusCounts.map(m=><div key={m.name}><div className="mb-1 flex justify-between text-sm"><span>{m.name}</span><strong>{m.count}</strong></div><div className="h-2 rounded-full bg-background"><div className="h-full rounded-full bg-brand-green-dark" style={{width:`${e.length?m.count/e.length*100:0}%`}}/></div></div>)}</div></section>
          <section className={panel}><h2 className="font-serif text-2xl">Upcoming Site Visit Requests</h2><p className="mt-2 text-sm text-muted">Requested dates, not confirmed appointments.</p><div className="mt-4 divide-y divide-border-main">{upcoming.length?upcoming.slice(0,10).map(r=><div key={r.id} className="flex justify-between gap-3 py-3 text-sm"><div><strong>{r.city||"Unspecified city"}</strong><p className="text-muted">{label(r.status||"new")}</p></div><span>{r.visit_date}</span></div>):<p className="py-4 text-sm text-muted">No upcoming visit requests.</p>}</div><Link href="/gupta/enquiries" className="mt-4 inline-block text-sm font-semibold text-brand-green-dark underline">View all requests and follow-ups</Link></section>
        </div>
        <p className="text-xs text-muted">Booking conversion is the share of property enquiry records currently marked booking_confirmed. It is not a count of verified transactions or unique customers. Follow-up totals count request records, not unique people.</p>
      </>}
    </div>
  </main>;
}
