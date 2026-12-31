// Browser-only fixture for render_readme_previews.mjs. No storage or API access.
import {bindAgentPicker} from '../src/ui/agent-picker.js';
import {createBoardView} from '../src/ui/board-view.js';
import {createReplyBox} from '../src/ui/board-reply.js';
import {summarize} from '../src/history/board.js';
import {BUILTIN_PROFILES} from '../src/sites/builtins.js';

export function preview(root,mode,english) {
  const $=id=>root.getElementById(id);
  const t=(zh,en)=>english?en:zh;
  const icon='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" fill="#1b57cc"/><path d="M13 10 7 16l6 6m6-12 6 6-6 6" stroke="white" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" fill="none"/></svg>';
  const agents=[
    ['Codex','data:image/svg+xml,'+encodeURIComponent(icon)],
    ['Review Agent','emoji:🦊'],['QA Helper',''],['Design Assistant','emoji:🎨']
  ];
  const agentName=id=>agents[id]?.[0],agentImage=id=>agents[id]?.[1];
  for (const id of ['agent','default-agent']) {
    const select=$(id);
    select.replaceChildren(...agents.map(([name,avatar],index)=>{
      const option=new Option(name,String(index));
      option.dataset.avatar=avatar;
      return option;
    }));
    bindAgentPicker(select);
  }
  if (!mode.startsWith('board-') && mode!=='agent-picker') return;

  const samples=[
    ['github-issues','https://github.com/example/web/issues/156','running',
      t('刷新后跳回登录页','Refreshing signs the user out'),
      t('请确认复现时使用的浏览器版本。','Which browser version did you use?')],
    ['umeng-apm-crash','https://apm.umeng.com/','running',
      t('修复启动时的空指针异常','Fix a crash during startup'),
      t('已定位空值来源，正在补充测试。','Found the null value. Adding a regression test.')],
    ['bugdone','https://www.bugdone.cn/','completed',
      t('移动端菜单无法展开','Mobile menu fails to open'),
      t('已修复点击事件，回归测试通过。','Fixed the tap handler. Regression tests passed.')],
    ['github-issues','https://github.com/example/web/issues/153','failed',
      t('导出报表少了最后一天的数据','Report export skips the last day'),
      t('缺少测试数据的读取权限。','The test dataset needs read access.')]
  ];
  const stamp=seconds=>new Date(Date.now()-seconds*1000).toISOString();
  const rows=samples.map(([siteId,sourceUrl,status,title,content],i)=>{
    const agentId=String(i),identifier='APP-'+(156-i);
    const item={siteId,sourceUrl,identifier,agentId,title};
    const run={id:'demo-run-'+i,agent_id:agentId,status,created_at:stamp(520),started_at:stamp(510-i*40),
      completed_at:i>=2?stamp(140):null,can_supplement:true};
    const issue={id:identifier,title,status:i===2?'done':'in_progress',assignee_type:'agent',assignee_id:agentId};
    const comment={id:'demo-'+i,author_type:'agent',author_id:agentId,created_at:stamp(80),source_task_id:run.id,
      content,question_open:i===0};
    const data={issue,kind:'ready',runs:[run],comments:[comment],detail:true};
    return {item,data:{...data,...summarize(data,i===0?0:Date.now())}};
  });
  const people={
    local:{name:t('小林','Lin'),avatar:'emoji:🌿',self:true},
    colleague:{name:t('小周','Zhou'),avatar:'emoji:🐳'}
  };
  const ctx={root,$,t,agentName,agentImage,member:c=>people[c.author_id],items:()=>rows.map(row=>row.item),profileRegistry:()=>BUILTIN_PROFILES,
    enabled:()=>false,captureQuotes:()=>({choices:[]})};
  const reply=createReplyBox(ctx);
  const view=createBoardView({...ctx,reply});
  const config={api:'https://api.multica.ai',workspaceAlias:'demo'};
  if (mode==='board-list') {
    view.list({options:[{key:'all',count:rows.length}],selected:'all'},rows,'all',false,config);
    return;
  }
  const {item,data}=rows[0];
  if (mode==='board-detail') {
    data.activity={rows:[
      {type:'activity',id:'create',action:'created',actor_type:'member',actor_id:'local',created_at:stamp(620)},
      {type:'activity',id:'assign',action:'assignee_changed',actor_type:'member',actor_id:'local',created_at:stamp(580),details:{to_type:'agent',to_id:'0'}},
      {type:'activity',id:'move',action:'status_changed',actor_type:'agent',actor_id:'0',created_at:stamp(22),details:{from:'todo',to:'in_progress',handoff_to_id:'1',handoff_to_type:'agent',handoff_run:'true',handoff_note:t('请复核登录状态的恢复逻辑。','Please review session recovery.')}}
    ]};
    data.comments.push(
      {id:'other',author_type:'member',author_id:'colleague',created_at:stamp(58),content:t('Safari 上也能复现。','I can reproduce this in Safari too.')},
      {id:'mine',author_type:'member',author_id:'local',created_at:stamp(35),content:t('我用的是 macOS 上的 Chrome 131。','I used Chrome 131 on macOS.')}
    );
    data.comments[0].question_open=false;
    Object.assign(data,summarize(data));
  }
  const markdown=mode==='board-markdown';
  if (markdown) {
    data.comments[0].question_open=false;
    Object.assign(data,summarize(data));
    data.comments[0].content=t(
      '### 会话恢复测试\n刷新后，路由在 `restoreSession()` 返回前就开始跳转。\n\n| 场景 | 修复前 | 修复后 |\n| --- | --- | --- |\n| 普通刷新 | 退出登录 | 保持登录 |\n| 会话过期 | 登录页 | 登录页 |\n\n**下一步**\n- [x] 验证 Chrome\n- [ ] 补充 Safari 测试',
      '### Session recovery tests\nThe redirect ran before `restoreSession()` finished.\n\n| Scenario | Before | After |\n| --- | --- | --- |\n| Reload | Signed out | Signed in |\n| Expired session | Sign in | Sign in |\n\n**Next steps**\n- [x] Verify Chrome\n- [ ] Test Safari');
  }
  const logs=new Map([[data.run.id,{steps:[
    {seq:1,time:stamp(450),tool:true,text:'Bash',input:'npm test -- session',output:'✓ session recovery\n3 tests passed'},
    {seq:2,time:stamp(410),text:t('已检查登录状态的刷新逻辑。','Checked how the app restores the session.')}
  ]}]]);
  $('board-list').hidden=true;
  $('board-detail').hidden=false;
  reply.show(item,data,config,english);
  view.timeline(item,data,config,logs,false,english);
  const box=$('board-reply').querySelector('textarea');
  if (mode==='board-detail') {
    box.value=t('请再检查一下会话续期。','Please check session renewal too.');
  } else if (!markdown) {
    box.value=t('请帮忙复核。','Please review.');
    requestAnimationFrame(()=>root.querySelector('.board-recipient + .agent-picker').click());
  }
  box.dispatchEvent(new Event('input'));
  if (markdown) $('board-timeline').scrollTop=$('board-timeline').scrollHeight;
}
