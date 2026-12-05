"use client";
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useAuth } from '@/components/AuthProvider';
import { useClassCatalog, useCurriculum } from '@/components/CurriculumProvider';
import { DEFAULT_SETTINGS, dashboardMetrics } from '@/lib/performance';
import { watchChapterProgress, watchSettings } from '@/lib/firestore';
const empty={};
export function useTracker(forUid = null) {
  const {user,profile}=useAuth(); const uid=forUid||user?.uid;
  const [state,setState]=useState({uid:null,progress:null,settings:null,progressError:'',settingsError:''});
  const [attempt,setAttempt]=useState(0);
  useEffect(()=>{
    if(!uid)return;
    let alive=true;
    const update=patch=>{if(alive)setState(old=>({... (old.uid===uid?old:{uid,progress:null,settings:null,progressError:'',settingsError:''}),...patch}));};
    const stopProgress=watchChapterProgress(uid,progress=>update({progress,progressError:''}),error=>update({progressError:error.message||'Unable to load chapter progress'}));
    const stopSettings=watchSettings(settings=>update({settings:settings??{},settingsError:''}),error=>update({settingsError:error.message||'Unable to load settings'}));
    return ()=>{alive=false;stopProgress();stopSettings();};
  },[uid,attempt]);
  const catalog=useClassCatalog(profile?.grade); const curriculum=useCurriculum();
  const progress=state.uid===uid&&state.progress!==null?state.progress:empty;
  const remote=state.uid===uid?state.settings:null;
  const settings=useMemo(()=>({...DEFAULT_SETTINGS,...(remote||{})}),[remote]);
  const subjects=useMemo(()=>catalog.order.map(slug=>catalog.subjects[slug]).filter(Boolean),[catalog]);
  const dashboard=useMemo(()=>dashboardMetrics(subjects,progress,settings),[subjects,progress,settings]);
  const ready=Boolean(uid&&state.uid===uid&&state.progress!==null&&remote!==null&&catalog.grade);
  const error=curriculum.error||(state.uid===uid?(state.progressError||state.settingsError):'')||(!catalog.grade&&curriculum.rows?'Curriculum for this class is unavailable':'');
  const retry=useCallback(()=>{curriculum.reload();setAttempt(n=>n+1);},[curriculum.reload]);
  return {uid,progress,settings,subjects,dashboard,ready,catalog,error,retry};
}
