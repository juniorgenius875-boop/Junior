"use client";


import { MuiAction, MuiInput, MuiSelect, MuiStatus, MuiSurface, MuiTextarea } from '@/components/MuiUI';
import { businessToday, learningMode } from "@/lib/learningDashboard";
import { scheduleError, conflicts, scheduleState, dateLabel } from '@/lib/schedule.mjs';
import StudyCalendar from '@/components/StudyCalendar';
import ActivityScheduleActions from '@/components/ActivityScheduleActions';
import { formatTime } from "@/lib/uiDate";
import DateTimeField from "@/components/DateTimeField";

import { useEffect, useMemo, useState } from "react";
import RequireAuth from "@/components/RequireAuth";
import AppShell from "@/components/AppShell";
import StatCard from "@/components/StatCard";
import { useAuth } from "@/components/AuthProvider";
import { useTracker } from "@/lib/useTracker";
import {
  addStudyActivity,
  addChapterStageActivity,
  watchStudyActivities,
  syncExistingChapterPlansToTimetable,
} from "@/lib/firestore";

const ACTIVITY_TYPES = [
  "First Cut",
  "Second Cut",
  "Third Cut",
  "Test 1",
  "Test 2",
  "Test 3",
  "Study",
  "Revision",
  "Homework",
  "Test",
  "Reading",
  "Practice",
  "Other",
];

const CUT_STAGES = {
  "First Cut": { stageKey: "first-cut", actualField: "firstCutActual" },
  "Second Cut": { stageKey: "revision-2", actualField: "rev2Actual" },
  "Third Cut": { stageKey: "revision-3", actualField: "rev3Actual" },
};

function displayTime(activity) {
  if (activity.startTime && activity.endTime) return `${formatTime(activity.startTime)} – ${formatTime(activity.endTime)}`;
  if (activity.startTime) return `From ${formatTime(activity.startTime)}`;
  if (activity.endTime) return `Until ${formatTime(activity.endTime)}`;
  return "Anytime";
}

function TimetableContent() {
  const { user, profile } = useAuth();
  const { progress,catalog,ready,error:trackerError,retry:retryTracker } = useTracker();
  const {subjects:SUBJECTS,order:SUBJECT_ORDER}=catalog;
  const [feed,setFeed]=useState({uid:null,rows:null,error:''});
  const [attempt,setAttempt]=useState(0);
  const activities=feed.uid===user?.uid?(feed.rows||[]):[];
  const feedError=feed.uid===user?.uid?feed.error:'';
  const loading=feed.uid!==user?.uid||feed.rows===null;
  const [mode,setMode]=useState('week');
  const [filter,setFilter]=useState('All');
  const [search,setSearch]=useState('');
  const [repairing,setRepairing]=useState(false);
  const [repairMessage,setRepairMessage]=useState('');
  const [selectedDate, setSelectedDate] = useState(() => businessToday());
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const initialSubjectSlug = SUBJECT_ORDER[0] || "";
  const initialChapterId = SUBJECTS[initialSubjectSlug]?.chapters?.[0]?.id || "";
  const [activitySubjectSlug, setActivitySubjectSlug] = useState(initialSubjectSlug);
  const [activityChapterId, setActivityChapterId] = useState(initialChapterId);
  useEffect(()=>{const slug=SUBJECT_ORDER.includes(activitySubjectSlug)?activitySubjectSlug:initialSubjectSlug;if(slug!==activitySubjectSlug)setActivitySubjectSlug(slug);const chapters=SUBJECTS[slug]?.chapters||[];if(!chapters.some(c=>c.id===activityChapterId))setActivityChapterId(chapters[0]?.id||"");},[catalog,activitySubjectSlug,activityChapterId,initialSubjectSlug]);

  useEffect(()=>{if(!user?.uid)return;const uid=user.uid;return watchStudyActivities(uid,rows=>setFeed({uid,rows,error:''}),e=>setFeed(old=>({uid,rows:old.uid===uid?old.rows:null,error:e.message||'Unable to load activities'})));},[user?.uid,attempt]);
  const dayActivities=useMemo(()=>activities.filter(a=>a.scheduledDate===selectedDate),[activities,selectedDate]);
  const visibleActivities=dayActivities.filter(a=>(filter==='All'||scheduleState(a)===filter)&&(!search||`${a.title} ${a.subject} ${a.chapterTitle||a.linkedChapterTitle||''}`.toLowerCase().includes(search.toLowerCase())));
  const stageName=v=>learningMode(profile?.grade)==='primary'||learningMode(profile?.grade)==='middle'?({'First Cut':'Learn','Second Cut':'Review','Third Cut':'Practise'}[v]||v):v;
  async function repair(){setRepairing(true);setRepairMessage('');try{const result=await syncExistingChapterPlansToTimetable(user.uid);setRepairMessage(`${result.created||0} missing links restored; ${result.skipped||0} invalid or conflicting plans skipped.`);}catch(e){setRepairMessage(e.message||'Unable to sync chapter plans');}finally{setRepairing(false);}}
  const selectedActivitySubject = SUBJECTS[activitySubjectSlug];
  const selectedActivityChapters = selectedActivitySubject?.chapters || [];

  const counts = useMemo(() => ({
    total: dayActivities.length,
    completed: dayActivities.filter((item) => scheduleState(item) === "Completed").length,
    inProgress: dayActivities.filter((item) => scheduleState(item) === "In progress").length,
    missed: dayActivities.filter((item) => ["Overdue","Missed"].includes(scheduleState(item))).length,
  }), [dayActivities]);

  function changeActivitySubject(slug) {
    setActivitySubjectSlug(slug);
    setActivityChapterId(SUBJECTS[slug]?.chapters?.[0]?.id || "");
  }

  async function addActivity(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const title = String(form.get("title") || "").trim();
    const subjectSlug = String(form.get("subjectSlug") || activitySubjectSlug);
    const chapterId = String(form.get("chapterId") || activityChapterId);
    const subject = SUBJECTS[subjectSlug];
    const chapter = subject?.chapters?.find((item) => item.id === chapterId);

    if (!subject || !chapter) {
      setError("Please select a subject and chapter.");
      setSaving(false);
      return;
    }
    if (!title) {
      setError("Activity title is required.");
      setSaving(false);
      return;
    }

    try {
      const activityType = String(form.get("activityType") || "Study");
      const values = {
        title,
        subject: subject.name,
        subjectSlug,
        chapterId,
        chapterTitle: chapter.title,
        activityType,
        scheduledDate: String(form.get("scheduledDate") || selectedDate),
        startTime: String(form.get("startTime") || ""),
        endTime: String(form.get("endTime") || ""),
        status: String(form.get("status") || "NOT_STARTED"),
        notes: String(form.get("notes") || "").trim(),
      };

      const invalid=scheduleError(values);if(invalid)throw new Error(invalid);
      const cutStage = CUT_STAGES[activityType];
      const sameStage=activities.filter(a=>a.linkedChapterId===chapterId&&a.linkedStage===cutStage?.stageKey).map(a=>a.id);
      if(!['COMPLETED','MISSED'].includes(values.status)&&conflicts(values,activities,sameStage).length)throw new Error('This schedule overlaps another activity.');
      if (cutStage) {
        await addChapterStageActivity(user.uid, chapter, subjectSlug, cutStage.stageKey, {
          ...values,
          existingActualDate: progress[chapter.id]?.[cutStage.actualField] || "",
        });
      } else {
        await addStudyActivity(user.uid, values);
      }
      setSelectedDate(values.scheduledDate);
      formElement.reset();
      changeActivitySubject(initialSubjectSlug);
      setShowForm(false);
    } catch (e) {
      setError(e?.message || "Unable to add activity.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <AppShell title="Timetable" actions={<MuiAction className="primary-btn compact desktop-action" disabled={saving||!ready||loading||!!feedError} onClick={() => setShowForm((value) => !value)}>{showForm ? "Close" : "Add activity"}</MuiAction>}>
      <StudyCalendar date={selectedDate} onDate={setSelectedDate} mode={mode} onMode={setMode} activities={activities}/>
      {trackerError&&<div className="error-box" role="alert">{trackerError} <MuiAction className="ghost-btn compact" onClick={retryTracker}>Retry</MuiAction></div>}
      {feedError&&<div className="error-box" role="alert">{feedError} <MuiAction className="ghost-btn compact" onClick={()=>setAttempt(n=>n+1)}>Retry</MuiAction></div>}
      {loading&&!feedError&&<MuiSurface role="status" className="panel-card">Loading study activities…</MuiSurface>}
      <section className="stats-grid four compact-stats timetable-stats">
        <StatCard label="Activities" value={loading?"—":counts.total} />
        <StatCard label="Completed" value={loading?"—":counts.completed} tone="success" />
        <StatCard label="In progress" value={loading?"—":counts.inProgress} tone="blue" />
        <StatCard label="Overdue / missed" value={loading?"—":counts.missed} tone={counts.missed ? "danger" : "success"} />
      </section>

      <MuiAction className="primary-btn mobile-add" disabled={saving||!ready||loading||!!feedError} onClick={() => setShowForm((value) => !value)}>{showForm ? "Close" : "Add activity"}</MuiAction>

      {showForm && (
        <MuiSurface component="section" className="panel-card form-panel">
          <div className="section-heading"><h2>Add study activity</h2></div>
          <form className="study-activity-form" onSubmit={addActivity}><fieldset disabled={saving||!ready||!!feedError} className="study-fieldset">
            <div className="form-grid two">
              <label>Subject<MuiSelect name="subjectSlug" value={activitySubjectSlug} onChange={(e) => changeActivitySubject(e.target.value)} required>{SUBJECT_ORDER.map((slug) => <option key={slug} value={slug}>{SUBJECTS[slug].name}</option>)}</MuiSelect></label>
              <label>Chapter<MuiSelect name="chapterId" value={activityChapterId} onChange={(e) => setActivityChapterId(e.target.value)} required>{selectedActivityChapters.map((chapter) => <option key={chapter.id} value={chapter.id}>{chapter.title}</option>)}</MuiSelect></label>
            </div>
            <div className="form-grid two">
              <label>Activity title<MuiInput name="title" autoFocus /></label>
              <label>Type<MuiSelect name="activityType" defaultValue="Study">{ACTIVITY_TYPES.map((type) => <option key={type} value={type}>{stageName(type)}</option>)}</MuiSelect></label>
            </div>
            <div className="form-grid four">
              <label>Date<DateTimeField name="scheduledDate" type="date" defaultValue={selectedDate} required /></label>
              <label>Start time<DateTimeField name="startTime" type="time" /></label>
              <label>End time<DateTimeField name="endTime" type="time" /></label>
              <label>Status<MuiSelect name="status" defaultValue="NOT_STARTED"><option value="NOT_STARTED">Assigned</option><option value="IN_PROGRESS">In progress</option><option value="COMPLETED">Completed</option><option value="MISSED">Missed</option></MuiSelect></label>
            </div>
            <label>Notes<MuiTextarea name="notes" /></label>
            {error && <div className="error-box">{error}</div>}
            <div className="form-actions-right"><MuiAction type="button" className="ghost-btn compact" onClick={() => setShowForm(false)}>Cancel</MuiAction><MuiAction className="primary-btn compact" disabled={saving}>{saving ? "Saving…" : "Add activity"}</MuiAction></div>
          </fieldset></form>
        </MuiSurface>
      )}

      <MuiSurface component="section" className="panel-card">
        <div className="section-heading"><h2>{dateLabel(selectedDate)} · {loading?'Activities':`${dayActivities.length} activities`}</h2><MuiAction className="ghost-btn compact" disabled={repairing||!ready} onClick={repair}>{repairing?'Checking…':'Repair chapter links'}</MuiAction></div>
        {repairMessage&&<p role="status">{repairMessage}</p>}
        <div className="study-filter-bar"><MuiInput aria-label="Search activities" placeholder="Search activities" value={search} onChange={e=>setSearch(e.target.value)}/><MuiSelect aria-label="Filter by status" value={filter} onChange={e=>setFilter(e.target.value)}>{['All','Assigned','Pending','In progress','Completed','Overdue','Missed'].map(v=><option key={v}>{v}</option>)}</MuiSelect></div>
        {loading ? null : visibleActivities.length ? (
          <div className="activity-list">
            {visibleActivities.map((activity) => {
              const label = scheduleState(activity);
              const tone = label==="Completed"?"success":["Overdue","Missed"].includes(label)?"danger":label==="In progress"?"blue":"neutral";
              const chapterTitle = activity.chapterTitle || activity.linkedChapterTitle || "";
              return (
                <MuiSurface component="article" className={`activity-card status-${label.toLowerCase().replaceAll(" ", "-")}`} key={activity.id}>
                  <div className="activity-time"><strong>{displayTime(activity)}</strong></div>
                  <div className="activity-main">
                    <div className="activity-title-row"><strong>{activity.title}</strong><MuiStatus className={`pill ${tone}`}>{label}</MuiStatus></div>
                    <small>{activity.subject || "General"}{chapterTitle ? ` • ${chapterTitle}` : ""}{` • ${stageName(activity.activityType || "Study")}`}</small>
                    {activity.assignedByAdmin && <small>Assigned by {activity.assignedByName || "Admin"}{activity.priority ? ` • ${String(activity.priority).toLowerCase()} priority` : ""}</small>}
                    {activity.notes && !String(activity.notes).startsWith("Automatically linked to") && <p>{activity.notes}</p>}
                    <ActivityScheduleActions key={`${user.uid}:${activity.id}`} uid={user.uid} activity={activity} activities={activities} onReschedule={setSelectedDate}/>
                  </div>
                </MuiSurface>
              );
            })}
          </div>
        ) : <div className="empty-state compact-empty"><strong>{dayActivities.length?"No matching activities":"No activities on this day"}</strong></div>}
      </MuiSurface>
    </AppShell>
  );
}

export default function TimetablePage() {
  return <RequireAuth><TimetableContent /></RequireAuth>;
}
