"use client";


import { MuiAction, MuiInput, MuiSelect, MuiStatus, MuiSurface, MuiTextarea } from '@/components/MuiUI';
import StudyCalendar from "@/components/StudyCalendar";
import ActivityScheduleActions from "@/components/ActivityScheduleActions";
import {istDate,scheduleState,scheduleError,conflicts} from "@/lib/schedule.mjs";
import {learningMode} from "@/lib/learningDashboard";
import { formatTime } from "@/lib/uiDate";
import DateTimeField from "@/components/DateTimeField";

import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import dynamic from "next/dynamic";
import RequireAuth from "@/components/RequireAuth";
import AppShell from "@/components/AppShell";
import StatCard from "@/components/StatCard";
import { CardSkeleton } from "@/components/LoadingUI";
import { useAuth } from "@/components/AuthProvider";
import { useClassCatalog } from '@/components/CurriculumProvider';
import { dateKey, shiftDateKey, taskCounts, taskStatusLabel, taskStatusTone } from "@/lib/adminAnalytics";
import {
  addStudyActivity,
  assignChapterStageTask,
  deleteStudyActivity,
  updateStudyActivityStatus,
  watchStudyActivities,
  watchUsers,
} from "@/lib/firestore";

const TaskStatusGraphic = dynamic(() => import("@/components/AdminVisuals").then((m) => m.TaskStatusGraphic), { loading: () => <CardSkeleton /> });
const WeeklyTaskChart = dynamic(() => import("@/components/AdminVisuals").then((m) => m.WeeklyTaskChart), { loading: () => <CardSkeleton /> });

const WORK_TYPES = [
  { value: "FIRST_CUT", label: "First Cut", stageKey: "first-cut" },
  { value: "SECOND_CUT", label: "Second Cut", stageKey: "revision-2" },
  { value: "THIRD_CUT", label: "Third Cut", stageKey: "revision-3" },
  { value: "TEST_1", label: "Test 1", activityType: "Test 1" },
  { value: "TEST_2", label: "Test 2", activityType: "Test 2" },
  { value: "TEST_3", label: "Test 3", activityType: "Test 3" },
  { value: "STUDY", label: "Study", activityType: "Study" },
  { value: "REVISION", label: "Revision", activityType: "Revision" },
  { value: "PRACTICE", label: "Practice", activityType: "Practice" },
  { value: "HOMEWORK", label: "Homework", activityType: "Homework" },
  { value: "TEST", label: "Test", activityType: "Test" },
  { value: "READING", label: "Reading", activityType: "Reading" },
  { value: "OTHER", label: "Other", activityType: "Other" },
];

function humanDate(value) {
  const [y, m, d] = String(value || "").split("-").map(Number);
  return new Date(y, (m || 1) - 1, d || 1).toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
}

function displayTime(activity) {
  if (activity.startTime && activity.endTime) return `${formatTime(activity.startTime)} – ${formatTime(activity.endTime)}`;
  if (activity.startTime) return `From ${formatTime(activity.startTime)}`;
  if (activity.endTime) return `Until ${formatTime(activity.endTime)}`;
  return "Anytime";
}

function AdminPlannerContent() {
  const searchParams = useSearchParams();
  const { user, profile } = useAuth();
  const requestedStudent = searchParams.get("student") || "";
  const [users, setUsers] = useState([]);
  const [selectedUid, setSelectedUid] = useState(requestedStudent);
  const [feed,setFeed]=useState({uid:null,rows:null,error:''});
  const [attempt,setAttempt]=useState(0);
  const activities=feed.uid===selectedUid?(feed.rows||[]):[];
  const loading=feed.uid!==selectedUid||feed.rows===null;
  const feedError=feed.uid===selectedUid?feed.error:'';
  const [mode,setMode]=useState('week');
  const [selectedDate, setSelectedDate] = useState(() => istDate());
  const [subjectSlug, setSubjectSlug] = useState('');
  const [chapterId, setChapterId] = useState('');
  const [workType, setWorkType] = useState("FIRST_CUT");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => watchUsers(setUsers), []);

  const students = useMemo(() => users.filter((item) => item.role !== "admin" && item.active !== false), [users]);

  useEffect(() => {
    if (requestedStudent) setSelectedUid(requestedStudent);
  }, [requestedStudent]);

  useEffect(() => {
    if (!selectedUid && students.length) setSelectedUid(students[0].id);
  }, [students, selectedUid]);

  useEffect(() => {
    if (!selectedUid) {
      setFeed({uid:null,rows:null,error:""});
      return undefined;
    }
    return watchStudyActivities(selectedUid,rows=>setFeed({uid:selectedUid,rows,error:""}),e=>setFeed(old=>({uid:selectedUid,rows:old.uid===selectedUid?old.rows:null,error:e.message||"Unable to load activities"})));
  }, [selectedUid,attempt]);

  const selectedStudent = students.find((item) => item.id === selectedUid) || null;
  const catalog=useClassCatalog(selectedStudent?.profile?.grade);
  const {subjects:SUBJECTS,order:SUBJECT_ORDER}=catalog;
  useEffect(()=>{const slug=catalog.order.includes(subjectSlug)?subjectSlug:catalog.order[0]||"";setSubjectSlug(slug);const chapters=catalog.subjects[slug]?.chapters||[];if(!chapters.some(c=>c.id===chapterId))setChapterId(chapters[0]?.id||"");},[catalog,selectedUid,subjectSlug,chapterId]);
  const selectedSubject = SUBJECTS[subjectSlug];
  const chapters = selectedSubject?.chapters || [];
  const dayActivities = useMemo(() => activities.filter((item) => item.scheduledDate === selectedDate), [activities, selectedDate]);
  const counts = useMemo(() => taskCounts(dayActivities), [dayActivities]);
  const stageName=v=>['primary','middle'].includes(learningMode(selectedStudent?.profile?.grade))?({'First Cut':'Learn','Second Cut':'Review','Third Cut':'Practise'}[v]||v):v;

  function changeSubject(value) {
    setSubjectSlug(value);
    setChapterId(SUBJECTS[value]?.chapters?.[0]?.id || "");
  }

  async function assignWork(event) {
    event.preventDefault();
    if (!selectedUid) return;
    const formElement = event.currentTarget;
    setSaving(true);
    setMessage("");
    setError("");

    const form = new FormData(formElement);
    const subject = SUBJECTS[subjectSlug];
    const chapter = subject?.chapters?.find((item) => item.id === chapterId);
    const type = WORK_TYPES.find((item) => item.value === workType);
    if (!subject || !chapter || !type) {
      setError("Select a student, subject and chapter.");
      setSaving(false);
      return;
    }

    const taskDate = String(form.get("scheduledDate") || selectedDate);
    const startTime = String(form.get("startTime") || "");
    const endTime = String(form.get("endTime") || "");
    const priority = String(form.get("priority") || "NORMAL");
    const notes = String(form.get("notes") || "").trim();
    const customTitle = String(form.get("title") || "").trim();

    try {
      const schedule={scheduledDate:taskDate,startTime,endTime};const invalid=scheduleError(schedule);if(invalid)throw new Error(invalid);
      const sameStage=activities.filter(a=>a.linkedChapterId===chapterId&&a.linkedStage===type.stageKey).map(a=>a.id);
      if(conflicts(schedule,activities,sameStage).length)throw new Error('This schedule overlaps another activity.');
      if (type.stageKey) {
        await assignChapterStageTask(selectedUid, chapter, subjectSlug, type.stageKey, {
          scheduledDate: taskDate,
          startTime,
          endTime,
          priority,
          notes,
          assignedByUid: user.uid,
          assignedByName: profile?.name || profile?.email || "Admin",
        });
      } else {
        await addStudyActivity(selectedUid, {
          title: customTitle || `${type.label}: ${chapter.title}`,
          subject: subject.name,
          subjectSlug,
          chapterId: chapter.id,
          chapterTitle: chapter.title,
          activityType: type.activityType,
          scheduledDate: taskDate,
          startTime,
          endTime,
          status: "NOT_STARTED",
          priority,
          notes,
          source: "ADMIN_ASSIGNED",
          assignedByAdmin: true,
          assignedByUid: user.uid,
          assignedByName: profile?.name || profile?.email || "Admin",
        });
      }
      setSelectedDate(taskDate);
      setMessage("Work assigned.");
      formElement.reset();
    } catch (err) {
      setError(err?.message || "Unable to assign work.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <AppShell admin title="Work planner" actions={<span className="planner-student-name">{selectedStudent?.name || "Select student"}</span>}>
      <MuiSurface component="section" className="panel-card planner-selector-card">
        <div className="form-grid two planner-selector-grid">
          <label>Student
            <MuiSelect value={selectedUid} disabled={saving} onChange={(event) => {setSelectedUid(event.target.value);setMessage("");setError("");}}>
              {students.map((student) => <option key={student.id} value={student.id}>{student.name || student.email}</option>)}
            </MuiSelect>
          </label>
          <label>Monitor date<DateTimeField type="date" value={selectedDate} onChange={(event) => setSelectedDate(event.target.value)} /></label>
        </div>
      </MuiSurface>

      <StudyCalendar date={selectedDate} onDate={setSelectedDate} mode={mode} onMode={setMode} activities={activities}/>
      {feedError&&<div role="alert" className="error-box">{feedError} <MuiAction className="ghost-btn compact" onClick={()=>setAttempt(n=>n+1)}>Retry</MuiAction></div>}
      {selectedUid&&loading&&!feedError&&<MuiSurface role="status" className="panel-card">Loading student schedule…</MuiSurface>}
      <section className="stats-grid four compact-stats">
        <StatCard label="Tasks" value={loading?"—":counts.total} />
        <StatCard label="Assigned" value={loading?"—":counts.assigned} />
        <StatCard label="In progress" value={loading?"—":counts.inProgress} tone="blue" />
        <StatCard label="Completed" value={loading?"—":counts.completed} tone="success" />
      </section>

      {!loading&&<div className="admin-visual-grid planner-visual-grid">
        <MuiSurface component="section" className="panel-card"><TaskStatusGraphic activities={dayActivities} title={humanDate(selectedDate)} /></MuiSurface>
        <MuiSurface component="section" className="panel-card"><WeeklyTaskChart activities={activities} title="Student execution" /></MuiSurface>
      </div>

      }
      <div className="planner-main-grid">
        <MuiSurface component="section" className="panel-card form-panel">
          <div className="section-heading"><h2>Assign work</h2></div>
          <form key={selectedUid} className="study-activity-form" onSubmit={assignWork}><fieldset className="study-fieldset" disabled={saving||loading||!!feedError||!selectedStudent}>
            <div className="form-grid two">
              <label>Subject
                <MuiSelect value={subjectSlug} onChange={(event) => changeSubject(event.target.value)}>
                  {SUBJECT_ORDER.map((slug) => <option key={slug} value={slug}>{SUBJECTS[slug].name}</option>)}
                </MuiSelect>
              </label>
              <label>Chapter
                <MuiSelect value={chapterId} onChange={(event) => setChapterId(event.target.value)}>
                  {chapters.map((chapter) => <option key={chapter.id} value={chapter.id}>{chapter.title}</option>)}
                </MuiSelect>
              </label>
            </div>

            <div className="form-grid two">
              <label>Work type
                <MuiSelect value={workType} onChange={(event) => setWorkType(event.target.value)}>
                  {WORK_TYPES.map((item) => <option key={item.value} value={item.value}>{stageName(item.label)}</option>)}
                </MuiSelect>
              </label>
              <label>Priority
                <MuiSelect name="priority" defaultValue="NORMAL">
                  <option value="LOW">Low</option>
                  <option value="NORMAL">Normal</option>
                  <option value="HIGH">High</option>
                </MuiSelect>
              </label>
            </div>

            {!WORK_TYPES.find((item) => item.value === workType)?.stageKey && <label>Task title<MuiInput name="title" placeholder="Optional custom title" /></label>}

            <div className="form-grid three">
              <label>Date<DateTimeField name="scheduledDate" type="date" defaultValue={selectedDate} key={selectedDate} required /></label>
              <label>From<DateTimeField name="startTime" type="time" /></label>
              <label>To<DateTimeField name="endTime" type="time" /></label>
            </div>

            <label>Notes<MuiTextarea name="notes" rows="3" /></label>
            {message && <div className="success-box">{message}</div>}
            {error && <div className="error-box">{error}</div>}
            <MuiAction className="primary-btn" disabled={saving || !selectedUid}>{saving ? "Assigning…" : "Assign work"}</MuiAction>
          </fieldset></form>
        </MuiSurface>

        <MuiSurface component="section" className="panel-card planner-day-panel">
          <div className="section-heading planner-day-heading">
            <div><h2>{humanDate(selectedDate)}</h2><small>{dayActivities.length} tasks</small></div>
            <div className="date-step-actions"><MuiAction className="ghost-btn compact" onClick={() => setSelectedDate(shiftDateKey(selectedDate, -1))}>Previous</MuiAction><MuiAction className="ghost-btn compact" onClick={() => setSelectedDate(shiftDateKey(selectedDate, 1))}>Next</MuiAction></div>
          </div>

          {loading ? null : dayActivities.length ? (
            <div className="planner-task-list">
              {dayActivities.map((activity) => (
                <MuiSurface component="article" className="planner-task-card" key={activity.id}>
                  <div className="planner-task-head">
                    <div><strong>{activity.title}</strong><small>{displayTime(activity)} · {activity.subject || "General"}{activity.chapterTitle || activity.linkedChapterTitle ? ` · ${activity.chapterTitle || activity.linkedChapterTitle}` : ""}</small></div>
                    <MuiStatus className={`pill ${taskStatusTone(activity)}`}>{scheduleState(activity)}</MuiStatus>
                  </div>
                  <div className="planner-task-meta"><span>{String(activity.priority || "NORMAL").toLowerCase()} priority</span>{activity.assignedByAdmin && <span>Admin assigned</span>}</div>
                  {activity.notes && !String(activity.notes).startsWith("Automatically linked to") && <p>{activity.notes}</p>}
                  <ActivityScheduleActions key={`${selectedUid}:${activity.id}`} admin uid={selectedUid} activity={activity} activities={activities} onReschedule={setSelectedDate}/>
                </MuiSurface>
              ))}
            </div>
          ) : <div className="empty-state compact-empty"><strong>No work on this day</strong></div>}
        </MuiSurface>
      </div>
    </AppShell>
  );
}

export default function AdminPlannerPage() {
  return <RequireAuth admin><AdminPlannerContent /></RequireAuth>;
}
