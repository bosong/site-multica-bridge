const {test}=require('node:test');
const assert=require('node:assert/strict');
const {createReplyBox}=require('../src/ui/board-reply.js');

const issue='11111111-1111-4111-8111-111111111111';
const run='22222222-2222-4222-8222-222222222222';
const first='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const second='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const parent='33333333-3333-4333-8333-333333333333';
const current={kind:'ready',state:'running',issue:{id:issue,assignee_type:'agent',assignee_id:second},
  run:{id:run,agent_id:first,can_supplement:true}};
class Element {
  constructor(tag) { this.tag=tag;this.children=[];this.dataset={}; }
  setAttribute(key,value) {this[key]=value;}
  append(...nodes) {this.children.push(...nodes);}
  replaceChildren(...nodes) {this.children=nodes;}
  get childElementCount(){return this.children.length;}
  focus(){}
  find(name){return this.className===name||this.tag===name?this:this.children.map(c=>c.find(name)).find(Boolean);}
}
function fixture(t,previewId=second,authorType) {
  const saved=global.document;
  global.document={createElement:tag=>new Element(tag)};
  t.after(()=>{global.document=saved;});
  const box=new Element('div'),item={},calls=[],preview=[];
  const agent={value:first,options:[{value:'',textContent:'选择'},{value:first,textContent:'Codex'},{value:second,textContent:'Review'}]};
  const api=async(method,path,body)=>{
    calls.push({method,path,body});
    if(path.endsWith('/trigger-preview')) return {status:200,data:{agents:[{id:previewId}]}};
    return {status:201,data:{id:'comment',issue_id:issue,author_type:authorType,parent_id:body.parent_id,
      trigger_outcomes:[{target_type:'agent',target_id:second,status:'queued'}]}};
  };
  const images=new Map([[first,'https://api.multica.ai/api/avatars/sig/logo.png'],[second,'emoji:🦊']]);
  const ui=createReplyBox({$:id=>id==='agent'?agent:box,t:s=>s,enabled:()=>true,request:()=>api,uploadLocalAttachment:async()=>parent,openAttachmentPreview:item=>preview.push(item),
    agentImage:id=>images.get(id),agentName:id=>agent.options.find(o=>o.value===id)?.textContent || '',reload(){},captureQuotes:()=>({choices:[]})});
  const show=(task=item,data=current)=>ui.show(task,data,{},false);
  show();
  const find=cls=>box.find('board-'+cls);
  const select=id=>{const el=find('recipient');el.value=id;el.onchange();};
  const type=()=>{const el=box.find('textarea');el.value='请复核';el.oninput();};
  return {preview,box,ui,show,find,select,type,agent,calls,images};
}
test('默认选择运行中的智能体，选其他人时隐藏本轮补充，切回后恢复',t=>{
  const {find,select,show,agent}=fixture(t);
  const menu=find('recipient');
  assert.equal(menu.tag,'select');
  assert.deepEqual(menu.children.map(el=>el.value),[first,second]);
  assert.equal(menu.value,first);
  assert.equal(find('steer').hidden,false);
  select(second);
  assert.equal(find('steer').hidden,true);
  assert.equal(agent.value,first);
  select(first);
  assert.equal(find('steer').hidden,false);
  show(undefined,{...current,state:'completed'});
  assert.equal(menu.value,second);
  assert.equal(find('steer').hidden,true);
});
test('收件人随任务草稿保留，发送只提及所选智能体，成功后恢复默认',async t=>{
  const {find,select,show,type,ui,calls}=fixture(t);
  select(second);type();show();
  assert.equal(find('recipient').value,second);
  ui.leave();show({});
  assert.equal(find('recipient').value,first);
  ui.leave();show();
  assert.equal(find('recipient').value,second);
  ui.target({author_type:'agent',author_id:first,id:parent},'Codex');
  assert.equal(find('recipient').value,second);
  const sending=find('send').onclick();
  assert.equal(find('recipient').disabled,true);
  await sending;
  assert.deepEqual(calls.map(c=>c.path),['/api/issues/'+issue+'/comments/trigger-preview','/api/issues/'+issue+'/comments']);
  assert.equal(calls[1].body.content,'[@Review](mention://agent/'+second+') 请复核');
  assert.equal(calls[1].body.parent_id,parent);
  assert.equal(find('recipient').value,first);
});
test('服务端预览与所选智能体不一致时不发送，保留草稿和选择',async t=>{
  const {find,select,type,calls}=fixture(t,first);
  select(second);type();
  await find('send').onclick();
  assert.equal(calls.length,1);
  assert.equal(find('recipient').value,second);
  assert.equal(find('send').disabled,false);
});

test('回复列表随目录刷新头像，保留手动选择的收件人',t=>{
  const {find,images,show,select}=fixture(t);
  const menu=find('recipient');
  assert.deepEqual(menu.children.map(option=>option.dataset.avatar),[images.get(first),'emoji:🦊']);
  select(second);
  images.set(second,'emoji:🐙');
  show();
  assert.equal(menu.children[1].dataset.avatar,'emoji:🐙');
  assert.equal(menu.value,second);
});

test('发送身份只看服务端回执，不把接收智能体当作发送人',async t=>{
  for (const [author,expected] of [['member','回复已发布'],['agent','回复已发布 · 智能体'],[undefined,'回复已发布']]) {
    const {find,select,type,calls}=fixture(t,second,author);
    select(second);type();
    await find('send').onclick();
    assert.equal(find('note').textContent,expected);
    assert.deepEqual(Object.keys(calls[1].body),['content']);
  }
});

test('截图快捷键按当前平台提示，未知平台不猜测系统按键',()=>{
  const {screenshotHint}=require('../src/ui/board-reply.js');
  for(const [platform,keys] of [['Win32',/Win.*Shift.*S/],['MacIntel',/⌃.*⇧.*⌘.*4/],['Linux x86_64',/PrtSc/],['CrOS',/显示窗口/],['other',/系统截图/]]) {
    assert.match(screenshotHint(platform,zh=>zh),keys);
  }
});
test('粘贴剪贴板图片可移除，保留普通文本粘贴，附件随普通回复发送',async t=>{
  const {find,box,calls,select,type}=fixture(t,second,'member');
  const input=box.find('textarea'),file=new File(['image'],'image.png',{type:'image/png'});
  input.onpaste({clipboardData:{files:[],items:[]},preventDefault:()=>assert.fail()});
  let stopped=false;
  const paste=()=>input.onpaste({clipboardData:{files:[],items:[{kind:'file',type:'image/png',getAsFile:()=>file}]},preventDefault(){stopped=true;}});
  paste();
  assert.equal(stopped,true);
  assert.equal(find('steer').hidden,true);
  find('file-remove').onclick();
  assert.equal(find('steer').hidden,false);
  select(second);type();paste();
  await find('send').onclick();
  assert.deepEqual(calls.at(-1).body.attachment_ids,[parent]);
  assert.equal(find('files').children.length,0);
});
test('点击截图附件预览本地文件，预览不触发提交，点叉单独移除',t=>{
  const {box,find,calls,preview}=fixture(t);
  const file=new File(['image'],'shot.png',{type:'image/png'});
  box.find('textarea').onpaste({clipboardData:{files:[file]},preventDefault(){}});
  find('file-preview').onclick();
  assert.equal(preview[0].file,file);
  assert.equal(calls.length,0);
  find('file-remove').onclick();
  assert.equal(find('files').children.length,0);
});
