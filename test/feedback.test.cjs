const { test } = require('node:test');
const assert = require('node:assert/strict');
const { loadRuns, loadComments, loadRunMessages, runState, pickRun, plainMessage } = require('../src/multica/feedback.js');

const created_at = '2026-10-17T10:00:00Z';
const run = { id: 'run-1', issue_id: 'issue-1', agent_id: 'agent-1', status: 'running', created_at, started_at: created_at, completed_at: null };
const comment = {
  id: 'comment-1', issue_id: 'issue-1', source_task_id: 'run-1', author_type: 'agent', author_id: 'agent-1',
  parent_id: 'original', content: '已修复', created_at, updated_at: created_at,
  attachments: [{ id: 'file-1', filename: '截图.png', content_type: 'image/png', size_bytes: 512, download_url: 'https://example.test/file' }]
};
const messages = [
  { task_id: 'run-1', issue_id: 'issue-1', seq: 0, created_at, type: 'text', content: '检查中' },
  { task_id: 'run-1', issue_id: 'issue-1', seq: 9, created_at, type: 'tool_use', tool: 'Read', input: { path: 'internal' } }
];

function endpoint(expectedPath, data) {
  return async (method, path, body) => method === 'GET' && path === expectedPath && body === undefined
    ? { status: 200, data: structuredClone(data) }
    : { status: 404, data: null };
}

test('按任务读取运行记录和含附件的原始评论，转义路径参数', async () => {
  assert.deepEqual(await loadRuns(endpoint('/api/issues/issue-1/task-runs', [run]), 'issue-1'), [run]);
  assert.deepEqual(await loadComments(endpoint('/api/issues/issue-1/comments', [comment]), 'issue-1'), [comment]);
  assert.deepEqual(await loadRuns(endpoint('/api/issues/a%2Fb%3F/task-runs', []), 'a/b?'), []);
});

test('消息首轮保留零序号，增量只请求上次序号之后的消息', async () => {
  assert.deepEqual(await loadRunMessages(endpoint('/api/tasks/run-1/messages', messages), 'run-1'), messages);
  assert.deepEqual(await loadRunMessages(endpoint('/api/tasks/run-1/messages?since=8', [messages[1]]), 'run-1', 8), [messages[1]]);
  await assert.rejects(loadRunMessages(async () => ({ status: 200, data: [] }), 'run-1', '9&extra=true'));
});

test('读取失败或响应损坏不能伪装成空列表', async () => {
  for (const read of [loadRuns, loadComments, loadRunMessages]) {
    await assert.rejects(read(async () => ({ status: 403, data: [] }), 'id'), /403/);
    for (const data of [null, { error: 'unavailable' }, [null], [{}]]) {
      await assert.rejects(read(async () => ({ status: 200, data }), 'id'));
    }
  }
});

test('响应内的任务或运行 ID 与请求不符时拒绝显示其他任务的记录', async () => {
  await assert.rejects(loadRuns(endpoint('/api/issues/other/task-runs', [run]), 'other'));
  await assert.rejects(loadComments(endpoint('/api/issues/other/comments', [comment]), 'other'));
  await assert.rejects(loadRunMessages(endpoint('/api/tasks/other/messages', messages), 'other'));
});

test('区分真正执行、排队等待、各个终态和未知状态', () => {
  for (const status of ['queued', 'dispatched', 'waiting_local_directory', 'deferred']) {
    assert.equal(runState({ status }), 'queued');
  }
  for (const status of ['running', 'completed', 'failed', 'cancelled']) assert.equal(runState({ status }), status);
  assert.equal(runState({ status: 'future_state', completed_at: created_at }), 'unknown');
  assert.equal(runState(null), 'unknown');
});

test('优先选择正在执行的运行，其次为排队记录，同类与历史记录取最新且保留原顺序', () => {
  const queued = { id: 'q', status: 'queued', created_at: '2026-10-18T10:00:00Z' };
  const failed = { id: 'f', status: 'failed', created_at: '2026-10-20T10:00:00Z' };
  const older = { id: 'c', status: 'completed', created_at };
  const newerRun = { ...run, id: 'run-2', created_at: '2026-10-17T11:00:00Z' };
  const runs = [failed, queued, run, newerRun];
  assert.equal(pickRun(runs).id, 'run-2');
  assert.deepEqual(runs.map(r => r.id), ['f', 'q', 'run-1', 'run-2']);
  assert.equal(pickRun([failed, queued]).id, 'q');
  assert.equal(pickRun([older, failed]).id, 'f');
  assert.equal(pickRun([]), null);
});

test('公开消息只显示精简文本或工具名，避免带出参数、凭据与过长正文', () => {
  assert.equal(plainMessage({ type: 'text', content: '  修复完成\n  正在验证  ' }), '修复完成 正在验证');
  assert.equal(plainMessage(messages[1]), 'Read');
  const text = plainMessage({ type: 'text', content: '检查日志 Bearer synthetic-key token=synthetic-password ' + '长'.repeat(1000) });
  assert.ok(text.startsWith('检查日志') && text.length < 500);
  assert.doesNotMatch(text, /synthetic/);
});

test('隐藏推理、系统消息、工具结果、未知消息和伪装的工具参数', () => {
  for (const type of ['thinking', 'reasoning', 'system', 'tool_result', 'error', 'unknown', undefined]) {
    assert.equal(plainMessage({ type, tool: 'Read', input: {}, output: 'private', content: 'private' }), '');
  }
  for (const msg of [
    { type: 'text', role: 'system', content: 'private' },
    { type: 'text', hidden: true, content: 'private' },
    { type: 'text', visibility: 'internal', content: 'private' },
    { type: 'text', content: '<think>private</think>' },
    { type: 'text', content: { text: 'private' } },
    { type: 'tool_use', tool: 'Bash --secret private' }, null
  ]) assert.equal(plainMessage(msg), '');
});

test('任务动态兼容数组和分页响应，拒绝跨任务与跨工作区记录，跳过已删除评论',async()=>{
  const {loadTimeline}=require('../src/multica/feedback.js');
  const path='/api/issues/a%2Fb/timeline';
  const event={id:'a',type:'activity',action:'created',issue_id:'a/b',workspace_id:'w'};
  for (const data of [[event,{type:'comment',id:'hidden',deleted_at:'2026-01-01'}],{entries:[event]}])
    assert.deepEqual(await loadTimeline(endpoint(path,data),'a/b','w'),[event]);
  for (const data of [[{...event,workspace_id:'other'}],[{...event,issue_id:'other'}],null])
    await assert.rejects(loadTimeline(endpoint(path,data),'a/b','w'));
});
