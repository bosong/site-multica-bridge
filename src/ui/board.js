import {processingSiteView} from '../history/sites.js';
import {connectionCacheTag} from '../multica/config.js';
import {refreshItems, summarize, mergeSteps, dueItems} from '../history/board.js';
import {loadTimeline, loadRunMessages, runState} from '../multica/feedback.js';
import {createMemberDirectory} from '../multica/members.js';
import {createBoardView} from './board-view.js';
import {createReplyBox} from './board-reply.js';

export function createBoard(ctx) {
  const {$,readValue,writeValue,settings,request} = ctx;
  let page, selected, filter='all', detail, scroll=0, config, scope='', seen={}, english;
  let generation=0, busy=false, timer, cache=new Map(), logs=new Map();
  let members=createMemberDirectory(), activity={}, statusNames=new Map(), statusesChecked=0;
  const t=(zh,en)=>english?en:zh;
  const visible=()=>!document.hidden && !$('view-processing').hidden && $('launch').getAttribute('aria-expanded')==='true';
  const context=c=>c ? [c.api,c.workspace,connectionCacheTag(c.api,c.token)].join(':') : '';
  function connection() {
    try { return settings(); } catch { return null; }
  }
  const agentOption=id=>id ? Array.from($('agent').options).find(o=>o.value===id) : undefined;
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
    detail=item;activity={};logs.clear();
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
  function refreshMembers(force=false) {
    const directory=members;
    directory.refresh(request(config),config.workspace,()=>{
      if (directory===members && detail && shared.enabled()) draw();
    },force);
  }
  const shared={...ctx,t,agentName,agentImage,member:comment=>members.resolve(comment),
    enabled:()=>visible() && !!config && context(connection())===scope,
    reload:authorType=>{
      pause();
      if (authorType==='member' && shared.enabled()) refreshMembers();
      void refresh();
    }};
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
      view.timeline(detail,{...data,activity,statusNames},config,logs,busy,english);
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
      members=createMemberDirectory();activity={};statusNames=new Map();statusesChecked=0;
      seen={};
      cache.clear();logs.clear();reply.reset();view.reset();detail=null;
    }
    ctx.syncHistory();
    const saved=new Set(ctx.items());
    for (const item of cache.keys()) if (!saved.has(item)) {cache.delete(item);reply.forget(item);}
    if (scope) seen=readValue('board-read:'+scope,seen) || seen;
    const nextPage=processingSiteView(ctx.items(),ctx.profileRegistry(),location.href,selected,page?.pageKey);
    if (page?.selected!==nextPage.selected || (detail && !nextPage.items.includes(detail))) {
      pause();detail=null;activity={};logs.clear();view.reset();$('board-list').scrollTop=0;
    }
    page=nextPage;
    selected=page.selected;
    draw();
  }
  function refreshActivity(data,force) {
    const issue=data.issue;
    const key=JSON.stringify([issue.id,issue.status,issue.assignee_id,issue.last_activity_at,issue.updated_at]);
    const now=Date.now();
    if (!force && key===activity.key && now-activity.checked<30000) return;
    const api=request(config),workspace=config.workspace;
    const next={key,checked:now,rows:activity.rows,pending:true};
    activity=next;
    const valid=()=>next===activity && detail && shared.enabled();
    void loadTimeline(api,issue.id,workspace).then(rows=>{
      if (!valid()) return;
      next.rows=rows;
      if (!data.comments.some(c=>c.author_type==='member') && rows.some(e=>e.actor_type==='member' ||
        e.details?.to_type==='member' || e.details?.handoff_to_type==='member')) refreshMembers(force);
    }).catch(()=>{next.error=true;}).finally(()=>{
      next.pending=false;
      if (valid()) draw();
      else next.checked=0;
    });
    if (force || now-statusesChecked>300000) {
      statusesChecked=now;
      const directory=members;
      void api('GET','/api/issue-statuses').then(({status,data})=>{
        const rows=Array.isArray(data)?data:data?.statuses;
        if (directory!==members || status!==200 || !Array.isArray(rows)) return;
        statusNames=new Map(rows.filter(r=>r?.key && r.name && !r.is_system &&
          (!r.workspace_id || r.workspace_id===workspace)).map(r=>[r.key,r.name]));
        if (detail && shared.enabled()) draw();
      }).catch(()=>{ /* 旧版服务没有状态目录，保留内置翻译和自定义键。 */ });
    }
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
        if (detail && !result.issue && result.kind!=='error') {
          activity={};logs.clear();
        }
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
        if (data.kind==='ready') {
          if (data.comments.some(c=>c.author_type==='member')) refreshMembers(force);
          refreshActivity(data,force);
          // 并行轮次分别推进游标，刚结束的一轮再读一次，收齐最后的结果。
          const tracked=(data.runs || []).filter(run=>{
            const log=logs.get(run.id);
            return run===data.run || runState(run)==='running' || (log && !log.finished && !log.error);
          });
          await Promise.all(tracked.map(run=>loadSteps(run,true)));
        }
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
