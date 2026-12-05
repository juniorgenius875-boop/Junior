"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { authApi, tokenStore } from "@/lib/api";
const AuthContext=createContext(null);
function normalizeUser(row){return row?{uid:row.id||row.uid,id:row.id||row.uid,email:row.email||""}:null;}
function normalizeProfile(row){return row?{...(row.profile||{}),id:row.id||row.uid,uid:row.id||row.uid,email:row.email||"",role:row.role||"student",active:row.active!==false,name:row.name||row.profile?.name||"Student"}:null;}
export function AuthProvider({children}){
 const [user,setUser]=useState(null),[profile,setProfile]=useState(null),[loading,setLoading]=useState(true),[error,setError]=useState("");
 const sequence=useRef(0);
 const reset=useCallback(()=>{setUser(null);setProfile(null);setError("");},[]);
 const refresh=useCallback(async()=>{
  const id=++sequence.current,epoch=tokenStore.epoch();
  if(!tokenStore.getAccess()&&!tokenStore.getRefresh()){reset();setLoading(false);return null;}
  try{const row=await authApi.me();if(id!==sequence.current||epoch!==tokenStore.epoch())return null;setUser(normalizeUser(row));setProfile(normalizeProfile(row));setError("");return row;}
  catch(e){if(id!==sequence.current||epoch!==tokenStore.epoch())return null;
   if(e.status===401){tokenStore.clear();reset();}else setError(e.message||"Session service unavailable. Please retry.");return null;
  }finally{if(id===sequence.current)setLoading(false);}
 },[reset]);
 useEffect(()=>{
  const changed=()=>{++sequence.current;reset();setLoading(true);refresh();};
  const external=e=>{if(tokenStore.isSessionKey(e.key)){tokenStore.externalChange();changed();}};
  refresh();window.addEventListener("auth:changed",changed);window.addEventListener("storage",external);
  return()=>{++sequence.current;window.removeEventListener("auth:changed",changed);window.removeEventListener("storage",external);};
 },[refresh,reset]);
 const adopt=useCallback(data=>{tokenStore.set(data.access_token,data.refresh_token);++sequence.current;setUser(normalizeUser(data.user));setProfile(normalizeProfile(data.user));setError("");setLoading(false);return data;},[]);
 const login=useCallback(async(email,password)=>adopt(await authApi.login(email,password)),[adopt]);
 const register=useCallback(async(email,password,name,grade)=>adopt(await authApi.register(email,password,name,grade)),[adopt]);
 const logout=useCallback(async()=>{const epoch=tokenStore.epoch();try{await authApi.logout();}catch{}if(epoch===tokenStore.epoch()){tokenStore.clear();reset();setLoading(false);return true;}return !tokenStore.getAccess()&&!tokenStore.getRefresh();},[reset]);
 const value=useMemo(()=>({user,profile,loading,error,login,register,logout,refresh}),[user,profile,loading,error,login,register,logout,refresh]);
 return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
export function useAuth(){return useContext(AuthContext);}
