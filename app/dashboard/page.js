"use client";

import { MuiActionLink, MuiStatus } from '@/components/MuiUI';
import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import RequireAuth from '@/components/RequireAuth';
import AppShell from '@/components/AppShell';
import { LearningState, LearningPanel, LearningMetric, LearningProgress, LearningSubjectCard } from '@/components/LearningUI';
import { useAuth } from '@/components/AuthProvider';
import { useTracker } from '@/lib/useTracker';
import { predictionApi } from '@/lib/api';
import { watchMockTests, watchStudyActivities } from '@/lib/firestore';
import { formatCivilDate, formatTime } from '@/lib/uiDate';
import { pct } from '@/lib/format';
import { taskStatusLabel, taskStatusTone } from '@/lib/adminAnalytics';
import { businessToday, learningMode, learningSummary, dailyPlan, learningPriorities, scoredTestHistory, chapterHref, stageLabels, learningStatus } from '@/lib/learningDashboard';

function useDashboardFeed(uid, watcher) {
  const [state,setState]=useState({uid:null,rows:null,error:''});const [attempt,setAttempt]=useState(0);
  useEffect(()=>{if(!uid)return;return watcher(uid,rows=>setState({uid,rows,error:''}),e=>setState(old=>({uid,rows:old.uid===uid?old.rows:null,error:e.message||'Unable to load records'})));},[uid,watcher,attempt]);
  return {rows:state.uid===uid?state.rows:null,error:state.uid===uid?state.error:'',retry:()=>setAttempt(n=>n+1)};
}
function FeedState({feed}) {return <LearningState ready={feed.rows!==null} error={feed.error} retry={feed.retry}/>;}
function TaskList({rows,today}) {return <ul className="learning-list">{rows.map(task=><li key={task.id}><div><strong>{task.title}</strong><small>{[task.subject,task.scheduledDate!==today?formatCivilDate(task.scheduledDate):null,task.startTime?formatTime(task.startTime):'Anytime',task.assignedByAdmin?'Assigned by teacher':null].filter(Boolean).join(' · ')}</small></div><MuiStatus className={`pill ${taskStatusTone(task,today)}`}>{taskStatusLabel(task,today)}</MuiStatus></li>)}</ul>;}
function DailyLearning({feed,plan,today,primary}) {return <LearningPanel title={primary?'Today’s learning':'Today’s study plan'} action={<MuiActionLink className="text-link" href="/timetable">Open timetable</MuiActionLink>}><FeedState feed={feed}/>{feed.rows!==null&&<><LearningProgress label={`${plan.completed} of ${plan.total} activities completed`} value={plan.total?plan.completed/plan.total*100:null}/>{plan.today.length?<TaskList rows={plan.today.slice(0,5)} today={today}/>:<p className="learning-empty">No activities scheduled today. Choose a subject or create a study plan.</p>}{plan.today.length>5&&<MuiActionLink className="text-link" href="/timetable">See all {plan.today.length} activities</MuiActionLink>}{plan.overdue.length>0&&<div className="learning-followup"><h3>{primary?'Earlier activities':`${plan.overdue.length} overdue activities`}</h3><TaskList rows={plan.overdue.slice(0,3)} today={today}/></div>}{!plan.today.length&&plan.upcoming.length>0&&<div className="learning-followup"><h3>Coming up</h3><TaskList rows={plan.upcoming.slice(0,2)} today={today}/></div>}</>}</LearningPanel>;}
function Priorities({items,mode}) {return <LearningPanel title={mode==='primary'?'What to learn next':'Learning priorities'} action={<MuiActionLink className="text-link" href="/subjects">Subjects</MuiActionLink>}>{items.length?<ul className="learning-list">{items.map(item=><li key={item.chapter.id}><Link href={chapterHref(item.subject,item.chapter)}><strong>{item.chapter.title}</strong><small>{item.subject.name} · {learningStatus(item.metrics.readiness,mode)}</small></Link><MuiActionLink className="text-link" href={chapterHref(item.subject,item.chapter)}>Open</MuiActionLink></li>)}</ul>:<p className="learning-empty">No suggested chapters right now. Explore your subjects or timetable.</p>}</LearningPanel>;}
function TestHistory({feed,settings,primary}) {const scored=scoredTestHistory(feed.rows||[],settings);return <LearningPanel title={primary?'Recent practice scores':'Recent recorded test scores'} action={<MuiActionLink href="/mock-tests" className="text-link">View tests</MuiActionLink>}><FeedState feed={feed}/>{feed.rows!==null&&(scored.length?<div className="learning-test-chart">{scored.map(({test,score})=><div className="learning-test-row" key={test.id}><div><strong>{Array.isArray(test.subjects)&&test.subjects.length?test.subjects.join(', '):test.subject||'Test'}</strong><small>{formatCivilDate(test.date)} · {test.marksObtained}/{test.totalMarks} marks</small></div><LearningProgress label="Score" value={score}/></div>)}</div>:<p className="learning-empty">No valid recorded test scores yet. <MuiActionLink href="/mock-tests" className="text-link">Record a test</MuiActionLink></p>)}</LearningPanel>;}
function AIOverview({uid,grade}) {
 const [state,setState]=useState({key:'',data:null,error:''});const [attempt,setAttempt]=useState(0);const key=`${uid}:${grade}`;
 useEffect(()=>{let alive=true;if(!uid)return;predictionApi.evidence().then(data=>{if(alive)setState({key,data,error:''});}).catch(e=>{if(alive)setState(old=>({key,data:old.key===key?old.data:null,error:e.message}));});return()=>{alive=false;};},[uid,key,attempt]);
 const current=state.key===key?state:null;const subjects=current?.data?.subjects||[];const total=subjects.reduce((s,r)=>s+r.assessmentCount,0);const avg=total?subjects.reduce((s,r)=>s+(r.assessmentAverage??0)*r.assessmentCount,0)/total:null;
 return <LearningPanel title="Learning evidence" action={<MuiActionLink href="/prediction" className="text-link">View performance</MuiActionLink>}><LearningState ready={Boolean(current)} error={current?.error} retry={()=>setAttempt(n=>n+1)}/>{current?.data&&<div className="learning-grid"><LearningMetric label="Verified assessments" value={total}/><LearningMetric label="Assessment average" value={avg===null?'—':pct(avg)}/><LearningMetric label="Recorded single-subject mock tests" value={subjects.reduce((s,r)=>s+r.mockCount,0)}/><LearningMetric label="Suggested chapters" value={current.data.priorities.length}/></div>}</LearningPanel>;
}
function DashboardContent(){
  const {profile}=useAuth();const {uid,subjects,dashboard,progress,settings,ready,catalog,error,retry}=useTracker();
  const mode=learningMode(profile?.grade),primary=mode==='primary',secondary=mode==='secondary'||mode==='legacy';
  const [today,setToday]=useState(businessToday);useEffect(()=>{const t=setInterval(()=>setToday(businessToday()),30000);return()=>clearInterval(t);},[]);
  const activities=useDashboardFeed(uid,watchStudyActivities),tests=useDashboardFeed(uid,watchMockTests);
  const summary=useMemo(()=>learningSummary(subjects,progress,settings),[subjects,progress,settings]);
  const plan=useMemo(()=>dailyPlan(activities.rows||[],today),[activities.rows,today]);
  const priorities=useMemo(()=>learningPriorities(subjects,progress,settings,mode,primary?2:4),[subjects,progress,settings,mode,primary]);
  const name=String(profile?.name||'Student').trim().split(/\s+/)[0];const labels=stageLabels(mode);
  const subjectSection=<LearningPanel title={primary?'My subjects':'Subject progress'} action={<MuiActionLink className="text-link" href="/subjects">All subjects</MuiActionLink>}>{dashboard.subjectRows.length?<div className="learning-grid">{dashboard.subjectRows.map(row=><LearningSubjectCard key={row.subject.slug} row={row} mode={mode}/>)}</div>:<p className="learning-empty">No active subjects. Contact your administrator.</p>}</LearningPanel>;
  const daily=<DailyLearning feed={activities} plan={plan} today={today} primary={primary}/>;
  const priority=<Priorities items={priorities} mode={mode}/>;
  return <AppShell welcome title={`Hi, ${name}!`} subtitle={`${mode==='legacy'?'Class not selected':`Class ${catalog.grade||profile.grade}`} · ${formatCivilDate(today)}`} actions={<MuiActionLink href="/timetable" className="primary-btn">My study plan</MuiActionLink>}><div className={`learning-page learning-${mode}`}>
    <LearningState ready={ready} error={error} retry={retry}/>
    {mode==='legacy'&&<div className="learning-notice">Choose your class in <MuiActionLink className="text-link" href="/profile">Profile</MuiActionLink>. Showing the legacy curriculum.</div>}
    {ready&&<>{catalog.provisional&&<p className="learning-note">Starter learning topics — not a verified board syllabus.</p>}
      <div className="learning-grid learning-kpis">
        {primary?<><LearningMetric label="Topics learned" value={`${summary.studied}/${summary.total}`}/><LearningMetric label="Today’s activities" value={activities.rows===null?'—':`${plan.completed}/${plan.total}`} detail={activities.error?'Last loaded information':undefined}/><LearningMetric label="Subjects" value={subjects.length}/></>:<><LearningMetric label={secondary?'Exam-ready chapters':'Topics learned'} value={secondary?(summary.total?pct(dashboard.boardReadyPercent):'—'):`${summary.studied}/${summary.total}`}/><LearningMetric label={labels[1]} value={summary.total?pct(dashboard.secondCutPercent):'—'}/><LearningMetric label={labels[2]} value={summary.total?pct(dashboard.thirdCutPercent):'—'}/><LearningMetric label="Latest chapter score average" value={dashboard.scoredAreas?pct(dashboard.overallLatest):'—'} detail={`${dashboard.scoredAreas} scored chapters`}/></>}
      </div>
      {primary?<>{daily}{subjectSection}{priority}</>:<>{subjectSection}<div className="learning-columns">{daily}{priority}</div>{secondary&&<LearningPanel title="Revision coverage"><div className="learning-grid learning-revision">{[dashboard.firstCutPercent,dashboard.secondCutPercent,dashboard.thirdCutPercent].map((v,i)=><LearningProgress key={labels[i]} label={labels[i]} value={summary.total?v:null}/>)}</div></LearningPanel>}</>}
      <TestHistory feed={tests} settings={settings} primary={primary}/>{!primary && <AIOverview uid={uid} grade={profile?.grade}/>}
      <LearningPanel title={primary?'More ways to learn':'Practice and learning tools'}><div className="learning-tools">{[['/ai-tutor','Ask AI Tutor'],['/test-corner',primary?'Practice quiz':'Adaptive practice'],['/skills','Skill tracker'],['/words','Words & meanings'],['/prediction',primary?'My learning progress':'Performance AI'],['/profile','Profile & report']].map(([href,label])=><MuiActionLink key={href} href={href} className="secondary-btn">{label}</MuiActionLink>)}</div></LearningPanel>
    </>}
  </div></AppShell>;
}
export default function DashboardPage(){return <RequireAuth><DashboardContent/></RequireAuth>;}
