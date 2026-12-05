export const CLASS_NUMBERS = Object.freeze(Array.from({ length: 10 }, (_, i) => String(i + 1)));
export function normalizeClass(value) {
  const match = String(value ?? '').trim().match(/^(?:(?:class|grade)\s*)?(10|[1-9])$/i);
  return match ? match[1] : null;
}
export function pickFields(input, keys) {
  const source = input && typeof input === 'object' && !Array.isArray(input) ? input : {};
  return Object.fromEntries(keys.filter(key => Object.hasOwn(source,key)).map(key => [key,source[key]]));
}
export const chapterFields = ['firstCutPlanned','firstCutActual','firstCutStartTime','firstCutEndTime','rev2Planned','rev2Actual','rev2StartTime','rev2EndTime','rev3Planned','rev3Actual','rev3StartTime','rev3EndTime','test1','test2','test3','mainWeakness','actionRequired'];
export const skillFields = ['test1','test2','test3','notes'];
export const mockFields = ['date','subjects','chapterIds','paperSource','marksObtained','totalMarks','target','timeTaken','unattemptedMarks','carelessLoss','conceptLoss','timeMgmtLoss','otherLoss','mainLearning','nextAction','subject','chapters','chapter'];
export const activityFields = ['title','subject','subjectSlug','chapterId','chapterTitle','activityType','scheduledDate','startTime','endTime','status','notes','priority'];
export const wordFields = ['word','meaning','subject','learnedOn','exampleSentence','notes'];
export const settingsFields = ['defaultTarget','boardReadyThreshold','masteredThreshold','goodThreshold','weakThreshold','delayWarningDays'];
export const allowedStatuses = ['NOT_STARTED','IN_PROGRESS','COMPLETED','MISSED','PENDING'];
export function validStatus(value) { return allowedStatuses.includes(value); }
export function validScore(value) { return value === null || value === '' || (typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= 100); }
// Flexible legacy records must never accept document metadata or ownership from clients.
export function safeRecord(input) {
  const blocked = new Set(['_id','id','__v','userId','user_id','createdAt','updatedAt','created_at','updated_at','__proto__','constructor','prototype']);
  return Object.fromEntries(Object.entries(input || {}).filter(([key]) => !blocked.has(key) && !key.includes('.') && !key.startsWith('$')));
}
