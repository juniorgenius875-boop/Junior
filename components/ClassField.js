"use client";

import { MuiSelect } from '@/components/MuiUI';
import { CLASS_NUMBERS,normalizeClass } from "@/lib/classes";
export default function ClassField({value,onChange,required=true,disabled=false}){
 const grade=normalizeClass(value);
 return <MuiSelect value={grade||""} onChange={e=>onChange(e.target.value)} required={required} disabled={disabled} aria-label="Class"><option value="">Select class</option>{CLASS_NUMBERS.map(n=><option key={n} value={n}>Class {n}</option>)}</MuiSelect>;
}
