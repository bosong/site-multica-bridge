// Multica 的三个读取接口都直接返回数组。保留原始字段，展示时再筛选。
async function readRows(api, path, label, valid) {
  const { status, data } = await api('GET', path);
  if (status !== 200) throw Error(`${label}读取失败（HTTP ${status}）`);
  if (!Array.isArray(data) || !data.every(valid)) throw Error(`${label}响应格式异常`);
  return data;
}

function pathId(id) {
  if (typeof id !== 'string' || !id.trim() || id === '.' || id === '..') throw Error('无效的任务或运行 ID');
  return encodeURIComponent(id);
}

function issueRow(issueId) {
  return row => typeof row?.id === 'string' && row.id.trim() !== '' &&
    (row.issue_id == null || row.issue_id === issueId);
}

export async function loadRuns(api, issueId) {
  return readRows(api, `/api/issues/${pathId(issueId)}/task-runs`, '运行记录', issueRow(issueId));
}

export async function loadComments(api, issueId, summary = false) {
  return readRows(api, `/api/issues/${pathId(issueId)}/comments` + (summary ? "?summary=true&limit=10" : ""), '评论', issueRow(issueId));
}

export async function loadRunMessages(api, runId, since = 0) {
  if (!Number.isInteger(since) || since < 0 || since > 2147483647) throw Error('无效的消息序号');
  // 服务端使用 int32 并按 seq > since 查询，首轮不传 since 才能保留第 0 条。
  const query = since ? `?since=${since}` : '';
  return readRows(api, `/api/tasks/${pathId(runId)}/messages${query}`, '运行消息',
    row => Number.isInteger(row?.seq) && row.seq >= 0 && typeof row.type === 'string' &&
      (row.task_id == null || row.task_id === runId));
}

export function runState(run) {
  switch (run?.status) {
    case 'deferred':
    case 'queued':
    case 'dispatched':
    case 'waiting_local_directory':
      return 'queued';
    case 'running':
    case 'completed':
    case 'failed':
    case 'cancelled':
      return run.status;
    default:
      return 'unknown';
  }
}

export function pickRun(runs) {
  let best = null, bestRank = -1, bestTime = 0;
  for (const run of runs) {
    const state = runState(run);
    const rank = state === 'running' ? 2 : state === 'queued' ? 1 : 0;
    const time = Date.parse(run.created_at || run.started_at || run.completed_at) || 0;
    if (rank > bestRank || (rank === bestRank && time > bestTime)) {
      best = run;
      bestRank = rank;
      bestTime = time;
    }
  }
  return best;
}

export function plainMessage(message) {
  if (!message || message.hidden || (message.role && message.role !== 'assistant')) return '';
  if (message.visibility && message.visibility !== 'public') return '';
  // 只允许公开文本和工具标识符。工具结果、错误详情等可能带有命令或日志。
  if (message.type === 'tool_use') {
    const name = message.tool;
    return typeof name === 'string' && /^[\w.-]{1,128}$/.test(name) ? name : '';
  }
  if (message.type !== 'text' || typeof message.content !== 'string') return '';
  if (/<\/?(?:think(?:ing)?|reasoning|analysis|system|developer|tool_call)\b/i.test(message.content)) return '';
  const text = message.content
    .replace(/\bBearer\s+\S+|(?:token|password|api[_-]?key|secret)\s*[:=]\s*\S+|\b(?:sk-|ghp_)[\w-]{20,}/gi, '[已隐藏]')
    .replace(/\s+/g, ' ').trim();
  return text.length > 240 ? text.slice(0, 239).replace(/[\uD800-\uDBFF]$/, '') + '…' : text;
}

export async function loadTimeline(api,issueId,workspace) {
  const {status,data}=await api('GET','/api/issues/'+pathId(issueId)+'/timeline');
  const rows=Array.isArray(data)?data:data?.entries;
  if (status!==200 || !Array.isArray(rows) || !rows.every(row=>issueRow(issueId)(row) &&
    (!row.workspace_id || row.workspace_id===workspace))) throw Error('任务动态不可用');
  return rows.filter(r=>!r.deleted_at && !r.quick_action_id && !r.hidden &&
    (r.type==='activity' || r.type==='comment'));
}
