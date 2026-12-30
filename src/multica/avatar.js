// 官方头像接口自带签名，通常 302 到静态资源域。独立下载，不走带令牌的 API 客户端。
const api='https://api.multica.ai';
const staticHost='https://static.multica.ai';
const maxBytes=2*1024*1024;

function imageData(response,source) {
  if (response.status!==200) return null;
  const url=new URL(response.finalUrl || source);
  if (url.username || url.password || (url.origin!==staticHost && url.origin!==api)) return null;
  const mime=/^content-type:[ \t]*([^;\s]+)/im.exec(response.responseHeaders)?.[1].toLowerCase();
  if (!/^image\/(?:webp|png|jpeg|gif|avif|bmp|x-icon|vnd\.microsoft\.icon)$/.test(mime)) return null;
  const buffer=response.response;
  if (!buffer?.byteLength || buffer.byteLength>maxBytes) return null;
  const bytes=new Uint8Array(buffer);
  let binary='';
  for (let i=0;i<bytes.length;i+=16384) binary+=String.fromCharCode(...bytes.subarray(i,i+16384));
  return 'data:'+mime+';base64,'+btoa(binary);
}

export function createAvatarLoader(gm) {
  // 图片仅留在当前脚本实例。列表、回复栏和评论复用同一次下载。
  const pending=new Map(),cache=new Map();
  let size=0;
  return function load(source) {
    if (typeof gm!=='function' || !source.startsWith(api+'/api/avatars/')) return null;
    const url=new URL(source);
    if (!/^\/api\/avatars\/[\w-]+\/.+/.test(url.pathname)) return null;
    if (pending.has(source)) return pending.get(source);
    const hit=cache.get(source);
    if (hit) return Promise.resolve(hit);
    const job=new Promise(resolve=>{
      const fail=()=>resolve(null);
      gm({method:'GET',url:source,anonymous:true,redirect:'follow',responseType:'arraybuffer',timeout:10000,
        onload:response=>{
          try { resolve(imageData(response,source)); } catch { fail(); }
        },
        onerror:fail,ontimeout:fail,onabort:fail
      });
    }).catch(()=>null).then(data=>{
      pending.delete(source);
      if (data) {
        cache.set(source,data);
        size+=data.length;
        while (cache.size>64 || size>8*1024*1024) {
          const oldest=cache.keys().next().value;
          size-=cache.get(oldest).length;
          cache.delete(oldest);
        }
      }
      return data;
    });
    pending.set(source,job);
    return job;
  };
}
