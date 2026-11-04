const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');

test('English is the default and key interface copy switches both ways',async()=>{
  const {normalizeLanguage,translate}=await import('../src/ui/i18n.js');
  assert.equal(normalizeLanguage(undefined),'en');
  assert.equal(normalizeLanguage('zh'),'zh');
  assert.equal(normalizeLanguage('other'),'en');
  assert.equal(translate('AI任务创建','en'),'Create task');
  assert.equal(translate('AI任务创建','zh'),'AI任务创建');
  assert.equal(translate('语言/Language','en'),'语言/Language');
  assert.equal(translate('按站点配置读取列表和详情；核对内容与附件后创建任务。','en'),'Read lists and details using this site profile. Review content and attachments before creating a task.');
  assert.equal(translate('可直接填写任务内容；捕获详情后也会自动生成。','en'),'Enter task details or capture a Bug to generate them.');
  assert.equal(translate('Multica-AI · 连接中','en'),'Multica-AI · Connecting');
  assert.equal(translate('正在检查重复任务，确认不存在后上传附件并创建…','en'),'Checking for duplicates before uploading attachments and creating the task…');
  assert.equal(translate('友盟 APM','en'),'Umeng APM');
  assert.equal(translate('启用友盟 APM捕获','en'),'Enable Umeng APM capture');
  assert.equal(translate('任务已创建并指派：ABC-1\n任务 ID：123','en'),'Task created and assigned: ABC-1\nTask ID: 123');
  assert.equal(translate('连接中 · 脚本 v3.0.3；点击查看详情','en'),'Connecting · Script v3.0.3; click for details');
  assert.equal(translate('查看 设置','en'),'View 设置');
});

test('language control is in settings and does not use the task form',()=>{
  const html=fs.readFileSync(new URL('../src/ui/panel.html',`file://${__filename}`),'utf8');
  const settings=html.slice(html.indexOf('id="view-settings"'),html.indexOf('id="view-profiles"'));
  assert.match(settings,/id="language"/);
  assert.match(settings,/语言\/Language/);
  assert.match(settings,/<option value="en">English<\/option>/);
  assert.match(settings,/<option value="zh">中文<\/option>/);
});

test('localizer keeps user data and task title attributes unchanged',async()=>{
  const {createLocalizer}=await import('../src/ui/i18n.js');
  const previous=globalThis.MutationObserver;
  globalThis.MutationObserver=class {observe(){} disconnect(){}};
  const element=(attrs={},children=[])=>({nodeType:1,tagName:'BUTTON',attrs,childNodes:children,
    hasAttribute(key){return key in this.attrs;},getAttribute(key){return this.attrs[key];},setAttribute(key,value){this.attrs[key]=value;},
    closest(selector){return ('data-i18n-ignore' in this.attrs&&selector.includes('[data-i18n-ignore]')||this.tagName==='TEXTAREA'&&selector.includes('textarea'))?this:null;}});
  const label={nodeType:3,nodeValue:'设置',parentElement:null};
  const filename={nodeType:3,nodeValue:'设置',parentElement:null};
  const draft={nodeType:3,nodeValue:'设置',parentElement:null};
  const emptyOptionText={nodeType:3,nodeValue:'选择 Issue',parentElement:null};
  const customOptionText={nodeType:3,nodeValue:'设置',parentElement:null};
  const ui=element({},[label]),data=element({'data-i18n-ignore':'','title':'设置'},[filename]);
  const textarea=element({placeholder:'可直接填写任务内容；捕获详情后也会自动生成。'},[draft]);textarea.tagName='TEXTAREA';
  const emptyOption=element({},[emptyOptionText]),customOption=element({'data-i18n-ignore':''},[customOptionText]);
  label.parentElement=ui;filename.parentElement=data;draft.parentElement=textarea;emptyOptionText.parentElement=emptyOption;customOptionText.parentElement=customOption;
  const root={nodeType:11,childNodes:[ui,data,textarea,emptyOption,customOption]};
  try{
    const localizer=createLocalizer(root,'en');
    assert.equal(label.nodeValue,'Settings');
    assert.equal(filename.nodeValue,'设置');
    assert.equal(data.getAttribute('title'),'设置');
    assert.equal(textarea.getAttribute('placeholder'),'Enter task details or capture a Bug to generate them.');
    assert.equal(draft.nodeValue,'设置');
    assert.equal(emptyOptionText.nodeValue,'Select issue');
    assert.equal(customOptionText.nodeValue,'设置');
    localizer.setLanguage('zh');
    assert.equal(label.nodeValue,'设置');
    localizer.disconnect();
  }finally{globalThis.MutationObserver=previous;}
});

test('userscript menu labels follow a language change immediately',async()=>{
  const {createLocalizedMenus}=await import('../src/ui/menus.js');
  const visible=new Map();let id=0;
  const menus=createLocalizedMenus({register:(label,action)=>{const key=++id;visible.set(key,{label,action});return key;},unregister:key=>visible.delete(key),open:()=>{},initialLanguage:'en'});
  assert.deepEqual([...visible.values()].map(x=>x.label),['Open Issues workspace','Set launcher visibility']);
  menus.setLanguage('zh');
  assert.deepEqual([...visible.values()].map(x=>x.label),['打开 Issues处理工作台','设置入口显示范围']);
});

test('mixed language picker labels and generated empty options have natural English copy',async()=>{
  const {translate}=await import('../src/ui/i18n.js');
  const cases=[
    ['选择 Issue','Select issue'],
    ['选择问题','Select issue'],
    ['未识别来源','Unknown source'],
    ['选择 API 服务','Select API service'],
    ['先读取智能体','Load agents first'],
    ['不指定项目','No project'],
    ['无标签','No label'],
    ['请先选择工作区','Select a workspace first'],
  ];
  for(const [input,expected] of cases) assert.equal(translate(input,'en'),expected,input);
  assert.equal(translate('已保存的智能体 · abc-123','en'),'Saved agent · abc-123');
  assert.equal(translate('已保存 · abc-123','en'),'Saved · abc-123');
  assert.equal(translate('可能重复：本地处理列表已有相同网页和选取内容（MC-12）。请核对后再创建。','en'),'Possible duplicate: this page and selection are already in local history (MC-12). Review before creating.');
  assert.equal(translate('原始记录有 3 个附件，目前仅捕获 2 个；请核对附件是否完整。','en'),'The source has 3 attachments, but only 2 were captured. Check that none are missing.');
  assert.equal(translate('全部站点（3）','en'),'All sites (3)');
  assert.equal(translate('设置（3）','en'),'设置 (3)');
});

test('only unchanged built-in profile copy is eligible for translation',async()=>{
  const {isDefaultProfileText}=await import('../src/ui/i18n.js');
  const defaults=[{id:'github-issues',metadata:{name:'GitHub Issues'},presentation:{recordLabel:'选择 Issue'}}];
  assert.equal(isDefaultProfileText(defaults[0],defaults,'name'),true);
  assert.equal(isDefaultProfileText({id:'github-issues',metadata:{name:'设置'},presentation:{recordLabel:'选择 Issue'}},defaults,'name'),false);
  assert.equal(isDefaultProfileText({id:'github-issues',metadata:{name:'GitHub Issues'},presentation:{recordLabel:'选择问题'}},defaults,'recordLabel'),false);
});
