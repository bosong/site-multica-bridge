const {test}=require('node:test');
const assert=require('node:assert/strict');
const {source}=require('./helpers/source.cjs');

// 运行挂载时的实际面板监听器。冒泡离开封闭的 Shadow DOM 后，网页只能看到宿主 div。
function keyboard() {
  const start=source.indexOf("    $('panel').addEventListener('keydown'");
  const end=source.indexOf("    $('attachment-preview-close').onclick",start);
  assert.ok(start>0 && end>start);
  const panel=new EventTarget();
  const state={closed:false,shortcuts:[]};
  const controls={panel,'attachment-preview':{hidden:true},close:{click(){state.closed=true;}}};
  new Function('$',source.slice(start,end))(id=>controls[id]);
  function key(type,key,tagName='TEXTAREA',options={}) {
    const event=new Event(type,{bubbles:true,cancelable:true,composed:true});
    Object.defineProperty(event,'target',{value:{tagName}});
    Object.assign(event,{key,...options});
    panel.dispatchEvent(event);
    if (!event.cancelBubble) state.shortcuts.push(key);
    return event.defaultPrevented;
  }
  return {state,key};
}

test('看板连续输入 ui 和其他文本框编辑不会触发网页快捷键，保留默认输入',()=>{
  const {state,key}=keyboard();
  for(const tag of ['TEXTAREA','INPUT','SELECT']) {
    for (const letter of ['u','i','/']) {
      for (const type of ['keydown','keypress','keyup']) assert.equal(key(type,letter,tag),false);
    }
  }
  assert.deepEqual(state.shortcuts,[]);
  key('keydown','u','BUTTON');
  assert.deepEqual(state.shortcuts,['u']);
});
test('输入法选字期间按 Escape 只取消候选，普通 Escape 仍可关闭面板',()=>{
  const {state,key}=keyboard();
  assert.equal(key('keydown','Escape','TEXTAREA',{isComposing:true}),false);
  assert.equal(state.closed,false);
  assert.deepEqual(state.shortcuts,[]);
  key('keydown','Escape');
  assert.equal(state.closed,true);
});
