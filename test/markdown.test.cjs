const {test}=require('node:test');
const assert=require('node:assert/strict');
const markdown=import('../src/ui/markdown.js');

// 只提供渲染器需要的文本与元素操作，不对 HTML 进行任何解析。
class Element {
  constructor(tag) { this.tag=tag; this.children=[]; this.style={}; }
  append(...items) { this.children.push(...items); }
  set textContent(value) { this.children=[value]; }
  get textContent() { return this.children.map(el=>typeof el==='string'?el:el.textContent).join(''); }
  get elements() { return [this,...this.children.flatMap(el=>el.elements || [])]; }
  find(tag) { return this.elements.filter(el=>el.tag===tag); }
}
async function render(source) {
  const {renderMarkdown}=await markdown;
  return renderMarkdown(source,{createElement:tag=>new Element(tag)});
}
test('回复支持标题、强调、引用、嵌套列表、任务和表格',async()=>{
  const box=await render('# 修复结果\n\n> **结论** *已修复* ~~旧方案~~\n\n- [x] 登录\n  - 续期\n- [ ] 发布\n\n| 文件 | 结果 |\n|---|---|\n| app.js | **通过** |');
  for (const tag of ['h1','strong','em','del','blockquote','table','th','td']) assert.ok(box.find(tag).length,tag);
  assert.equal(box.find('ul').length,2);
  assert.equal(box.find('li').length,3);
  assert.match(box.textContent,/☑.*登录/);
  assert.match(box.textContent,/☐.*发布/);
  assert.equal(box.find('td')[1].textContent,'通过');
});
test('保持行内和围栏代码原文，识别提及，允许 HTTPS 链接',async()=>{
  const box=await render('[@Codex](mention://agent/id) 检查 `**a**`\n下一行 [链接](https://example.com/a)\n\n```js\nif (a < b) {\n  x = "<b>";\n}\n```');
  assert.equal(box.find('a').length,1);
  assert.equal(box.find('a')[0].href,'https://example.com/a');
  assert.equal(box.find('a')[0].rel,'noopener noreferrer');
  assert.ok(box.textContent.includes('@Codex'));
  assert.equal(box.find('code')[0].textContent,'**a**');
  assert.equal(box.find('pre')[0].textContent,'if (a < b) {\n  x = "<b>";\n}');
  assert.ok(box.find('br').length);
});
test('拒绝可执行或带凭据的链接，原始 HTML 只显示为文本，外链图片不自动加载',async()=>{
  const box=await render('[a](javascript:alert(1)) [b](data:text/html,hello) [c](https://user:pwd@example.com) [d](/local)\n\n<img src=x onerror=alert(1)>\n\n![日志截图](https://example.com/shot.png)');
  assert.equal(box.find('img').length,0);
  assert.match(box.textContent,/<img src=x/);
  assert.deepEqual(box.find('a').map(a=>a.href),['https://example.com/shot.png']);
  assert.ok(box.textContent.includes('日志截图'));
});
test('卡片与父评论摘要去掉格式标记，代码块内的标记保持原样',async()=>{
  const {markdownSummary}=await markdown;
  assert.equal(markdownSummary('| 状态 |\n| --- |\n| 通过 |\n\n说明'),'状态 通过 说明');
  assert.equal(markdownSummary('## **修复**\n\n[@Codex](mention://agent/uuid) `a_b` [结果](https://example.com)'), '修复 @Codex a_b 结果');
  assert.equal(markdownSummary('```\n**literal**\n```'),'**literal**');
});
