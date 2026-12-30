import {processingSiteView} from '../history/sites.js';
import {connectionCacheTag} from '../multica/config.js';
import {refreshItems, summarize, mergeSteps, dueItems} from '../history/board.js';
import {loadRunMessages, runState} from '../multica/feedback.js';
import {createBoardView} from './board-view.js';
import {createReplyBox} from './board-reply.js';

export function createBoard(ctx) {
  const {$,readValue,writeValue,settings,request} = ctx;
  let page, selected, filter='all', detail, scroll=0, config, scope='', seen={}, english;
  let generation=0, busy=false, timer, cache=new Map(), logs=new Map();
  const t=(zh,en)=>english?en:zh;
  const visible=()=>!document.hidden && !$('view-processing').hidden && $('launch').getAttribute('aria-expanded')==='true';
  const context=c=>c ? [c.api,c.workspace,connectionCacheTag(c.api,c.token)].join(':') : '';
  function connection() {
    try { return settings(); } catch { return null; }
  }
  const agentOption=id=>id && Array.from($('agent').options).find(o=>o.value===id);
  const agentImage=id=>agentOption(id)?.dataset.avatar || '';
  function agentName(id) {
    const option=agentOption(id);
    return option?.textContent || (id ? 'Agent · '+id.slice(0,6) : '');
  }
  function snapshot(item) {
    const data=cache.get(item) || {kind:config?'loading':'config'};
    const id=data.issue?.id || item.issueId;
    return {...data,...summarize(data,seen[id] || Date.parse(item.submittedAt) || 0)};
  }
  function pause() {
    generation++;
    clearTimeout(timer);
    busy=false;
  }
  function go(item) {
    if (item) scroll=$('board-list').scrollTop;
    else reply.leave();
    pause();
    detail=item;
    view.reset();
    render();
    if (item) $('board-back').focus({preventScroll:true});
    else $('board-list').scrollTop=scroll;
    void refresh();
  }
  function markRead(data) {
    const id=data.issue?.id;
    if (!visible() || !id || !data.detail || !data.unread) return;
    const key='board-read:'+scope;
    seen={...readValue(key,{}),[id]:data.stamp};
    const ids=new Set(ctx.items().map(item=>item.issueId).concat(id));
    seen=Object.fromEntries(Object.entries(seen).filter(([k])=>ids.has(k)));
    try { writeValue(key,seen); } catch { /* 会话中仍保留已读位置 */ }
  }
  const shared={...ctx,t,agentName,agentImage,enabled:()=>visible() && !!config && context(connection())===scope,
    reload:()=>{pause();void refresh(true);}};
  const reply=createReplyBox(shared);
  const view=createBoardView({...shared,go,loadSteps,reply,
    removeItem:item=>{ctx.remove(item);cache.delete(item);reply.forget(item);render();void refresh();},
    setFilter:value=>{filter=value;draw();$('board-list').scrollTop=0;}});
  function draw() {
    $('board-list').hidden=!!detail;
    $('board-detail').hidden=!detail;
    if (detail) {
      const data=snapshot(detail);
      markRead(data);
      reply.show(detail,data,config,english);
      view.timeline(detail,data,config,logs,busy,english);
    } else {
      const rows=page.items.map(item=>({item,data:snapshot(item)}));
      view.list(page,rows,filter,busy,config);
    }
    const count=ctx.items().filter(item=>snapshot(item).unread).length;
    const badge=$('board-badge');
    badge.hidden=!count;
    badge.textContent=String(count);
    badge.title=t('有新回复的任务','Tasks with new replies');
  }
  function render() {
    english=readValue('language','en')!=='zh';
    config=connection();
    const next=context(config);
    if (next!==scope) {
      pause();
      scope=next;
      seen={};
      cache.clear();logs.clear();reply.reset();view.reset();detail=null;
    }
    ctx.syncHistory();
    const saved=new Set(ctx.items());
    for (const item of cache.keys()) if (!saved.has(item)) {cache.delete(item);reply.forget(item);}
    if (scope) seen=readValue('board-read:'+scope,seen) || seen;
    const nextPage=processingSiteView(ctx.items(),ctx.profileRegistry(),location.href,selected,page?.pageKey);
    if (page?.selected!==nextPage.selected || (detail && !nextPage.items.includes(detail))) {
      pause();detail=null;view.reset();$('board-list').scrollTop=0;
    }
    page=nextPage;
    selected=page.selected;
    draw();
  }
  async function loadSteps(run,auto=false) {
    const previous=logs.get(run.id);
    if (!detail || !shared.enabled() || previous?.pending || (previous?.finished && !previous.error)) return;
    const token=generation, item=detail, log={...previous,pending:true};
    logs.set(run.id,log);
    try {
      const rows=await loadRunMessages(request(config),run.id,Math.max(0,log.since || 0));
      Object.assign(log,mergeSteps(log,rows),{error:false,finished:['completed','failed','cancelled'].includes(runState(run))});
    } catch { log.error=true; }
    finally {
      log.pending=false;
      if (!auto && token===generation && item===detail && shared.enabled()) draw();
    }
  }
  function schedule() {
    clearTimeout(timer);
    if (!visible() || !config) return;
    const more=page.items.some(item=>!cache.has(item));
    const data=detail && snapshot(detail);
    const delay=detail ? (data.active && data.kind==='ready' ? 3000 : 30000) : more?3000:10000;
    timer=setTimeout(()=>void refresh(),delay);
  }
  async function refresh(force=false) {
    if (!visible()) return;
    if (force || context(connection())!==scope) render();
    if (busy || !config) return;
    clearTimeout(timer);
    const token=generation;
    const current=()=>generation===token && visible() && context(connection())===scope;
    const items=detail?[detail]:force?page.items:dueItems(page.items,snapshot);
    if (!items.length) {schedule();return;}
    busy=true;
    $('board-refresh').disabled=$('refresh-processing').disabled=true;
    if (!detail) $('refresh-processing').textContent=t('刷新中…','Refreshing…');
    try {
      await refreshItems(items,config,request(config),current,(item,result)=>{
        const previous=cache.get(item);
        if (result.kind==='error' && previous?.issue) result={...previous,kind:'error'};
        if (result.partial) {
          result.comments ||= previous?.comments;
          result.runs ||= previous?.runs;
        }
        cache.set(item,{...result,checked:Date.now()});
        if (detail) draw();
      },!!detail);
      if (detail && current()) {
        const data=snapshot(detail);
        if (data.run && data.kind==='ready') await loadSteps(data.run,true);
      }
    } finally {
      if (generation===token) {
        busy=false;
        if (current()) draw();
        schedule();
      }
    }
  }
  $('processing-site').onchange=()=>{
    selected=$('processing-site').value;
    render();void refresh();
  };
  $('board-back').onclick=()=>go(null);
  $('refresh-processing').onclick=$('board-refresh').onclick=()=>void refresh(true);
  document.addEventListener('visibilitychange',()=>{
    if (!visible()) pause();
    else {render();void refresh();}
  });
  return {render,refresh,pause};
}
