"use client";


import { MuiAction, MuiInput, MuiSelect, MuiSurface } from '@/components/MuiUI';
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Icon from "@/components/Icons";

import { pad, dateString, splitValue, formatFieldValue } from "@/lib/uiDate";

const monthNames = Array.from({length:12}, (_,m) => new Intl.DateTimeFormat("en-IN", {month:"long",timeZone:"UTC"}).format(new Date(Date.UTC(2026,m,1))));
function localNow() {
  const p=new Intl.DateTimeFormat("en-IN",{timeZone:"Asia/Kolkata",year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",hourCycle:"h23"}).formatToParts(new Date());const get=k=>p.find(x=>x.type===k).value;
  return {date:`${get("year")}-${get("month")}-${get("day")}`,time:`${get("hour")}:${get("minute")}`};
}
// The native field remains the real form control, retaining FormData, name,
// required/min/max validation, direct keyboard entry and original payload format.
export default function DateTimeField({type="date",value,defaultValue,onChange,disabled,readOnly,min,max,required,...rest}) {
  const input = useRef(null), dialog = useRef(null);
  const [mounted,setMounted] = useState(false);
  useEffect(()=>setMounted(true),[]);
  const [uncontrolled,setUncontrolled] = useState(defaultValue || "");
  const [draft,setDraft] = useState("");
  const [month,setMonth] = useState(0), [year,setYear] = useState(2026);
  const current = value ?? uncontrolled;
  const hasDate = type !== "time", hasTime = type === "time" || type === "datetime-local";
  const parts = splitValue(type,draft);
  useEffect(() => { const form=input.current?.form; if (!form) return; const reset=()=>requestAnimationFrame(()=>setUncontrolled(input.current?.value || "")); form.addEventListener("reset",reset); return ()=>form.removeEventListener("reset",reset); },[]);
  function open(e) {
    e.preventDefault(); const original=input.current?.value || ""; setDraft(original);
    const base=splitValue(type,original).date || localNow().date;
    setYear(Number(base.slice(0,4))); setMonth(Number(base.slice(5,7))-1);
    // Portaled dialogs live under body, so copy only the visual theme from the owning field.
    const theme = input.current?.closest('[data-learning-theme]')?.getAttribute('data-learning-theme');
    if (theme) dialog.current?.setAttribute('data-learning-theme', theme);
    else dialog.current?.removeAttribute('data-learning-theme');
    dialog.current?.showModal();
  }
  function setDate(date) { setDraft(type === "datetime-local" ? `${date}T${parts.time || "00:00"}` : date); }
  function setTime(time) { setDraft(type === "datetime-local" ? `${parts.date || localNow().date}T${time}` : time); }
  function setCalendar(y,m) { setYear(y); setMonth(m); if(type==="month") setDraft(`${y}-${pad(m+1)}`); }
  function changeMonth(delta) { const next=new Date(Date.UTC(year,month+delta,1)); setCalendar(next.getUTCFullYear(),next.getUTCMonth()); }
  function apply() {
    if ((required&&!draft) || (draft&&((min&&draft<min)||(max&&draft>max)))) return;
    const el=input.current; if (!el) return;
    // Updating the underlying native field preserves the contract used by all existing callers.
    if (value === undefined) { el.value=draft; setUncontrolled(draft); }
    else { el.value=draft; }
    onChange?.({target:el,currentTarget:el}); dialog.current?.close();
  }
  function today() { const n=localNow(); setYear(Number(n.date.slice(0,4)));setMonth(Number(n.date.slice(5,7))-1);setDraft(type==="time"?n.time:type==="month"?n.date.slice(0,7):type==="datetime-local"?`${n.date}T${n.time}`:n.date); }
  const offset=(new Date(Date.UTC(year,month,1)).getUTCDay()+6)%7;
  const days=new Date(Date.UTC(year,month+1,0)).getUTCDate();
  const [hour,minute]= (parts.time || "00:00").split(":").map(Number);
  const firstYear=Math.min(year-10,Number(min?.slice(0,4))||year-10), lastYear=Math.max(year+10,Number(max?.slice(0,4))||year+10);
  const invalid=(required&&!draft)||Boolean(draft&&((min&&draft<min)||(max&&draft>max)));
  return <span className="crm-date-field"><span className={`crm-date-control${current ? " has-value" : ""}`}><span className="crm-date-native"><MuiInput {...rest} ref={input} type={type} value={value} defaultValue={value===undefined?defaultValue:undefined} onChange={e=>{setUncontrolled(e.target.value);onChange?.(e);}} disabled={disabled} readOnly={readOnly} min={min} max={max} required={required}/>{current&&<span aria-hidden="true" className="crm-date-display">{formatFieldValue(type,current)}</span>}</span><MuiAction className="crm-date-open" type="button" aria-label={`Open ${type==="time"?"time":"date"} picker`} onClick={open} disabled={disabled||readOnly}><Icon name={type==="time"?"clock":"calendar"} size={16}/></MuiAction></span>
    {mounted && createPortal(<dialog ref={dialog} className="crm-dialog crm-picker" aria-label={type==="time"?"Select time":"Select date"} onClick={e=>{if(e.target===e.currentTarget)dialog.current?.close();}}><MuiSurface className="crm-dialog-inner"><header className="crm-dialog-header"><strong>{type==="time"?"Select time":type==="month"?"Select month":"Select date"}</strong><MuiAction type="button" className="crm-icon-button" onClick={()=>dialog.current?.close()} aria-label="Close picker"><Icon name="close" size={18}/></MuiAction></header><div className="crm-picker-body">
      {hasDate&&<><div className="crm-calendar-nav"><MuiAction type="button" className="ghost-btn" aria-label="Previous month" onClick={()=>changeMonth(-1)}>‹</MuiAction><MuiSelect aria-label="Month" value={month} onChange={e=>setCalendar(year,Number(e.target.value))}>{monthNames.map((m,i)=><option key={m} value={i}>{m}</option>)}</MuiSelect><MuiSelect aria-label="Year" value={year} onChange={e=>setCalendar(Number(e.target.value),month)}>{Array.from({length:lastYear-firstYear+1},(_,i)=>firstYear+i).map(y=><option key={y}>{y}</option>)}</MuiSelect><MuiAction type="button" className="ghost-btn" aria-label="Next month" onClick={()=>changeMonth(1)}>›</MuiAction></div>{type!=="month"&&<div className="crm-calendar-grid">{["Mo","Tu","We","Th","Fr","Sa","Su"].map(d=><span key={d}>{d}</span>)}{Array.from({length:offset},(_,i)=><span key={`blank-${i}`}/>)}{Array.from({length:days},(_,i)=>{const d=dateString(year,month,i+1);return <MuiAction key={d} type="button" aria-label={formatFieldValue("date",d)} aria-pressed={parts.date===d} disabled={Boolean((min&&d<min.slice(0,10))||(max&&d>max.slice(0,10)))} onClick={()=>setDate(d)}>{i+1}</MuiAction>;})}</div>}</>}
      {hasTime&&<div className="crm-time-select"><label>Hour<MuiSelect value={hour%12||12} onChange={e=>setTime(`${pad(Number(e.target.value)%12+(hour>=12?12:0))}:${pad(minute)}`)}>{Array.from({length:12},(_,i)=>i+1).map(h=><option key={h} value={h}>{pad(h)}</option>)}</MuiSelect></label><label>Minute<MuiSelect value={minute} onChange={e=>setTime(`${pad(hour)}:${pad(Number(e.target.value))}`)}>{Array.from({length:60},(_,i)=><option key={i} value={i}>{pad(i)}</option>)}</MuiSelect></label><label>AM/PM<MuiSelect value={hour>=12?"PM":"AM"} onChange={e=>setTime(`${pad(hour%12+(e.target.value==="PM"?12:0))}:${pad(minute)}`)}><option>AM</option><option>PM</option></MuiSelect></label></div>}
      <div className="crm-picker-preview" aria-live="polite">{formatFieldValue(type,draft)||"No selection"}</div></div><footer className="crm-dialog-footer"><MuiAction type="button" className="text-btn" onClick={today}>{hasTime?"Now":"Today"}</MuiAction><MuiAction type="button" className="text-btn" disabled={required} onClick={()=>setDraft("")}>Clear</MuiAction><MuiAction type="button" className="secondary-btn" onClick={()=>dialog.current?.close()}>Cancel</MuiAction><MuiAction type="button" className="primary-btn" disabled={invalid} onClick={apply}>Apply</MuiAction></footer></MuiSurface></dialog>,document.body)}</span>;
}
