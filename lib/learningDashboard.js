import { normalizeClass } from './classes.js';
import { chapterMetrics, mockTestMetrics, priorityChapters } from './performance.js';

export function learningMode(grade) {
  const value = normalizeClass(grade);
  return !value ? 'legacy' : Number(value) <= 5 ? 'primary' : Number(value) <= 8 ? 'middle' : 'secondary';
}
export function businessToday(now = new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(now);
  const part = key => parts.find(p => p.type === key).value;
  return `${part('year')}-${part('month')}-${part('day')}`;
}
export function learningSummary(subjects, progress, settings) {
  const rows = subjects.flatMap(subject => subject.chapters.map(chapter => ({ subject, chapter, row: progress[chapter.id] || {} })));
  const studied = rows.filter(({row}) => Boolean(row.firstCutActual)).length;
  const reviewed = rows.filter(({row}) => Boolean(row.rev2Actual)).length;
  const revised = rows.filter(({row}) => Boolean(row.rev3Actual)).length;
  const started = rows.filter(({row}) => row.firstCutActual || row.rev2Actual || row.rev3Actual || chapterMetrics(row,settings).latest !== null).length;
  return { total: rows.length, studied, reviewed, revised, started, coverage: rows.length ? studied / rows.length * 100 : null };
}
export function dailyPlan(activities, today) {
  const day = activities.filter(a => a.scheduledDate === today);
  const done = a => (a.storedStatus || a.status) === 'COMPLETED';
  const sort = (a,b) => String(a.scheduledDate).localeCompare(String(b.scheduledDate)) || String(a.startTime || '99:99').localeCompare(String(b.startTime || '99:99')) || String(a.id).localeCompare(String(b.id));
  return { total: day.length, completed: day.filter(done).length, today: day.slice().sort((a,b)=>Number(done(a))-Number(done(b))||sort(a,b)), overdue: activities.filter(a=>/^\d{4}-\d{2}-\d{2}$/.test(a.scheduledDate||'') && a.scheduledDate < today && !done(a)).sort(sort), upcoming: activities.filter(a=>/^\d{4}-\d{2}-\d{2}$/.test(a.scheduledDate||'') && a.scheduledDate > today && !done(a)).sort(sort) };
}
export function learningPriorities(subjects, progress, settings, mode, limit=4) {
  const items = priorityChapters(subjects,progress,settings,Infinity).filter(item => !['Mastered','Board Ready'].includes(item.metrics.readiness));
  return (mode === 'primary' ? items.slice().sort((a,b)=>Number(Boolean(a.progress.firstCutActual))-Number(Boolean(b.progress.firstCutActual)) || b.priority-a.priority) : items).slice(0,limit);
}
export function scoredTestHistory(tests, settings, limit=6) {
  return tests.map(test=>({test,score:mockTestMetrics(test,settings).scorePercent})).filter(({score})=>score!==null && Number.isFinite(score) && score>=0 && score<=100).sort((a,b)=>String(b.test.date||'').localeCompare(String(a.test.date||''))).slice(0,limit);
}
export function chapterHref(subject, chapter) { return `/subjects/${encodeURIComponent(subject.slug)}#chapter-${encodeURIComponent(chapter.id)}`; }
export function stageLabels(mode) { return mode === 'secondary' || mode === 'legacy' ? ['First Cut','Second Cut','Third Cut'] : ['Learn','Review','Practise']; }
export function learningStatus(status,mode) { if(mode==='secondary'||mode==='legacy')return status; return ({'Board Ready':'Ready','Mastered':'Mastered','Weak':'Needs practice','Developing':'Learning','Not Started':'Not started','No Data':'No scores yet','Attention':'Needs practice','Needs Revision':'Review needed'})[status]||status; }
