"use client";
import CurriculumLabel from "@/components/CurriculumLabel";


import { MuiAction, MuiInput, MuiStatus, MuiSurface } from '@/components/MuiUI';
import DateTimeField from "@/components/DateTimeField";

import { useEffect, useMemo, useRef, useState } from "react";
import { chapterMetrics } from "@/lib/performance";
import { saveChapterProgress } from "@/lib/firestore";
import { learningStatus, stageLabels } from "@/lib/learningDashboard";
import { pp, statusTone } from "@/lib/format";

const emptyRow = {
  firstCutPlanned: "",
  firstCutActual: "",
  firstCutStartTime: "",
  firstCutEndTime: "",
  test1: "",
  rev2Planned: "",
  rev2Actual: "",
  rev2StartTime: "",
  rev2EndTime: "",
  test2: "",
  rev3Planned: "",
  rev3Actual: "",
  rev3StartTime: "",
  rev3EndTime: "",
  test3: "",
  mainWeakness: "",
  actionRequired: "",
};

function cleanValues(values) {
  const next = { ...values };
  ["test1", "test2", "test3"].forEach((key) => {
    if (next[key] === "" || next[key] == null) next[key] = null;
    else next[key] = Math.max(0, Math.min(100, Number(next[key])));
  });
  return next;
}

function CutBlock({ title, planned, actual, startTime, endTime, test, onChange }) {
  return (
    <div className="revision-block">
      <div className="revision-title"><strong>{title}</strong></div>
      <div className="cut-date-grid">
        <label>Planned<DateTimeField type="date" value={planned.value || ""} onChange={(e) => onChange(planned.key, e.target.value)} /></label>
        <label>Actual<DateTimeField type="date" value={actual.value || ""} onChange={(e) => onChange(actual.key, e.target.value)} /></label>
      </div>
      <div className="cut-time-grid">
        <label>From<DateTimeField type="time" value={startTime.value || ""} onChange={(e) => onChange(startTime.key, e.target.value)} /></label>
        <label>To<DateTimeField type="time" value={endTime.value || ""} onChange={(e) => onChange(endTime.key, e.target.value)} /></label>
      </div>
      <label>{`${title} test %`}<MuiInput inputMode="decimal" type="number" min="0" max="100" value={test.value ?? ""} onChange={(e) => onChange(test.key, e.target.value)} /></label>
    </div>
  );
}

export default function ChapterCard({ uid, chapter, subjectSlug, saved, settings, mode = "legacy", focused = false }) {
  const [open, setOpen] = useState(focused);
  const [stage,setStage]=useState(0);
  const cardRef=useRef(null);
  const labels=stageLabels(mode);
  useEffect(()=>{if(focused){setOpen(true);cardRef.current?.scrollIntoView({block:"nearest"});}},[focused]);
  const [form, setForm] = useState({ ...emptyRow, ...(saved || {}) });
  const [dirty,setDirty]=useState(false);
  const changedFields=useRef(new Set());
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    if(!dirty&&!saving)setForm({ ...emptyRow, ...(saved || {}) });
  }, [saved]);

  const metrics = useMemo(() => chapterMetrics(form, settings), [form, settings]);
  const displayStatus=mode==="primary"&&metrics.latest===null&&form.firstCutActual?"Learned":learningStatus(metrics.readiness,mode);

  function set(key, value) {
    if(saving)return;
    changedFields.current.add(key);
    setDirty(true);
    setForm((prev) => ({ ...prev, [key]: value }));
    setMessage("");
  }

  async function save() {
    if(saving||!changedFields.current.size)return;
    setSaving(true);
    setMessage("");
    try {
      const cleaned=cleanValues(form);
      const values=Object.fromEntries(Array.from(changedFields.current).map(k=>[k,cleaned[k]]));
      const persisted=await saveChapterProgress(uid, chapter, subjectSlug, values);
      setForm({...emptyRow,...persisted});
      changedFields.current.clear();
      setDirty(false);
      setMessage("Saved");
    } catch (error) {
      console.error(error);
      setMessage(error?.message||"Could not save");
    } finally {
      setSaving(false);
    }
  }

  return (
    <MuiSurface component="article" ref={cardRef} id={`chapter-${chapter.id}`} className={`chapter-card ${open ? "open" : ""}`}>
      <MuiAction type="button" aria-expanded={open} className="chapter-summary" onClick={() => setOpen((value) => !value)}>
        <div className="chapter-copy">
          <small><CurriculumLabel value={chapter.section || chapter.group} fallback="Chapter"/></small>
          <strong>{chapter.title}</strong>
          <div className="chapter-meta">
            <MuiStatus className={`pill ${displayStatus==="Learned"?"success":statusTone(metrics.readiness)}`}>{displayStatus}</MuiStatus>
            {metrics.maxDelay > 0 && <span className="delay-chip">+{metrics.maxDelay}d</span>}
          </div>
        </div>
        <div className="chapter-score-wrap">
          <strong>{metrics.latest === null ? "—" : `${Math.round(metrics.latest)}%`}</strong>
          <small>{metrics.trend === null ? `Target ${chapter.target}%` : pp(metrics.trend)}</small>
          <span className="chapter-details-label">{open ? "Close" : "Details"}</span>
        </div>
      </MuiAction>

      {open && (
        <div className="chapter-body">
          {mode==="primary"&&<div className="learning-stage-tabs" aria-label="Learning stages">{labels.map((label,i)=><MuiAction type="button" key={label} className="filter-chip" aria-pressed={stage===i} onClick={()=>setStage(i)}>{label}</MuiAction>)}</div>}
          <fieldset className="learning-stage-fields" disabled={saving}><div className={`revision-grid ${mode==="primary"?"learning-single-stage":""}`}>
            <div hidden={mode==="primary"&&stage!==0}><CutBlock
              title={labels[0]}
              planned={{ key: "firstCutPlanned", value: form.firstCutPlanned }}
              actual={{ key: "firstCutActual", value: form.firstCutActual }}
              startTime={{ key: "firstCutStartTime", value: form.firstCutStartTime }}
              endTime={{ key: "firstCutEndTime", value: form.firstCutEndTime }}
              test={{ key: "test1", value: form.test1 }}
              onChange={set}
            /></div>
            <div hidden={mode==="primary"&&stage!==1}><CutBlock
              title={labels[1]}
              planned={{ key: "rev2Planned", value: form.rev2Planned }}
              actual={{ key: "rev2Actual", value: form.rev2Actual }}
              startTime={{ key: "rev2StartTime", value: form.rev2StartTime }}
              endTime={{ key: "rev2EndTime", value: form.rev2EndTime }}
              test={{ key: "test2", value: form.test2 }}
              onChange={set}
            /></div>
            <div hidden={mode==="primary"&&stage!==2}><CutBlock
              title={labels[2]}
              planned={{ key: "rev3Planned", value: form.rev3Planned }}
              actual={{ key: "rev3Actual", value: form.rev3Actual }}
              startTime={{ key: "rev3StartTime", value: form.rev3StartTime }}
              endTime={{ key: "rev3EndTime", value: form.rev3EndTime }}
              test={{ key: "test3", value: form.test3 }}
              onChange={set}
            /></div>
          </div></fieldset>

          <div className="chapter-save-bar">
            <div><strong>{displayStatus}</strong><small>Latest {metrics.latest === null ? "—" : `${Math.round(metrics.latest)}%`}</small></div>
            <div className="save-actions">
              {dirty&&!message&&<span className="muted">Unsaved changes</span>}{message && <span role="status" className={message === "Saved" ? "save-ok" : "save-error"}>{message}</span>}
              <MuiAction className="primary-btn compact" onClick={save} disabled={saving}>{saving ? "Saving…" : "Save"}</MuiAction>
            </div>
          </div>
        </div>
      )}
    </MuiSurface>
  );
}
