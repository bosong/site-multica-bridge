const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');

test('Umeng Next continues when a captured record has no log detail coverage',async()=>{
  const source=fs.readFileSync(new URL('../src/ui/mount.js',`file://${__filename}`),'utf8');
  const start=source.indexOf("    ctx.$('next').onclick = () => ctx.run(async () => {");
  const end=source.indexOf("    ctx.$('new-blank-task').onclick",start);
  assert.ok(start>=0 && end>start);
  const {snapshotTaskDraft}=await import('../src/capture/drafts.js');
  const {capturePreferences,nextDraftAttachments}=await import('../src/config/preferences.js');
  const fields=Object.fromEntries(['next','capture-record','capture-title','capture-description','task-title','task-description','task-source','task-attachment-mode','source-attachments']
    .map(id=>[id,{value:'',textContent:'',hidden:false,open:false}]));
  fields['capture-record'].value='umeng-record';
  fields['capture-title'].value='Crash';
  fields['capture-description'].value='Captured crash details';
  let selectedTab='';
  const ctx={
    $:id=>fields[id],run:fn=>fn(),siteMode:'umeng',bugs:new Map(),capturedRecords:new Map(),
    umengState:{records:new Map([['umeng-record',{siteId:'umeng-apm-crash',recordId:'42'}]])},
    activeDraft:{siteId:'umeng-apm-crash',recordId:'42',sourceKey:'umeng:app:42',sourceUrl:'https://apm.umeng.com/crash/42',title:'Crash',description:'Captured crash details',attachments:[]},
    taskDraft:null,selectedAttachments:[],attachmentDraftKey:'',removedAutoAttachments:new Set(),config:{},umengStackMode:'summary',
    renderSelectedAttachments(){},message(){},applyTaskDefaultLabel(){},switchTab(tab){selectedTab=tab;}
  };
  new Function('ctx','location','snapshotTaskDraft','nextDraftAttachments','capturePreferences',source.slice(start,end))
    (ctx,{href:'https://apm.umeng.com/crash/42'},snapshotTaskDraft,nextDraftAttachments,capturePreferences);
  await ctx.$('next').onclick();
  assert.equal(selectedTab,'multica');
  assert.equal(ctx.taskDraft.recordId,'42');
  assert.equal(fields['task-description'].value,'Captured crash details');
});
