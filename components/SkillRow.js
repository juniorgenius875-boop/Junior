"use client";


import { MuiAction, MuiInput, MuiStatus, MuiSurface, MuiTextarea } from '@/components/MuiUI';
import { useEffect, useMemo, useRef, useState } from "react";
import { saveSkillProgress } from "@/lib/firestore";
import { skillMetrics } from "@/lib/performance";
import { pp, statusTone } from "@/lib/format";

export default function SkillRow({ uid, skill, saved, settings }) {
  const [form, setForm] = useState({ test1: "", test2: "", test3: "", notes: "", ...(saved || {}) });
  const [dirty,setDirty]=useState(false);
  const dirtyFields=useRef(new Set()),flight=useRef(false);
  const [error,setError]=useState('');
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState(false);

  useEffect(() => {if(!dirty&&!saving)setForm({ test1: '',test2:'',test3:'',notes:'',...(saved||{}) });},[saved]);
  const metrics = useMemo(() => skillMetrics(form, {...settings,masteredThreshold:skill.target??settings.masteredThreshold,goodThreshold:Math.min(skill.target??settings.masteredThreshold,settings.goodThreshold)}), [form, settings,skill.target]);

  function change(key, value) {
    dirtyFields.current.add(key);setDirty(true);setError('');
    setSavedMsg(false);
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function save() {
    if(flight.current||!dirty)return;flight.current=true;setSaving(true);
    try {
      const values = Object.fromEntries([...dirtyFields.current].map(k=>[k,form[k]]));
      ["test1", "test2", "test3"].forEach((key) => {
        if(!Object.hasOwn(values,key))return;
        const raw=values[key];values[key]=raw===''||raw==null?null:Number(raw);
        if(values[key]!==null&&(!Number.isFinite(values[key])||values[key]<0||values[key]>100))throw new Error('Scores must be between 0 and 100');
      });
      const persisted=await saveSkillProgress(uid, skill, values);
      setForm({test1:'',test2:'',test3:'',notes:'',...persisted});
      setSavedMsg(true);setDirty(false);dirtyFields.current.clear();
    } catch(e){setError(e.message||'Could not save skill');} finally {
      flight.current=false;setSaving(false);
    }
  }

  return (
    <MuiSurface className="skill-row-card">
      <div className="skill-row-head">
        <div><small>{skill.subject}</small><strong>{skill.name}</strong></div>
        <div className="skill-result"><MuiStatus className={`pill ${statusTone(metrics.status)}`}>{metrics.status}</MuiStatus><strong>{metrics.latest === null ? "—" : `${Math.round(metrics.latest)}%`}</strong></div>
      </div>
      <div className="score-inputs">
        {[1,2,3].map((n) => <label key={n}>Test {n}<MuiInput type="number" min="0" max="100" step="any" disabled={saving} inputMode="decimal" value={form[`test${n}`] ?? ""} onChange={(e) => change(`test${n}`, e.target.value)} placeholder="%" /></label>)}
      </div>
      <MuiTextarea disabled={saving} maxLength={2000} aria-label="Skill notes" rows="2" value={form.notes || ""} onChange={(e) => change("notes", e.target.value)} placeholder="Notes / improvement action" />
      <div className="skill-row-footer"><small>{metrics.trend === null ? `Target ${skill.target}%` : `Target ${skill.target}% · Trend ${pp(metrics.trend)}`}</small><div>{error&&<span className='save-error'>{error}</span>}{savedMsg && <span className="save-ok">Saved</span>} <MuiAction onClick={save} disabled={saving||!dirty} className="secondary-btn compact">{saving ? "Saving…" : "Save"}</MuiAction></div></div>
    </MuiSurface>
  );
}
