"use client";

import { MuiActionLink, MuiInput } from '@/components/MuiUI';
import Link from 'next/link';
import { useState } from 'react';
import RequireAuth from '@/components/RequireAuth';
import AppShell from '@/components/AppShell';
import { LearningState, LearningMetric, LearningSubjectCard } from '@/components/LearningUI';
import { useTracker } from '@/lib/useTracker';
import { useAuth } from '@/components/AuthProvider';
import { learningMode, learningSummary } from '@/lib/learningDashboard';
function SubjectsContent(){const {profile}=useAuth();const {subjects,progress,settings,dashboard,catalog,ready,error,retry}=useTracker();const [search,setSearch]=useState('');const mode=learningMode(profile?.grade);const summary=learningSummary(subjects,progress,settings);const rows=dashboard.subjectRows.filter(row=>row.subject.name.toLowerCase().includes(search.trim().toLowerCase()));return <AppShell title={mode==='primary'?'My subjects':'Subjects'} subtitle={catalog.grade?`Class ${catalog.grade}${catalog.academicYear?' · '+catalog.academicYear:''}${catalog.board?' · '+catalog.board:''}`:undefined}><div className={`learning-page learning-${mode}`}><LearningState ready={ready} error={error} retry={retry}/>{mode==='legacy'&&<div className="learning-notice">Select your class in <MuiActionLink className="text-link" href="/profile">Profile</MuiActionLink>. Showing the legacy curriculum.</div>}{ready&&<>{catalog.provisional&&<p className="learning-note">Starter learning topics — not a verified board syllabus.</p>}<div className="learning-grid learning-kpis"><LearningMetric label="Subjects" value={subjects.length}/><LearningMetric label="Topics learned" value={`${summary.studied}/${summary.total}`}/><LearningMetric label="Topics reviewed" value={`${summary.reviewed}/${summary.total}`}/></div><div className="learning-filter"><label htmlFor="learning-subject-search">Search subjects</label><MuiInput id="learning-subject-search" type="search" placeholder="Subject name" value={search} onChange={e=>setSearch(e.target.value)}/></div><div className="learning-grid">{rows.map(row=><LearningSubjectCard row={row} mode={mode} key={row.subject.slug}/>)}</div>{!rows.length&&<p className="learning-empty">{subjects.length?'No subjects match your search.':'No active subjects. Contact your administrator.'}</p>}</>}</div></AppShell>;}
export default function SubjectsPage(){return <RequireAuth><SubjectsContent/></RequireAuth>;}
