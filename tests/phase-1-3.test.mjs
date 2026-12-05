import test from 'node:test';
import assert from 'node:assert/strict';
import {normalizeClass,CLASS_NUMBERS,pickFields,chapterFields,validScore,validStatus,safeRecord} from '../server/src/utils/validation.js';
import {plain} from '../server/src/utils/serialize.js';
// Node 22 syntax detection supports ES modules; frontend imports are resolved with explicit extensions in the catalogue.
import {getClassCatalog} from '../lib/classCatalog.js';
import {normalizeClass as normalizeFrontend} from '../lib/classes.js';
import {SUBJECTS as legacy} from '../lib/catalog.js';
import {pct} from '../lib/format.js';
import {chapterMetrics,dashboardMetrics} from '../lib/performance.js';
test('class options and old class labels normalize consistently',()=>{assert.deepEqual(CLASS_NUMBERS,['1','2','3','4','5','6','7','8','9','10']);for(const n of CLASS_NUMBERS){for(const v of [n,`Class ${n}`,`Grade ${n}`,Number(n)]){assert.equal(normalizeClass(v),n);assert.equal(normalizeFrontend(v),n);}}});
test('invalid grades rejected',()=>{for(const v of [0,11,'','bad','6.5',null]){assert.equal(normalizeClass(v),null);assert.equal(normalizeFrontend(v),null);}});
test('class curricula and skill IDs are isolated',()=>{const ids=new Set();for(const n of CLASS_NUMBERS){const c=getClassCatalog(n);assert.equal(c.grade,n);assert.ok(c.order.length>=3);for(const s of c.order){for(const ch of c.subjects[s].chapters){assert.ok(!ids.has(ch.id),ch.id);ids.add(ch.id);}}for(const sk of c.skills){assert.ok(!ids.has(sk.id));ids.add(sk.id);}}});
test('legacy Class 10 IDs and unclassified account preserved',()=>{assert.equal(getClassCatalog('10').subjects,legacy);assert.equal(getClassCatalog('').subjects,legacy);});
test('old class progress is not counted in new class dashboard',()=>{const id=legacy.mathematics.chapters[0].id;const c=getClassCatalog('1');const d=dashboardMetrics(c.order.map(s=>c.subjects[s]),{[id]:{test1:99}});assert.equal(d.scoredAreas,0);});
test('payload whitelist excludes ownership and query operators',()=>{assert.deepEqual(pickFields({test1:0,userId:'other',chapterId:'other',_id:'bad',$set:{userId:'other'},'test1.foo':1},chapterFields),{test1:0});});
test('flexible record sanitizer excludes metadata',()=>{assert.deepEqual(safeRecord({user_id:'other',userId:'other',id:'bad',_id:'bad',created_at:'x',score:0,$set:{},'x.y':2}),{score:0});});
test('zero is a valid score; missing remains missing',()=>{assert.equal(validScore(0),true);assert.equal(validScore(null),true);assert.equal(validScore(101),false);assert.equal(validScore(-1),false);assert.equal(chapterMetrics({test1:null}).latest,null);assert.equal(chapterMetrics({test1:0}).latest,0);assert.equal(pct(null),'—');assert.equal(pct(0),'0%');});
test('activity status allowlist',()=>{for(const s of ['NOT_STARTED','IN_PROGRESS','COMPLETED','MISSED','PENDING'])assert.equal(validStatus(s),true);assert.equal(validStatus('FAKE'),false);});
test('serialization uses database document id',()=>{assert.equal(plain({_id:'real',id:'fake'}).id,'real');});

import {apiRequest,tokenStore} from '../lib/api.js';
test('parallel expired API calls share one refresh request',async()=>{
 const map=new Map();globalThis.window=new EventTarget();globalThis.localStorage={getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)};
 const originalFetch=globalThis.fetch;let refreshCalls=0;
 try{tokenStore.set('old-access','old-refresh');globalThis.fetch=async(url,options)=>{
  if(url.endsWith('/api/auth/refresh')){refreshCalls++;await new Promise(r=>setTimeout(r,15));return Response.json({access_token:'new-access',refresh_token:'new-refresh'});}
  return options.headers.get('Authorization')==='Bearer new-access'?Response.json({ok:true}):Response.json({message:'Expired'},{status:401});
 };const rows=await Promise.all(Array.from({length:6},()=>apiRequest('/api/example')));assert.equal(refreshCalls,1);assert.ok(rows.every(r=>r.ok));}finally{globalThis.fetch=originalFetch;delete globalThis.window;delete globalThis.localStorage;}
});
