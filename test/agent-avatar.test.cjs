const {test}=require('node:test');
const assert=require('node:assert/strict');
const {agentChoices}=require('../src/multica/config.js');
const api='https://api.multica.ai';
test('工作区目录保留智能体的原始头像，不修改名称和ID',()=>{
 const rows=[{id:'a',name:'Codex',avatar_url:'/api/avatars/sig/icon.png'},{id:'b',name:'设计',avatar_url:'emoji:🦊'}];
 const choices=agentChoices({agent:'a'},[...rows,rows[0],{id:'c',name:'未配置'},{id:'d',is_archived:true}]);
 assert.deepEqual(choices.agents,[...rows,{id:'c',name:'未配置'}]);
 assert.equal(choices.selectedAgent,'a');
});
test('头像解析兼容 Multica API 相对路径、HTTPS、Emoji 和本地自托管',()=>{
 const {avatarSource}=require('../src/ui/agent-picker.js');
 assert.equal(avatarSource('/api/avatars/sig/icon.png',api),api+'/api/avatars/sig/icon.png');
 assert.equal(avatarSource('https://cdn.example.org/a.png',api),'https://cdn.example.org/a.png');
 assert.equal(avatarSource('emoji: 🐙 ',api),'emoji:🐙');
 assert.equal(avatarSource('/images/test.png','http://localhost:8080'),'http://localhost:8080/images/test.png');
 for(const input of [null,{},'emoji: ','javascript:alert(1)','data:text/html,hi','//other.test/path','/\\other.test/path','http://example.org/a','https://name:pw@example.org/a','https:other.test','bad']){
   assert.equal(avatarSource(input,api),'',String(input));
 }
});
test('头像内容不拼接 HTML，图片加载出错保留首字，Emoji 不发网络请求',()=>{
 const {agentAvatar}=require('../src/ui/agent-picker.js');
 const doc={createElement(tag){return {tag,children:[],setAttribute(){},append(child){this.children.push(child);},remove(){this.removed=true;}};}};
 const image=agentAvatar('Review','https://cdn.example.org/a.png',doc);
 assert.equal(image.textContent,'R');
 assert.equal(image.children[0].referrerPolicy,'no-referrer');
 image.children[0].onerror();
 assert.equal(image.children[0].removed,true);
 const emoji=agentAvatar('甲','emoji:🦊',doc);
 assert.equal(emoji.textContent,'🦊');
 assert.equal(emoji.children.length,0);
});

const {refreshAgentAvatars}=require('../src/multica/config.js');
test('旧目录缺少更新时间时，按 ID 将默认头像换成自定义图片，保留其他缓存',async()=>{
  const old={agents:[{id:'a',name:'Demo Agent',avatar_url:'emoji:🦊'},{id:'b',name:'Demo Agent',avatar_url:'emoji:🐼'}],projects:[{id:'p'}],labels:[]};
  const now=100000;
  const next=await refreshAgentAvatars(old,async(method,path)=>{
    assert.deepEqual([method,path],['GET','/api/agents']);
    return {status:200,data:[{id:'b',avatar_url:null},{id:'a',avatar_url:'/api/avatars/sig/new.webp'}]};
  },now);
  assert.equal(next.agents[0].avatar_url,'/api/avatars/sig/new.webp');
  assert.equal(next.agents[1].avatar_url,undefined);
  assert.equal(next.agents[0].name,'Demo Agent');
  assert.equal(old.agents[0].avatar_url,'emoji:🦊');
  assert.equal(next.projects,old.projects);
  assert.equal(next.labels,old.labels);
  assert.equal(next.avatarsCheckedAt,now);
});
test('短时间内复用头像缓存，过期后再检查，接口异常不覆盖原值',async()=>{
  const old={agents:[{id:'a',avatar_url:'emoji:🦊'}],avatarsCheckedAt:100000};
  let calls=0;
  const read=async()=>{calls++;return {status:200,data:{agents:[{id:'a',avatar_url:'emoji:🐙'}]}};};
  assert.equal(await refreshAgentAvatars(old,read,159999),old);
  assert.equal(calls,0);
  assert.equal((await refreshAgentAvatars(old,read,160000)).agents[0].avatar_url,'emoji:🐙');
  assert.equal(calls,1);
  assert.equal(await refreshAgentAvatars(old,async()=>({status:503}),170000),old);
  assert.equal(await refreshAgentAvatars(old,async()=>({status:200,data:[]}),170000),old);
  assert.equal(old.agents[0].avatar_url,'emoji:🦊');
});
