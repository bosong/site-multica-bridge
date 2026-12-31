const {test}=require('node:test');
const assert=require('node:assert/strict');
const {createBoard}=require('../src/ui/board.js');

class Element {
  constructor(tag){this.tag=tag;this.children=[];this.dataset={};this.scrollTop=0;}
  setAttribute(key,value){this[key]=value;}
  getAttribute(key){return this[key];}
  addEventListener(){}
  focus(){}
  append(...nodes){this.children.push(...nodes);}
  replaceChildren(...nodes){this.children=nodes;}
  set textContent(text){this.children=[text];}
  get textContent(){return this.children.map(c=>c.textContent ?? c).join('');}
  get elements(){return [this,...this.children.flatMap(c=>c.elements || [])];}
  querySelectorAll(selector){
    return this.elements.filter(el=>selector.startsWith('.')?el.className?.split(' ').includes(selector.slice(1)):el.tag===selector);
  }
  querySelector(selector){return this.querySelectorAll(selector)[0];}
}
const tick=()=>new Promise(resolve=>setImmediate(resolve));
const issueId='11111111-1111-4111-8111-111111111111';
async function boardFixture(t,comments=[]) {
  const {document,location}=global;
  global.document={createElement:tag=>new Element(tag),addEventListener(){}};
  global.location={href:'https://source.test/task'};
  const nodes={},$=id=>nodes[id] ||= new Element('div');
  $('launch').setAttribute('aria-expanded','true');
  $('agent').options=[];
  const config={api:'https://api.multica.ai',workspace:'demo',token:'demo'};
  const items=[{...config,issueId,sourceUrl:global.location.href}];
  const run={id:'current',status:'running'};
  const paths=[],responses={
    ['/api/issues/'+issueId]:{id:issueId,status:'in_progress'},
    ['/api/issues/'+issueId+'/task-runs']:[{id:'past',status:'completed'},run],
    ['/api/issues/'+issueId+'/comments']:comments,
    '/api/tasks/current/messages':[],
    '/api/me':{id:'u1',name:'小林',avatar_url:'/api/avatars/sig/me.webp'},
    '/api/workspaces/demo/members':[{id:'m2',user_id:'u2',workspace_id:'demo',name:'小周',avatar_url:'emoji:🐳'}]
  };
  const api=async(method,path,body)=>{
    paths.push(path);
    if(method==='POST') return {status:201,data:{id:'new',issue_id:issueId,author_type:'member',author_id:'u1',parent_id:body.parent_id,content:body.content}};
    const data=await responses[path.split('?')[0]];
    return {status:data?200:403,data};
  };
  const board=createBoard({$,items:()=>items,settings:()=>config,request:()=>api,profileRegistry:()=>[],
    readValue:(key,d)=>key==='language'?'zh':d,writeValue(){},syncHistory(){},captureQuotes:()=>({choices:[]})});
  t.after(()=>{board.pause();Object.assign(global,{document,location});});
  board.render();await board.refresh();
  const list=$('processing-list'),timeline=$('board-timeline'),reply=$('board-reply');
  const open=async()=>{list.querySelector('.board-open').onclick();await tick();};
  return {$,board,config,run,list,timeline,reply,open,paths,responses,filters:$('board-filters')};
}

test('只有实际运行时才在筛选、卡片、详情和对应轮次显示转圈',async t=>{
  const {board,run,list,timeline,open,filters}=await boardFixture(t);
  assert.equal(list.querySelectorAll('.board-running').length,1);
  assert.equal(filters.querySelectorAll('.board-running').length,1);
  await open();
  assert.deepEqual(timeline.querySelectorAll('.board-running').map(el=>el.textContent),['执行中','执行中']);
  run.status='completed';
  await board.refresh(true);
  assert.equal(timeline.querySelectorAll('.board-running').length,0);
});
test('排队标签不使用执行动画',async t=>{
  const {board,run,list,filters}=await boardFixture(t);
  run.status='queued';
  await board.refresh(true);
  assert.match(list.textContent,/排队中/);
  assert.equal(list.querySelectorAll('.board-running').length+filters.querySelectorAll('.board-running').length,0);
});
test('详情按用户 ID 匹配成员和本人，资料晚到也更新头像、回复目标和发送回执',async t=>{
  const {board,timeline,reply,open,paths,responses}=await boardFixture(t,[
    {id:'c1',author_type:'member',author_id:'u1',content:'我发的'},
    {id:'22222222-2222-4222-8222-222222222222',author_type:'member',author_id:'u2',content:'对方发的'}
  ]);
  const members='/api/workspaces/demo/members',rows=responses[members];
  assert.ok(!paths.includes(members));
  let finish;
  responses[members]=new Promise(resolve=>{finish=resolve;});
  await open();
  assert.match(timeline.textContent,/对方发的/);
  timeline.querySelectorAll('.human')[1].querySelector('button').onclick();
  finish(rows);await tick();
  const [mine,other]=timeline.querySelectorAll('.human');
  assert.match(mine.textContent,/小林（我）/);
  assert.equal(mine.querySelector('img').src,'https://api.multica.ai/api/avatars/sig/me.webp');
  assert.match(other.textContent,/小周/);
  assert.equal(other.querySelector('.agent-avatar').textContent,'🐳');
  assert.match(reply.textContent,/回复 小周/);
  const input=reply.querySelector('textarea');
  input.value='收到';input.oninput();
  await reply.querySelector('.board-send').onclick();await tick();
  assert.match(reply.textContent,/回复已发布 · 小林/);
  await board.refresh();
  assert.equal(paths.filter(p=>p===members).length,1);
});
test('成员目录无权限时不冒用本人身份，优先保留随评论返回的信息',async t=>{
  const {timeline,open,responses}=await boardFixture(t,[
    {id:'c',author_type:'member',author_id:'other-id',author_name:'访客',author_avatar_url:'emoji:🍀',content:'评论'},
    {id:'d',author_type:'member',author_id:'unknown-id',content:'另一条'}
  ]);
  responses['/api/workspaces/demo/members']=null;
  await open();
  assert.match(timeline.textContent,/访客/);
  assert.match(timeline.textContent,/🍀/);
  assert.doesNotMatch(timeline.textContent,/小林|人工成员/);
  assert.match(timeline.textContent,/unknow/);
});
test('切换账号后丢弃旧成员目录和未完成的请求',async t=>{
  const {config,board,responses,open,timeline}=await boardFixture(t,[
    {id:'c',author_type:'member',author_id:'u1',content:'第一条'},
    {id:'d',author_type:'member',author_id:'u2',content:'第二条'}
  ]);
  const members='/api/workspaces/demo/members',rows=responses[members];
  let finish;
  responses[members]=new Promise(resolve=>{finish=resolve;});
  await open();
  assert.match(timeline.textContent,/小林（我）/);
  config.token='other';
  responses[members]=null;
  responses['/api/me']={id:'u3',name:'新用户'};
  board.render();await board.refresh();await open();
  finish(rows);await tick();
  assert.doesNotMatch(timeline.textContent,/小林|小周|新用户|（我）/);
});

test('手动刷新和迟到的成员响应顺序相反时保留最新昵称',async t=>{
  const {board,timeline,open,responses}=await boardFixture(t,[
    {id:'c',author_type:'member',author_id:'m2',content:'按成员 ID 读取'}
  ]);
  const members='/api/workspaces/demo/members',rows=responses[members];
  let finish;
  responses[members]=new Promise(resolve=>{finish=resolve;});
  await open();
  responses[members]=[{...rows[0],name:'周同学',avatar_url:'javascript:invalid'}];
  await board.refresh(true);
  finish(rows);await tick();
  assert.match(timeline.textContent,/周同学/);
  assert.equal(timeline.querySelector('img'),undefined);
});
test('首次回复回执可显示本人昵称，即使评论列表还未同步',async t=>{
  const {reply,open,paths}=await boardFixture(t);
  await open();
  assert.ok(!paths.includes('/api/me'));
  const input=reply.querySelector('textarea');
  input.value='首次回复';input.oninput();
  await reply.querySelector('.board-send').onclick();await tick();
  assert.match(reply.textContent,/回复已发布 · 小林/);
});

test('详情显示分配、状态和交接，动态切换全部、仅评论与事件，保留草稿',async t=>{
  const {open,$,timeline,reply,responses,paths}=await boardFixture(t,[{id:'c',author_type:'member',author_id:'u1',content:'开始吧'}]);
  const path='/api/issues/'+issueId+'/timeline';
  assert.ok(!paths.includes(path));
  responses[path]=[
    {id:'1',type:'activity',actor_type:'member',actor_id:'u1',action:'created'},
    {id:'2',type:'activity',actor_type:'agent',actor_id:'a',actor_name:'Miya',action:'assignee_changed',details:{to_type:'agent',to_id:'b'}},
    {id:'3',type:'activity',actor_type:'agent',actor_id:'b',action:'status_changed',details:{from:'in_progress',to:'custom_review',handoff_to_type:'member',handoff_to_id:'u2',handoff_note:'请签收',handoff_run:'false'}},
    {id:'c',type:'comment',actor_type:'member',actor_id:'u1',content:'开始吧'}
  ];
  responses['/api/issue-statuses']={statuses:[{key:'custom_review',name:'人工审核',is_system:false}]};
  $('agent').options=[{value:'b',textContent:'iOS Coder',dataset:{}}];
  await open();
  assert.match(timeline.textContent,/Miya.*分配给.*iOS Coder/);
  assert.match(timeline.textContent,/状态从.*进行中.*改为.*人工审核/);
  assert.match(timeline.textContent,/小周.*请签收/);
  const box=reply.querySelector('textarea');box.value='草稿';box.oninput();
  $('board-activity').onclick();
  assert.match(timeline.textContent,/创建了任务/);
  assert.equal(timeline.textContent.split('开始吧').length,2);
  timeline.querySelector('.activity-comments').onclick();
  assert.match(timeline.textContent,/开始吧/);
  assert.doesNotMatch(timeline.textContent,/创建了任务/);
  timeline.querySelector('.activity-events').onclick();
  assert.doesNotMatch(timeline.textContent,/开始吧/);
  assert.match(timeline.textContent,/人工审核/);
  $('board-activity').onclick();
  assert.equal(reply.querySelector('textarea').value,'草稿');
});
test('执行步骤归入对应回复，命令有独立的输入输出折叠，动态读取失败不影响对话',async t=>{
  const {open,timeline,responses,run}=await boardFixture(t,[
    {id:'c',author_type:'agent',author_id:'a',source_task_id:'current',content:'验证完毕'}
  ]);
  Object.assign(run,{agent_id:'a',started_at:'2026-01-01T00:00:00Z',completed_at:'2026-01-01T00:02:54Z'});
  responses['/api/tasks/current/messages']=[
    {seq:1,type:'tool_use',tool:'Bash',call_id:'a',input:{command:'npm test'}},
    {seq:2,type:'tool_result',call_id:'a',output:'pass'}
  ];
  await open();
  const block=timeline.querySelector('.ai');
  assert.match(block.textContent,/用时 2分钟 54秒/);
  assert.equal(block.querySelectorAll('details').length,2);
  assert.match(block.querySelector('.board-step').textContent,/npm test.*pass/);
  assert.equal(timeline.textContent.split('npm test').length,2);
  assert.match(block.textContent,/验证完毕/);
});

test('列表不加载动态，详情状态变化后立即同步，缺失的任务不继续显示旧动态',async t=>{
  const {board,open,timeline,responses,paths}=await boardFixture(t);
  const issue='/api/issues/'+issueId,path=issue+'/timeline';
  responses[path]=[];
  assert.ok(!paths.includes(path));
  await open();
  await board.refresh();
  assert.equal(paths.filter(p=>p===path).length,1);
  responses[issue]={id:issueId,status:'done'};
  responses[path]=[{id:'a',type:'activity',action:'status_changed',details:{from:'in_progress',to:'done'}}];
  await board.refresh();await tick();
  assert.match(timeline.textContent,/状态从 进行中 改为 已完成/);
  responses[issue]={id:issueId,workspace_id:'another'};
  await board.refresh(true);await tick();
  assert.doesNotMatch(timeline.textContent,/状态从/);
});

test('并行的两轮独立刷新，先结束的轮次也能取到最后一条结果',async t=>{
  const {board,open,timeline,responses}=await boardFixture(t);
  const first=responses['/api/issues/'+issueId+'/task-runs'][0];
  first.status='running';
  responses['/api/tasks/past/messages']=[{seq:1,type:'tool_use',tool:'Bash',call_id:'one',input:{command:'git status'}}];
  responses['/api/tasks/current/messages']=[{seq:1,type:'text',content:'本轮进行中'}];
  await open();
  assert.match(timeline.textContent,/git status/);
  assert.match(timeline.textContent,/本轮进行中/);
  first.status='completed';
  responses['/api/tasks/past/messages']=[{seq:2,type:'tool_result',call_id:'one',output:'clean tree'}];
  await board.refresh();
  assert.match(timeline.textContent,/clean tree/);
});
