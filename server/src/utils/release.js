// Pure release policy helpers, also used by the regression suite.
export function releasePolicy(env = process.env) {
  const production = env.NODE_ENV === 'production';
  return { production, publicRegistration: !production || env.ALLOW_PUBLIC_REGISTRATION === 'true', externalAI: !production || env.ENABLE_EXTERNAL_AI === 'true' };
}
export function validateProductionConfig(env, config) {
  if (!releasePolicy(env).production) return;
  if (!env.JWT_SECRET || config.jwtSecret.length < 32 || /change_me|example|placeholder/i.test(config.jwtSecret)) throw new Error('Production requires a strong JWT_SECRET (at least 32 characters).');
  if (!['HS256','HS384','HS512'].includes(config.jwtAlgorithm)) throw new Error('Unsupported production JWT algorithm.');
  if (!env.MONGODB_URI) throw new Error('Production requires MONGODB_URI.');
  if (!env.CORS_ORIGINS || !config.corsOrigins.length || config.corsOrigins.some(origin => {try {const u=new URL(origin);return u.protocol!=='https:'||u.origin!==origin;}catch{return true;}})) throw new Error('Production requires explicit HTTPS CORS_ORIGINS.');
}
export function isAuthenticationError(error) {
  return ['JsonWebTokenError','TokenExpiredError','NotBeforeError','InvalidSessionError'].includes(error?.name);
}
export function errorResponse(error) {
  if(error?.code===11000) return {status:409,message:'A record with these details already exists.'};
  if(error?.type==='entity.parse.failed') return {status:400,message:'Invalid JSON request.'};
  if(error?.type==='entity.too.large') return {status:413,message:'Request is too large.'};
  if(error?.name==='ValidationError'||error?.name==='CastError')return {status:400,message:'Invalid record data.'};
  const status=[400,401,403,404,409,413,422,429,503].includes(error?.status)?error.status:500;
  return {status,message:status>=500?(status===503?'Service temporarily unavailable. Please retry.':'Internal server error.'):String(error?.message||'Request failed.').slice(0,500)};
}
// Per-process protection. Shared gateway limits are required for multi-instance deployment.
export function createWindowLimiter({limit,windowMs,now=Date.now,maxKeys=10000}) {
  const entries=new Map();let sweepAt=0;
  return key=>{const t=now();if(t>=sweepAt){for(const [k,v] of entries)if(v.until<=t)entries.delete(k);sweepAt=t+windowMs;}
    let row=entries.get(key);if(!row||row.until<=t){if(!row&&entries.size>=maxKeys)return {allowed:false,retryAfter:Math.ceil(windowMs/1000)};row={count:0,until:t+windowMs};entries.set(key,row);}
    row.count++;return {allowed:row.count<=limit,retryAfter:Math.max(1,Math.ceil((row.until-t)/1000))};};
}
export function studyIndexReady(indexes) {
  const linked=i=>Object.keys(i.key||{}).length===2&&i.key.userId===1&&i.key.deterministicId===1;
  return indexes.some(i=>linked(i)&&i.name==='study_activity_link_unique_v2'&&i.unique===true&&i.partialFilterExpression?.deterministicId?.$type==='string')&&!indexes.some(i=>linked(i)&&i.unique&&i.sparse);
}
