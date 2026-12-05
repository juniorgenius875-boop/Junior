"use client";


import { MuiAction } from '@/components/MuiUI';
import { useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import RequireAuth from "@/components/RequireAuth";
import AppShell from "@/components/AppShell";
import { CardSkeleton } from "@/components/LoadingUI";
import { useAuth } from "@/components/AuthProvider";
import { useClassCatalog,useCurriculum } from '@/components/CurriculumProvider';
import { DEFAULT_SETTINGS } from "@/lib/performance";
import { watchSettings, watchSkillProgress } from "@/lib/firestore";

const SkillRow = dynamic(() => import("@/components/SkillRow"), { loading: () => <CardSkeleton /> });

function SkillsContent() {
  const { user,profile } = useAuth();
  const {skills:SKILLS}=useClassCatalog(profile?.grade);
  const {rows:catalogRows,error:catalogError,reload}=useCurriculum();
  const [progress, setProgress] = useState(null);
  const [loadError,setLoadError]=useState(''),[retry,setRetry]=useState(0);
  const [remoteSettings, setRemoteSettings] = useState(null);
  const [subject, setSubject] = useState("All");
  const settings = useMemo(() => ({ ...DEFAULT_SETTINGS, ...(remoteSettings || {}) }), [remoteSettings]);

  useEffect(() => {
    if (!user?.uid) return;
    const stop1 = watchSkillProgress(user.uid, data=>{setProgress(data);setLoadError('');},e=>setLoadError(e.message));
    const stop2 = watchSettings(setRemoteSettings);
    return () => { stop1(); stop2(); };
  }, [user?.uid,retry]);

  const subjects = ["All", ...new Set(SKILLS.map((skill) => skill.subject))];

  useEffect(()=>{if(subject!=="All"&&!SKILLS.some(s=>s.subject===subject))setSubject("All");},[SKILLS,subject]);
  return (
    <AppShell title="Skill tracker">
      {(catalogError||loadError)&&<div className="error-box" role="alert">{catalogError||loadError} <MuiAction className="secondary-btn" onClick={()=>{reload();setRetry(v=>v+1);}}>Retry</MuiAction></div>}
      {(!catalogRows||!progress)&&!catalogError&&!loadError&&<p>Loading skills and progress…</p>}
      {catalogRows&&progress&&!SKILLS.length&&<p className="empty-state">No active skills for this class.</p>}
      <div className="filter-chips standalone horizontal-scroll-chips">{subjects.map((item) => <MuiAction key={item} className={subject === item ? "filter-chip active" : "filter-chip"} onClick={() => setSubject(item)}>{item}</MuiAction>)}</div>
      <div className="skill-grid">
        {progress&&SKILLS.map((skill) => <div key={skill.id} hidden={subject!=="All"&&skill.subject!==subject}><SkillRow key={skill.id} uid={user.uid} skill={skill} saved={progress[skill.id]} settings={settings} /></div>)}
      </div>
    </AppShell>
  );
}

function ScopedSkills(){const {user,profile}=useAuth();return <SkillsContent key={`${user.uid}:${profile?.grade}`}/>;}
export default function SkillsPage() {return <RequireAuth><ScopedSkills /></RequireAuth>;}
