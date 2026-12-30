import { UUID } from '../config/constants.js';

const sending = new Set();

function id(value, label) {
  if (typeof value !== 'string' || !UUID.test(value)) throw Error(`${label} ID 无效`);
  return value.toLowerCase();
}

function prepare(issueId, options) {
  const issue = id(issueId, '任务');
  const agentId = options.agentId ? id(options.agentId, '智能体') : '';
  const runId = options.runId ? id(options.runId, '运行') : '';
  const parentId = options.parentId ? id(options.parentId, '父评论') : '';
  const attachments = options.attachmentIds ?? [];
  if (!Array.isArray(attachments)) throw Error('附件列表无效');
  const attachmentIds = [...new Set(attachments.map(value => id(value, '附件')))];
  let content = typeof options.content === 'string' ? options.content.replaceAll('\0', '').trim() : '';
  if (!content) throw Error('请输入回复内容');
  if (agentId) {
    if (/^\/note(?:\s|$)/i.test(content)) throw Error('/note 不会触发智能体，请删除该前缀');
    const mention = `mention://agent/${agentId}`;
    if (!content.toLowerCase().includes(`](${mention})`)) {
      const name = String(options.agentName || '').replace(/[\[\]\\\r\n]/g, '').trim() || 'Agent';
      const prefix = '@' + name;
      const tagged = `[${prefix}](${mention})`;
      const rest = content.slice(prefix.length);
      content = content.startsWith(prefix) && /^(?:\s|[，,:：]|$)/.test(rest) ? tagged + rest : tagged + ' ' + content;
    }
  }
  const body = { content };
  if (parentId) body.parent_id = parentId;
  return { issue, base: `/api/issues/${issue}`, agentId, runId, body, attachmentIds };
}

async function recipients(api, reply) {
  const { status, data } = await api('POST', reply.base + '/comments/trigger-preview', { ...reply.body });
  if (status !== 200 || !Array.isArray(data?.agents) || (data.blocked != null && !Array.isArray(data.blocked))) {
    throw Error(`无法预览回复目标（HTTP ${status}）`);
  }
  const { agents } = data;
  const blocked = data.blocked ?? [];
  const matched = agents.length === 1 && agents[0]?.id === reply.agentId && !blocked.length;
  return { agents, blocked, matched };
}

async function checkRun(api, reply) {
  const { status, data } = await api('GET', reply.base + '/task-runs?active=true');
  if (status !== 200 || !Array.isArray(data)) return '';
  const matches = data.filter(run => run?.issue_id === reply.issue && run.agent_id === reply.agentId &&
    run.status === 'running' && UUID.test(run.id) && (!reply.runId || run.id === reply.runId));
  if (matches.length !== 1) return '';
  const [run] = matches;
  return run.can_supplement === true && run.supplement_capability === 'task-supplement-v1' ? run.id : '';
}

export async function previewReply(api, issueId, options) {
  const reply = prepare(issueId, options);
  const { agents, blocked, matched } = await recipients(api, reply);
  const eligible = matched && !reply.body.parent_id && !reply.attachmentIds.length;
  const runId = eligible ? await checkRun(api, reply) : '';
  return { agents, blocked, canSteer: Boolean(runId), runId };
}

function unconfirmed(detail) {
  return Object.assign(Error(`回复结果未确认（${detail}），请先刷新核对，避免重复发送`), { uncertain: true });
}

async function send(api, reply, path, body) {
  let response;
  try {
    response = await api('POST', reply.base + path, body);
  } catch (error) {
    throw unconfirmed(error.message || '网络错误');
  }
  const { status, data } = response ?? {};
  if (status >= 400 && status < 500 && status !== 408) {
    throw Error(`发送失败（HTTP ${status}）${String(data?.error || data?.code || '').slice(0, 200)}`);
  }
  if (![200, 201].includes(status) || !data?.id || data.issue_id !== reply.issue) {
    throw unconfirmed(`HTTP ${status}`);
  }
  return data;
}

function summarize(comment, reply, steer) {
  const warnings = [];
  if (steer) {
    const receipts = Array.isArray(comment.supplements) ? comment.supplements : [];
    const status = receipts.length
      ? receipts.find(item => item?.task_id === reply.runId && (!item.agent_id || item.agent_id === reply.agentId))?.status
      : comment.supplement_task_id === reply.runId && comment.supplement_status;
    if (!['pending', 'delivering', 'delivered'].includes(status)) {
      warnings.push(status === 'failed' ? '插话投递失败' : '未确认插话送达本次运行');
    }
  } else {
    const outcomes = Array.isArray(comment.trigger_outcomes) ? comment.trigger_outcomes : [];
    const target = outcomes.find(item => item?.target_type === 'agent' && item.target_id === reply.agentId);
    if (outcomes.some(item => item?.status === 'blocked')) warnings.push('智能体触发被拒绝');
    else if (comment.no_agent_route) warnings.push('未触发智能体');
    else if (reply.agentId && !['queued', 'coalesced', 'deferred'].includes(target?.status)) {
      warnings.push('未确认目标智能体已触发');
    }
    if (reply.body.parent_id && comment.parent_id !== reply.body.parent_id) warnings.push('未确认关联父评论');
    const attachments = Array.isArray(comment.attachments) ? comment.attachments : [];
    if (reply.attachmentIds.some(id => !attachments.some(file => file?.id === id))) warnings.push('未确认关联全部附件');
  }
  const warning = warnings.length ? '评论已保存，' + warnings.join('，') : '';
  return { comment, warning, steered: steer && !warning };
}

export async function postReply(api, issueId, options) {
  const reply = prepare(issueId, options);
  const { issue, agentId, runId, body, attachmentIds } = reply;
  if (options.steer !== undefined && typeof options.steer !== 'boolean') throw Error('插话选项无效');
  const steer = options.steer === true;
  if (steer && (!agentId || !runId || body.parent_id || attachmentIds.length)) {
    throw Error('插话需指定智能体和运行，仅支持不带附件和父评论的文字');
  }
  if (sending.has(issue)) throw Error('该任务正在发送回复');
  sending.add(issue);
  try {
    if (agentId && !(await recipients(api, reply)).matched) throw Error('无法确认唯一目标智能体，已停止发送');
    let path = '/comments';
    if (steer) {
      // /comments + steer_task_ids 在运行结束时会回退为普通触发。专用接口只接受本轮。
      if (!(await checkRun(api, reply))) throw Error('指定运行已结束或不支持插话');
      path = `/tasks/${runId}/supplements`;
      body.client_request_id = id(options.clientRequestId ?? crypto.randomUUID(), '请求');
    } else if (attachmentIds.length) {
      body.attachment_ids = attachmentIds;
    }
    const comment = await send(api, reply, path, body);
    return summarize(comment, reply, steer);
  } finally {
    sending.delete(issue);
  }
}
