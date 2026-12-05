"use client";


import { MuiAction, MuiInput, MuiTextarea } from '@/components/MuiUI';
import DateTimeField from "@/components/DateTimeField";

import { useMemo, useState, useEffect, useRef } from "react";
import { addMockTest } from "@/lib/firestore";
import { mockTestMetrics } from "@/lib/performance";
import { pct } from "@/lib/format";
import { useClassCatalog } from '@/components/CurriculumProvider';
import { useAuth } from '@/components/AuthProvider';

const initial = {
  date: "",
  subjects: [],
  chapterIds: [],
  paperSource: "",
  marksObtained: "",
  totalMarks: "80",
  target: "90",
  timeTaken: "",
  unattemptedMarks: "0",
  carelessLoss: "0",
  conceptLoss: "0",
  timeMgmtLoss: "0",
  otherLoss: "0",
  mainLearning: "",
  nextAction: "",
};

function chapterOptionsFor(subjectNames,catalog) {
  const {subjects:SUBJECTS,order:SUBJECT_ORDER}=catalog;
  return SUBJECT_ORDER
    .map((slug) => SUBJECTS[slug])
    .filter((subject) => subjectNames.includes(subject.name))
    .flatMap((subject) =>
      subject.chapters.map((chapter) => ({
        id: chapter.id,
        title: chapter.title,
        subject: subject.name,
      })),
    );
}

export default function MockTestForm({ uid, settings, onDone, heading = "Add mock test", createdByAdmin = null,grade }) {
  const {profile}=useAuth();
  const catalog=useClassCatalog(grade??profile?.grade);
  const {subjects:SUBJECTS,order:SUBJECT_ORDER}=catalog;
  const [form, setForm] = useState(() => ({
    ...initial,
    target: String(settings?.defaultTarget ?? initial.target),
    subjects: SUBJECT_ORDER.slice(0,1).map(slug=>SUBJECTS[slug].name),
  }));
  const [saving, setSaving] = useState(false);
  const flight=useRef(false),submission=useRef(null);
  const [error, setError] = useState("");
  const metrics = useMemo(() => mockTestMetrics(form, settings), [form, settings]);
  const chapterOptions = useMemo(() => chapterOptionsFor(form.subjects,catalog), [form.subjects,catalog]);

  useEffect(()=>{setForm(prev=>{const names=prev.subjects.filter(name=>catalog.order.some(slug=>catalog.subjects[slug].name===name));const subjects=names.length?names:catalog.order.slice(0,1).map(slug=>catalog.subjects[slug].name);const valid=new Set(chapterOptionsFor(subjects,catalog).map(x=>x.id));return {...prev,subjects,chapterIds:prev.chapterIds.filter(id=>valid.has(id))};});},[catalog]);
  function set(key, value) { setForm((prev) => ({ ...prev, [key]: value })); }

  function toggleSubject(subjectName) {
    setForm((prev) => {
      const alreadySelected = prev.subjects.includes(subjectName);
      let subjects = alreadySelected
        ? prev.subjects.filter((item) => item !== subjectName)
        : [...prev.subjects, subjectName];

      if (!subjects.length) subjects = [subjectName];

      const validIds = new Set(chapterOptionsFor(subjects,catalog).map((item) => item.id));
      return {
        ...prev,
        subjects,
        chapterIds: prev.chapterIds.filter((id) => validIds.has(id)),
      };
    });
  }

  function toggleChapter(chapterId) {
    setForm((prev) => ({
      ...prev,
      chapterIds: prev.chapterIds.includes(chapterId)
        ? prev.chapterIds.filter((id) => id !== chapterId)
        : [...prev.chapterIds, chapterId],
    }));
  }

  async function submit(event) {
    event.preventDefault();
    if(flight.current)return;flight.current=true;setSaving(true);
    setError("");
    try {
      if(!form.subjects.length)throw new Error("Select at least one active subject");
      const numericKeys = ["marksObtained","totalMarks","target","timeTaken","unattemptedMarks","carelessLoss","conceptLoss","timeMgmtLoss","otherLoss"];
      const values = { ...form };
      numericKeys.forEach((key) => { values[key] = values[key] === "" ? null : Number(values[key]); });

      const chapterMap = new Map(chapterOptions.map((item) => [item.id, item]));
      const selectedChapters = values.chapterIds
        .map((id) => chapterMap.get(id))
        .filter(Boolean);

      values.subject = values.subjects.join(", ");
      values.chapters = selectedChapters.map((item) => item.title);
      values.chapter = values.chapters.length ? values.chapters.join(", ") : "Full syllabus";
      values.chapterIds = selectedChapters.map((item) => item.id);

      if (createdByAdmin) {
        values.createdByAdmin = true;
        values.createdByUid = String(createdByAdmin.uid || "");
        values.createdByName = String(createdByAdmin.name || "Admin");
      }

      const lost=["unattemptedMarks","carelessLoss","conceptLoss","timeMgmtLoss","otherLoss"].reduce((sum,k)=>sum+(values[k]??0),0);
      if(values.totalMarks<=0||values.marksObtained===null||values.marksObtained<0||values.marksObtained>values.totalMarks)throw new Error('Marks obtained must be between zero and total marks');
      if(lost>values.totalMarks-values.marksObtained+1e-8)throw new Error('Categorized marks lost cannot exceed total marks lost');
      const payload=JSON.stringify(values);if(submission.current?.payload!==payload){const bytes=crypto.getRandomValues(new Uint8Array(16));submission.current={payload,key:Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('')};}
      await addMockTest(uid, values, submission.current.key);submission.current=null;
      setForm({ ...initial, subjects: SUBJECT_ORDER.slice(0,1).map(slug=>SUBJECTS[slug].name), target: String(settings.defaultTarget) });
      onDone?.();
    } catch (err) {
      setError(err?.message || "Unable to save this mock test.");
    } finally { flight.current=false;setSaving(false); }
  }

  return (
    <form className="mock-form" onSubmit={submit}>
      <div className="section-heading"><h2>{heading}</h2></div>
      <fieldset disabled={saving} className="mock-fields">

      <div className="form-grid three">
        <label>Date<DateTimeField type="date" required value={form.date} onChange={(e) => set("date", e.target.value)} /></label>
        <label>Paper / source<MuiInput required maxLength={250} value={form.paperSource} onChange={(e) => set("paperSource", e.target.value)} /></label>
        <label>Time taken (min)<MuiInput type="number" step="any" min="0" value={form.timeTaken} onChange={(e) => set("timeTaken", e.target.value)} /></label>
      </div>

      <div className="multi-subject-field">
        <span className="field-label">Subjects</span>
        <div className="multi-subject-options">
          {SUBJECT_ORDER.map((slug) => {
            const name = SUBJECTS[slug].name;
            const checked = form.subjects.includes(name);
            return (
              <label className={checked ? "subject-check active" : "subject-check"} key={slug}>
                <MuiInput type="checkbox" checked={checked} onChange={() => toggleSubject(name)} />
                <span>{name}</span>
              </label>
            );
          })}
        </div>
      </div>

      <div className="chapter-multi-field">
        <span className="field-label">Chapters</span>
        <div className="chapter-options-list">
          {chapterOptions.map((chapter) => {
            const checked = form.chapterIds.includes(chapter.id);
            return (
              <label className={checked ? "chapter-check active" : "chapter-check"} key={chapter.id}>
                <MuiInput type="checkbox" checked={checked} onChange={() => toggleChapter(chapter.id)} />
                <span><small>{chapter.subject}</small>{chapter.title}</span>
              </label>
            );
          })}
        </div>
      </div>

      <div className="form-grid four">
        <label>Marks obtained<MuiInput type="number" step="any" min="0" required value={form.marksObtained} onChange={(e) => set("marksObtained", e.target.value)} /></label>
        <label>Total marks<MuiInput type="number" step="any" min="1" required value={form.totalMarks} onChange={(e) => set("totalMarks", e.target.value)} /></label>
        <label>Target %<MuiInput type="number" step="any" min="0" max="100" value={form.target} onChange={(e) => set("target", e.target.value)} /></label>
        <label>Unattempted<MuiInput type="number" step="any" min="0" value={form.unattemptedMarks} onChange={(e) => set("unattemptedMarks", e.target.value)} /></label>
      </div>

      <div className="loss-box">
        <div className="loss-box-title"><strong>Marks lost</strong><span>{metrics.totalMarksLost} marks</span></div>
        <div className="form-grid four">
          <label>Careless<MuiInput type="number" step="any" min="0" value={form.carelessLoss} onChange={(e) => set("carelessLoss", e.target.value)} /></label>
          <label>Concept<MuiInput type="number" step="any" min="0" value={form.conceptLoss} onChange={(e) => set("conceptLoss", e.target.value)} /></label>
          <label>Time management<MuiInput type="number" step="any" min="0" value={form.timeMgmtLoss} onChange={(e) => set("timeMgmtLoss", e.target.value)} /></label>
          <label>Other<MuiInput type="number" step="any" min="0" value={form.otherLoss} onChange={(e) => set("otherLoss", e.target.value)} /></label>
        </div>
      </div>

      <div className="form-grid two">
        <label>Main learning<MuiTextarea maxLength={2000} rows="3" value={form.mainLearning} onChange={(e) => set("mainLearning", e.target.value)} /></label>
        <label>Next action<MuiTextarea maxLength={2000} rows="3" value={form.nextAction} onChange={(e) => set("nextAction", e.target.value)} /></label>
      </div>

      <div className="mock-preview mock-preview-clean">
        <div><span>Score</span><strong>{metrics.scorePercent === null ? "—" : pct(metrics.scorePercent, 1)}</strong></div>
        <div><span>Gap</span><strong>{metrics.gap === null ? "—" : `${metrics.gap > 0 ? "+" : ""}${metrics.gap.toFixed(1)} pp`}</strong></div>
        <div><span>Potential</span><strong>{metrics.executionPotential === null ? "—" : pct(metrics.executionPotential, 1)}</strong></div>
        <MuiAction className="primary-btn" disabled={saving}>{saving ? "Saving…" : "Save test"}</MuiAction>
      </div>
      </fieldset>
      {error && <div className="error-box" role="alert">{error}</div>}
    </form>
  );
}
