export function istDate(now=new Date()) {
  const p=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(now);
  return ['year','month','day'].map(k=>p.find(x=>x.type===k).value).join('-');
}
export function validDate(v) {
  if(typeof v!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(v))return false;
  const d=new Date(`${v}T00:00:00Z`);return Number.isFinite(+d)&&d.toISOString().slice(0,10)===v;
}
export const validTime=v=>typeof v==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(v);
export function scheduleError({scheduledDate,startTime='',endTime=''},allowEmpty=false) {
  if(!scheduledDate&&allowEmpty){if(startTime||endTime)return 'Select a date before entering times';return '';}
  if(!validDate(scheduledDate))return 'Select a valid activity date';
  if((startTime!==''&&!validTime(startTime))||(endTime!==''&&!validTime(endTime)))return 'Enter valid times';
  if(Boolean(startTime)!==Boolean(endTime))return 'Enter both start and end times, or leave both empty';
  if(startTime&&endTime<=startTime)return 'End time must be after start time on the same day';
  return '';
}
export function overlaps(a,b){return a.scheduledDate===b.scheduledDate&&validTime(a.startTime)&&validTime(a.endTime)&&validTime(b.startTime)&&validTime(b.endTime)&&a.startTime<a.endTime&&b.startTime<b.endTime&&a.startTime<b.endTime&&b.startTime<a.endTime;}
export function conflicts(candidate,rows,excluded=[]){const skip=new Set(excluded.map(String));return rows.filter(r=>!skip.has(String(r.id??r._id))&&!['COMPLETED','MISSED'].includes(r.storedStatus||r.status)&&overlaps(candidate,r));}
export function scheduleState(a,today=istDate()) {const s=String(a.storedStatus||a.status||'NOT_STARTED').toUpperCase();if(s==='COMPLETED')return 'Completed';if(s==='MISSED')return 'Missed';if(validDate(a.scheduledDate)&&a.scheduledDate<today)return 'Overdue';if(s==='IN_PROGRESS')return 'In progress';if(s==='PENDING')return 'Pending';return 'Assigned';}
const dateString=d=>d.toISOString().slice(0,10);
export function shiftDay(key,delta){const d=new Date(`${key}T00:00:00Z`);d.setUTCDate(d.getUTCDate()+delta);return dateString(d);}
export function shiftMonth(key,delta){const d=new Date(`${key}T00:00:00Z`),day=d.getUTCDate();d.setUTCDate(1);d.setUTCMonth(d.getUTCMonth()+delta);const end=new Date(d);end.setUTCMonth(end.getUTCMonth()+1,0);d.setUTCDate(Math.min(day,end.getUTCDate()));return dateString(d);}
export function calendarDays(key,mode){if(mode==='day')return [key];const d=new Date(`${key}T00:00:00Z`);if(mode==='month')d.setUTCDate(1);const start=shiftDay(dateString(d),-((d.getUTCDay()+6)%7));return Array.from({length:mode==='month'?42:7},(_,i)=>shiftDay(start,i));}
export function dateLabel(key,options={day:'numeric',month:'short',year:'numeric'}){return new Intl.DateTimeFormat('en-IN',{...options,timeZone:'UTC'}).format(new Date(`${key}T00:00:00Z`));}
