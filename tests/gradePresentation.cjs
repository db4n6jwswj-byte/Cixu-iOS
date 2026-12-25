'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const {gradeLabel,gradeOptions,mayMarkFamiliar}=require('../src/gradePresentation');
test('all four persisted grades are displayed and detailed or formerly detailed history allows exact correction',()=>{
 assert.deepEqual([1,2,3,4].map(gradeLabel),['不认识','有点难','认识','很轻松']);
 assert.deepEqual(gradeOptions(false,3).map(x=>x.id),[1,3]);
 for(const mode of [[true,1],[false,2],[false,4]])assert.deepEqual(gradeOptions(...mode).map(x=>x.id),[1,2,3,4]);
 for(const file of ['StudyChrome.js','StudyChrome.ios.js','Sheets.js','Finish.js'])assert.match(fs.readFileSync(require.resolve('../src/'+file),'utf8'),/gradePresentation/);
});
test('optional reinforcement never exposes or commits familiar marks, legacy retry remains formal',()=>{
 assert.equal(mayMarkFamiliar({retry:true,practice:true}),false);
 assert.equal(mayMarkFamiliar({retry:true}),true);
 const app=fs.readFileSync(require.resolve('../App.js'),'utf8');
 assert.match(app,/grade===0&&\(!mayMarkFamiliar\(item\)/);
 assert.match(app,/onFamiliar=\{mayMarkFamiliar\(item\)\?/);
 for(const file of ['StudyChrome.js','StudyChrome.ios.js'])assert.match(fs.readFileSync(require.resolve('../src/'+file),'utf8'),/\{onFamiliar\?/);
});
