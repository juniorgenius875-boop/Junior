import { createHash } from 'node:crypto';
import { fail, findChapter } from './curriculum.js';
import { validDate, istDate } from './schedule-core.mjs';
export const DIFFICULTIES = ['Easy','Medium','Hard'];
export const questionCount = grade => Number(grade)<=5 ? 3 : 5;
const cleanText=(v,max)=>typeof v==='string'&&v.trim().length>0&&v.trim().length<=max?v.trim():null;
export function questionFields(q){
 const question=cleanText(q?.question,1000),options=Array.isArray(q?.options)?q.options.map(v=>cleanText(v,300)):[],correct_answer=cleanText(q?.correct_answer,300);
 if(!question||options.length!==4||options.some(v=>!v)||new Set(options.map(v=>v.toLowerCase())).size!==4||!options.includes(correct_answer))fail('Each question needs four distinct options and a correct answer matching one option');
 return {question,options,correct_answer};
}
export function assessmentScope(catalog,body){
 const subjectSlug=body?.subjectSlug,chapterId=body?.chapterId||'',difficulty=body?.difficulty;
 if(typeof subjectSlug!=='string'||!catalog.order.includes(subjectSlug))fail('Select an active subject from your class');
 if(typeof chapterId!=='string'||(chapterId&&!findChapter(catalog,chapterId,subjectSlug)))fail('Select an active chapter in this subject');
 if(!DIFFICULTIES.includes(difficulty))fail('Select a valid difficulty');
 if(Number(catalog.grade)<=5&&difficulty==='Hard')fail('Choose Easy or Medium for primary learning');
 return {grade:catalog.grade,subjectSlug,chapterId,difficulty,test_type:catalog.subjects[subjectSlug].name,chapterTitle:chapterId?findChapter(catalog,chapterId,subjectSlug).chapter.title:''};
}
export function bankQuestions(doc,catalog,scope){const seen=new Set();return (doc.questions||[]).filter(q=>{if(q.archived||q.subjectSlug!==scope.subjectSlug||q.difficulty!==scope.difficulty||(q.chapterId&&!findChapter(catalog,q.chapterId,q.subjectSlug))||(scope.chapterId&&q.chapterId!==scope.chapterId))return false;const key=q.question.trim().toLowerCase();if(seen.has(key))return false;seen.add(key);return true;});}
export function generatedQuestions(raw,count){try{const match=String(raw).match(/\[[\s\S]*\]/);const arr=JSON.parse(match?.[0]||'null');if(!Array.isArray(arr)||arr.length!==count)return null;const rows=arr.map(questionFields);return new Set(rows.map(q=>q.question.toLowerCase())).size===count?rows:null;}catch{return null;}}
export function publicAttempt(row){return {attemptId:String(row._id),grade:row.grade,subjectSlug:row.subjectSlug,chapterId:row.chapterId,chapterTitle:row.chapterTitle,test_type:row.test_type,difficulty:row.difficulty,provider:row.provider,expiresAt:row.expiresAt,questions:row.questions.map(q=>({id:q.id,question:q.question,options:q.options}))};}
export function evaluateAttempt(row,answers){
 if(!answers||typeof answers!=='object'||Array.isArray(answers)||Object.keys(answers).length!==row.questions.length)fail('Answer every question before submitting');
 const review=row.questions.map(q=>{if(!Object.hasOwn(answers,q.id)||!q.options.includes(answers[q.id]))fail('Select a valid answer for every question');return {id:q.id,question:q.question,options:q.options,selected:answers[q.id],correct_answer:q.correct_answer,correct:answers[q.id]===q.correct_answer};});
 return {score:review.filter(q=>q.correct).length,total_marks:review.length,wrong_answers:review.filter(q=>!q.correct).map(q=>q.question),review};
}
export const LOSS_FIELDS=['unattemptedMarks','carelessLoss','conceptLoss','timeMgmtLoss','otherLoss'];
export function mockValidation(v,today=istDate()){
 if(!validDate(v.date)||v.date>today)return 'Select a valid test date, no later than today';
 if(!cleanText(v.paperSource,250))return 'Enter a paper or source (up to 250 characters)';
 const number=x=>typeof x==='number'&&Number.isFinite(x)&&x>=0;
 if(!number(v.totalMarks)||v.totalMarks<=0||!number(v.marksObtained)||v.marksObtained>v.totalMarks)return 'Marks obtained must be between zero and total marks; total marks must be positive';
 if(v.target!=null&&(!number(v.target)||v.target>100))return 'Target must be between 0 and 100';
 if(v.timeTaken!=null&&!number(v.timeTaken))return 'Time taken cannot be negative';
 if(LOSS_FIELDS.some(k=>v[k]!=null&&!number(v[k])))return 'Marks lost must be non-negative numbers';
 if(LOSS_FIELDS.reduce((s,k)=>s+(v[k]??0),0)>v.totalMarks-v.marksObtained+1e-8)return 'Categorized marks lost cannot exceed total marks lost';
 for(const k of ['mainLearning','nextAction'])if(v[k]!=null&&(typeof v[k]!=='string'||v[k].length>2000))return 'Learning notes must be text up to 2000 characters';
 return '';
}

export function mockSubmissionId(uid,key){if(typeof key!=='string'||! /^(?:[a-f0-9]{32}|[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12})$/i.test(key))fail('Invalid submission key');return createHash('sha256').update(`${uid}:mock:${key.toLowerCase()}`).digest('hex').slice(0,24);}
