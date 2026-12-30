import {createAvatarLoader} from '../multica/avatar.js';

const loadAvatar=createAvatarLoader(typeof GM_xmlhttpRequest==='function'?GM_xmlhttpRequest:null);

// Multica 的相对头像地址以服务地址为基准，不能指向插件所在的网页。
export function avatarSource(value,api) {
  if (typeof value!=='string') return '';
  const raw=value.trim();
  if (raw.startsWith('emoji:')) {
    const emoji=raw.slice(6).trim();
    return emoji && emoji.length<=48?'emoji:'+emoji:'';
  }
  if (!/^(?:https?:\/\/|\/(?!\/))/i.test(raw) || /[\\\x00-\x1f]/.test(raw)) return '';
  try {
    const url=new URL(raw,api);
    const local=url.protocol==='http:' && url.origin===api && ['localhost','127.0.0.1','[::1]'].includes(url.hostname);
    return (url.protocol==='https:' || local) && !url.username && !url.password?url.href:'';
  } catch { return ''; }
}

export function agentAvatar(name,source='',doc=document) {
  const face=doc.createElement('span');
  face.className='agent-avatar';
  face.setAttribute('aria-hidden','true');
  const emoji=source.startsWith('emoji:');
  face.textContent=emoji?source.slice(6):Array.from(String(name || '').replace(/^@/,'').trim())[0]?.toUpperCase() || 'A';
  if (emoji) face.className+=' agent-emoji';
  else if (source) {
    const image=doc.createElement('img');
    image.alt='';image.referrerPolicy='no-referrer';image.loading='lazy';
    const direct=()=>{
      image.onerror=()=>image.remove();
      image.src=source;
    };
    face.append(image);
    const download=loadAvatar(source);
    if (download) {
      download.then(data=>{
        if (!data) return direct();
        image.onerror=direct;
        image.src=data;
      });
    } else direct();
  }
  return face;
}

function paint(button,option) {
  const label=document.createElement('span');
  label.className='agent-label';
  label.textContent=option?.textContent || '';
  button.replaceChildren();
  if (option?.value) button.append(agentAvatar(label.textContent,option.dataset.avatar));
  button.append(label);
}

let sequence=0;
let closeOpenMenu;

// 原生 select 继续保存 ID 并触发原来的 change 处理逻辑。菜单独立于滚动容器。
export function bindAgentPicker(select) {
  if (!select.parentElement) return ()=>{};
  const trigger=document.createElement('button');
  trigger.type='button';trigger.className='agent-picker';
  trigger.id='agent-picker-'+(++sequence);
  trigger.dataset.i18nIgnore='';
  trigger.setAttribute('aria-haspopup','listbox');
  trigger.setAttribute('aria-expanded','false');
  const label=select.labels?.[0];
  if (label) label.htmlFor=trigger.id;
  select.hidden=true;
  select.after(trigger);
  let previous='',previousOption,close;
  function sync() {
    const option=select.selectedOptions[0];
    const name=select.getAttribute('aria-label') || label?.textContent || '';
    const key=JSON.stringify([option?.value,option?.textContent,option?.dataset.avatar,name]);
    trigger.disabled=select.disabled;
    const title=select.title || option?.textContent || name;
    if (trigger.title!==title) trigger.title=title;
    if (key!==previous || select.disabled) close?.();
    // 手动刷新目录时即使 URL 相同也重新挂载，允许上次失败的图片重试。
    if (key===previous && previousOption===option) return;
    previous=key;
    previousOption=option;
    trigger.setAttribute('aria-label',[name,option?.textContent].filter(Boolean).join(' · '));
    paint(trigger,option);
  }
  function open() {
    if (close || select.disabled || !select.options.length) return;
    closeOpenMenu?.();
    const root=select.getRootNode(),menu=document.createElement('div');
    const events=new AbortController(),{signal}=events;
    menu.className='agent-menu';menu.id=trigger.id+'-menu';menu.dataset.i18nIgnore='';
    menu.setAttribute('role','listbox');
    menu.setAttribute('aria-label',trigger.getAttribute('aria-label'));
    const rows=[];
    close=()=>{
      events.abort();
      menu.remove();
      trigger.setAttribute('aria-expanded','false');
      trigger.removeAttribute('aria-controls');
      close=closeOpenMenu=null;
    };
    closeOpenMenu=close;
    for (const option of select.options) {
      const row=document.createElement('button');
      row.type='button';row.tabIndex=-1;row.disabled=option.disabled;
      row.setAttribute('role','option');
      row.setAttribute('aria-selected',String(option.selected));
      paint(row,option);
      row.onclick=()=>{
        close();trigger.focus({preventScroll:true});
        if (select.disabled || option.disabled || !select.contains(option) || option.selected) return;
        select.value=option.value;
        select.dispatchEvent(new Event('change',{bubbles:true}));
        sync();
      };
      if (!row.disabled) rows.push(row);
      menu.append(row);
    }
    const rect=trigger.getBoundingClientRect(),above=rect.top,below=innerHeight-rect.bottom;
    const width=Math.min(innerWidth-16,Math.max(240,rect.width));
    const up=below<290 && above>below;
    menu.style.width=width+'px';
    menu.style.left=Math.max(8,Math.min(rect.left,innerWidth-width-8))+'px';
    menu.style.maxHeight=Math.min(310,Math.max(80,(up?above:below)-16))+'px';
    menu.style[up?'bottom':'top']=(up?innerHeight-rect.top+5:rect.bottom+5)+'px';
    root.append(menu);
    trigger.setAttribute('aria-expanded','true');trigger.setAttribute('aria-controls',menu.id);
    function focus(row) {
      if (!row) return;
      row.focus({preventScroll:true});
      row.scrollIntoView({block:'nearest'});
    }
    let prefix='',lastKey=0;
    menu.onkeydown=e=>{
      const at=rows.indexOf(e.target);
      let next;
      if (e.key==='Escape' || e.key==='Tab') {
        if (e.key==='Escape') e.preventDefault();
        e.stopPropagation();close();trigger.focus({preventScroll:true});return;
      }
      if (e.key==='ArrowDown') next=rows[(at+1)%rows.length];
      else if (e.key==='ArrowUp') next=rows[(at+rows.length-1)%rows.length];
      else if (e.key==='Home') next=rows[0];
      else if (e.key==='End') next=rows.at(-1);
      else if (e.key.length===1 && e.key!==' ' && !e.ctrlKey && !e.metaKey) {
        prefix=(Date.now()-lastKey>700?'':prefix)+e.key.toLowerCase();lastKey=Date.now();
        next=rows.find(row=>row.querySelector('.agent-label').textContent.replace(/^@/,'').toLowerCase().startsWith(prefix));
      } else return;
      e.preventDefault();e.stopPropagation();focus(next);
    };
    root.addEventListener('pointerdown',e=>{if (!menu.contains(e.target) && !trigger.contains(e.target)) close();},{capture:true,signal});
    document.addEventListener('pointerdown',e=>{if (e.target!==root.host) close();},{capture:true,signal});
    root.addEventListener('scroll',e=>{if (e.target.contains(trigger)) close();},{capture:true,signal});
    window.addEventListener('resize',close,{signal});
    window.addEventListener('blur',close,{signal});
    focus(rows.find(row=>row.getAttribute('aria-selected')==='true') || rows[0]);
  }
  trigger.onclick=()=>close?close():open();
  trigger.onkeydown=e=>{
    if (e.key==='ArrowDown' || e.key==='ArrowUp') {e.preventDefault();open();}
  };
  select.addEventListener('change',sync);
  const observer=new MutationObserver(records=>{
    // 目录刷新可能保留相同选中项，但菜单仍引用已移除的 option。
    if (close && records.some(r=>r.target!==select || r.type==='childList')) {
      close();
      trigger.focus({preventScroll:true});
    }
    sync();
  });
  observer.observe(select,{childList:true,subtree:true,characterData:true,attributes:true,
    attributeFilter:['disabled','aria-label','data-avatar','value']});
  if (label) observer.observe(label,{childList:true,subtree:true,characterData:true});
  sync();
  return sync;
}

export function closeAgentMenu() { closeOpenMenu?.(); }
