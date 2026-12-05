import {scheduleError,conflicts,validDate} from './schedule-core.mjs';
import {fail} from './curriculum.js';
import {StudyActivity} from '../models/index.js';
export function validateSchedule(values,allowEmpty=false){const error=scheduleError(values,allowEmpty);if(error)fail(error,400);}
export function validateActual(value){if(value!==''&&value!==null&&!validDate(value))fail('Enter a valid completion date',400);}
export async function checkConflict(uid,values,excluded=[]){if(!values.startTime||!values.endTime)return;const rows=await StudyActivity.find({userId:uid,scheduledDate:values.scheduledDate}).lean();const match=conflicts(values,rows,excluded)[0];if(match)fail(`Schedule overlaps with ${match.title||'another activity'}. Choose a different time.`,409);}
export function sameSchedule(a,b){return ['scheduledDate','startTime','endTime'].every(k=>(a?.[k]||'')===(b?.[k]||''));}
