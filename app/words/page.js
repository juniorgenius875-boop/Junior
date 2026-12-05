"use client";


import { MuiAction, MuiInput, MuiSelect, MuiSurface, MuiTextarea } from '@/components/MuiUI';
import { formatCivilDate } from "@/lib/uiDate";
import DateTimeField from "@/components/DateTimeField";

import { useEffect, useMemo, useState } from "react";
import RequireAuth from "@/components/RequireAuth";
import AppShell from "@/components/AppShell";
import StatCard from "@/components/StatCard";
import { useAuth } from "@/components/AuthProvider";
import { useClassCatalog } from '@/components/CurriculumProvider';
import { addVocabularyWord, deleteVocabularyWord, watchVocabulary } from "@/lib/firestore";

function dateKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function startOfWeekKey() {
  const now = new Date();
  const day = now.getDay();
  now.setDate(now.getDate() - (day === 0 ? 6 : day - 1));
  return dateKey(now);
}

function displayDate(value) {
  if (!value) return "Date not entered";
  return formatCivilDate(value);
}

function WordsContent() {
  const { user,profile } = useAuth();
  const {subjects:SUBJECTS,order:SUBJECT_ORDER}=useClassCatalog(profile?.grade);
  const [words, setWords] = useState([]);
  const [search, setSearch] = useState("");
  const [subjectFilter, setSubjectFilter] = useState("All");
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!user?.uid) return undefined;
    return watchVocabulary(user.uid, setWords);
  }, [user?.uid]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return words.filter((item) => {
      const matchesSubject = subjectFilter === "All" || item.subject === subjectFilter;
      const haystack = `${item.word || ""} ${item.meaning || ""} ${item.exampleSentence || ""} ${item.subject || ""}`.toLowerCase();
      return matchesSubject && (!q || haystack.includes(q));
    });
  }, [words, search, subjectFilter]);

  const usedSubjects = new Set(words.map((x) => x.subject).filter(Boolean));
  const thisWeek = words.filter((x) => String(x.learnedOn || "") >= startOfWeekKey()).length;

  async function addWord(event) {
    event.preventDefault();
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const word = String(form.get("word") || "").trim();
    const meaning = String(form.get("meaning") || "").trim();
    if (!word || !meaning) {
      setError("Both the word and its meaning are required.");
      return;
    }

    setSaving(true);
    setError("");
    try {
      await addVocabularyWord(user.uid, {
        word,
        meaning,
        subject: String(form.get("subject") || "General"),
        learnedOn: String(form.get("learnedOn") || dateKey()),
        exampleSentence: String(form.get("exampleSentence") || "").trim(),
        notes: String(form.get("notes") || "").trim(),
      });
      formElement.reset();
      setShowForm(false);
    } catch (e) {
      setError(e?.message || "Unable to save the word.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <AppShell
      title="Words & Meanings"
      actions={<MuiAction className="primary-btn compact desktop-action" onClick={() => setShowForm((v) => !v)}>{showForm ? "Close" : "Add word"}</MuiAction>}
    >
      <section className="stats-grid three compact-stats">
        <StatCard label="Words learned" value={words.length} />
        <StatCard label="This week" value={thisWeek} tone="success" />
        <StatCard label="Subjects" value={usedSubjects.size} tone="purple" />
      </section>

      <MuiAction className="primary-btn mobile-add" onClick={() => setShowForm((v) => !v)}>{showForm ? "Close" : "Add word"}</MuiAction>

      {showForm && (
        <MuiSurface component="section" className="panel-card form-panel">
          <div className="section-heading"><h2>Add word & meaning</h2></div>
          <form className="vocab-form" onSubmit={addWord}>
            <div className="form-grid two">
              <label>Word<MuiInput name="word" autoFocus /></label>
              <label>Meaning<MuiInput name="meaning" /></label>
            </div>
            <div className="form-grid two">
              <label>Subject
                <MuiSelect name="subject" defaultValue="General">
                  <option>General</option>
                  {SUBJECT_ORDER.map((slug) => <option key={slug}>{SUBJECTS[slug].name}</option>)}
                </MuiSelect>
              </label>
              <label>Learned on<DateTimeField name="learnedOn" type="date" defaultValue={dateKey()} /></label>
            </div>
            <label>Example sentence<MuiTextarea name="exampleSentence" /></label>
            <label>Note<MuiTextarea name="notes" /></label>
            {error && <div className="error-box">{error}</div>}
            <div className="form-actions-right"><MuiAction type="button" className="ghost-btn compact" onClick={() => setShowForm(false)}>Cancel</MuiAction><MuiAction className="primary-btn compact" disabled={saving}>{saving ? "Saving…" : "Save word"}</MuiAction></div>
          </form>
        </MuiSurface>
      )}

      <MuiSurface component="section" className="panel-card">
        <div className="vocab-toolbar">
          <h2>{filtered.length} {filtered.length === 1 ? "word" : "words"}</h2>
          <div className="vocab-filters">
            <MuiInput className="search-input" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search" />
            <MuiSelect value={subjectFilter} onChange={(e) => setSubjectFilter(e.target.value)}>
              <option>All</option>
              <option>General</option>
              {SUBJECT_ORDER.map((slug) => <option key={slug}>{SUBJECTS[slug].name}</option>)}
            </MuiSelect>
          </div>
        </div>

        {filtered.length ? (
          <div className="vocab-grid">
            {filtered.map((item) => (
              <MuiSurface component="article" className="vocab-card vocab-card-clean" key={item.id}>
                <div className="vocab-card-top">
                  <div><div><small>{item.subject || "General"}</small><h3>{item.word}</h3></div></div>
                  <MuiAction className="danger-text" onClick={() => deleteVocabularyWord(user.uid, item.id)}>Delete</MuiAction>
                </div>
                <div className="meaning-box"><span>Meaning</span><p>{item.meaning}</p></div>
                {item.exampleSentence && <div className="example-box"><span>Example</span><p>“{item.exampleSentence}”</p></div>}
                {item.notes && <p className="vocab-note">{item.notes}</p>}
                <small className="vocab-date">{displayDate(item.learnedOn)}</small>
              </MuiSurface>
            ))}
          </div>
        ) : (
          <div className="empty-state compact-empty"><strong>No words found</strong></div>
        )}
      </MuiSurface>
    </AppShell>
  );
}

export default function WordsPage() {
  return <RequireAuth><WordsContent /></RequireAuth>;
}
