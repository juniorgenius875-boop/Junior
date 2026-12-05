"use client";


import { MuiAction, MuiInput, MuiSurface } from '@/components/MuiUI';
import ClassField from '@/components/ClassField';
import { classLabel,normalizeClass } from '@/lib/classes';
import { formatTimestampDate } from "@/lib/uiDate";

import { useEffect, useState } from "react";
import RequireAuth from "@/components/RequireAuth";
import AppShell from "@/components/AppShell";
import StatCard from "@/components/StatCard";
import Icon from "@/components/Icons";
import { useAuth } from "@/components/AuthProvider";
import AcademicReport from "@/components/AcademicReport";
import { profileApi, progressApi, reportApi, testsApi } from "@/lib/api";

const empty={name:"",grade:"",school:"",favorite_subject:"",dream_job:"",hobbies:""};

function Profile(){
 const{profile:authProfile,refresh}=useAuth();
 const[form,setForm]=useState(empty),[stats,setStats]=useState({}),[latest,setLatest]=useState(null),[tests,setTests]=useState([]),[editing,setEditing]=useState(false),[busy,setBusy]=useState(false),[message,setMessage]=useState("");
 useEffect(()=>{Promise.all([profileApi.get(),profileApi.stats(),progressApi.latest(),testsApi.list(8)]).then(([p,s,l,t])=>{setForm({...empty,...p,grade:normalizeClass(p?.grade)||p?.grade||''});setStats(s||{});setLatest(l);setTests(t||[]);}).catch(e=>setMessage(e.message||'Unable to load profile'));},[]);
 async function save(){if(!normalizeClass(form.grade)){setMessage('Select a class from 1 to 10');return;}setBusy(true);setMessage("");try{const p=await profileApi.update(form);setForm({...empty,...p});await refresh();setEditing(false);setMessage("Profile saved.");}catch(e){setMessage(e.message||"Could not save profile");}finally{setBusy(false);}}
 const [reportOpen,setReportOpen]=useState(false);
 const initial=String(form.name||authProfile?.email||"S").trim().charAt(0).toUpperCase();
 return <AppShell title="Profile & Report" subtitle={authProfile?.email||"Student account"} actions={<MuiAction className="secondary-btn compact" onClick={()=>setReportOpen(v=>!v)}><Icon name="clipboard" size={16}/> {reportOpen?"Close report":"View report"}</MuiAction>}>
  {reportOpen&&<AcademicReport mine/>}
  <MuiSurface component="section" className="profile-hero-card">
    <div className="profile-avatar-xl">{initial}</div>
    <div className="profile-hero-copy"><span className="section-kicker">Student profile</span><h2>{form.name||"Student"}</h2><p>{form.school||"School not added"} · {classLabel(form.grade)}</p><div className="profile-badge-row"><span><Icon name="target" size={14}/>{form.favorite_subject||"Add favorite subject"}</span><span><Icon name="spark" size={14}/>{form.dream_job||"Add a dream goal"}</span></div></div>
    <MuiAction className="secondary-btn profile-edit-btn" onClick={()=>setEditing(v=>!v)}>{editing?"Cancel edit":"Edit profile"}</MuiAction>
  </MuiSurface>

  <section className="stats-grid four compact-stats modern-stats-grid">
    <StatCard label="Verified tests (current class)" value={stats.totalTests||0} icon="clipboard"/>
    <StatCard label="Average score" value={stats.averageScore==null?"—":`${stats.averageScore}%`} tone="blue" icon="chart"/>
    <StatCard label="Best score" value={stats.bestScore==null?"—":`${stats.bestScore}%`} tone="success" icon="trophy"/>
    <StatCard label="Junior level" value={stats.level||1} tone="purple" icon="spark"/>
  </section>

  <div className="dashboard-grid profile-study-grid dashboard-grid-modern">
    <MuiSurface component="section" className="panel-card modern-panel">
      <div className="section-heading section-heading-modern"><div><span className="section-kicker">About you</span><h2>Student information</h2></div></div>
      {editing?<div className="form-grid two profile-form-grid">{[["Name","name"],["Class","grade"],["School","school"],["Favorite subject","favorite_subject"],["Dream job","dream_job"],["Hobbies","hobbies"]].map(([label,key])=><label key={key}>{label}{key==='grade'?<ClassField value={form.grade} onChange={grade=>setForm(v=>({...v,grade}))}/>:<MuiInput value={form[key]} onChange={e=>setForm({...form,[key]:e.target.value})}/>}</label>)}<div className="profile-form-action">{normalizeClass(authProfile?.grade)!==normalizeClass(form.grade)&&<p className='muted'>Changing class changes the displayed curriculum. Previous records are retained.</p>}<MuiAction className="primary-btn" onClick={save} disabled={busy}>{busy?"Saving…":"Save profile"}</MuiAction></div></div>:<div className="profile-info-study profile-info-modern">{[["Name",form.name,"user"],["Class",classLabel(form.grade),"school"],["School",form.school,"school"],["Favorite subject",form.favorite_subject,"book"],["Dream job",form.dream_job,"target"],["Hobbies",form.hobbies,"spark"]].map(([l,v,icon])=><div key={l}><span className="profile-info-icon"><Icon name={icon} size={16}/></span><span>{l}</span><strong>{v||"—"}</strong></div>)}</div>}
      {message&&<div className={message.includes("saved")?"success-note":"error-box"}>{message}</div>}
    </MuiSurface>
    <MuiSurface component="section" className="panel-card modern-panel">
      <div className="section-heading section-heading-modern"><div><span className="section-kicker">Experimental history</span><h2>Last saved experimental / legacy model output</h2></div></div>
      <p className="muted">Historical estimates are not validated for your class and should not be used for academic decisions.</p>{latest?<div className="performance-snapshot-grid"><div><span>Model mark estimate</span><strong>{latest.total_predicted_marks??"—"}</strong></div><div><span>Model label (unvalidated)</span><strong>{latest.risk_level||"—"}</strong></div><div><span>Attendance</span><strong>{latest.attendance!=null?`${latest.attendance}%`:"—"}</strong></div><div><span>Daily study</span><strong>{latest.study_hours!=null?`${latest.study_hours} h`:"—"}</strong></div></div>:<div className="empty-state compact-empty"><strong>No saved AI analysis yet</strong><p>Open Performance AI for recorded learning evidence.</p></div>}
    </MuiSurface>
  </div>

  <MuiSurface component="section" className="panel-card profile-tests-study modern-panel"><div className="section-heading section-heading-modern"><div><span className="section-kicker">History</span><h2>Recent adaptive tests</h2></div></div>{tests.length?<div className="test-details-table modern-table"><div className="test-details-row header"><span>Date</span><span>Assessment</span><span>Difficulty</span><span>Score</span><span>Percentage</span></div>{tests.map(t=>{const p=t.total_marks?Math.round(t.score/t.total_marks*100):0;return <div className="test-details-row" key={t.id}><span data-label="Date">{formatTimestampDate(t.createdAt)}</span><span data-label="Assessment">{t.test_type}</span><span data-label="Difficulty">{t.difficulty}</span><strong data-label="Score">{t.score}/{t.total_marks}</strong><strong data-label="Percentage" className="score-cell">{p}%</strong></div>;})}</div>:<div className="empty-state compact-empty"><strong>No adaptive tests yet</strong></div>}</MuiSurface>
 </AppShell>;
}
export default function Page(){return <RequireAuth><Profile/></RequireAuth>;}
