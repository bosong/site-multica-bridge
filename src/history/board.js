import {loadSubmittedStatuses} from '../multica/tasks.js';
import {loadRuns, loadComments, plainMessage, pickRun, runState} from '../multica/feedback.js';

export function summarize(data = {}, seen = 0) {
  const run = pickRun(data.runs || []), state = runState(run);
  const status = data.issue?.status?.name || data.issue?.status;
  const comments = (data.comments || []).filter(c => !c.deleted_at && !c.quick_action_id);
  const agent = comments.filter(c => c.author_type === 'agent').at(-1);
  const stamp = Date.parse(agent?.created_at) || 0;
  const question = comments.findLast(c => c.question_open && !c.question_answered_at && !c.question_dismissed);
  const active = state === 'running' || state === 'queued';
  let bucket = 'attention';
  if (!question && active) bucket = 'running';
  else if (!question && !['blocked','in_review'].includes(status) &&
      (state === 'completed' || (state === 'unknown' && status === 'done'))) bucket = 'done';
  if (data.kind && !data.issue) bucket='unknown';
  return {run,state,status,bucket,active,comments,question,agent,stamp,unread:stamp > seen};
}

export function mergeSteps(previous, rows) {
  const steps = [...(previous?.steps || [])];
  let since = previous?.since ?? -1;
  for (const row of [...rows].sort((a,b)=>a.seq-b.seq)) {
    if (row.seq <= since) continue;
    since = row.seq;
    const text = plainMessage(row);
    if (text) steps.push({seq:since,text,time:row.created_at,tool:row.type === 'tool_use'});
  }
  return {steps,since};
}

// 只从本地提交记录发起读取。轮次和评论失败时仍允许查看原任务。
export function refreshItems(items, config, api, current, report, detail = false) {
  return loadSubmittedStatuses(items,config,api,async (item,result)=>{
    if (result.issue) {
      if (result.issue.workspace_id && result.issue.workspace_id !== config.workspace)
        return report(item,{kind:'unavailable'});
      const id = result.issue.id;
      const [runs,comments] = await Promise.allSettled([loadRuns(api,id),loadComments(api,id,!detail)]);
      if (!current()) return;
      result.runs = runs.value;
      result.comments = comments.value;
      result.partial = !runs.value || !comments.value;
      result.detail = detail;
    }
    report(item,result);
  },current);
}

// 每轮优先查活跃任务，同时给新记录和较久未检查的任务留出名额。
export function dueItems(items, snapshot, now=Date.now()) {
  const active=[],rest=[];
  for (const item of items) {
    const data=snapshot(item);
    const interval=data.active?9500:data.bucket==='done'?300000:29500;
    if (!data.checked || now-data.checked>=interval)
      (data.active?active:rest).push({item,time:data.checked || 0});
  }
  const oldest=(a,b)=>a.time-b.time;
  active.sort(oldest);rest.sort(oldest);
  return [...active.slice(0,8),...rest,...active.slice(8)].slice(0,12).map(({item})=>item);
}

export function reconcileHistory(current, saved) {
  if (!Array.isArray(saved)) return current;
  const known=new Map(current.map(item=>[JSON.stringify(item),item]));
  return saved.filter(item=>item && typeof item==='object').slice(0,100).map(item=>known.get(JSON.stringify(item)) || item);
}
