const {test}=require('node:test');
const assert=require('node:assert/strict');
const model=import('../src/history/board.js');
test('看板按真实轮次和问题分类，执行完成不改变 Issue 状态',async()=>{
  const {summarize}=await model;
  const data={issue:{status:'in_progress'},runs:[{id:'run',status:'running'}],comments:[]};
  assert.equal(summarize(data).bucket,'running');
  data.comments.push({author_type:'agent',content:'Which?',question_open:true,created_at:'2026-01-01'});
  assert.equal(summarize(data).bucket,'attention');
  assert.equal(summarize(data).unread,true);
  data.comments[0].question_open=false;
  data.runs[0].status='completed';
  assert.equal(summarize(data,Date.parse('2026-01-02')).unread,false);
  assert.equal(summarize(data).bucket,'done');
  assert.equal(data.issue.status,'in_progress');
  data.runs[0].status='failed';
  assert.equal(summarize(data).bucket,'attention');
  data.comments[0].deleted_at='2026-01-02';
  assert.equal(summarize(data).unread,false);
  assert.equal(summarize({issue:{status:'todo'}}).bucket,'attention');
  assert.equal(summarize({issue:{status:'done'},runs:[{id:'q',status:'queued'}]}).bucket,'running');
});
test('执行反馈增量合并去重，过滤非公开步骤并推进游标',async()=>{
  const {mergeSteps}=await model;
  const first=mergeSteps(null,[{seq:1,type:'text',content:'hello'},{seq:2,type:'thinking',content:'hidden'}]);
  assert.equal(first.since,2);
  const next=mergeSteps(first,[{seq:1,type:'text',content:'duplicate'},{seq:4,type:'tool_use',tool:'Search'},{seq:3,type:'text',content:'world'}]);
  assert.deepEqual(next.steps.map(x=>x.text),['hello','world','Search']);
  assert.equal(next.since,4);
});
test('不同工作区不读取反馈，已切走的列表丢弃迟到响应且不再分配请求',async()=>{
  const {refreshItems}=await model;
  let active=true;
  const calls=[],results=[];
  const items=Array.from({length:12},(_,i)=>({api:'https://api.test',workspace:'w',issueId:String(i)}));
  await refreshItems([{...items[0],workspace:'other'},...items],items[0],async(method,path)=>{
    calls.push(path);active=false;return {status:200,data:{id:'1'}};
  },()=>active,(item,data)=>results.push(data.kind));
  assert.deepEqual(results,['unavailable']);
  assert.ok(calls.length<=4 && calls.length>0);
  assert.ok(calls.every(path=>!path.includes('comments')&&!path.includes('task-runs')));
});
test('按批刷新，活动任务优先，已完成任务降频并避免饥饿',async()=>{
  const {dueItems}=await model;
  const items=Array.from({length:100},(_,id)=>({id}));
  const cached=new Map(items.slice(0,3).map((item,i)=>[item,{checked:10000,active:i===1,bucket:i===0?'done':'attention'}]));
  const read=item=>cached.get(item)||{};
  assert.equal(dueItems(items,read,21000).length,12);
  assert.equal(dueItems(items,read,21000)[0].id,1);
  assert.ok(!dueItems(items,read,21000).includes(items[0]));
  assert.deepEqual(dueItems(items.slice(0,3),read,41000),[items[1],items[2]]);
  assert.ok(dueItems(items.slice(0,3),read,320000).includes(items[0]));
});
test('跨标签页合并最新提交记录，不恢复已移除的任务并保留未变化的草稿引用',async()=>{
  const {reconcileHistory}=await model;
  const rows=[{issueId:'a',sourceKey:'same'},{issueId:'b'}];
  const merged=reconcileHistory(rows,[{issueId:'new'}, {...rows[0]}]);
  assert.deepEqual(merged,[{issueId:'new'},rows[0]]);
  assert.equal(merged[1],rows[0]);
  assert.equal(reconcileHistory(rows,null),rows);
});
test('列表只取评论摘要，详情读取评论正文，单项读取失败不丢失原任务',async()=>{
  const {refreshItems}=await model;
  const c={api:'https://api.test',workspace:'w'},item={...c,issueId:'one'};
  const paths=[],received=[];
  const api=async(method,path)=>{
    paths.push(path);
    if(path.endsWith('task-runs')) throw Error('offline');
    return {status:200,data:path.includes('comments')?[]:{id:'one'}};
  };
  for (const detail of [false,true]) await refreshItems([item],c,api,()=>true,(_,data)=>received.push(data),detail);
  assert.equal(received[0].issue.id,'one');
  assert.equal(received[0].partial,true);
  assert.deepEqual(paths.filter(p=>p.includes('comments')),['/api/issues/one/comments?summary=true&limit=10','/api/issues/one/comments']);
});

test('同名并行命令按 call_id 跨批匹配结果，保留格式、脱敏和截断标记',async()=>{
  const {mergeSteps}=await model;
  const a=mergeSteps(null,[
    {seq:0,type:'tool_use',tool:'Bash',call_id:'a',input:{command:'npm test',env:{API_KEY:'private123'}}},
    {seq:1,type:'tool_use',tool:'Bash',call_id:'b',input:{cmd:'git status'}}
  ]);
  const b=mergeSteps(a,[
    {seq:2,type:'tool_result',call_id:'b',output:'clean'},
    {seq:3,type:'tool_result',call_id:'a',output:'12 passed\nBearer private456',output_truncated:true},
    {seq:4,type:'tool_result',call_id:'other',output:'private789',visibility:'internal'},
    {seq:5,type:'text',content:'第一行\n第二行'},
    {seq:6,type:'tool_use',tool:'Read',input:{path:'private555'},hidden:true}
  ]);
  assert.equal(b.steps.length,3);
  assert.match(b.steps[0].input,/npm test/);
  assert.match(b.steps[0].output,/12 passed/);
  assert.equal(b.steps[0].truncated,true);
  assert.equal(b.steps[1].output,'clean');
  assert.equal(b.steps[2].detail,'第一行\n第二行');
  assert.doesNotMatch(JSON.stringify(b),/private/);
  assert.equal(a.steps[0].output,undefined);
});
test('老版本按工具顺序合并，无权限的调用不展示参数或结果',async()=>{
  const {mergeSteps}=await model;
  const log=mergeSteps(null,[
    {seq:1,type:'tool_use',tool:'Read',input:{path:'a'}},
    {seq:2,type:'tool_result',tool:'Read',output:'abc'},
    {seq:3,type:'tool_use',tool:'Bash',input:{cmd:'private'},redacted:true},
    {seq:4,type:'tool_result',tool:'Bash',output:'private',hidden:true},
    {seq:5,type:'tool_result',tool:'Read',output:'<thinking>private</thinking>'}
  ]);
  assert.equal(log.steps[0].output,'abc');
  assert.doesNotMatch(JSON.stringify(log),/private/);
});
test('工具详情受限时只保留工具名称，不展示命令和结果',async()=>{
  const {mergeSteps}=await model;
  const {steps}=mergeSteps(null,[
    {seq:0,type:'tool_use',tool:'Bash',call_id:'c',tool_details_restricted:true,input:{command:'private'}},
    {seq:1,type:'tool_result',call_id:'c',output:'private'}
  ]);
  assert.equal(steps[0].text,'Bash');
  assert.doesNotMatch(JSON.stringify(steps),/private/);
});
