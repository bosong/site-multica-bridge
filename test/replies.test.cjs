const { test } = require('node:test');
const assert = require('node:assert/strict');
const { previewReply, postReply } = require('../src/multica/replies.js');

const issueId = '11111111-1111-4111-8111-111111111111';
const agentId = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const runId = '22222222-2222-4222-8222-222222222222';
const parentId = '33333333-3333-4333-8333-333333333333';
const attachmentId = '44444444-4444-4444-8444-444444444444';
const clientRequestId = '55555555-5555-4555-8555-555555555555';
const target = { content: '继续检查', agentId, agentName: '小明', runId };
const content = '[@小明](mention://agent/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa) 继续检查';
const run = { id: runId, issue_id: issueId, agent_id: agentId, status: 'running',
  supplement_capability: 'task-supplement-v1', can_supplement: true };
const agent = { id: agentId, name: '小明', source: 'mention_agent' };
const comment = { id: '66666666-6666-4666-8666-666666666666', issue_id: issueId, content, parent_id: null,
  trigger_outcomes: [{ target_type: 'agent', target_id: agentId, status: 'queued' }] };
const comments = `/api/issues/${issueId}/comments`;
const preview = comments + '/trigger-preview';
const active = `/api/issues/${issueId}/task-runs?active=true`;
const supplement = `/api/issues/${issueId}/tasks/${runId}/supplements`;

function server({ agents = [agent], blocked, runs = [run], result = comment, status = 201 } = {}) {
  const requests = [];
  const api = async (method, path, body) => {
    requests.push([method, path, body]);
    if (path === preview) return { status: 200, data: { agents, blocked } };
    if (path === active) return { status: 200, data: runs };
    if (result instanceof Error) throw result;
    return { status, data: result };
  };
  return { api, requests };
}

test('预览只查询当前任务的触发对象及运行能力，不能写入评论', async () => {
  const { api, requests } = server();
  const result = await previewReply(api, issueId, target);
  assert.equal(result.canSteer, true);
  assert.equal(result.runId, runId);
  assert.deepEqual(result.agents, [agent]);
  assert.deepEqual(requests, [['POST', preview, { content }], ['GET', active, undefined]]);
});

test('换了运行、任务、智能体或缺少能力时不允许插话', async () => {
  for (const change of [{ id: parentId }, { issue_id: parentId }, { agent_id: parentId }, { status: 'queued' },
    { can_supplement: false }, { supplement_capability: undefined }]) {
    const { api } = server({ runs: [{ ...run, ...change }] });
    assert.equal((await previewReply(api, issueId, target)).canSteer, false);
  }
});

test('回复保留父评论和唯一附件 ID，正文已提及同一目标时不重复加标签', async () => {
  const text = '再补充 [@原名字](mention://agent/AAAAAAAA-AAAA-4AAA-8AAA-AAAAAAAAAAAA) 的附件';
  const result = { ...comment, content: text, parent_id: parentId, attachments: [{ id: attachmentId }] };
  const { api, requests } = server({ result });
  const posted = await postReply(api, issueId, { ...target, content: text, parentId, attachmentIds: [attachmentId, attachmentId] });
  assert.deepEqual(posted.comment, result);
  assert.equal(posted.steered, false);
  assert.equal(posted.warning, '');
  assert.deepEqual(requests, [
    ['POST', preview, { content: text, parent_id: parentId }],
    ['POST', comments, { content: text, parent_id: parentId, attachment_ids: [attachmentId] }]
  ]);
});

test('目标被拒绝或路由已变化时，预览不能插话，发送不能转给其他智能体', async () => {
  const blocked = [{ target_type: 'agent', target_id: agentId, status: 'blocked', reason_code: 'invocation_not_allowed' }];
  const { api, requests } = server({ agents: [{ ...agent, id: parentId }], blocked });
  const result = await previewReply(api, issueId, target);
  assert.equal(result.canSteer, false);
  assert.deepEqual(result.blocked, blocked);
  await assert.rejects(postReply(api, issueId, target), /智能体/);
  assert.ok(requests.every(([, path]) => path === preview));
});

test('已创建评论但智能体未响应时带回警告，避免误报失败导致重发', async () => {
  for (const trigger_outcomes of [undefined, [{ target_type: 'agent', target_id: agentId, status: 'blocked' }]]) {
    const { api, requests } = server({ result: { ...comment, trigger_outcomes } });
    const result = await postReply(api, issueId, target);
    assert.equal(result.comment.id, comment.id);
    assert.match(result.warning, /智能体/);
    assert.deepEqual(requests.at(-1), ['POST', comments, { content }]);
  }
});

test('一般评论不附加提及，不因存在运行 ID 自动切换为插话', async () => {
  const { api, requests } = server({ result: { ...comment, content: '收到', trigger_outcomes: undefined } });
  await postReply(api, issueId, { runId, content: '收到' });
  assert.deepEqual(requests, [['POST', comments, { content: '收到' }]]);
});

test('同一任务正在发出的回复不再提交两次', async () => {
  const { api, requests } = server();
  const pending = postReply(api, issueId, target);
  await assert.rejects(postReply(api, issueId, target), /发送中|正在发送/);
  await pending;
  assert.equal(requests.filter(([, path]) => path === comments).length, 1);
});

test('网络异常、5xx 和无法核对的写入回执均标记为未知，不自动重发', async () => {
  for (const response of [{ result: Error('超时') }, { status: 500 }, { result: null }, { result: { ...comment, issue_id: parentId } }]) {
    const { api, requests } = server(response);
    await assert.rejects(postReply(api, issueId, { content: '收到' }), { uncertain: true });
    assert.equal(requests.length, 1);
  }
});

test('空白、格式错误或与 /note 冲突的回复都在本地停止', async () => {
  const { api, requests } = server();
  for (const input of [{ content: ' \n\0' }, { agentId: 'bad' }, { content: '/NOTE 仅人可见' },
    { parentId: 'bad' }, { attachmentIds: [''] }, { steer: true, runId: '' }]) {
    await assert.rejects(postReply(api, issueId, { ...target, ...input }));
  }
  assert.equal(requests.length, 0);
});

test('插话绑定指定运行和幂等请求 ID，既接受新建也接受同一请求的回执', async () => {
  for (const status of [201, 200]) {
    const result = { ...comment, trigger_outcomes: undefined, supplements: [{ task_id: runId, agent_id: agentId, status: 'pending' }] };
    const { api, requests } = server({ status, result });
    const posted = await postReply(api, issueId, { ...target, steer: true, clientRequestId });
    assert.equal(posted.steered, true);
    assert.equal(posted.comment.id, result.id);
    assert.deepEqual(requests.at(-1), ['POST', supplement, { content, client_request_id: clientRequestId }]);
    assert.equal(requests.some(([, path]) => path === comments), false);
  }
});

test('插话前再次检查运行；已经结束的运行或冲突不会转成普通评论', async () => {
  const stale = server({ runs: [{ ...run, status: 'completed' }] });
  await assert.rejects(postReply(stale.api, issueId, { ...target, steer: true }), /插话/);
  assert.ok(stale.requests.every(([, path]) => path === active || path === preview));
  const race = server({ status: 409, result: { code: 'task_supplement_turn_ended', error: 'this run has ended' } });
  await assert.rejects(postReply(race.api, issueId, { ...target, steer: true }), /409|结束/);
  assert.equal(race.requests.at(-1)[1], supplement);
  assert.match(race.requests.at(-1)[2].client_request_id, /^[0-9a-f-]{36}$/);
  assert.equal(race.requests.some(([, path]) => path === comments), false);
});

test('插话不能悄悄丢弃父评论或附件', async () => {
  for (const input of [{ parentId }, { attachmentIds: [attachmentId] }]) {
    const { api, requests } = server();
    assert.equal((await previewReply(api, issueId, { ...target, ...input })).canSteer, false);
    await assert.rejects(postReply(api, issueId, { ...target, ...input, steer: true }), /插话/);
    assert.ok(requests.every(([, path]) => path === preview));
  }
});

test('未指定运行时只选唯一匹配的运行，不猜测多个候选', async () => {
  const input = { ...target, runId: '' };
  const { api } = server();
  assert.equal((await previewReply(api, issueId, input)).runId, runId);
  const many = server({ runs: [run, { ...run, id: parentId }] });
  assert.equal((await previewReply(many.api, issueId, input)).canSteer, false);
});

test('预览接口异常不能按已确认目标发送', async () => {
  for (const response of [{ status: 404 }, { status: 200, data: {} }]) {
    const paths = [];
    await assert.rejects(postReply(async (method, path) => {
      paths.push(path);
      return response;
    }, issueId, target), /预览/);
    assert.deepEqual(paths, [preview]);
  }
});

test('插话回执表示失败或未绑定目标运行时保留已写入评论并警告', async () => {
  for (const receipt of [{ supplement_task_id: runId, supplement_status: 'failed' },
    { supplements: [{ task_id: parentId, status: 'delivered' }] }]) {
    const { api } = server({ result: { ...comment, ...receipt } });
    const result = await postReply(api, issueId, { ...target, steer: true });
    assert.equal(result.comment.id, comment.id);
    assert.equal(result.steered, false);
    assert.match(result.warning, /插话/);
  }
});

test('回执中可选的投递信息不合法时保留成功评论，不误报发送失败', async () => {
  for (const steer of [false, true]) {
    const { api } = server({ result: { ...comment, trigger_outcomes: {}, supplements: {} } });
    const result = await postReply(api, issueId, { ...target, steer });
    assert.equal(result.comment.id, comment.id);
    assert.match(result.warning, /未确认/);
  }
});

test('新格式的回执若指向其他智能体，不采信旧的镜像字段', async () => {
  const { api } = server({ result: { ...comment, supplement_status: 'pending', supplement_task_id: runId,
    supplements: [{ task_id: runId, agent_id: parentId, status: 'pending' }] } });
  const result = await postReply(api, issueId, { ...target, steer: true });
  assert.equal(result.steered, false);
  assert.match(result.warning, /未确认/);
});

test('服务端未确认父评论或附件已关联时明确警告', async () => {
  for (const input of [{ parentId }, { attachmentIds: [attachmentId] }]) {
    const { api } = server();
    const result = await postReply(api, issueId, { ...target, ...input });
    assert.equal(result.comment.id, comment.id);
    assert.match(result.warning, /父评论|附件/);
  }
});

test('普通回复未触发任何智能体时反馈服务器的路由诊断', async () => {
  const { api } = server({ result: { ...comment, trigger_outcomes: [], no_agent_route: true } });
  assert.match((await postReply(api, issueId, { content: '继续检查' })).warning, /未触发/);
});

test('开头已有明确的纯文本 @姓名 时原地转换，不叠加第二次提及', async () => {
  const { api, requests } = server();
  await postReply(api, issueId, { ...target, content: '@小明 继续检查' });
  assert.deepEqual(requests.at(-1), ['POST', comments, { content }]);
});

test('不把类型错误的插话参数悄悄转成普通评论', async () => {
  const { api, requests } = server();
  await assert.rejects(postReply(api, issueId, { ...target, steer: 'true' }), /插话/);
  assert.equal(requests.length, 0);
});
