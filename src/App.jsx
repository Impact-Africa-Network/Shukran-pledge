import { useState, useMemo, useEffect, useCallback } from "react";

const ALLOWED_EMAILS = new Set([
  "lydiah@shukran.co",
  "carrington@shukran.co",
  "mark@impactafrica.network",
  "shanna@shukran.co",
]);

const WEEKS = Array.from({ length: 13 }, (_, i) => i + 1);
const PHASE_TARGETS = [8,9,10,12,12,13,13,14,15,15,16,16,17];
const PHASE_LABELS = {
  1:"Phase 1: Stabilize",2:"Phase 1: Stabilize",3:"Phase 1: Stabilize",
  4:"Phase 2: Acceleration",5:"Phase 2: Acceleration",6:"Phase 2: Acceleration",7:"Phase 2: Acceleration",8:"Phase 2: Acceleration",
  9:"Phase 3: Compression",10:"Phase 3: Compression",11:"Phase 3: Compression",12:"Phase 3: Compression",13:"Phase 3: Compression"
};
const PHASE_TEXT = {
  "Phase 1: Stabilize":"text-blue-400",
  "Phase 2: Acceleration":"text-amber-400",
  "Phase 3: Compression":"text-emerald-400"
};
const CLOSE_RATE = 0.70;
const AVG_GMV = 2500;
const PROPERTIES_START = 50;
const STORAGE_KEY = "shukran-gtm-weekdata";

const defaultWeek = () => ({
  leadsGenerated:"", qualified:"", signed:"", avgDaysToClose:"",
  activated:"", avgDaysToLive:"", projectedGMV:"", actualGMV:"",
});

const tabs = ["📊 Dashboard","📈 Sales Velocity","🚀 Onboarding","🎯 Marketing","💰 GMV Tracker","📐 Formulas & SLAs"];

export default function App() {
  const [authed, setAuthed] = useState(false);
  const [emailInput, setEmailInput] = useState("");
  const [emailError, setEmailError] = useState(false);
  const [activeTab, setActiveTab] = useState(0);
  const [saveStatus, setSaveStatus] = useState("idle"); // idle | saving | saved | error
  const [weekData, setWeekData] = useState(() =>
    Object.fromEntries(WEEKS.map(w => [w, defaultWeek()]))
  );

  // Load from storage on mount
  useEffect(() => {
    (async () => {
      try {
        const result = await window.storage.get(STORAGE_KEY);
        if (result?.value) {
          const parsed = JSON.parse(result.value);
          setWeekData(prev => {
            const merged = { ...prev };
            for (const w of WEEKS) {
              if (parsed[w]) merged[w] = { ...defaultWeek(), ...parsed[w] };
            }
            return merged;
          });
        }
      } catch (_) {
        // No saved data yet — start fresh
      }
    })();
  }, []);

  // Save to storage
  const save = useCallback(async (data) => {
    setSaveStatus("saving");
    try {
      await window.storage.set(STORAGE_KEY, JSON.stringify(data));
      setSaveStatus("saved");
      setTimeout(() => setSaveStatus("idle"), 2000);
    } catch {
      setSaveStatus("error");
      setTimeout(() => setSaveStatus("idle"), 3000);
    }
  }, []);

  const update = (week, field, val) => {
    setWeekData(prev => {
      const next = { ...prev, [week]: { ...prev[week], [field]: val } };
      save(next);
      return next;
    });
  };

  const n = (v) => parseFloat(v) || 0;

  const derived = useMemo(() => {
    let cumSigned = 0, cumActivated = 0, liveProps = PROPERTIES_START;
    return WEEKS.map(w => {
      const d = weekData[w];
      const target = PHASE_TARGETS[w - 1];
      const signed = n(d.signed), activated = n(d.activated);
      const qualified = n(d.qualified), leads = n(d.leadsGenerated);
      cumSigned += signed; cumActivated += activated; liveProps += activated;
      const pipelineCoverage = n(d.avgDaysToClose) > 0
        ? ((qualified / target) * (21 / n(d.avgDaysToClose))).toFixed(1) : "—";
      const backlog = cumSigned - cumActivated;
      const projGMV = liveProps * AVG_GMV;
      const actGMV = n(d.actualGMV);
      const variance = actGMV > 0 ? ((actGMV - projGMV) / projGMV * 100).toFixed(1) : null;
      return {
        w, target, signed, activated, qualified, leads, cumSigned, cumActivated,
        liveProps, pipelineCoverage, backlog, projGMV, actGMV, variance,
        qualNeeded: Math.ceil(target / CLOSE_RATE),
        signedVsTarget: signed - target,
        avgDaysToClose: n(d.avgDaysToClose),
        avgDaysToLive: n(d.avgDaysToLive),
      };
    });
  }, [weekData]);

  const totalSigned = derived.reduce((s, d) => s + d.signed, 0);
  const totalActivated = derived.reduce((s, d) => s + d.activated, 0);
  const finalLive = PROPERTIES_START + totalActivated;

  const inp = "w-full bg-gray-800 border border-gray-600 rounded px-2 py-1 text-white text-sm focus:outline-none focus:border-emerald-400";
  const th = "px-3 py-2 text-left text-xs font-semibold text-gray-400 uppercase tracking-wider whitespace-nowrap";
  const td = "px-3 py-2 text-sm whitespace-nowrap";
  const varColor = (v) => { if (!v) return "text-gray-500"; const f=parseFloat(v); return f>20?"text-emerald-400":f<-20?"text-red-400":"text-yellow-400"; };
  const slaColor = (days, ceil) => days===0?"text-gray-500":days>ceil?"text-red-400":"text-emerald-400";

  const SaveBadge = () => (
    <div className={`flex items-center gap-1.5 text-xs px-3 py-1 rounded-full transition-all ${
      saveStatus==="saving"?"bg-gray-800 text-gray-400":
      saveStatus==="saved"?"bg-emerald-900/50 text-emerald-400":
      saveStatus==="error"?"bg-red-900/50 text-red-400":
      "bg-gray-800/50 text-gray-600"}`}>
      <div className={`w-1.5 h-1.5 rounded-full ${
        saveStatus==="saving"?"bg-gray-400 animate-pulse":
        saveStatus==="saved"?"bg-emerald-400":
        saveStatus==="error"?"bg-red-400":"bg-gray-600"}`} />
      {saveStatus==="saving"?"Saving…":saveStatus==="saved"?"Saved":saveStatus==="error"?"Save failed":"Auto-save on"}
    </div>
  );

  const handleEmailSubmit = (e) => {
    e.preventDefault();
    if (ALLOWED_EMAILS.has(emailInput.trim().toLowerCase())) {
      setAuthed(true);
    } else {
      setEmailError(true);
    }
  };

  return (
    <>
    {!authed && (
      <div className="fixed inset-0 z-50 flex items-center justify-center">
        <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
        <div className="relative z-10 bg-gray-900 border border-gray-700 rounded-xl p-8 w-full max-w-sm shadow-2xl">
          <div className="mb-6 text-center">
            <h2 className="text-xl font-bold text-white tracking-tight">SHUKRAN <span className="text-emerald-400">GTM ENGINE</span></h2>
            <p className="text-gray-400 text-sm mt-1">Enter your email to access the tracker</p>
          </div>
          <form onSubmit={handleEmailSubmit} className="space-y-4">
            <div>
              <input
                type="email"
                autoFocus
                placeholder="you@example.com"
                value={emailInput}
                onChange={e => { setEmailInput(e.target.value); setEmailError(false); }}
                className={`w-full bg-gray-800 border rounded-lg px-4 py-2.5 text-white text-sm placeholder-gray-500 focus:outline-none focus:ring-2 ${emailError ? "border-red-500 focus:ring-red-500/40" : "border-gray-600 focus:ring-emerald-500/40 focus:border-emerald-500"}`}
              />
              {emailError && (
                <p className="text-red-400 text-xs mt-1.5">Access denied. This email is not authorised.</p>
              )}
            </div>
            <button
              type="submit"
              className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-semibold py-2.5 rounded-lg text-sm transition-colors"
            >
              Access Tracker
            </button>
          </form>
        </div>
      </div>
    )}
    <div className={`min-h-screen bg-gray-950 text-white font-sans w-screen ${!authed ? "pointer-events-none select-none blur-sm" : ""}`}>
      {/* Header */}
      <div className="bg-gray-900 border-b border-gray-800 px-6 py-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">SHUKRAN <span className="text-emerald-400">GTM ENGINE</span></h1>
            <p className="text-gray-400 text-sm mt-0.5">13-Week Execution Tracker · Kenya & TZ Safari Corridors · Zanzibar</p>
          </div>
          <div className="flex items-center gap-6">
            <SaveBadge />
            {[
              {label:"Target Properties", val:"200", color:"text-white"},
              {label:"Projected Live", val:finalLive, color:finalLive>=200?"text-emerald-400":"text-red-400"},
              {label:"GMV Run Rate", val:`$${(finalLive*2500).toLocaleString()}`, color:"text-amber-400"},
              {label:"Status", val:finalLive>=200?"ON TRACK":"AT RISK", color:finalLive>=200?"text-emerald-400":"text-red-400"},
            ].map((k,i)=>(
              <div key={i} className="text-right">
                <div className="text-xs text-gray-500">{k.label}</div>
                <div className={`text-xl font-bold ${k.color}`}>{k.val}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-gray-900 border-b border-gray-800 px-6">
        <div className="flex gap-1">
          {tabs.map((t, i) => (
            <button key={i} onClick={() => setActiveTab(i)}
              className={`px-4 py-3 text-sm font-medium border-b-2 transition-colors ${activeTab===i?"border-emerald-400 text-emerald-400":"border-transparent text-gray-400 hover:text-white"}`}>
              {t}
            </button>
          ))}
        </div>
      </div>

      <div className="p-6">

        {/* === DASHBOARD === */}
        {activeTab===0 && (
          <div className="space-y-6">
            <div className="grid grid-cols-3 gap-4">
              {[
                {label:"Phase 1: Stabilize",weeks:"Wk 1–3",target:27,color:"blue",range:[1,3]},
                {label:"Phase 2: Acceleration",weeks:"Wk 4–8",target:64,color:"amber",range:[4,8]},
                {label:"Phase 3: Compression",weeks:"Wk 9–13",target:79,color:"emerald",range:[9,13]},
              ].map((ph,pi)=>{
                const actual=derived.filter(d=>d.w>=ph.range[0]&&d.w<=ph.range[1]).reduce((s,d)=>s+d.signed,0);
                const pct=Math.min(100,Math.round(actual/ph.target*100));
                return (
                  <div key={pi} className="bg-gray-900 border border-gray-700 rounded-lg p-4">
                    <div className={`text-xs font-semibold text-${ph.color}-400 mb-1`}>{ph.label}</div>
                    <div className="text-gray-400 text-xs mb-3">{ph.weeks} · Target: {ph.target} signed</div>
                    <div className="flex items-end gap-3">
                      <div className={`text-3xl font-bold text-${ph.color}-400`}>{actual}</div>
                      <div className="text-gray-500 text-sm mb-1">/ {ph.target}</div>
                    </div>
                    <div className="mt-2 h-2 bg-gray-800 rounded-full overflow-hidden">
                      <div className={`h-full bg-${ph.color}-400 rounded-full`} style={{width:`${pct}%`}} />
                    </div>
                    <div className="text-xs text-gray-500 mt-1">{pct}% complete</div>
                  </div>
                );
              })}
            </div>

            <div className="grid grid-cols-4 gap-4">
              {[
                {label:"Total Signed",val:totalSigned,sub:"/ 170 target",color:"text-white"},
                {label:"Total Activated",val:totalActivated,sub:"/ 150 target",color:"text-emerald-400"},
                {label:"Properties Live",val:finalLive,sub:"/ 200 target",color:finalLive>=200?"text-emerald-400":"text-red-400"},
                {label:"GMV Run Rate",val:`$${(finalLive*2500).toLocaleString()}`,sub:"/ $500K target",color:"text-amber-400"},
              ].map((k,i)=>(
                <div key={i} className="bg-gray-900 border border-gray-800 rounded-lg p-4">
                  <div className="text-xs text-gray-500 uppercase tracking-wider mb-1">{k.label}</div>
                  <div className={`text-2xl font-bold ${k.color}`}>{k.val}</div>
                  <div className="text-xs text-gray-600 mt-0.5">{k.sub}</div>
                </div>
              ))}
            </div>

            <div className="bg-gray-900 border border-gray-800 rounded-lg overflow-hidden">
              <div className="px-4 py-3 border-b border-gray-800">
                <h2 className="font-semibold text-white">Weekly Execution Snapshot</h2>
                <p className="text-xs text-gray-500 mt-0.5">Enter actuals in each tab · All metrics calculate here automatically</p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-800/50">
                    <tr>
                      {["Wk","Phase","Target","Signed","Δ","Activated","Live Props","Backlog","GMV Run Rate","Days→Close","Days→Live"].map(h=>(
                        <th key={h} className={th}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {derived.map((d,i)=>{
                      const phase=PHASE_LABELS[d.w], ptc=PHASE_TEXT[phase], v=d.signedVsTarget;
                      return (
                        <tr key={d.w} className={`border-t border-gray-800 ${i%2===0?"bg-gray-900":"bg-gray-900/50"}`}>
                          <td className={`${td} font-bold text-gray-300`}>W{d.w}</td>
                          <td className={`${td} text-xs ${ptc}`}>{phase.split(":")[0].replace("Phase ","P")}</td>
                          <td className={`${td} text-gray-400`}>{d.target}</td>
                          <td className={`${td} font-semibold ${d.signed>0?"text-white":"text-gray-600"}`}>{d.signed||"—"}</td>
                          <td className={`${td} font-semibold ${v>0?"text-emerald-400":v<0?"text-red-400":"text-gray-500"}`}>{d.signed>0?(v>0?`+${v}`:v):"—"}</td>
                          <td className={`${td} ${d.activated>0?"text-emerald-400":"text-gray-600"}`}>{d.activated||"—"}</td>
                          <td className={`${td} font-semibold text-white`}>{d.liveProps}</td>
                          <td className={`${td} ${d.backlog>24?"text-red-400":d.backlog>12?"text-yellow-400":"text-gray-400"}`}>{d.backlog}</td>
                          <td className={`${td} text-amber-400`}>${(d.liveProps*2500).toLocaleString()}</td>
                          <td className={`${td} ${slaColor(d.avgDaysToClose,21)}`}>{d.avgDaysToClose||"—"}</td>
                          <td className={`${td} ${slaColor(d.avgDaysToLive,21)}`}>{d.avgDaysToLive||"—"}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="bg-gray-900 border border-gray-800 rounded-lg p-4">
              <h2 className="font-semibold text-white mb-1">GMV Run Rate Trajectory</h2>
              <p className="text-xs text-gray-500 mb-4">Target: $500,000 · Live properties × $2,500 avg GMV</p>
              <div className="space-y-1.5">
                {derived.map(d=>{
                  const pct=Math.min(100,(d.liveProps*2500/500000)*100);
                  return (
                    <div key={d.w} className="flex items-center gap-3">
                      <div className="text-xs text-gray-500 w-6">W{d.w}</div>
                      <div className="flex-1 h-5 bg-gray-800 rounded overflow-hidden relative">
                        <div className={`h-full rounded ${pct>=100?"bg-emerald-500":"bg-amber-500/70"}`} style={{width:`${pct}%`}} />
                        <div className="absolute right-2 top-0 h-full flex items-center text-xs text-gray-300">${(d.liveProps*2500).toLocaleString()}</div>
                      </div>
                      <div className="text-xs text-gray-600 w-8">{pct.toFixed(0)}%</div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* === SALES VELOCITY === */}
        {activeTab===1 && (
          <div className="space-y-4">
            <div className="bg-gray-900 border border-gray-800 rounded-lg p-4">
              <h2 className="font-semibold text-white mb-1">Sales Velocity Engine</h2>
              <p className="text-xs text-gray-500">Close rate: 70% · Avg days to close SLA: &lt;21 days (hard limit 30) · Pipeline coverage: 3× weekly target</p>
            </div>
            <div className="bg-emerald-900/20 border border-emerald-700/40 rounded-lg p-4">
              <div className="text-xs font-bold text-emerald-400 uppercase tracking-wider mb-2">🏆 Sales Wins Today If:</div>
              <div className="grid grid-cols-3 gap-4 text-sm">
                <div><span className="text-emerald-400 font-bold">4</span> <span className="text-gray-300">qualified conversations/rep</span></div>
                <div><span className="text-emerald-400 font-bold">2</span> <span className="text-gray-300">deals advanced in stage</span></div>
                <div><span className="text-emerald-400 font-bold">1</span> <span className="text-gray-300">close per rep every 2–3 days</span></div>
              </div>
            </div>
            <div className="bg-gray-900 border border-gray-800 rounded-lg overflow-hidden">
              <div className="px-4 py-3 border-b border-gray-800 flex justify-between items-center">
                <h3 className="font-semibold text-white">Weekly Sales Actuals</h3>
                <span className="text-xs text-gray-500">All targets auto-calculated</span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-800/50">
                    <tr>
                      {["Week","Phase","Leads Gen","Leads Needed","Qualified","Qual Needed","Signed","Target","Δ Target","Days→Close","SLA","Pipeline Cov"].map(h=><th key={h} className={th}>{h}</th>)}
                    </tr>
                  </thead>
                  <tbody>
                    {derived.map((d,i)=>{
                      const phase=PHASE_LABELS[d.w], ptc=PHASE_TEXT[phase];
                      const daysOk=d.avgDaysToClose===0||d.avgDaysToClose<=21;
                      const v=d.signedVsTarget, cov=d.pipelineCoverage;
                      return (
                        <tr key={d.w} className={`border-t border-gray-800 ${i%2===0?"":"bg-gray-800/20"}`}>
                          <td className={`${td} font-bold text-gray-300`}>W{d.w}</td>
                          <td className={`${td} text-xs ${ptc}`}>{phase.split(":")[1]?.trim()}</td>
                          <td className={td}><input className={inp} type="number" placeholder="—" value={weekData[d.w].leadsGenerated} onChange={e=>update(d.w,"leadsGenerated",e.target.value)} /></td>
                          <td className={`${td} text-amber-400 font-semibold`}>{Math.ceil(d.target/CLOSE_RATE*1.4)}</td>
                          <td className={td}><input className={inp} type="number" placeholder="—" value={weekData[d.w].qualified} onChange={e=>update(d.w,"qualified",e.target.value)} /></td>
                          <td className={`${td} text-amber-400 font-semibold`}>{d.qualNeeded}</td>
                          <td className={td}><input className={inp} type="number" placeholder="—" value={weekData[d.w].signed} onChange={e=>update(d.w,"signed",e.target.value)} /></td>
                          <td className={`${td} text-gray-400 font-semibold`}>{d.target}</td>
                          <td className={`${td} font-bold ${v>0?"text-emerald-400":v<0?"text-red-400":"text-gray-500"}`}>{d.signed>0?(v>0?`+${v}`:v):"—"}</td>
                          <td className={td}><input className={inp} type="number" placeholder="days" value={weekData[d.w].avgDaysToClose} onChange={e=>update(d.w,"avgDaysToClose",e.target.value)} /></td>
                          <td className={td}>
                            {d.avgDaysToClose===0?"—":
                              <span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${daysOk?"bg-emerald-900/50 text-emerald-400":"bg-red-900/50 text-red-400"}`}>
                                {daysOk?"✓ On SLA":"⚠ Drift"}
                              </span>}
                          </td>
                          <td className={`${td} ${cov==="—"?"text-gray-500":parseFloat(cov)>=1?"text-emerald-400":"text-red-400"}`}>{cov==="—"?"—":`${cov}x`}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
            <div className="bg-gray-900 border border-gray-800 rounded-lg p-4">
              <h3 className="font-semibold text-white mb-3">Pipeline Coverage Formula</h3>
              <div className="bg-gray-800 rounded p-3 text-xs font-mono">
                <div className="text-gray-500">Pipeline Coverage = (Qualified Opps ÷ Weekly Target) × (21 ÷ Avg Days to Close)</div>
                <div className="text-emerald-400 mt-1">Target: ≥ 1.0x · Alert if &lt; 0.8x · At 12 signs/wk: need 36 qualified opps live</div>
              </div>
            </div>
          </div>
        )}

        {/* === ONBOARDING === */}
        {activeTab===2 && (
          <div className="space-y-4">
            <div className="bg-gray-900 border border-gray-800 rounded-lg p-4">
              <h2 className="font-semibold text-white mb-1">Onboarding Velocity — CS Team</h2>
              <p className="text-xs text-gray-500">Signed → Live SLA: 10–14 days target · Hard ceiling: 21 days · Backlog ceiling: 2× weekly sign rate</p>
            </div>
            <div className="bg-emerald-900/20 border border-emerald-700/40 rounded-lg p-4">
              <div className="text-xs font-bold text-emerald-400 uppercase tracking-wider mb-2">🏆 CS Wins Today If:</div>
              <div className="grid grid-cols-3 gap-4 text-sm">
                <div><span className="text-emerald-400 font-bold">3+</span> <span className="text-gray-300">properties activated</span></div>
                <div><span className="text-emerald-400 font-bold">0</span> <span className="text-gray-300">activations stalled &gt;14 days</span></div>
                <div><span className="text-emerald-400 font-bold">100%</span> <span className="text-gray-300">onboarding docs sent within 24h of signing</span></div>
              </div>
            </div>
            <div className="bg-gray-900 border border-gray-800 rounded-lg overflow-hidden">
              <div className="px-4 py-3 border-b border-gray-800">
                <h3 className="font-semibold text-white">Weekly Onboarding Actuals</h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-800/50">
                    <tr>
                      {["Week","Signed","Activated","Act Target","Δ","Days→Live","SLA","Ceiling","Cum Signed","Cum Activated","Backlog","Backlog Status","Live Total"].map(h=><th key={h} className={th}>{h}</th>)}
                    </tr>
                  </thead>
                  <tbody>
                    {derived.map((d,i)=>{
                      const actDelta=d.activated-d.target;
                      const daysOk=d.avgDaysToLive===0||d.avgDaysToLive<=14;
                      const daysAlert=d.avgDaysToLive>21;
                      const maxBacklog=d.target*2, backlogOk=d.backlog<=maxBacklog;
                      return (
                        <tr key={d.w} className={`border-t border-gray-800 ${i%2===0?"":"bg-gray-800/20"}`}>
                          <td className={`${td} font-bold text-gray-300`}>W{d.w}</td>
                          <td className={`${td} text-white`}>{d.signed||"—"}</td>
                          <td className={td}><input className={inp} type="number" placeholder="—" value={weekData[d.w].activated} onChange={e=>update(d.w,"activated",e.target.value)} /></td>
                          <td className={`${td} text-gray-400`}>{d.target}</td>
                          <td className={`${td} font-bold ${actDelta>0?"text-emerald-400":actDelta<0?"text-red-400":"text-gray-500"}`}>{d.activated>0?(actDelta>=0?`+${actDelta}`:actDelta):"—"}</td>
                          <td className={td}><input className={inp} type="number" placeholder="days" value={weekData[d.w].avgDaysToLive} onChange={e=>update(d.w,"avgDaysToLive",e.target.value)} /></td>
                          <td className={td}>{d.avgDaysToLive===0?"—":<span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${daysOk?"bg-emerald-900/50 text-emerald-400":"bg-yellow-900/50 text-yellow-400"}`}>{daysOk?"✓ Green":"⚡ Slow"}</span>}</td>
                          <td className={td}>{d.avgDaysToLive===0?"—":<span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${daysAlert?"bg-red-900/50 text-red-400":"bg-gray-800 text-gray-400"}`}>{daysAlert?"🔴 BREACH":"OK"}</span>}</td>
                          <td className={`${td} text-gray-400`}>{d.cumSigned}</td>
                          <td className={`${td} text-gray-400`}>{d.cumActivated}</td>
                          <td className={`${td} font-bold ${backlogOk?"text-yellow-400":"text-red-400"}`}>{d.backlog}</td>
                          <td className={td}><span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${backlogOk?"bg-gray-800 text-gray-400":"bg-red-900/50 text-red-400"}`}>{backlogOk?`≤${maxBacklog} OK`:"⚠ Bottleneck"}</span></td>
                          <td className={`${td} font-bold text-emerald-400`}>{d.liveProps}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-gray-900 border border-gray-800 rounded-lg p-4">
                <h3 className="font-semibold text-white mb-3">Backlog Rule</h3>
                <div className="bg-gray-800 rounded p-3 font-mono text-xs space-y-1">
                  <div className="text-gray-500">Max Safe Backlog = Weekly Sign Rate × 2</div>
                  <div className="text-amber-400">Example: 12 signs/wk → max backlog = 24</div>
                  <div className="text-red-400">&gt; 24 = CS bottleneck alert</div>
                </div>
              </div>
              <div className="bg-gray-900 border border-gray-800 rounded-lg p-4">
                <h3 className="font-semibold text-white mb-3">Activation SLA Tiers</h3>
                <div className="space-y-2 text-sm">
                  {[["10–14 days","✓ Green (Target)","text-emerald-400"],["15–21 days","⚡ Amber (Watch)","text-yellow-400"],[">21 days","🔴 Red (Escalate)","text-red-400"]].map(([days,label,color])=>(
                    <div key={days} className="flex justify-between items-center py-1 border-b border-gray-800">
                      <span className="text-gray-400">{days}</span>
                      <span className={`${color} font-semibold`}>{label}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* === MARKETING === */}
        {activeTab===3 && (
          <div className="space-y-4">
            <div className="bg-gray-900 border border-gray-800 rounded-lg p-4">
              <h2 className="font-semibold text-white mb-1">Marketing Lead Generation Engine</h2>
              <p className="text-xs text-gray-500">Corridor-focused: Kenya Safari · TZ Safari · Zanzibar · Lead quality = qualification rate</p>
            </div>
            <div className="bg-purple-900/20 border border-purple-700/40 rounded-lg p-4">
              <div className="text-xs font-bold text-purple-400 uppercase tracking-wider mb-2">🏆 Marketing Wins Today If:</div>
              <div className="grid grid-cols-3 gap-4 text-sm">
                <div><span className="text-purple-400 font-bold">5+</span> <span className="text-gray-300">qualified inbounds/week</span></div>
                <div><span className="text-purple-400 font-bold">1</span> <span className="text-gray-300">referral trigger executed</span></div>
                <div><span className="text-purple-400 font-bold">≥60%</span> <span className="text-gray-300">lead-to-qualified rate</span></div>
              </div>
            </div>
            <div className="bg-gray-900 border border-gray-800 rounded-lg overflow-hidden">
              <div className="px-4 py-3 border-b border-gray-800">
                <h3 className="font-semibold text-white">Weekly Lead Generation Actuals</h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-800/50">
                    <tr>
                      {["Week","Sign Target","Qual Needed","Leads Needed","Leads Generated","Qualified","Qual Rate","Lead Coverage"].map(h=><th key={h} className={th}>{h}</th>)}
                    </tr>
                  </thead>
                  <tbody>
                    {derived.map((d,i)=>{
                      const qualNeeded=Math.ceil(d.target/CLOSE_RATE);
                      const leadsNeeded=Math.ceil(qualNeeded/0.6);
                      const qualRate=d.leads>0?((d.qualified/d.leads)*100).toFixed(0):null;
                      const coverage=d.leads>0?(d.leads/leadsNeeded).toFixed(2):null;
                      return (
                        <tr key={d.w} className={`border-t border-gray-800 ${i%2===0?"":"bg-gray-800/20"}`}>
                          <td className={`${td} font-bold text-gray-300`}>W{d.w}</td>
                          <td className={`${td} text-gray-400`}>{d.target}</td>
                          <td className={`${td} text-amber-400 font-semibold`}>{qualNeeded}</td>
                          <td className={`${td} text-purple-400 font-semibold`}>{leadsNeeded}</td>
                          <td className={td}><input className={inp} type="number" placeholder="—" value={weekData[d.w].leadsGenerated} onChange={e=>update(d.w,"leadsGenerated",e.target.value)} /></td>
                          <td className={`${td} text-white`}>{d.qualified||"—"}</td>
                          <td className={`${td} ${qualRate===null?"text-gray-500":parseInt(qualRate)>=60?"text-emerald-400":"text-red-400"}`}>{qualRate?`${qualRate}%`:"—"}</td>
                          <td className={`${td} ${coverage===null?"text-gray-500":parseFloat(coverage)>=1?"text-emerald-400":"text-red-400"}`}>{coverage?`${coverage}x`:"—"}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-4">
              {[
                {name:"Kenya Safari Corridor",color:"blue",emoji:"🦁",tactics:["Lodge network outreach","Safari operator referrals","Digital tipping demos at camps","WhatsApp broadcast activation"]},
                {name:"Tanzania Safari Corridor",color:"amber",emoji:"🐘",tactics:["Serengeti/Ngorongoro lodge focus","Tour operator partnerships","Staff champion program","Cross-border Kenya referrals"]},
                {name:"Zanzibar Corridor",color:"emerald",emoji:"🌊",tactics:["Beach resort direct outreach","Boutique hotel associations","F&B manager champions","Tourism board partnerships"]},
              ].map((c,i)=>(
                <div key={i} className={`bg-gray-900 border border-${c.color}-700/40 rounded-lg p-4`}>
                  <div className={`text-sm font-bold text-${c.color}-400 mb-3`}>{c.emoji} {c.name}</div>
                  {c.tactics.map((t,ti)=>(
                    <div key={ti} className={`flex items-start gap-2 text-xs text-gray-400 mb-1`}>
                      <span className={`text-${c.color}-400`}>→</span>{t}
                    </div>
                  ))}
                </div>
              ))}
            </div>
            <div className="bg-gray-900 border border-gray-800 rounded-lg p-4">
              <h3 className="font-semibold text-white mb-2">Lead-to-Close Funnel Math</h3>
              <div className="bg-gray-800 rounded p-3 font-mono text-xs space-y-1">
                <div className="text-gray-500">Leads Needed/Wk = Sign Target ÷ 0.70 (close rate) ÷ 0.60 (qual rate)</div>
                <div className="text-white">Example (Wk 6, target 13): 13 ÷ 0.70 = 18.6 qualified → 18.6 ÷ 0.60 = 31 raw leads</div>
                <div className="text-emerald-400 mt-1">Lead quality goal: ≥60% qual rate · Lead volume goal: ≥1.2× coverage ratio</div>
              </div>
            </div>
          </div>
        )}

        {/* === GMV TRACKER === */}
        {activeTab===4 && (
          <div className="space-y-4">
            <div className="bg-gray-900 border border-gray-800 rounded-lg p-4">
              <h2 className="font-semibold text-white mb-1">GMV Tracker — Projected vs Actual</h2>
              <p className="text-xs text-gray-500">Projected GMV uses Property GMV Formula as proxy · Actual tracked at 30-day cohort · Tolerance band: ±20%</p>
            </div>
            <div className="bg-gray-900 border border-gray-800 rounded-lg overflow-hidden">
              <div className="px-4 py-3 border-b border-gray-800">
                <h3 className="font-semibold text-white">Weekly GMV Momentum</h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-800/50">
                    <tr>
                      {["Week","New Activated","Live Props","New Proj GMV","Cum Proj GMV","Actual GMV (30d)","Variance %","Status","Distance to $500K"].map(h=><th key={h} className={th}>{h}</th>)}
                    </tr>
                  </thead>
                  <tbody>
                    {derived.map((d,i)=>{
                      const prev=i>0?derived[i-1]:null;
                      const prevLive=prev?prev.liveProps:PROPERTIES_START;
                      const newGMV=(d.liveProps-prevLive)*AVG_GMV;
                      const cumGMV=d.liveProps*AVG_GMV;
                      const variance=d.actGMV>0?((d.actGMV-cumGMV)/cumGMV*100).toFixed(1):null;
                      const vNum=variance?parseFloat(variance):null;
                      const dist=Math.max(0,500000-cumGMV);
                      return (
                        <tr key={d.w} className={`border-t border-gray-800 ${i%2===0?"":"bg-gray-800/20"}`}>
                          <td className={`${td} font-bold text-gray-300`}>W{d.w}</td>
                          <td className={`${td} text-emerald-400`}>{d.activated||"—"}</td>
                          <td className={`${td} font-semibold text-white`}>{d.liveProps}</td>
                          <td className={`${td} text-amber-400`}>{newGMV>0?`+$${newGMV.toLocaleString()}`:"—"}</td>
                          <td className={`${td} font-bold text-amber-400`}>${cumGMV.toLocaleString()}</td>
                          <td className={td}><input className={inp} type="number" placeholder="$" value={weekData[d.w].actualGMV} onChange={e=>update(d.w,"actualGMV",e.target.value)} /></td>
                          <td className={`${td} font-bold ${varColor(variance)}`}>{variance?(vNum>0?`+${variance}%`:`${variance}%`):"—"}</td>
                          <td className={td}>{vNum===null?"—":<span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${vNum>20?"bg-emerald-900/50 text-emerald-400":vNum<-20?"bg-red-900/50 text-red-400":"bg-yellow-900/50 text-yellow-400"}`}>{vNum>20?"🚀 Above":vNum<-20?"⚠ Below":"✓ In Band"}</span>}</td>
                          <td className={`${td} ${dist===0?"text-emerald-400":"text-gray-400"}`}>{dist===0?"✓ ACHIEVED":`$${dist.toLocaleString()}`}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-gray-900 border border-gray-800 rounded-lg p-4">
                <h3 className="font-semibold text-white mb-3">Property GMV Formula (PPGMV)</h3>
                <div className="bg-gray-800 rounded p-3 font-mono text-xs space-y-2">
                  <div className="text-gray-500">PPGMV = Baseline × Tier Multiplier × Corridor Factor</div>
                  <div className="text-amber-400 mt-1">Baseline: $2,500/month</div>
                  <div className="text-gray-400">Luxury Lodge ×1.4 · Mid-range ×1.0 · Budget ×0.7</div>
                  <div className="text-gray-400 mt-1">Kenya Safari ×1.2 · TZ Safari ×1.1 · Zanzibar ×1.0</div>
                </div>
              </div>
              <div className="bg-gray-900 border border-gray-800 rounded-lg p-4">
                <h3 className="font-semibold text-white mb-3">Variance Interpretation</h3>
                <div className="space-y-2 text-sm">
                  {[
                    [">+20%","Model conservative · Use in fundraising narrative","emerald"],
                    ["±20%","Acceptable band · Monitor trend · No action needed","yellow"],
                    ["<-25%","Model inflated · Investigate · Revise PPGMV formula","red"],
                  ].map(([range,desc,color])=>(
                    <div key={range} className={`flex items-start gap-3 p-2 rounded bg-${color}-900/20 border border-${color}-800/40`}>
                      <span className={`text-${color}-400 font-bold whitespace-nowrap`}>{range}</span>
                      <span className="text-gray-300 text-xs">{desc}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* === FORMULAS === */}
        {activeTab===5 && (
          <div className="space-y-4">
            <div className="bg-gray-900 border border-gray-800 rounded-lg p-4">
              <h2 className="font-semibold text-white mb-1">Formulas, SLAs & Sacred Variables</h2>
              <p className="text-xs text-gray-500">Monday reference sheet · No narrative before numbers</p>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-gray-900 border border-red-700/40 rounded-lg p-4">
                <h3 className="font-semibold text-red-400 mb-3">🔴 Sacred Variables — If These Drift, The Plan Breaks</h3>
                <div className="space-y-2">
                  {[["Close Rate","≥70%","If 60%: need 40% more leads/week"],["Avg Days to Close","≤21 days","If 30 days: need 43% more pipeline"],["Activation Days","≤14 days","If 21 days: backlog compounds weekly"]].map(([n,v,note])=>(
                    <div key={n} className="bg-gray-800 rounded p-3">
                      <div className="text-xs font-semibold text-gray-300">{n}</div>
                      <div className="text-xs font-mono text-red-400 mt-0.5">{v}</div>
                      <div className="text-xs text-gray-500 mt-0.5">{note}</div>
                    </div>
                  ))}
                </div>
              </div>
              <div className="bg-gray-900 border border-amber-700/40 rounded-lg p-4">
                <h3 className="font-semibold text-amber-400 mb-3">📐 Core Formulas</h3>
                <div className="space-y-2">
                  {[
                    ["Leads Needed/Wk","Sign Target ÷ 0.70 ÷ 0.60","At 12 signs: 29 leads needed"],
                    ["Pipeline Coverage","(Qual ÷ Weekly Target) × (21 ÷ Avg Days)","Target ≥ 1.0x"],
                    ["Max Backlog","Weekly Sign Rate × 2","At 12/wk → max 24 in backlog"],
                    ["GMV Run Rate","Live Properties × $2,500","200 props = $500K/mo"],
                    ["GMV Variance %","(Actual – Projected) ÷ Projected","Band: ±20%"],
                  ].map(([n,f,note])=>(
                    <div key={n} className="bg-gray-800 rounded p-3">
                      <div className="text-xs font-semibold text-gray-300">{n}</div>
                      <div className="text-xs font-mono text-amber-400 mt-0.5">{f}</div>
                      <div className="text-xs text-gray-500 mt-0.5">{note}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
            <div className="bg-gray-900 border border-gray-800 rounded-lg p-4">
              <h3 className="font-semibold text-white mb-3">Monday Executive Dashboard — Section Order</h3>
              <div className="grid grid-cols-4 gap-3">
                {[
                  {s:"Section 1",title:"Sales Velocity",color:"blue",metrics:["Leads generated","Qualified","Signed","Avg days to close","Pipeline coverage"]},
                  {s:"Section 2",title:"Onboarding Velocity",color:"amber",metrics:["Signed this week","Activated","Avg days to live","Backlog count","SLA % in band"]},
                  {s:"Section 3",title:"GMV Momentum",color:"emerald",metrics:["New proj GMV added","Cum proj GMV","Actual GMV (trailing 30d)","Variance %","Distance to $500K"]},
                  {s:"Section 4",title:"Run Rate Trajectory",color:"purple",metrics:["Live properties","Current run rate","Weekly delta","Weeks to target","Trend direction"]},
                ].map((s,i)=>(
                  <div key={i} className={`border border-${s.color}-700/40 rounded-lg p-3`}>
                    <div className={`text-xs text-${s.color}-400 font-bold mb-1`}>{s.s}</div>
                    <div className="text-sm font-semibold text-white mb-2">{s.title}</div>
                    {s.metrics.map((m,mi)=>(
                      <div key={mi} className={`text-xs text-gray-400 flex items-start gap-1 mb-0.5`}>
                        <span className={`text-${s.color}-500`}>·</span>{m}
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            </div>
            <div className="bg-gray-900 border border-gray-800 rounded-lg overflow-hidden">
              <div className="px-4 py-3 border-b border-gray-800"><h3 className="font-semibold text-white">Sensitivity Analysis</h3></div>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-800/50">
                    <tr>{["Scenario","Variable","Current","Drift","Impact","Mitigation"].map(h=><th key={h} className={th}>{h}</th>)}</tr>
                  </thead>
                  <tbody>
                    {[
                      ["A","Close Rate","70%","60%","Need +40% more leads/week","Tighten qualification criteria"],
                      ["B","Days to Close","21 days","30 days","Need 43% more active pipeline","Enforce stage-gate discipline"],
                      ["C","Activation Days","14 days","21 days","Backlog exceeds safe level by Wk 6","Add CS capacity or simplify onboarding"],
                      ["D","All three drift","—","Moderate","Plan fails Wk 8–9","Weekly review catches before compounding"],
                    ].map(([sc,...cols],i)=>(
                      <tr key={i} className={`border-t border-gray-800 ${i%2===0?"":"bg-gray-800/20"}`}>
                        <td className={`${td} font-bold text-red-400`}>{sc}</td>
                        {cols.map((c,ci)=>(
                          <td key={ci} className={`${td} ${ci===1?"text-emerald-400":ci===2?"text-red-400":ci===3?"text-yellow-400":"text-gray-400 text-xs"}`}>{c}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
    </>
  );
}

