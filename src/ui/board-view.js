import {agentAvatar} from './agent-picker.js';
import {renderMarkdown,markdownSummary} from './markdown.js';
import {processingItemSite, submittedSourceUrl, isCurrentSourceDetail, openSourceDetailWindow, multicaIssueWebUrl, multicaIssueOpenUrl} from '../history/sites.js';
import {issueStatusLabel} from '../multica/tasks.js';
import {runState} from '../multica/feedback.js';

export function node(tag,cls='',text='') {
  const el=document.createElement(tag);
  if (cls) el.className=cls;
  el.textContent=text;
  return el;
}
export function button(label,action,cls='text-button') {
  const el=node('button',cls,label);
  el.type='button';el.onclick=action;
  return el;
}
function link(label,url) {
  const el=node('a','board-link',label);
  el.href=url;el.rel='noopener noreferrer';el.target='_blank';
  return el;
}
function files(el,attachments,api) {
  if (!Array.isArray(attachments)) return;
  for (const file of attachments) {
    const name='↳ '+(file.filename || file.name || 'Attachment');
    const path=file.attachment_download_url || file.download_url || file.markdown_url || file.url;
    try {
      const url=new URL(path || 'about:blank',api);
      if (!url.username && !url.password && (url.protocol==='https:' || url.origin===api)) {
        el.append(link(name,url.href));continue;
      }
    } catch { /* 无有效链接时仅显示附件名 */ }
    el.append(node('div','board-note',name));
  }
}

export function createBoardView(ctx) {
  const {$,t,agentName,reply}=ctx;
  let signature='',expanded=new Set(),initial=true;
  function reset() {signature='';expanded.clear();initial=true;}
  function timestamp(time) {
    const d=new Date(time);
    if (!time || !Number.isFinite(d.getTime())) return '';
    return d.toLocaleString(t('zh-CN','en-US'),{month:'short',day:'numeric',hour:'2-digit',minute:'2-digit',hour12:false});
  }
  function siteName(site) {
    if (site.key==='all') return t('全部站点','All sites');
    if (site.label==='友盟 APM') return t(site.label,'Umeng APM');
    if (site.key==='unknown') return t(site.label,'Unknown source');
    return site.label;
  }
  function source(item,profiles) {
    const label=siteName(processingItemSite(item,profiles));
    const url=submittedSourceUrl(item);
    if (!url) return node('span','',label);
    const el=link(label+' ↗',url);
    el.title=t('打开来源页面','Open source page');
    el.onclick=e=>{
      if (isCurrentSourceDetail(url,location.href)) {
        e.preventDefault();
        ctx.showToast(t('当前网页就是对应的 Issue 详情。','You are on this issue page.'),{kind:'info',title:t('提示','Notice'),mark:'i',duration:3000});
      } else if (openSourceDetailWindow(url,(...args)=>window.open(...args))) e.preventDefault();
    };
    return el;
  }
  function problem(data) {
    return ({
      config:t('请先配置服务和工作区','Configure a server and workspace'),
      missing:t('未找到原任务','Issue not found'),
      unavailable:t('请切换到原服务和工作区','Switch to the original server and workspace'),
      loading:t('正在同步…','Syncing…'),
      error:t('同步失败，请刷新重试','Sync failed. Refresh to retry.')
    })[data.kind] || (data.partial?t('部分执行信息暂不可用','Some feedback is unavailable'):'');
  }
  function stateName(state) {
    return {running:t('执行中','Running'),queued:t('排队中','Queued'),failed:t('执行失败','Failed'),
      completed:t('执行完成','Completed'),cancelled:t('已取消','Cancelled'),unknown:t('状态未知','Unknown')}[state];
  }
  function issueName(status) {
    return t(issueStatusLabel(status),String(status || 'Unknown').replaceAll('_',' '));
  }
  function chip(data) {
    const label=data.question?t('待回复','Needs reply'):data.status==='in_review' && !data.active?t('待审核','Review'):
      data.status==='blocked' && !data.active?t('已阻塞','Blocked'):
      data.state!=='unknown'?stateName(data.state):data.status?issueName(data.status):t('待同步','Pending');
    return node('span','board-chip '+data.bucket,label);
  }
  function identity(item,data) {return data.issue?.identifier || item.identifier || item.issueId || 'Multica';}
  function title(item,data) {return item.title || data.issue?.title || item.issueTitle || item.sourceKey || t('未命名任务','Untitled');}
  function agentId(item,data) {
    return data.run?.agent_id || (data.issue?.assignee_type==='agent' && data.issue.assignee_id) || item.agentId;
  }
  function agent(item,data) {
    return agentName(agentId(item,data)) || data.run?.agent_name || t('未指派','Unassigned');
  }
  function agentBadge(item,data) {
    const id=agentId(item,data),name=agent(item,data);
    const badge=node('span','board-name');
    if (id && data.kind!=='unavailable') badge.append(agentAvatar(name,ctx.agentImage(id)));
    badge.append(node('span','agent-label',name));
    return badge;
  }
  function elapsed(run) {
    const end=run?.completed_at || (run?.status==='running'?Date.now():null);
    const seconds=Math.floor((new Date(end)-new Date(run?.started_at))/1000);
    if (!run?.started_at || !end || !(seconds>=0)) return '';
    return (seconds>=3600?Math.floor(seconds/3600)+'h ':'')+(seconds>=60?Math.floor(seconds/60)%60+'m ':'')+seconds%60+'s';
  }
  function card({item,data},profiles) {
    const el=node('article','board-card');
    const open=button('',()=>ctx.go(item),'board-open');
    const top=node('span','board-line');
    top.append(node('span','board-id',identity(item,data)),chip(data));
    if (data.unread) top.append(node('span','board-unread',t('新回复','New')));
    const summary=problem(data) || data.question?.content || (data.state==='failed' && data.run?.error) ||
      (data.active && data.run?.id!==data.agent?.source_task_id ? '' : data.agent?.content) ||
      (data.state==='running'?t('正在执行，等待下一条反馈','Running, awaiting feedback'):
      data.state==='queued'?t('等待 Agent 领取','Waiting for an agent'):t('暂无执行反馈','No feedback yet'));
    open.append(top,node('span','board-title',title(item,data)),node('span','board-summary',markdownSummary(summary)));
    const bottom=node('div','board-line board-meta');
    bottom.append(source(item,profiles),agentBadge(item,data),
      node('time','',elapsed(data.run) || timestamp(data.agent?.created_at || data.run?.completed_at || item.submittedAt)));
    const more=node('details','board-more');
    const menu=node('summary','', '•••');
    menu.title=t('更多操作','More actions');menu.setAttribute('aria-label',menu.title);
    more.append(menu,button(t('移除本地记录','Remove local record'),()=>{
      more.open=false;
      if (window.confirm(t('确定移除这条本地记录吗？Multica 中的任务将保留。','Remove this local record? The Multica issue will remain.'))) ctx.removeItem(item);
    },'board-remove'));
    el.append(open,bottom,more);
    el.onclick=e=>{if (!e.target.closest('a,button,details')) ctx.go(item);};
    return el;
  }
  function list(page,rows,filter,busy,config) {
    const select=$('processing-site');
    select.setAttribute('aria-label',t('按站点筛选任务','Filter tasks by site'));
    select.replaceChildren(...page.options.map(o=>{
      const option=node('option','',siteName(o)+' ('+o.count+')');option.value=o.key;return option;
    }));
    select.value=page.selected;
    $('processing-count').textContent=t('插件提交 · ','From plugin · ')+ctx.items().length+'/100';
    $('refresh-processing').textContent=busy?t('刷新中…','Refreshing…'):t('刷新','Refresh');
    $('refresh-processing').disabled=busy || !rows.length || !config;
    const filters={all:t('全部','All'),running:t('执行中','Running'),attention:t('待处理','Pending'),done:t('已完成','Done')};
    $('board-filters').replaceChildren(...Object.entries(filters).map(([value,label])=>{
      const count=rows.filter(r=>value==='all' || r.data.bucket===value).length;
      const tab=button(label+' '+count,()=>ctx.setFilter(value),'board-filter');
      tab.setAttribute('aria-pressed',String(filter===value));return tab;
    }));
    const priority=d=>d.question?0:d.state==='failed'||d.status==='blocked'?1:d.unread?2:d.active?3:4;
    const filtered=rows.filter(r=>filter==='all'||r.data.bucket===filter).sort((a,b)=>priority(a.data)-priority(b.data));
    const profiles=ctx.profileRegistry();
    const empty=rows.length?t('当前状态下没有任务','No tasks with this status'):t('这里还没有插件提交的任务，可切换至全部站点。','No plugin tasks here yet. Try All sites.');
    const list=$('processing-list'),menu=list.querySelector('.board-more[open]');
    const opened=menu?.closest('article')?.dataset.key;
    list.replaceChildren(...(filtered.length?filtered.map(row=>{
      const el=card(row,profiles);
      el.dataset.key=String(ctx.items().indexOf(row.item));
      if (el.dataset.key===opened) el.querySelector('.board-more').open=true;
      return el;
    }):[node('p','empty',empty)]));
  }
  function fold(key,label) {
    const el=node('details','board-fold');
    el.append(node('summary','',label));
    el.open=expanded.has(key);
    el.ontoggle=()=>{if (el.isConnected) el.open?expanded.add(key):expanded.delete(key);};
    return el;
  }
  function runBlock(run,log,index) {
    const box=node('section','board-event run');
    const caption=[t('第 '+index+' 轮','Run '+index),agentName(run.agent_id),stateName(runState(run))].filter(Boolean).join(' · ');
    const clock=node('span','board-clock',elapsed(run));
    clock.dataset.run=run.id;
    if (run.agent_id) box.append(agentAvatar(agentName(run.agent_id),ctx.agentImage(run.agent_id)));
    box.append(node('strong','',caption),clock,node('time','',timestamp(run.started_at || run.created_at)));
    if (run.error) box.append(node('div','board-error',String(run.error).slice(0,800)));
    const steps=log?.steps || [],last=steps.at(-1);
    const format=step=>(step.tool?t('调用工具 · ','Tool · '):'')+step.text;
    if (last) box.append(node('div','board-latest',format(last)));
    const key='run:'+run.id;
    const detail=fold(key,t('执行步骤','Steps')+(log?.steps?' ('+steps.length+')':''));
    if (log?.error) detail.append(button(t('读取失败，重试','Retry loading steps'),()=>ctx.loadSteps(run)));
    else if (!steps.length) detail.append(node('p','board-note',!log || log.pending?t('正在读取…','Loading…'):t('暂无公开步骤','No public steps')));
    for (const step of steps) {
      const line=node('div','board-step');
      line.append(node('time','',timestamp(step.time)),node('span','',format(step)));detail.append(line);
    }
    detail.addEventListener('toggle',()=>{if (detail.isConnected && detail.open && !log) void ctx.loadSteps(run);});
    box.append(detail);
    return box;
  }
  function commentBlock(comment,comments,config) {
    const ai=comment.author_type==='agent';
    const box=node('section','board-event '+(ai?'ai':'human'));
    const who=comment.author_name || (ai?agentName(comment.author_id)||'Agent':
      comment.author_type==='member'?t('人工成员','Member'):t('未知作者','Unknown author'));
    const head=node('div','board-line');
    if (ai) head.append(agentAvatar(who,ctx.agentImage(comment.author_id)));
    head.append(node('strong','',who),node('time','',timestamp(comment.created_at)),
      button(t('回复','Reply'),()=>reply.target(comment,who)));
    box.append(head);
    const parent=comments.get(comment.parent_id);
    if (parent) box.append(node('blockquote','',markdownSummary(parent.content).slice(0,140)));
    if (comment.question_open) box.append(node('span','board-unread',t('待回复','Needs reply')));
    box.append(renderMarkdown(comment.content));
    files(box,comment.attachments,config.api);
    if (comment.supplement_status) box.append(node('div','board-note',t('本轮补充 · ','Supplement · ')+comment.supplement_status));
    return box;
  }
  function timeline(item,data,config,logs,busy,english) {
    $('board-number').textContent=identity(item,data);
    $('board-back').textContent=t('‹ 返回看板','‹ Back');
    $('board-refresh').textContent=t('刷新','Refresh');$('board-refresh').disabled=busy || !config;
    const events=data.detail?data.comments:[];
    const runs=[...(data.runs || [])].sort((a,b)=>Date.parse(a.created_at)-Date.parse(b.created_at));
    const ids=new Set([agentId(item,data),...runs.map(run=>run.agent_id)]);
    for (const event of events) if (event.author_type==='agent') ids.add(event.author_id);
    const agents=[...ids].filter(Boolean).map(id=>[id,agentName(id),ctx.agentImage(id)]);
    const next=JSON.stringify([english,data.kind,data.issue,data.partial,events,agents,
      runs.map(run=>[run,logs.get(run.id)?.since,logs.get(run.id)?.error])]);
    if (signature===next) {
      for (const clock of $('board-timeline').querySelectorAll('.board-clock')) {
        const run=clock.dataset.run?runs.find(r=>r.id===clock.dataset.run):data.run;
        const value=elapsed(run);
        if (clock.textContent!==value) clock.textContent=value;
      }
      return;
    }
    signature=next;
    const area=$('board-timeline'),top=area.scrollTop;
    const follow=!initial && area.scrollHeight-area.clientHeight-top<48;
    const heading=node('section','board-heading');
    heading.append(node('h3','',title(item,data)));
    const meta=node('div','board-line');
    meta.append(chip(data),agentBadge(item,data),node('span','','Issue · '+issueName(data.status || item.status)),node('span','board-clock',elapsed(data.run)));
    const links=node('div','board-line');
    links.append(source(item,ctx.profileRegistry()));
    const url=config && multicaIssueWebUrl(config,{...item,identifier:data.issue?.identifier || item.identifier});
    if (url) links.append(button(t('在 Multica 打开 ↗','Open in Multica ↗'),()=>window.location.assign(multicaIssueOpenUrl(url))));
    heading.append(meta,links);
    if (data.issue) {
      const original=fold('original',t('原始任务与附件','Original issue & attachments'));
      original.append(node('div','board-body',data.issue.description || data.issue.title));
      files(original,data.issue.attachments,config.api);
      heading.append(original);
    }
    const nodes=[heading,node('strong','board-caption',t('执行反馈与对话','Activity & replies'))];
    if (problem(data)) nodes.push(node('div','board-note',problem(data)));
    const comments=new Map(events.map(c=>[c.id,c]));
    const stream=runs.map((run,i)=>({time:run.started_at || run.created_at,el:runBlock(run,logs.get(run.id),i+1)}));
    for (const c of events) stream.push({time:c.created_at,el:commentBlock(c,comments,config)});
    if (events.length>=200) nodes.push(node('div','board-note',t('这里展示最近的对话，更早记录可在 Multica 查看。','Recent replies shown. Open Multica for older history.')));
    if (!stream.length && !problem(data)) nodes.push(node('p','empty',t('暂无执行反馈，可以在下方继续对话。','No updates yet. Send a reply below.')));
    area.replaceChildren(...nodes,...stream.sort((a,b)=>Date.parse(a.time)-Date.parse(b.time)).map(x=>x.el));
    area.scrollTop=follow || (initial && data.detail && events.length>2)?area.scrollHeight:top;
    if (data.detail) initial=false;
  }
  return {list,timeline,reset};
}
