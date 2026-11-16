const {test}=require('node:test');const assert=require('node:assert/strict');const fs=require('node:fs');
const source=require('./helpers/source.cjs').source;
const core=require('../.generated/test-core.cjs');
test('新记录优先打开已保存详情链接，来源URL只接受无凭据HTTPS',()=>{
 assert.equal(typeof core.submittedSourceUrl,'function');
 assert.equal(core.submittedSourceUrl({detailUrl:'https://github.com/example/demo/issues/42',sourceUrl:'https://github.com/example/demo/issues'}),'https://github.com/example/demo/issues/42');
 assert.equal(core.submittedSourceUrl({sourceUrl:'https://docs.example.test/page#part'}),'https://docs.example.test/page#part');
 for(const sourceUrl of ['javascript:alert(1)','http://example.test/','https://user:secret@example.test/'])assert.equal(core.submittedSourceUrl({sourceUrl}),'');
});
test('旧的三个内置站点记录可从来源键恢复详情；只有BugId不能猜项目',()=>{
 assert.equal(typeof core.submittedSourceUrl,'function');
 const project='a'.repeat(32),bug='b'.repeat(32),app='c'.repeat(24);
 assert.equal(core.submittedSourceUrl({sourceKey:`bugdone:${project}:${bug}`}),`https://www.bugdone.cn/cn/bugPreview/${project}/${bug}`);
 assert.equal(core.submittedSourceUrl({sourceKey:`umeng-apm-crash:${app}:11613641330154`}),`https://apm.umeng.com/platform/${app}/error_analysis/crash/detail/11613641330154`);
 assert.equal(core.submittedSourceUrl({sourceKey:'github-issues:example%2Fdemo:42'}),'https://github.com/example/demo/issues/42');
 assert.equal(core.submittedSourceUrl({bugId:bug,project:'123'}),'');
 assert.equal(core.submittedSourceUrl({sourceKey:'github-issues:evil%2F..%2Fx:42'}),'');
});
test('BugDone草稿保存只读详情链接，而不是Bug列表入口；手动草稿保留原页面',()=>{
 assert.equal(typeof core.draftSourceDetailUrl,'function');const scopeId='a'.repeat(32),recordId='b'.repeat(32);
 assert.equal(core.draftSourceDetailUrl({siteId:'bugdone',scopeId,recordId,profile:core.BUGDONE_PROFILE,sourceUrl:`https://www.bugdone.cn/cn/bugManagement_${scopeId}`}),`https://www.bugdone.cn/cn/bugPreview/${scopeId}/${recordId}`);
 assert.equal(core.draftSourceDetailUrl({siteId:'manual',sourceUrl:'https://docs.example.test/page'}),'https://docs.example.test/page');
});
test('提交记录实际持久化原来源和详情链接，供刷新后快捷跳转',()=>{
 const start=source.indexOf('  function rememberSubmittedDraft('),end=source.indexOf('  function forgetSubmitted(',start);
 const result=new Function('draftSourceDetailUrl',`let submittedBugs=[],processingRefreshAt=1;const writeValue=()=>{},debug=()=>{};${source.slice(start,end)}return rememberSubmittedDraft({siteId:'manual',draftId:'draft',title:'演示任务',sourceUrl:'https://docs.example.test/page'},{id:'task-42'},{api:'https://api.multica.ai',workspace:'workspace'});`)(core.draftSourceDetailUrl);
 assert.equal(result.sourceUrl,'https://docs.example.test/page');assert.equal(result.detailUrl,'https://docs.example.test/page');
});
test('当前页面与来源详情一致时识别为同一Issue，忽略锚点和末尾斜杠',()=>{
 assert.equal(core.isCurrentSourceDetail('https://github.com/example/demo/issues/42','https://github.com/example/demo/issues/42#issuecomment-1'),true);
 assert.equal(core.isCurrentSourceDetail('https://github.com/example/demo/issues/42/','https://github.com/example/demo/issues/42'),true);
 assert.equal(core.isCurrentSourceDetail('https://github.com/example/demo/issues/42','https://github.com/example/demo/issues/43'),false);
 assert.equal(core.isCurrentSourceDetail('javascript:alert(1)','https://github.com/example/demo/issues/42'),false);
});
test('来源Issue链接追加面板展开和处理列表参数，并保留原查询与锚点',()=>{
 assert.equal(typeof core.sourceDetailOpenUrl,'function');
 assert.equal(core.sourceDetailOpenUrl('https://github.com/example/demo/issues/42?notification_referrer_id=abc#issuecomment-1'),'https://github.com/example/demo/issues/42?notification_referrer_id=abc&m_panel_open=true&m_panel_tab=processing#issuecomment-1');
 assert.equal(core.sourceDetailOpenUrl('https://github.com/example/demo/issues/42?m_panel_open=true&m_panel_tab=processing'),'https://github.com/example/demo/issues/42?m_panel_open=true&m_panel_tab=processing');
 assert.equal(core.sourceDetailOpenUrl('javascript:alert(1)'),'');
});
test('目标页面只根据明确有效的参数展开面板并选择处理列表',()=>{
 assert.deepEqual(core.panelLaunchIntent('https://github.com/example/demo/issues/42?m_panel_open=true&m_panel_tab=processing'),{open:true,tab:'processing'});
 assert.deepEqual(core.panelLaunchIntent('https://github.com/example/demo/issues/42?m_panel_tab=processing'),{open:false,tab:'processing'});
 assert.deepEqual(core.panelLaunchIntent('https://github.com/example/demo/issues/42?m_panel_open=1&m_panel_tab=settings'),{open:false,tab:''});
});
test('刷新页面恢复当前标签页的面板开关和Tab，URL参数按字段优先',()=>{
 assert.equal(typeof core.resolvePanelLaunchState,'function');
 assert.deepEqual(core.resolvePanelLaunchState('https://github.com/example/demo/issues/42',{open:true,tab:'settings'}),{open:true,tab:'settings'});
 assert.deepEqual(core.resolvePanelLaunchState('https://github.com/example/demo/issues/42?m_panel_tab=processing',{open:true,tab:'settings'}),{open:true,tab:'processing'});
 assert.deepEqual(core.resolvePanelLaunchState('https://github.com/example/demo/issues/42?m_panel_open=true',{open:false,tab:'profiles'}),{open:true,tab:'profiles'});
 assert.deepEqual(core.resolvePanelLaunchState('https://github.com/example/demo/issues/42',{open:'yes',tab:'unknown'}),{open:false,tab:'bug'});
});
test('AI任务详情使用设置中的服务、工作空间和任务编号生成客户端地址',()=>{
 assert.equal(core.multicaIssueWebUrl({api:'https://api.multica.ai',workspaceAlias:'Emapp'},{identifier:'EMAP-33'}),'https://multica.ai/emapp/issues/EMAP-33');
 assert.equal(core.multicaIssueWebUrl({api:'https://team.example.test',workspaceAlias:'Platform Team'},{identifier:'TEAM-7'}),'https://team.example.test/platform%20team/issues/TEAM-7');
 assert.equal(core.multicaIssueOpenUrl('https://multica.ai/emapp/issues/EMAP-33'),'multica://open/issue?url=https%3A%2F%2Fmultica.ai%2Femapp%2Fissues%2FEMAP-33');
});
test('AI任务详情缺少可用的工作空间或任务编号时不猜测地址',()=>{
 assert.equal(core.multicaIssueWebUrl({api:'https://api.multica.ai',workspaceAlias:''},{identifier:'EMAP-33'}),'');
 assert.equal(core.multicaIssueWebUrl({api:'https://api.multica.ai',workspaceAlias:'Emapp'},{identifier:''}),'');
 assert.equal(core.multicaIssueWebUrl({api:'https://api.multica.ai',workspaceAlias:'Emapp'},{identifier:'../33'}),'');
 assert.equal(core.multicaIssueOpenUrl('javascript:alert(1)'),'');
});
test('AI任务详情只使用记录所属的当前服务和工作空间',()=>{
 const item={api:'https://api.multica.ai',workspace:'workspace-emapp',identifier:'EMAP-33'};
 assert.equal(core.multicaIssueWebUrl({api:'https://api.multica.ai',workspace:'workspace-emapp',workspaceAlias:'Emapp'},item),'https://multica.ai/emapp/issues/EMAP-33');
 assert.equal(core.multicaIssueWebUrl({api:'https://other.example.test',workspace:'workspace-emapp',workspaceAlias:'Emapp'},item),'');
 assert.equal(core.multicaIssueWebUrl({api:'https://api.multica.ai',workspace:'workspace-other',workspaceAlias:'Other'},item),'');
});
test('本机自托管任务可通过客户端协议打开，其他明文HTTP仍拒绝',()=>{
 assert.equal(core.multicaIssueOpenUrl('http://localhost:8080/emapp/issues/EMAP-33'),'multica://open/issue?url=http%3A%2F%2Flocalhost%3A8080%2Femapp%2Fissues%2FEMAP-33');
 assert.equal(core.multicaIssueOpenUrl('http://example.test/emapp/issues/EMAP-33'),'');
});
