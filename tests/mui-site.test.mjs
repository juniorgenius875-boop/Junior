import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const source = name => readFileSync(new URL('../'+name,import.meta.url),'utf8');
const routes=['dashboard','subjects','subjects/[slug]','timetable','words','mock-tests','skills','prediction','test-corner','ai-tutor','profile','login','admin','admin/curriculum','admin/assessments','admin/planner','admin/users/[uid]'];
test('every interactive route imports MUI directly or the shared MUI components',()=>{
 for(const route of routes)assert.match(source(`app/${route}/page.js`),/@mui\/material|@\/components\/MuiUI/,route);
 assert.match(source('app/admin/learning/page.js'),/AcademicReport/);
 assert.match(source('components/AcademicReport.js'),/MuiTable/);
});
test('one root cache and class-aware theme above the persistent workspace',()=>{
 const layout=source('app/layout.js'); assert.match(layout,/<AppRouterCacheProvider[^>]*><AuthProvider><SiteMuiTheme><CurriculumProvider><WorkspaceShell>/);
 assert.doesNotMatch(source('app/admin/layout.js'),/<AppRouterCacheProvider|<AdminMuiTheme/);
 const theme=source('components/SiteMuiTheme.js');assert.match(theme,/learningMode\(profile\?\.grade\)/);assert.match(theme,/admin\?adminTheme/);
});
test('native field bridge keeps real browser elements and the picker retains its ref contract',()=>{
 const shared=source('components/MuiUI.js');for(const tag of ['input','select','textarea'])assert.ok(shared.includes(`styled('${tag}')`));
 assert.match(source('components/DateTimeField.js'),/<MuiInput \{\.\.\.rest\} ref=\{input\} type=\{type\}/);
 assert.match(source('components/DateTimeField.js'),/dialog\.current\?\.showModal\(\)/);
 assert.match(source('components/AcademicReport.js'),/<MuiSurface component="form"/);
});
test('login uses real MUI fields and preserves registration policy enforcement',()=>{
 const login=source('app/login/page.js');assert.match(login,/<TextField fullWidth label="Email"/);assert.match(login,/registering && policy === "disabled"/);assert.match(login,/await register\(email\.trim\(\), password, name\.trim\(\), grade\)/);
});
