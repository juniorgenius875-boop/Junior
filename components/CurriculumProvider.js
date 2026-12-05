"use client";
import { createContext,useCallback,useContext,useEffect,useMemo,useRef,useState } from 'react';
import { useAuth } from './AuthProvider';
import { apiRequest } from '@/lib/api';
import { normalizeClass } from '@/lib/classes';
const Context=createContext(null);
const empty=Object.freeze({grade:'',order:[],subjects:{},skills:[],provisional:false});
export function CurriculumProvider({children}){
 const {user,profile}=useAuth();const grade=normalizeClass(profile?.grade)||'10';
 const key=user?.uid?`${user.uid}:${profile?.role==='admin'?'admin':grade}`:'';
 const [state,setState]=useState({key:'',rows:null,error:''});const seq=useRef(0);
 const reload=useCallback(async()=>{
  if(!key||document.visibilityState==="hidden")return;const request=++seq.current;
  try{const rows=await apiRequest('/api/curriculum');if(request!==seq.current)return;if(!Array.isArray(rows)||!rows.length)throw new Error('Curriculum response is empty');setState(prev=>({key,error:'',rows:prev.key===key&&JSON.stringify(prev.rows)===JSON.stringify(rows)?prev.rows:rows}));}
  catch(e){if(request===seq.current)setState(prev=>({key,rows:prev.key===key?prev.rows:null,error:e.message||'Unable to load curriculum'}));}
 },[key]);
 useEffect(()=>{reload();if(!key)return;const onFocus=()=>reload();window.addEventListener('focus',onFocus);document.addEventListener('visibilitychange',onFocus);const timer=setInterval(onFocus,60000);return()=>{++seq.current;clearInterval(timer);window.removeEventListener('focus',onFocus);document.removeEventListener('visibilitychange',onFocus);};},[key,reload]);
 const value=useMemo(()=>({rows:state.key===key?state.rows:null,error:state.key===key?state.error:'',reload}),[key,state,reload]);
 return <Context.Provider value={value}>{children}</Context.Provider>;
}
export function useCurriculum(){return useContext(Context);}
export function useClassCatalog(value){const {rows}=useCurriculum();return rows?.find(c=>c.grade===(normalizeClass(value)||'10'))||empty;}
