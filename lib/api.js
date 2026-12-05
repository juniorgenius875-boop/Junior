"use client";

const API_BASE_URL = (process.env.NEXT_PUBLIC_API_URL || (process.env.NODE_ENV === "production" ? "" : "http://localhost:9010")).replace(/\/+$/, "");
const ACCESS_KEY = "boardtrack_access_token";
const REFRESH_KEY = "boardtrack_refresh_token";
const SESSION_KEY = "boardtrack_session_id";
let epoch = 0;
const currentEpoch=()=>`${epoch}:${typeof window==="undefined"?"":localStorage.getItem(SESSION_KEY)||"legacy"}`;
export class ApiError extends Error {
  constructor(message, status=0) { super(message); this.name="ApiError"; this.status=status; }
}
const changed = () => new ApiError("Your account changed. Please retry the action.",409);
export const tokenStore = {
  getAccess: () => typeof window === "undefined" ? null : localStorage.getItem(ACCESS_KEY),
  getRefresh: () => typeof window === "undefined" ? null : localStorage.getItem(REFRESH_KEY),
  epoch: currentEpoch,
  set(access, refresh, {renewal=false}={}) {
    if (typeof window === "undefined") return;
    if(typeof access!=="string"||!access||typeof refresh!=="string"||!refresh)throw new ApiError("Invalid session response");
    if(!renewal){epoch++;localStorage.setItem(SESSION_KEY,globalThis.crypto.randomUUID?.()||Array.from(globalThis.crypto.getRandomValues(new Uint8Array(16)),x=>x.toString(16).padStart(2,"0")).join(""));}
    localStorage.setItem(ACCESS_KEY, access);
    localStorage.setItem(REFRESH_KEY, refresh);
    if(!renewal)window.dispatchEvent(new Event("auth:changed"));
  },
  clear() {
    if (typeof window === "undefined") return;
    epoch++;
    localStorage.removeItem(ACCESS_KEY);
    localStorage.removeItem(REFRESH_KEY);
    localStorage.removeItem(SESSION_KEY);
    window.dispatchEvent(new Event("auth:changed"));
  },
  externalChange() { epoch++; },
  isSessionKey(key) { return key===null||key===SESSION_KEY||(!localStorage.getItem(SESSION_KEY)&&(key===ACCESS_KEY||key===REFRESH_KEY)); },
};
function checkSession(expected){if(currentEpoch()!==expected)throw changed();}
async function requestFetch(url, options={}) {
  const timeout=AbortSignal.timeout(45000);
  const signal=options.signal?AbortSignal.any([timeout,options.signal]):timeout;
  try{return await fetch(url,{...options,cache:"no-store",signal});}
  catch(error){if(options.signal?.aborted)throw error;throw new ApiError(timeout.aborted?"Request timed out. Please retry.":"Unable to connect to the service. Please retry.");}
}
async function parseResponse(response) {
  const type=response.headers.get("content-type")||"";
  if(type.includes("application/json")||type.includes("+json")) {
    try{return await response.json();}catch{throw new ApiError("Invalid JSON response from service",response.ok?502:response.status);}
  }
  if(!response.ok)return null;
  throw new ApiError("Unexpected response from service. Check the API URL.",502);
}
let refreshFlight=null;
async function performRefresh(refresh, expected) {
  const response=await requestFetch(`${API_BASE_URL}/api/auth/refresh`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({refresh_token:refresh})});
  checkSession(expected);
  if(!response.ok){
    if((response.status===401||response.status===403)&&tokenStore.getRefresh()===refresh){tokenStore.clear();return false;}
    throw new ApiError("Session service unavailable. Please retry.",response.status);
  }
  const data=await parseResponse(response);
  checkSession(expected);
  if(tokenStore.getRefresh()!==refresh)throw changed();
  tokenStore.set(data?.access_token,data?.refresh_token,{renewal:true});
  return true;
}
function refreshTokens(expected) {
  checkSession(expected);
  const refresh=tokenStore.getRefresh();
  if(!refresh)return Promise.resolve(false);
  if(refreshFlight?.token===refresh&&refreshFlight.expected===expected)return refreshFlight.promise;
  const flight={token:refresh,expected};
  flight.promise=performRefresh(refresh,expected).finally(()=>{if(refreshFlight===flight)refreshFlight=null;});
  refreshFlight=flight;return flight.promise;
}
async function retrySession(token,expected){
  checkSession(expected);
  // Another request may have already renewed this account's access token.
  if(tokenStore.getAccess()&&tokenStore.getAccess()!==token)return true;
  return refreshTokens(expected);
}
export async function apiRequest(path, options={}, retry=true, expected=currentEpoch()) {
  checkSession(expected);
  const headers=new Headers(options.headers||{});
  if(options.body&&!headers.has("Content-Type"))headers.set("Content-Type","application/json");
  const token=tokenStore.getAccess();
  if(token)headers.set("Authorization",`Bearer ${token}`);
  const response=await requestFetch(`${API_BASE_URL}${path}`,{...options,headers});
  checkSession(expected);
  if(response.status===401&&retry&&tokenStore.getRefresh()) {
    if(await retrySession(token,expected))return apiRequest(path,options,false,expected);
    throw new ApiError("Session expired. Please sign in again.",401);
  }
  const data=await parseResponse(response);
  checkSession(expected);
  if(!response.ok)throw new ApiError(data?.message||data?.detail||"Request failed",response.status);
  return data;
}
export async function apiDownload(path,fallbackName="report.pdf",retry=true,expected=currentEpoch()) {
  checkSession(expected);
  const headers=new Headers(),token=tokenStore.getAccess();
  if(token)headers.set("Authorization",`Bearer ${token}`);
  const response=await requestFetch(`${API_BASE_URL}${path}`,{headers});
  checkSession(expected);
  if(response.status===401&&retry&&tokenStore.getRefresh()){
    if(await retrySession(token,expected))return apiDownload(path,fallbackName,false,expected);
    throw new ApiError("Session expired. Please sign in again.",401);
  }
  if(!response.ok){const data=await parseResponse(response);throw new ApiError(data?.message||"Could not export report",response.status);}
  if(!(response.headers.get("content-type")||"").toLowerCase().includes("application/pdf"))throw new ApiError("Report response is not a PDF",502);
  const blob=await response.blob();checkSession(expected);
  if(await blob.slice(0,5).text()!=="%PDF-")throw new ApiError("Invalid PDF response",502);
  checkSession(expected);
  const disposition=response.headers.get("content-disposition")||"";
  const match=disposition.match(/filename="?([^";]+)"?/i);
  const url=URL.createObjectURL(blob);
  const a=document.createElement("a");a.href=url;a.download=(match?.[1]||fallbackName).replace(/[\\/\x00-\x1f]/g,"_");document.body.appendChild(a);
  try{a.click();}finally{a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);}
}

export const authApi = {
  registrationPolicy: () => apiRequest("/api/auth/registration-policy", {}, false),
  register: (email, password, name, grade) => apiRequest("/api/auth/register", { method: "POST", body: JSON.stringify({ email, password, name, grade }) }, false),
  login: (email, password) => apiRequest("/api/auth/login", { method: "POST", body: JSON.stringify({ email, password }) }, false),
  me: () => apiRequest("/api/auth/me"),
  logout: () => apiRequest("/api/auth/logout", { method: "POST" }),
};
export const profileApi = {
  get: () => apiRequest("/api/profile"),
  update: profile => apiRequest("/api/profile", { method: "PUT", body: JSON.stringify(profile) }),
  stats: () => apiRequest("/api/profile/stats"),
};
export const predictionApi = {
  evidence: () => apiRequest("/api/predictions/evidence"),
  predict: payload => apiRequest("/api/predictions/predict", { method: "POST", body: JSON.stringify(payload) }),
  recommend: payload => apiRequest("/api/predictions/recommend", { method: "POST", body: JSON.stringify(payload) }),
};
export const progressApi = {
  list: (limit = 100) => apiRequest(`/api/progress?limit=${limit}`),
  latest: () => apiRequest("/api/progress/latest"),
  save: payload => apiRequest("/api/progress", { method: "POST", body: JSON.stringify(payload) }),
};
export const testsApi = {
  attempt: id => apiRequest(`/api/tests/attempts/${encodeURIComponent(id)}`),
  list: (limit = 50) => apiRequest(`/api/tests/results?limit=${limit}`),
  save: payload => apiRequest("/api/tests/results", { method: "POST", body: JSON.stringify(payload) }),
};
export const aiApi = {
  providers: () => apiRequest("/api/ai/providers"),
  chat: payload => apiRequest("/api/ai/chat", { method: "POST", body: JSON.stringify(payload) }),
  history: conversationId => apiRequest(`/api/ai/chat/history?conversationId=${encodeURIComponent(conversationId)}`),
  generateTest: payload => apiRequest("/api/ai/tests/generate", { method: "POST", body: JSON.stringify(payload) }),
  analyzeTest: payload => apiRequest("/api/ai/tests/analyze", { method: "POST", body: JSON.stringify(payload) }),
  studyPlan: payload => apiRequest("/api/ai/study-plan", { method: "POST", body: JSON.stringify(payload) }),
  evaluateAnswer: payload => apiRequest("/api/ai/evaluate-answer", { method: "POST", body: JSON.stringify(payload) }),
};
const reportQuery = (filters={}) => `?${new URLSearchParams(filters)}`;
export const reportApi = {
  mine: (filters) => apiRequest(`/api/reports/me${reportQuery(filters)}`),
  downloadMine: (filters) => apiDownload(`/api/reports/me.pdf${reportQuery(filters)}`, "student-learning-report.pdf"),
};
export const adminApi = {
  dashboard: (date = "",grade="all") => apiRequest(`/api/admin/dashboard?${new URLSearchParams({date,grade})}`),
  learningDashboard: (range = "1m") => apiRequest(`/api/admin/learning-dashboard?range=${encodeURIComponent(range)}`),
  overview: () => apiRequest("/api/admin/overview"),
  users: ({ search = "", page = 1, limit = 20, role = "student" } = {}) => apiRequest(`/api/admin/users?${new URLSearchParams({ search, page: String(page), limit: String(limit), role })}`),
  user: id => apiRequest(`/api/admin/users/${id}`),
  activity: (limit = 50) => apiRequest(`/api/admin/activity?limit=${limit}`),
  studentsReport: (filters) => apiRequest(`/api/admin/report/students${reportQuery(filters)}`),
  downloadStudents: (filters) => apiDownload(`/api/admin/report/students.pdf${reportQuery(filters)}`, "boardtrack-junior-students-report.pdf"),
  studentReport: (id,filters) => apiRequest(`/api/admin/report/users/${encodeURIComponent(id)}${reportQuery(filters)}`),
  downloadStudent: (id,filters) => apiDownload(`/api/admin/report/users/${encodeURIComponent(id)}.pdf${reportQuery(filters)}`, "student-learning-report.pdf"),
};
