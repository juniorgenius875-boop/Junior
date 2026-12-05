// Read-only staging check. Use dedicated test accounts and HTTPS except localhost.
// Set SMOKE_API_URL, SMOKE_STUDENT_TOKEN, SMOKE_ADMIN_TOKEN, SMOKE_OTHER_STUDENT_ID.
import assert from 'node:assert/strict';
const base=(process.env.SMOKE_API_URL||'http://localhost:9010').replace(/\/+$/,'');
const student=process.env.SMOKE_STUDENT_TOKEN,admin=process.env.SMOKE_ADMIN_TOKEN,other=process.env.SMOKE_OTHER_STUDENT_ID;
if(!student||!admin||!other||!/^[a-f0-9]{24}$/i.test(other))throw new Error('Set both staging access tokens and the ID of a different test student.');
const url=new URL(base);if(url.protocol!=='https:'&&!['localhost','127.0.0.1'].includes(url.hostname))throw new Error('Use HTTPS for non-local staging.');
async function check(label,path,token,status,verify){const response=await fetch(base+path,{headers:token?{Authorization:`Bearer ${token}`}:{},signal:AbortSignal.timeout(45000),redirect:'error'});assert.equal(response.status,status,`${label}: unexpected HTTP status`);if(verify)await verify(response);console.log('PASS',label);}
const json=async r=>{assert.match(r.headers.get('content-type')||'',/application\/json/);assert.match(r.headers.get('cache-control')||'',/no-store/);return r.json();};
const pdf=async r=>{assert.match(r.headers.get('content-type')||'',/application\/pdf/);assert.match(r.headers.get('cache-control')||'',/no-store/);assert.equal(Buffer.from(await r.arrayBuffer()).subarray(0,5).toString(),'%PDF-');};
await check('Health','/health',null,200,async r=>assert.equal((await r.json()).status,'ok'));
await check('Unauthenticated student profile denied','/api/profile',null,401);
let uid;
await check('Student identity','/api/auth/me',student,200,async r=>{const x=await json(r);assert.equal(x.role,'student');uid=x.id;assert.notEqual(uid,other);});
await check('Admin identity','/api/auth/me',admin,200,async r=>assert.equal((await json(r)).role,'admin'));
await check('Student curriculum excludes private question bank','/api/curriculum',student,200,async r=>{const rows=await json(r);assert.ok(Array.isArray(rows));assert.ok(rows.every(x=>!Object.hasOwn(x,'questions')));});
await check('Other student profile denied',`/api/study/users/${other}`,student,403);
await check('Admin report denied to student','/api/admin/report/students',student,403);
await check('Other student report denied',`/api/admin/report/users/${other}`,student,403);
await check('Admin curriculum management denied to student','/api/curriculum/manage',student,403);
await check('Own academic report','/api/reports/me?period=week',student,200,json);
await check('Own PDF report','/api/reports/me.pdf?period=week',student,200,pdf);
await check('Admin student report',`/api/admin/report/users/${uid}?period=week`,admin,200,json);
await check('Admin student PDF',`/api/admin/report/users/${uid}.pdf?period=week`,admin,200,pdf);
console.log('Read-only staging smoke checks passed. Manual write-flow and privacy testing still required.');
