const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');

test('generated task labels follow the selected language without rewriting captured content',async()=>{
  const {buildCapturedDraft,buildManualDraft}=await import('../src/capture/drafts.js');
  const profile={id:'site',allowedOrigins:['https://example.test'],draft:{titleTemplate:'{{title}}'},dedup:{keyTemplate:'site:{{scopeId}}:{{recordId}}'}};
  const record={siteId:'site',scopeId:'app',recordId:'42',title:'Original title',sourceUrl:'https://example.test/issues/42',descriptionText:'用户原文',attachmentWarnings:['正文超过 20000 字符，任务中仅包含前 20000 字符；请打开来源查看完整正文']};
  const english=buildCapturedDraft(record,profile,'en');
  assert.match(english.description,/Source: https:\/\/example\.test\/issues\/42/);
  assert.match(english.description,/Details:\n用户原文/);
  assert.match(english.description,/Description truncated: Only the first 20,000 characters are included/);
  assert.doesNotMatch(english.description,/来源：|详细描述：/);
  const manual=buildManualDraft({title:'Title',text:'用户原文',url:'https://example.test/issues/42',language:'en'});
  assert.match(manual.description,/^Source: https:\/\/example\.test\/issues\/42\n\nSelected text:\n用户原文$/);
  assert.match(buildManualDraft({title:'标题',text:'原文',url:'https://example.test',language:'zh'}).description,/^来源：/);
});

test('site-configured description templates stay exactly as authored',async()=>{
  const {buildCapturedDraft}=await import('../src/capture/drafts.js');
  const profile={id:'site',allowedOrigins:['https://example.test'],draft:{titleTemplate:'{{title}}',descriptionTemplate:'来源：{{sourceUrl}}\n备注：{{description}}'},dedup:{keyTemplate:'site:{{scopeId}}:{{recordId}}'}};
  const record={siteId:'site',scopeId:'app',recordId:'42',title:'Title',sourceUrl:'https://example.test/issues/42',descriptionText:'用户原文'};
  assert.equal(buildCapturedDraft(record,profile,'en').description,'[Source:site:app:42]\n\n来源：https://example.test/issues/42\n备注：用户原文');
});

test('Umeng generated log headings use the draft language',async()=>{
  const {buildUmengDraft}=await import('../src/sites/umeng.js');
  const {UMENG_PROFILE}=await import('../src/sites/builtins.js');
  const record={siteId:UMENG_PROFILE.id,scopeId:'app',recordId:'12345',title:'Crash',sourceUrl:'https://apm.umeng.com/platform/app/error_analysis/crash/detail/12345',descriptionBlocks:[{heading:'应用版本',text:'1.2.3'}],logs:[{kind:'behavior',id:'log-1',text:'原始日志'}]};
  const description=buildUmengDraft(record,'summary',UMENG_PROFILE,'en').description;
  assert.match(description,/Behavior log \(log-1\):\n原始日志/);
  assert.match(description,/App version:\n1\.2\.3/);
});

test('GitHub Issues is the first built-in site in settings and profiles',async()=>{
  const {BUILTIN_PROFILES}=await import('../src/sites/builtins.js');
  assert.equal(BUILTIN_PROFILES[0].id,'github-issues');
  const html=fs.readFileSync(new URL('../src/ui/panel.html',`file://${__filename}`),'utf8');
  assert.ok(html.indexOf('id="open-github-profile"')<html.indexOf('id="open-bugdone-profile"'));
});
