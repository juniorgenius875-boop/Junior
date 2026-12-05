"use client";

import { MuiAction, MuiActionLink, MuiInput } from '@/components/MuiUI';
import Link from 'next/link';
import { useEffect,useMemo,useState } from 'react';
import { useParams } from 'next/navigation';
import dynamic from 'next/dynamic';
import RequireAuth from '@/components/RequireAuth';
import AppShell from '@/components/AppShell';
import { useAuth } from '@/components/AuthProvider';
import { CardSkeleton } from '@/components/LoadingUI';
import { LearningState,LearningMetric } from '@/components/LearningUI';
import { useTracker } from '@/lib/useTracker';
import { subjectMetrics,chapterMetrics } from '@/lib/performance';
import { pct } from '@/lib/format';
import { learningMode,stageLabels } from '@/lib/learningDashboard';
const ChapterCard=dynamic(()=>import('@/components/ChapterCard'),{loading:()=> <CardSkeleton className="chapter-card-skeleton"/>});
function SubjectContent(){
  const {slug}=useParams();const {profile}=useAuth();const {uid,progress,settings,catalog,ready,error,retry}=useTracker();
  const subject=catalog.subjects[slug];const mode=learningMode(profile?.grade);const primary=mode==='primary',labels=stageLabels(mode);
  const [filter,setFilter]=useState('all'),[search,setSearch]=useState(''),[target,setTarget]=useState('');
  useEffect(()=>{const read=()=>{try{setTarget(decodeURIComponent(window.location.hash.replace(/^#chapter-/,'')));}catch{setTarget('');}};read();window.addEventListener('hashchange',read);return()=>window.removeEventListener('hashchange',read);},[slug]);
  useEffect(()=>{if(target){setFilter('all');setSearch('');}},[target]);
  const metrics=useMemo(()=>subject?subjectMetrics(subject.chapters,progress,settings):null,[subject,progress,settings]);
  const visible=useMemo(()=>new Set((subject?.chapters||[]).filter(ch=>{const m=chapterMetrics(progress[ch.id]||{},settings),complete=primary?Boolean(progress[ch.id]?.firstCutActual):['Board Ready','Mastered'].includes(m.readiness);return ch.title.toLowerCase().includes(search.trim().toLowerCase())&&(filter==='all'||(filter==='ready'?complete:!complete));}).map(ch=>ch.id)),[subject,progress,settings,search,filter,primary]);
  return <AppShell title={subject?.name||'Subject'} actions={<MuiActionLink className="secondary-btn" href="/subjects">All subjects</MuiActionLink>}><div className={`learning-page learning-${mode}`}><LearningState ready={ready} error={error} retry={retry}/>{ready&&(!subject?<p className="learning-empty">This subject is not active in your current curriculum.</p>:<><div className="learning-grid learning-kpis">{primary?<><LearningMetric label="Topics learned" value={`${metrics.rows.filter(row=>row.progress.firstCutActual).length}/${metrics.trackedAreas}`}/><LearningMetric label="Topics reviewed" value={`${metrics.rows.filter(row=>row.progress.rev2Actual).length}/${metrics.trackedAreas}`}/><LearningMetric label="Practice score average" value={metrics.scoredAreas?pct(metrics.avgLatest):'—'}/></>:<>{[metrics.firstCutPercent,metrics.secondCutPercent,metrics.thirdCutPercent].map((value,i)=><LearningMetric label={labels[i]} value={metrics.trackedAreas?pct(value):'—'} key={labels[i]}/>)}<LearningMetric label="Latest chapter average" value={metrics.scoredAreas?pct(metrics.avgLatest):'—'}/></>}</div><section className="learning-filter"><label htmlFor="chapter-search">Search chapters</label><MuiInput id="chapter-search" type="search" placeholder="Chapter name" value={search} onChange={e=>setSearch(e.target.value)}/><div className="filter-chips">{[['all','All'],['pending',primary?'To learn':'Needs work'],['ready',primary?'Learned':'Ready']].map(([value,label])=><MuiAction type="button" key={value} aria-pressed={filter===value} onClick={()=>setFilter(value)} className={filter===value?'filter-chip active':'filter-chip'}>{label}</MuiAction>)}</div></section><div className="chapter-list">{subject.chapters.map(chapter=><div hidden={!visible.has(chapter.id)} key={`${uid}:${chapter.id}`}><ChapterCard uid={uid} chapter={chapter} subjectSlug={subject.slug} saved={progress[chapter.id]} settings={settings} mode={mode} focused={target===chapter.id}/></div>)}</div>{!visible.size&&<p className="learning-empty">{subject.chapters.length?'No chapters match this filter.':'No active chapters in this subject.'}</p>}</>)}</div></AppShell>;
}
export default function SubjectPage(){return <RequireAuth><SubjectContent/></RequireAuth>;}
