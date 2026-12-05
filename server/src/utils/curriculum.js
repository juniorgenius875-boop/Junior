import { randomUUID } from 'node:crypto';
import { questionFields, DIFFICULTIES } from './assessment.js';
import { normalizeClass } from './validation.js';
export const gradeKey = value => normalizeClass(value) || '10';
export function fail(message,status=400){const e=new Error(message);e.status=status;throw e;}
const text=(v,label,max=150,required=true)=>{if(typeof v!=='string'||v.trim().length>max||(required&&!v.trim()))fail(`${label} must be ${required?'1':'0'}–${max} characters`);return v.trim();};
const uniqueName=(list,name,except)=>{if(list.some(x=>x!==except&&x.name.toLowerCase()===name.toLowerCase()))fail('A subject with this name already exists (including archived subjects)',409);};
export function seededDocument(catalog){return {grade:catalog.grade,revision:0,academicYear:'',board:'',provisional:catalog.provisional,subjects:catalog.order.map(slug=>({...structuredClone(catalog.subjects[slug]),archived:false,chapters:catalog.subjects[slug].chapters.map(ch=>({...ch,archived:false}))})),skills:structuredClone(catalog.skills),questions:[]};}
export function activeCatalog(doc){const active=doc.subjects.filter(s=>!s.archived);return {grade:doc.grade,revision:doc.revision,academicYear:doc.academicYear,board:doc.board,provisional:doc.provisional,order:active.map(s=>s.slug),subjects:Object.fromEntries(active.map(s=>[s.slug,{...s,chapters:s.chapters.filter(c=>!c.archived)}])),skills:doc.skills.filter(k=>!k.archived&&active.some(s=>s.name===k.subject))};}
export function findChapter(catalog,id,slug){if(typeof id!=='string'||!id)return null;for(const key of catalog.order){if(slug&&slug!==key)continue;const subject=catalog.subjects[key];const chapter=subject.chapters.find(c=>c.id===id);if(chapter)return {subject,chapter};}return null;}
export function applyCurriculumAction(doc,body,idFactory=randomUUID){
 const out=structuredClone(doc);out.questions??=[];const {action,slug,chapterId}=body||{};
 const subject=out.subjects.find(s=>s.slug===slug);const chapter=subject?.chapters.find(c=>c.id===chapterId);
 const needSubject=()=>{if(!subject)fail('Subject not found',404);return subject;};
 const needChapter=()=>{needSubject();if(!chapter)fail('Chapter not found',404);return chapter;};
 const subjectFields=()=>({name:text(body.name,'Subject name'),short:text(body.short,'Short name',30)});
 const chapterFields=()=>{const target=body.target;if(typeof target!=='number'||!Number.isFinite(target)||target<0||target>100)fail('Target must be between 0 and 100');return {title:text(body.title,'Chapter title',250),section:text(body.section??'','Section',150,false),group:text(body.group??'','Group',100,false),target};};
 switch(action){
 case 'class.update': {const year=text(body.academicYear??'','Academic year',9,false);if(year&&(!/^\d{4}-\d{4}$/.test(year)||Number(year.slice(5))!==Number(year.slice(0,4))+1))fail('Academic year must use consecutive years, e.g. 2026-2027');out.academicYear=year;out.board=text(body.board??'','Board',100,false);break;}
 case 'subject.create': {if(out.subjects.length>=100)fail('Subject limit reached');const f=subjectFields();uniqueName(out.subjects,f.name);out.subjects.push({...f,slug:`subject-${idFactory()}`,archived:false,chapters:[]});break;}
 case 'subject.update': {needSubject();const f=subjectFields();uniqueName(out.subjects,f.name,subject);for(const skill of out.skills){if(skill.subject===subject.name)skill.subject=f.name;}Object.assign(subject,f);break;}
 case 'subject.archive': case 'subject.restore': needSubject().archived=action.endsWith('archive');break;
 case 'chapter.create': {needSubject();if(subject.archived)fail('Restore the subject before adding chapters',409);if(subject.chapters.length>=500)fail('Chapter limit reached');const f=chapterFields();if(subject.chapters.some(c=>c.title.toLowerCase()===f.title.toLowerCase()))fail('Chapter title already exists in this subject',409);subject.chapters.push({...f,id:`class-${out.grade}-chapter-${idFactory()}`,archived:false});break;}
 case 'chapter.update': {needChapter();const f=chapterFields();if(subject.chapters.some(c=>c!==chapter&&c.title.toLowerCase()===f.title.toLowerCase()))fail('Chapter title already exists in this subject',409);Object.assign(chapter,f);break;}
 case 'chapter.archive': case 'chapter.restore': needChapter().archived=action.endsWith('archive');break;
 case 'subject.move': case 'chapter.move': {const list=action==='subject.move'?out.subjects:needSubject().chapters;const item=action==='subject.move'?needSubject():needChapter();const from=list.indexOf(item);if(![-1,1].includes(body.direction))fail('Invalid direction');const to=from+body.direction;if(to<0||to>=list.length)fail('Item is already at the boundary');[list[from],list[to]]=[list[to],list[from]];break;}
 case 'skill.create': case 'skill.update': {
  const s=needSubject();if(s.archived)fail('Restore subject before editing skills',409);
  const existing=out.skills.find(k=>k.id===body.skillId);if(action==='skill.update'&&!existing)fail('Skill not found',404);
  if(existing&&existing.subject!==s.name)fail('Skill belongs to another subject');
  const name=text(body.name,'Skill name'),target=body.target;
  if(typeof target!=='number'||!Number.isFinite(target)||target<0||target>100)fail('Target must be between 0 and 100');
  if(out.skills.some(k=>k!==existing&&k.subject===s.name&&k.name.toLowerCase()===name.toLowerCase()))fail('Skill name already exists',409);
  if(action==='skill.create'){if(out.skills.length>=500)fail('Skill limit reached');out.skills.push({id:`class-${out.grade}-skill-${idFactory()}`,subject:s.name,name,target,archived:false});}else Object.assign(existing,{name,target});break;
 }
 case 'skill.archive': case 'skill.restore': {const k=out.skills.find(k=>k.id===body.skillId);if(!k)fail('Skill not found',404);k.archived=action==='skill.archive';break;}
 case 'question.create': case 'question.update': {
  const s=needSubject(),existing=out.questions.find(q=>q.id===body.questionId);if(s.archived)fail('Restore subject before editing questions',409);
  if(action==='question.update'&&!existing)fail('Question not found',404);
  const chapterId=body.chapterId||'';if(chapterId&&!s.chapters.some(c=>c.id===chapterId&&!c.archived))fail('Select an active chapter');
  if(!DIFFICULTIES.includes(body.difficulty)||(Number(out.grade)<=5&&body.difficulty==='Hard'))fail('Invalid difficulty for this class');
  const fields={...questionFields(body),subjectSlug:s.slug,chapterId,difficulty:body.difficulty};
  if(out.questions.some(q=>q!==existing&&q.subjectSlug===s.slug&&q.chapterId===chapterId&&q.difficulty===fields.difficulty&&q.question.toLowerCase()===fields.question.toLowerCase()))fail('Question already exists',409);
  if(action==='question.create'){if(out.questions.length>=500)fail('Question limit reached');out.questions.push({...fields,id:`class-${out.grade}-question-${idFactory()}`,archived:false});}else Object.assign(existing,fields);break;
 }
 case 'question.archive': case 'question.restore': {const q=out.questions.find(q=>q.id===body.questionId);if(!q)fail('Question not found',404);q.archived=action==='question.archive';break;}
 default:fail('Unknown curriculum operation');
 }
 // No operation deletes identifiers or progress. Renames and archive/restore retain IDs.
 out.revision=doc.revision+1;return out;
}
