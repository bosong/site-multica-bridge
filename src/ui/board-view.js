import {activityLine,activityRows} from './activity.js';
import {agentAvatar,avatarSource} from './agent-picker.js';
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
  let activityOpen=false,activityFilter='all',conversationTop=0;
  function reset() {
    signature='';expanded.clear();initial=true;
    activityOpen=false;activityFilter='all';conversationTop=0;
    $('board-reply').hidden=false;
    $('board-timeline').replaceChildren();
  }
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
    const running=data.state==='running' && !data.question;
    return node('span','board-chip '+data.bucket+(running?' board-running':''),label);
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
      if (value==='running' && rows.some(r=>r.data.bucket==='running' && r.data.state==='running')) tab.className+=' board-running';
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
  function duration(run) {
    const raw=elapsed(run);
    if (!raw) return '';
    return t('用时 '+raw.replace('h','小时').replace('m','分钟').replace('s','秒'),'Worked for '+raw);
  }
  function runBlock(run,log,index,embedded=false) {
    const box=node('section',embedded?'board-work':'board-event run');
    const state=runState(run),steps=log?.steps || [];
    const detail=fold('run:'+run.id,'');
    const summary=detail.querySelector('summary');
    summary.className='work-summary';
    const clock=node('span','board-clock',duration(run));
    clock.dataset.run=run.id;
    if (!embedded && run.agent_id) summary.append(agentAvatar(agentName(run.agent_id),ctx.agentImage(run.agent_id)));
    if (!embedded) summary.append(node('strong','',[t('第 '+index+' 轮','Run '+index),agentName(run.agent_id)].filter(Boolean).join(' · ')));
    if (!embedded || state!=='completed') summary.append(node('span',state==='running'?'board-running':'',stateName(state)));
    summary.append(clock,node('span','work-count',t('步骤','Steps')+(log?.steps?' '+steps.length:'')));
    if (log?.error) detail.append(button(t('读取失败，重试','Retry loading steps'),()=>ctx.loadSteps(run)));
    else if (!steps.length) detail.append(node('p','board-note',!log || log.pending?t('正在读取…','Loading…'):t('暂无公开步骤','No public steps')));
    for (const step of steps) {
      const line=fold('step:'+run.id+':'+step.seq,'');
      line.className='board-step';
      const title=step.tool?t('调用工具 · ','Tool · ')+step.text:step.text;
      line.querySelector('summary').append(node('span','step-title',title),node('time','',timestamp(step.time)));
      function section(label,text,truncated) {
        if (label) line.append(node('strong','step-label',label));
        line.append(node('pre','step-code',text || t('未提供可显示的内容','No content available')));
        if (truncated) line.append(node('div','board-note',t('内容已截断','Content truncated')));
      }
      if (step.restricted) line.append(node('p','board-note',t('此调用的详情受限','Tool details restricted')));
      else if (step.tool) {
        section(t('输入','Input'),step.input,step.inputTruncated);
        section(t('结果','Result'),step.output ?? (state==='running' && !step.finished?t('等待结果…','Awaiting result…'):''),step.truncated);
      } else section('',step.detail || step.text,step.truncated);
      detail.append(line);
    }
    detail.addEventListener('toggle',()=>{if (detail.isConnected && detail.open && !log) void ctx.loadSteps(run);});
    box.append(detail);
    const last=steps.at(-1);
    if (state==='running' && last) box.append(node('div','board-latest',(last.tool?t('调用工具 · ','Tool · '):'')+last.text));
    if (run.error) box.append(node('div','board-error',String(run.error).slice(0,800)));
    return box;
  }
  function commentBlock(comment,comments,config,member,work) {
    const ai=comment.author_type==='agent';
    const box=node('section','board-event '+(ai?'ai':'human'));
    const who=member ? member.name || (member.self?t('我','Me'):t('成员','Member')+
      (comment.author_id?' · '+String(comment.author_id).slice(0,6):'')) :
      comment.author_name || (ai?agentName(comment.author_id)||'Agent':t('未知作者','Unknown author'));
    const label=member?.self && member.name ? who+t('（我）',' (you)') : who;
    const head=node('div','board-line');
    if (ai) head.append(agentAvatar(who,ctx.agentImage(comment.author_id)));
    if (member) head.append(agentAvatar(who,avatarSource(member.avatar,config.api)));
    head.append(node('strong','',label),node('time','',timestamp(comment.created_at)),
      button(t('回复','Reply'),()=>reply.target(comment,who)));
    box.append(head);
    if (work) box.append(work);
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
    const toggle=$('board-activity');
    toggle.textContent=activityOpen?t('返回对话','Conversation'):t('动态','Activity');
    toggle.setAttribute('aria-pressed',String(activityOpen));
    const area=$('board-timeline');
    function switchMode() {
      signature='';
      timeline(item,data,config,logs,busy,english);
      area.scrollTop=activityOpen?0:conversationTop;
    }
    toggle.onclick=()=>{
      if (!activityOpen) conversationTop=area.scrollTop;
      activityOpen=!activityOpen;
      $('board-reply').hidden=activityOpen;
      switchMode();
    };
    const events=data.detail?data.comments:[];
    const rows=activityRows(ctx,data,config?.api,activityOpen);
    const runs=[...(data.runs || [])].sort((a,b)=>Date.parse(a.created_at)-Date.parse(b.created_at));
    const ids=new Set([agentId(item,data),...runs.map(run=>run.agent_id)]);
    for (const event of events) if (event.author_type==='agent') ids.add(event.author_id);
    const agents=[...ids].filter(Boolean).map(id=>[id,agentName(id),ctx.agentImage(id)]);
    const members=new Map();
    for (const event of events) if (event.author_type==='member') members.set(event.id,ctx.member(event));
    const next=JSON.stringify([english,data.kind,data.issue,data.partial,events,agents,[...members.values()],rows,data.activity?.error,data.activity?.pending,data.statusNames?.get(data.status),
      runs.map(run=>[run,logs.get(run.id)?.since,logs.get(run.id)?.error])]);
    if (signature===next) {
      for (const clock of $('board-timeline').querySelectorAll('.board-clock')) {
        const run=clock.dataset.run?runs.find(r=>r.id===clock.dataset.run):data.run;
        const value=clock.dataset.run?duration(run):elapsed(run);
        if (clock.textContent!==value) clock.textContent=value;
      }
      return;
    }
    signature=next;
    const top=area.scrollTop;
    const follow=!initial && area.scrollHeight-area.clientHeight-top<48;
    const heading=node('section','board-heading');
    heading.append(node('h3','',title(item,data)));
    const meta=node('div','board-line');
    meta.append(chip(data),agentBadge(item,data),node('span','','Issue · '+(data.issue?.status_name || data.statusNames?.get(data.status) || issueName(data.status || item.status))),node('span','board-clock',elapsed(data.run)));
    const links=node('div','board-line');
    links.append(source(item,ctx.profileRegistry()));
    const url=config && multicaIssueWebUrl(config,{...item,identifier:data.issue?.identifier || item.identifier});
    if (url) links.append(button(t('在 Multica 打开 ↗','Open in Multica ↗'),()=>window.location.assign(multicaIssueOpenUrl(url))));
    heading.append(meta,links);
    if (data.issue && !activityOpen) {
      const original=fold('original',t('原始任务与附件','Original issue & attachments'));
      original.append(node('div','board-body',data.issue.description || data.issue.title));
      files(original,data.issue.attachments,config.api);
      heading.append(original);
    }
    const nodes=[heading];
    if (problem(data)) nodes.push(node('div','board-note',problem(data)));
    const line=row=>activityLine(row,{node,t,timestamp,fold});
    const stream=[];
    if (activityOpen) {
      const bar=node('div','activity-filters');
      const count=rows.filter(row=>row.comment).length;
      for (const [key,label] of [['all',t('全部','All')],['comments',t('仅评论','Comments')+' '+count],['events',t('动态','Events')+' '+(rows.length-count)]]) {
        const tab=button(label,()=>{activityFilter=key;switchMode();},'activity-'+key);
        tab.setAttribute('aria-pressed',String(activityFilter===key));bar.append(tab);
      }
      nodes.push(bar);
      if (data.activity?.error) nodes.push(node('p','board-note',t('动态读取失败，点击刷新重试。','Activity unavailable. Refresh to retry.')));
      else if (data.activity?.pending) nodes.push(node('p','board-note',t('正在同步…','Syncing…')));
      for (const row of rows) if (activityFilter==='all' || row.comment===(activityFilter==='comments'))
        stream.push({time:row.time,el:line(row)});
      if (!stream.length && !problem(data) && !data.activity?.error && !data.activity?.pending) nodes.push(node('p','empty',t('暂无动态','No activity yet')));
    } else {
      nodes.push(node('strong','board-caption',t('执行反馈与对话','Activity & replies')));
      const comments=new Map(events.map(c=>[c.id,c]));
      // 每轮只展示一个入口，归到同一智能体带 source_task_id 的最后一条回复。
      const replies=new Map();
      for (const c of events) if (c.author_type==='agent' && c.source_task_id) replies.set(c.source_task_id,c);
      const work=new Map();
      runs.forEach((run,i)=>{
        const c=replies.get(run.id);
        const linked=c && (!run.agent_id || c.author_id===run.agent_id);
        const block=runBlock(run,logs.get(run.id),i+1,!!linked);
        if (linked) work.set(c.id,block);
        else stream.push({time:run.started_at || run.created_at,el:block});
      });
      for (const c of events) stream.push({time:c.created_at,el:commentBlock(c,comments,config,members.get(c.id),work.get(c.id))});
      for (const row of rows) if (row.important) stream.push({time:row.time,el:line(row)});
      if (events.length>=200) nodes.push(node('div','board-note',t('这里展示最近的对话，更早记录可在 Multica 查看。','Recent replies shown. Open Multica for older history.')));
      if (!stream.length && !problem(data)) nodes.push(node('p','empty',t('暂无执行反馈，可以在下方继续对话。','No updates yet. Send a reply below.')));
    }
    area.replaceChildren(...nodes,...stream.sort((a,b)=>Date.parse(a.time)-Date.parse(b.time)).map(x=>x.el));
    area.scrollTop=follow || (initial && data.detail && events.length>2 && !activityOpen)?area.scrollHeight:top;
    if (data.detail) initial=false;
  }
  return {list,timeline,reset};
}
