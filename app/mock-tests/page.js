"use client";


import { MuiAction, MuiSurface } from '@/components/MuiUI';
import { formatCivilDate } from "@/lib/uiDate";

import { useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import RequireAuth from "@/components/RequireAuth";
import AppShell from "@/components/AppShell";
import { CardSkeleton } from "@/components/LoadingUI";
import { useAuth } from "@/components/AuthProvider";
import { DEFAULT_SETTINGS, mockTestMetrics } from "@/lib/performance";
import { deleteMockTest, watchMockTests, watchSettings } from "@/lib/firestore";
import { pct } from "@/lib/format";

const MockTestForm = dynamic(() => import("@/components/MockTestForm"), { loading: () => <CardSkeleton /> });

function MockTestsContent() {
  const { user } = useAuth();
  const [tests, setTests] = useState(null);
  const [error,setError]=useState(''),[retry,setRetry]=useState(0),[deleting,setDeleting]=useState(null);
  const [settingsRemote, setSettingsRemote] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const settings = useMemo(() => ({ ...DEFAULT_SETTINGS, ...(settingsRemote || {}) }), [settingsRemote]);

  useEffect(() => {
    if (!user?.uid) return;
    const stop1 = watchMockTests(user.uid,data=>{setTests(data);setError('');},e=>setError(e.message));
    const stop2 = watchSettings(setSettingsRemote);
    return () => { stop1(); stop2(); };
  }, [user?.uid,retry]);

  const scored = (tests||[]).map((test) => ({ test, metrics: mockTestMetrics(test, settings) }));
  const avg = scored.filter((x) => x.metrics.scorePercent !== null);
  const avgScore = avg.length ? avg.reduce((s, x) => s + x.metrics.scorePercent, 0) / avg.length : null;

  return (
    <AppShell title="Mock tests" actions={<MuiAction className="primary-btn compact desktop-action" onClick={() => setShowForm((v) => !v)}>{showForm ? "Close" : "Add test"}</MuiAction>}>
      {error&&<div className="error-box" role="alert">{error} <MuiAction className="secondary-btn" onClick={()=>setRetry(v=>v+1)}>Retry</MuiAction></div>}
      <section className="stats-grid three compact-stats">
        <MuiSurface className="stat-card blue"><span className="stat-label">Papers logged</span><strong className="stat-value">{tests?.length??"—"}</strong></MuiSurface>
        <MuiSurface className="stat-card success"><span className="stat-label">Average score</span><strong className="stat-value">{avgScore===null?"—":pct(avgScore)}</strong></MuiSurface>
        <MuiSurface className="stat-card purple"><span className="stat-label">Best score</span><strong className="stat-value">{avg.length ? pct(Math.max(...avg.map((x) => x.metrics.scorePercent))) : "—"}</strong></MuiSurface>
      </section>

      <MuiAction className="primary-btn mobile-add" onClick={() => setShowForm((v) => !v)}>{showForm ? "Close" : "Add test"}</MuiAction>

      {showForm && <MuiSurface component="section" className="panel-card form-panel"><MockTestForm uid={user.uid} settings={settings} onDone={() => setShowForm(false)} /></MuiSurface>}

      <MuiSurface component="section" className="panel-card">
        <div className="section-heading"><h2>Test history</h2></div>
        {!tests&&!error?<p>Loading tests…</p>:scored.length ? <div className="mock-list">{scored.map(({ test, metrics }) => (
          <MuiSurface component="article" className="mock-card" key={test.id}>
            <div className="mock-card-main">
              <div>
                <small>{test.grade?`Class ${test.grade} · `:'Class not recorded · '}{formatCivilDate(test.date)} • {(test.subjects || []).length ? test.subjects.join(", ") : test.subject}</small>
                <strong>{test.paperSource || "Mock test"}</strong>
                <span>{test.chapter || (test.chapters || []).join(", ") || "Full syllabus"}</span>
                <span>{test.marksObtained}/{test.totalMarks} marks{test.timeTaken ? ` • ${test.timeTaken} min` : ""}</span>
              </div>
              <div className="mock-score"><strong>{pct(metrics.scorePercent, 1)}</strong><small>{metrics.gap >= 0 ? "+" : ""}{metrics.gap?.toFixed(1)} pp</small></div>
            </div>
            <div className="mock-losses">
              <span>Lost <strong>{metrics.totalMarksLost}</strong></span>
              <span>Potential <strong>{pct(metrics.executionPotential, 1)}</strong></span>
              {test.mainLearning && <span className="grow"><strong>{test.mainLearning}</strong></span>}
              <MuiAction className="danger-text" disabled={deleting!==null} onClick={async()=>{if(!window.confirm("Delete this recorded mock test?"))return;setDeleting(test.id);setError("");try{await deleteMockTest(user.uid,test.id);}catch(e){setError(e.message);}finally{setDeleting(null);}}}>{deleting===test.id?"Deleting…":"Delete"}</MuiAction>
            </div>
          </MuiSurface>
        ))}</div> : tests&&<div className="empty-state compact-empty"><strong>No mock tests yet</strong></div>}
      </MuiSurface>
    </AppShell>
  );
}

function Scoped(){const {user}=useAuth();return <MockTestsContent key={user.uid}/>;}
export default function MockTestsPage() { return <RequireAuth><Scoped /></RequireAuth>; }
