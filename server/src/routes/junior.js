import {createWindowLimiter} from '../utils/release.js';
import { Router } from 'express';
import mongoose from 'mongoose';
import { randomInt } from 'node:crypto';
import { evidenceFor } from '../services/learning-intelligence.js';
import { studentGrade, modelInputs, validateModelOutput, studyPlan, tutorScope, tutorMessage, conversationValid, redactContact } from '../utils/learning-intelligence.js';
import { getCurriculum } from '../services/curriculum.js';
import { activeCatalog,fail } from '../utils/curriculum.js';
import { assessmentScope,bankQuestions,generatedQuestions,publicAttempt,evaluateAttempt,questionCount,questionFields } from '../utils/assessment.js';
import { requireAuth } from '../middleware/auth.js';
import { StudentProgress, TestResult, ChatHistory, ActivityLog, AssessmentAttempt } from '../models/index.js';
import { predict } from '../services/prediction.js';
import { tutorReply, providerStatus } from '../services/tutor.js';
import { plain } from '../utils/serialize.js';
import { recordActivity } from '../services/activity.js';


const router = Router();
router.use(requireAuth);
const limitAI=createWindowLimiter({limit:20,windowMs:60000});
function aiLimit(req,res,next){const state=limitAI(String(req.user._id));if(!state.allowed)return res.set('Retry-After',String(state.retryAfter)).status(429).json({message:'Too many AI requests. Try again shortly.'});next();}

router.get('/predictions/evidence',async(req,res,next)=>{try{res.set('Cache-Control','no-store');res.json(await evidenceFor(req.user));}catch(e){next(e);}});
function experimental(req){const grade=studentGrade(req.user),inputs=modelInputs(req.body,grade);return {grade,inputs,result:validateModelOutput(predict(inputs))};}
router.post('/predictions/predict',(req,res,next)=>{try{const {grade,result}=experimental(req);res.json({...result,grade,experimental:true});}catch(e){next(e);}});
router.post('/predictions/recommend',async(req,res,next)=>{try{const evidence=await evidenceFor(req.user);res.json({grade:evidence.grade,recommended_topics:evidence.priorities.map(p=>p.chapterTitle),recommended_interventions:['Review the suggested chapters and discuss any persistent learning difficulties with a teacher.'],basis:'recorded-learning-evidence'});}catch(e){next(e);}});
router.post('/progress',async(req,res,next)=>{try{const {grade,inputs,result}=experimental(req);const row=await StudentProgress.create({...inputs,grade,experimental:true,model_version:'legacy-v1',user_id:req.user._id,risk_level:result.risk_level,pass_probability:result.final_pass_probability,fail_probability:result.final_fail_probability,total_predicted_marks:result.final_marks_prediction});try{await recordActivity(req.user,'prediction_saved','/prediction',{experimental:true});}catch{console.warn('Prediction activity log failed');}res.status(201).json(plain(row,{keepUserId:false}));}catch(e){next(e);}});
router.get('/progress', async (req,res,next)=>{try{const limit=Math.min(500,Math.max(1,Number(req.query.limit||100)));const rows=await StudentProgress.find({user_id:req.user._id}).sort({created_at:-1}).limit(limit).lean();res.json(rows.map(x=>plain(x,{keepUserId:false})));}catch(e){next(e);}});
router.get('/progress/latest', async (req,res,next)=>{try{const row=await StudentProgress.findOne({user_id:req.user._id}).sort({created_at:-1}).lean();res.json(row?plain(row,{keepUserId:false}):null);}catch(e){next(e);}});

// A single result per private attempt, enforced by the existing unique MongoDB _id.
router.post('/tests/results', async (req,res,next)=>{try{
 const {attemptId,answers}=req.body||{};if(typeof attemptId!=='string'||!mongoose.isValidObjectId(attemptId))fail('A valid assessment attempt is required');
 const owner={_id:attemptId,user_id:req.user._id};const previous=await TestResult.findOne(owner).lean();if(previous)return res.json(plain(previous,{keepUserId:false}));
 const attempt=await AssessmentAttempt.findOne(owner).lean();if(!attempt)fail('Assessment attempt not found or expired',404);if(+new Date(attempt.expiresAt)<=Date.now())fail('Assessment has expired. Start a new one.',409);
 const result=evaluateAttempt(attempt,answers);const {grade,subjectSlug,chapterId,chapterTitle,test_type,difficulty,provider}=attempt;
 let row;try{row=await TestResult.create({_id:attempt._id,user_id:req.user._id,grade,subjectSlug,chapterId,chapterTitle,test_type,difficulty,provider,server_verified:true,...result});}catch(e){if(e.code!==11000)throw e;row=await TestResult.findOne(owner);if(!row)throw e;return res.json(plain(row,{keepUserId:false}));}
 try{await recordActivity(req.user,'test_completed','/test-corner',{test_type,difficulty,score:result.score,total_marks:result.total_marks});}catch(e){console.warn('Assessment activity log failed',e.message);}
 res.status(201).json(plain(row,{keepUserId:false}));
}catch(e){next(e);}});
router.get('/tests/attempts/:id',async(req,res,next)=>{try{if(!mongoose.isValidObjectId(req.params.id))fail('Invalid attempt ID');const query={_id:req.params.id,user_id:req.user._id};const result=await TestResult.findOne(query).lean();if(result)return res.json({result:plain(result,{keepUserId:false})});const row=await AssessmentAttempt.findOne({...query,expiresAt:{$gt:new Date()}}).lean();if(!row)fail('Assessment attempt not found or expired',404);res.json(publicAttempt(row));}catch(e){next(e);}});
router.get('/tests/results', async (req,res,next)=>{try{const limit=Math.min(200,Math.max(1,Number(req.query.limit||50)));const rows=await TestResult.find({user_id:req.user._id}).sort({created_at:-1}).limit(limit).lean();res.json(rows.map(x=>plain(x,{keepUserId:false})));}catch(e){next(e);}});

router.post('/activity/track', async (req,res,next)=>{try{const action=String(req.body.action||'').slice(0,50);if(!action)return res.status(400).json({message:'Action is required'});await recordActivity(req.user,action,req.body.page||null,req.body.metadata||{},action!=='heartbeat');res.json({ok:true});}catch(e){next(e);}});

router.get('/ai/providers',(_req,res)=>res.json(providerStatus()));
router.get('/ai/chat/history',async(req,res,next)=>{try{const grade=studentGrade(req.user),conversationId=req.query.conversationId;if(!conversationValid(conversationId))fail('Invalid conversation ID');const rows=await ChatHistory.find({user_id:req.user._id,grade,conversationId}).sort({created_at:-1,_id:-1}).limit(30).lean();res.set('Cache-Control','no-store');res.json(rows.reverse().map(r=>({id:String(r._id),question:r.question,reply:r.reply,provider:r.provider,status:r.status,sources:r.sources||[]})));}catch(e){next(e);}});
router.post('/ai/chat',aiLimit,async(req,res,next)=>{try{
 const grade=studentGrade(req.user),conversationId=req.body?.conversationId;if(!conversationValid(conversationId))fail('Invalid conversation ID');const question=tutorMessage(req.body?.message),message=redactContact(question);const catalog=activeCatalog(await getCurriculum(grade)),scope=tutorScope(catalog,req.body);const previous=await ChatHistory.find({user_id:req.user._id,grade,conversationId,subjectSlug:scope.subjectSlug,chapterId:scope.chapterId,status:'ok'}).sort({created_at:-1,_id:-1}).limit(3).lean();const history=previous.reverse().flatMap(r=>[{role:'user',content:r.question},{role:'assistant',content:r.reply}]);
 const context=`Class ${grade}; subject ${scope.subject}; chapter ${scope.chapterTitle||'not selected'}. Active topics: ${scope.subjectSlug?catalog.subjects[scope.subjectSlug].chapters.map(c=>c.title).slice(0,25).join('; '):catalog.order.map(k=>catalog.subjects[k].name).join(', ')}.`;
 const answer=await tutorReply(message,context,{grade,subjectSlug:scope.subjectSlug,history});const row=await ChatHistory.create({user_id:req.user._id,grade,conversationId,...scope,question:message,reply:answer.reply,provider:answer.provider,status:answer.status,sources:answer.sources||[],latency_ms:answer.latency_ms});try{await recordActivity(req.user,'ai_question','/ai-tutor',{provider:answer.provider});}catch{console.warn('Tutor activity log failed');}res.set('Cache-Control','no-store');res.json({...answer,question:message,id:String(row._id),multi_agent:false,agents:[answer.provider]});
}catch(e){next(e);}});
function shuffled(items){const out=[...items];for(let i=out.length-1;i>0;i--){const j=randomInt(i+1);[out[i],out[j]]=[out[j],out[i]];}return out;}
router.post('/ai/tests/generate',aiLimit, async(req,res,next)=>{try{
 if(req.user.role!=='student')fail('Student access required',403);
 const doc=await getCurriculum(studentGrade(req.user)),catalog=activeCatalog(doc),scope=assessmentScope(catalog,req.body),count=questionCount(scope.grade);
 let rows=shuffled(bankQuestions(doc,catalog,scope)).slice(0,count),provider='question-bank';
 if(rows.length<count){
  const subject=catalog.subjects[scope.subjectSlug];const topics=scope.chapterId?[scope.chapterTitle]:subject.chapters.map(c=>c.title).slice(0,30);
  if(!topics.length)fail('No active learning topics are available for this subject',409);
  const prompt=`Generate exactly ${count} ${scope.difficulty} MCQs for Class ${scope.grade}, subject ${scope.test_type}, topics ${JSON.stringify(topics)}. Use age-appropriate language and content. Return only a JSON array with question, options (four distinct strings), and correct_answer (one option exactly). No personal data, unsafe content, or unrelated topics.`;
  const reply=await tutorReply(prompt,`Class ${scope.grade} assessment generation`,{useLocal:false,grade:scope.grade,purpose:'assessment'});const generated=generatedQuestions(reply.reply,count);
  if(generated){rows=generated;provider=reply.provider;}
  else if(!rows.length)fail('No suitable questions available. Ask your administrator to add questions or try another topic or difficulty.',409);
 }
 const questions=rows.map((q,i)=>{const clean=questionFields(q);return {...clean,id:String(i+1),options:shuffled(clean.options)};});
 const row=await AssessmentAttempt.create({...scope,user_id:req.user._id,provider,questions,expiresAt:new Date(Date.now()+24*60*60*1000)});res.set('Cache-Control','no-store');res.json(publicAttempt(row));
}catch(e){next(e);}});
router.post('/ai/tests/analyze',aiLimit,async(req,res,next)=>{try{const id=req.body?.attemptId;if(typeof id!=='string'||!mongoose.isValidObjectId(id))fail('A saved assessment ID is required');const result=await TestResult.findOne({_id:id,user_id:req.user._id}).lean();if(!result)fail('Assessment result not found',404);const pct=Math.round(result.score/Math.max(1,result.total_marks)*100);res.json({percentage:pct,level:pct>=80?'Strong':pct>=60?'Developing':'Needs support',message:pct>=80?'Good work. Try another topic.':pct>=60?'Review the missed questions.':'Revisit the fundamentals and practise again.',review_areas:result.wrong_answers||[]});}catch(e){next(e);}});

router.post('/ai/study-plan',async(req,res,next)=>{try{const evidence=await evidenceFor(req.user);res.json({grade:evidence.grade,analysis:'Suggested from recorded learning evidence and active curriculum; review before scheduling.',priority_topics:evidence.priorities,seven_day_plan:studyPlan(evidence),sources:['Current curriculum','Recorded chapter progress']});}catch(e){next(e);}});
router.post('/ai/evaluate-answer',aiLimit,async(req,res,next)=>{try{const grade=studentGrade(req.user),question=tutorMessage(req.body?.question),answer=tutorMessage(req.body?.student_answer);const result=await tutorReply(`Question: ${question}\nStudent answer: ${answer}\nExplain the concept and provide supportive feedback.`,`Class ${grade}`,{grade,useLocal:false,purpose:'evaluation'});res.json({feedback:result.reply,sources:result.sources||[],provider:result.provider,status:result.status});}catch(e){next(e);}});

export default router;
