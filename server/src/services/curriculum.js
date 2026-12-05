import { readFileSync } from 'node:fs';
import mongoose from 'mongoose';
import { User } from '../models/index.js';
import { CLASS_NUMBERS, normalizeClass } from '../utils/validation.js';
import { activeCatalog, applyCurriculumAction, fail, findChapter, gradeKey, seededDocument } from '../utils/curriculum.js';
const seed=JSON.parse(readFileSync(new URL('../data/curriculum-seed.json',import.meta.url),'utf8'));
const schema=new mongoose.Schema({_id:String,grade:{type:String,required:true,enum:CLASS_NUMBERS},revision:{type:Number,required:true},academicYear:String,board:String,provisional:Boolean,subjects:{type:[mongoose.Schema.Types.Mixed],default:[]},skills:{type:[mongoose.Schema.Types.Mixed],default:[]},questions:{type:[mongoose.Schema.Types.Mixed],default:[]},updatedBy:String},{collection:'curricula',timestamps:true,versionKey:false});
export const Curriculum=mongoose.models.Curriculum||mongoose.model('Curriculum',schema);
export async function getCurriculum(grade){
 const key=gradeKey(grade);const existing=await Curriculum.findById(key).lean();if(existing)return existing;
 const doc=seededDocument(seed.find(c=>c.grade===key));
 try{return await Curriculum.findOneAndUpdate({_id:key},{$setOnInsert:doc},{upsert:true,new:true,setDefaultsOnInsert:false}).lean();}catch(e){if(e.code===11000){const row=await Curriculum.findById(key).lean();if(row)return row;}throw e;}
}
export async function getAllCurricula(){return Promise.all(CLASS_NUMBERS.map(getCurriculum));}
export async function editCurriculum(grade,body,adminId){
 const row=await getCurriculum(grade);if(!Number.isSafeInteger(body?.revision)||body.revision!==row.revision)fail('Curriculum changed. Reload before saving.',409);
 const {grade:_,revision,academicYear,board,provisional,subjects,skills,questions}=applyCurriculumAction(row,body);
 const updated=await Curriculum.findOneAndUpdate({_id:grade,revision:row.revision},{$set:{revision,academicYear,board,provisional,subjects,skills,questions,updatedBy:String(adminId)}},{new:true,runValidators:true}).lean();if(!updated)fail('Curriculum changed. Reload before saving.',409);return updated;
}
export async function catalogForUser(uid){if(!mongoose.isValidObjectId(uid))fail('Invalid student ID');const user=await User.findById(uid).select('profile.grade role').lean();if(!user||user.role!=='student')fail('Student not found',404);const grade=normalizeClass(user.profile?.grade);if(!grade)fail('Select a class from 1 to 10 before creating study records',409);return activeCatalog(await getCurriculum(grade));}
export async function requireChapter(uid,id,slug){const catalog=await catalogForUser(uid);const match=findChapter(catalog,id,slug);if(!match)fail('Chapter is not active in the student’s current class',409);return match;}
