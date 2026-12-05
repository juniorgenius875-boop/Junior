import { ChapterProgress, SkillProgress, TestResult, MockTest } from '../models/index.js';
import { getCurriculum } from './curriculum.js';
import { activeCatalog } from '../utils/curriculum.js';
import { learningEvidence, studentGrade } from '../utils/learning-intelligence.js';
export async function evidenceFor(user){const grade=studentGrade(user),uid=user._id;const [doc,chapters,skills,tests,mocks]=await Promise.all([getCurriculum(grade),ChapterProgress.find({userId:uid}).lean(),SkillProgress.find({userId:uid}).lean(),TestResult.find({user_id:uid,grade,server_verified:true}).sort({created_at:-1}).limit(200).lean(),MockTest.find({userId:uid,grade}).sort({date:-1}).limit(200).lean()]);return learningEvidence(activeCatalog(doc),{chapters,skills,tests,mocks});}
