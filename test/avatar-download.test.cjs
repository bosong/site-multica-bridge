const {test}=require('node:test');
const assert=require('node:assert/strict');
const {createAvatarLoader}=require('../src/multica/avatar.js');

const url='https://api.multica.ai/api/avatars/signature/example.webp';
const cdn='https://static.multica.ai/example.webp?test=1';
const result={status:200,finalUrl:cdn,responseHeaders:'cache-control: private\r\nContent-Type: image/webp\r\n',
  response:Uint8Array.of(82,73,70,70).buffer};

test('官方头像使用匿名 GET，允许静态图片跳转，共用请求且不附带工作区和令牌',async()=>{
  const calls=[];
  const load=createAvatarLoader(o=>{calls.push(o);queueMicrotask(()=>o.onload(result));});
  const expected='data:image/webp;base64,UklGRg==';
  assert.deepEqual(await Promise.all([load(url),load(url)]),[expected,expected]);
  assert.equal(await load(url),expected);
  assert.equal(calls.length,1);
  const [options]=calls;
  assert.equal(options.url,url);
  assert.equal(options.method,'GET');
  assert.equal(options.responseType,'arraybuffer');
  assert.equal(options.anonymous,true);
  assert.equal(options.redirect,'follow');
  assert.equal(options.headers,undefined);
  await load(url.replace('example','updated'));
  assert.equal(calls.length,2);
});

test('其他域名和非头像路径不用油猴下载，浏览器无 GM 接口时保留原图',()=>{
  const load=createAvatarLoader(()=>assert.fail('不应发起特权请求'));
  for (const source of ['emoji:🦊',url.replace('https:','http:'),url.replace('api.multica.ai','api.multica.ai.example.org'),
    'https://api.multica.ai/api/me',url.replace('api.multica.ai','user@api.multica.ai'),'https://cdn.example.org/avatar.png']) {
    assert.equal(load(source),null);
  }
  assert.equal(createAvatarLoader(null)(url),null);
});

test('拒绝异常头像响应，不缓存失败结果，后续可重试',async()=>{
  for (const invalid of [{status:403},{responseHeaders:'content-type: text/html'},{responseHeaders:'content-type: image/svg+xml'},
    {finalUrl:'https://untrusted.example/image.webp'},{response:new ArrayBuffer(0)},{response:new ArrayBuffer(2*1024*1024+1)}]) {
    let count=0;
    const load=createAvatarLoader(o=>o.onload(count++?result:{...result,...invalid}));
    assert.equal(await load(url),null);
    assert.match(await load(url),/^data:image\/webp;base64,/);
  }
  for (const event of ['onerror','ontimeout','onabort']) {
    const load=createAvatarLoader(o=>o[event]());
    assert.equal(await load(url),null);
  }
});
