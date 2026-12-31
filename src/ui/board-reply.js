import {bindAgentPicker} from './agent-picker.js';
import {node,button} from './board-view.js';
import {postReply} from '../multica/replies.js';
import {selectedVisibleText} from '../capture/drafts.js';

export function screenshotHint(platform,t) {
  if (/CrOS/i.test(platform)) return t('按 Ctrl + Shift + 显示窗口 框选截图，再按 Ctrl + V 粘贴。','Press Ctrl + Shift + Show windows, select an area, then paste with Ctrl + V.');
  if (/Windows|Win32|Win64/i.test(platform)) return t('按 Win + Shift + S 框选截图，再按 Ctrl + V 粘贴。','Press Win + Shift + S, select an area, then paste with Ctrl + V.');
  if (/Mac/i.test(platform) && !/iPhone|iPad|Mobile/.test(platform)) return t('按 ⌃⇧⌘4 框选截图，再按 ⌘V 粘贴。','Press ⌃⇧⌘4, select an area, then paste with ⌘V.');
  if (/Linux/i.test(platform) && !/Android/i.test(platform)) return t('按 PrtSc 截图并复制到剪贴板，再按 Ctrl + V 粘贴。','Use PrtSc, copy the screenshot and paste with Ctrl + V.');
  return t('使用系统截图，复制后粘贴到回复框，或从附件选择图片。','Use your system screenshot tool. Paste the image here or attach the file.');
}

export function createReplyBox(ctx) {
  const {$,t,root,agentName}=ctx;
  const container=$('board-reply');
  const drafts=new Map();
  let active,language,update,input,selection='';
  function reset() {
    drafts.clear();active=null;selection='';container.replaceChildren();
  }
  function target(comment,name) {
    if (!active || active.busy) return;
    active.parent={id:comment.id,name,memberId:comment.author_type==='member'?comment.author_id:'',
      agentId:comment.author_type==='agent'?comment.author_id:''};
    update();input.focus();
  }
  function show(item,data,config,english) {
    if (!drafts.has(item)) drafts.set(item,{text:'',files:[],notice:''});
    const draft=drafts.get(item);
    draft.data=data;
    if (draft===active && language===english) { update();return; }
    active=draft;language=english;
    const box=node('textarea');
    input=box;
    box.value=draft.text;box.rows=2;
    box.placeholder=t('继续对话，补充线索或提出修改…','Add context or ask a follow-up…');
    box.setAttribute('aria-label',box.placeholder);
    const notice=node('div','board-note');notice.setAttribute('role','status');
    const chips=node('div','board-files'),actions=node('div','board-line');
    const fileInput=node('input');fileInput.type='file';fileInput.multiple=true;fileInput.hidden=true;
    const attach=button(t('＋ 附件','＋ File'),()=>fileInput.click());
    const platform=[globalThis.navigator?.platform,globalThis.navigator?.userAgent].join(' ');
    const hint=screenshotHint(platform,t);
    const screenshot=button(t('截图','Screenshot'),()=>{
      tip.hidden=!tip.hidden;box.focus();
    });
    const tip=node('div','board-note',hint);tip.hidden=true;
    screenshot.title=hint;
    const quote=node('select','board-quote');
    const send=button(t('发送回复','Reply'),()=>submit(false),'board-send');
    const steer=button(t('补充到本轮','Add to run'),()=>submit(true),'board-steer');
    steer.title=t('仅适用于支持本轮补充的 Agent，发送前会核对当前轮次','Requires a compatible agent. The active run is verified before sending.');
    const recipient=node('select','board-recipient');
    recipient.setAttribute('aria-label',t('选择回复智能体','Choose reply agent'));
    let menuKey='';
    recipient.onchange=()=>{
      if (draft.busy) return;
      draft.recipientId=recipient.value===destination().defaultId?'':recipient.value;
      redraw();
    };
    const placeholder=t('引用','Quote');
    quote.setAttribute('aria-label',placeholder);
    function options() {
      const {current,choices}=ctx.captureQuotes();
      const sources=[
        {label:t('当前页面链接','Current page link'),text:()=>[document.title,location.href].join('\n')},
        {label:t('网页选中文字','Selected page text'),text:()=>selection},
        {label:t('当前捕获内容','Current capture'),text:()=>current},
        ...choices
      ];
      quote.replaceChildren(node('option','',placeholder),...sources.map(o=>node('option','',String(o.label).slice(0,90))));
      quote.onchange=()=>{
        const source=sources[quote.selectedIndex-1];quote.selectedIndex=0;
        if (!source || draft.busy) return;
        try {
          const text=source.text()?.trim();
          if (!text) throw Error(t('请先选取网页文字或捕获内容','Select page text or capture an issue first'));
          box.setRangeText((box.value?'\n':'')+text.split('\n').map(s=>'> '+s).join('\n')+'\n',box.selectionStart,box.selectionEnd,'end');
          box.oninput();box.focus();
        } catch (error) {draft.notice=error.message;update();}
      };
    }
    quote.onpointerdown=()=>{
      try {selection=selectedVisibleText(window.getSelection(),root);} catch {selection='';}
      options();
    };
    options();
    function addFiles(files) {
      if (draft.busy) return;
      for (const file of files) {
        if (!file.size || file.size>20*1024*1024) {draft.notice=t('单个文件需为 1 字节至 20 MiB','Each file must be 1 byte to 20 MiB');continue;}
        draft.files.push({file,name:file.name});
      }
      update();
    }
    fileInput.onchange=()=>{addFiles(fileInput.files);fileInput.value='';};
    box.onpaste=e=>{
      const data=e.clipboardData;
      const files=data?.files?.length ? [...data.files] : Array.from(data?.items || [])
        .filter(item=>item.kind==='file' && item.type?.startsWith('image/')).map(item=>item.getAsFile()).filter(Boolean);
      if (!files.length || draft.busy) return;
      e.preventDefault();
      tip.hidden=true;
      addFiles(files);
    };
    actions.append(attach,screenshot,quote,recipient,steer,send);
    container.replaceChildren(notice,tip,chips,box,fileInput,actions);
    const syncRecipient=bindAgentPicker(recipient);
    function destination() {
      const {issue,run,state}=draft.data;
      const currentId=(state==='running' && run?.agent_id) ||
        (issue?.assignee_type==='agent' && issue.assignee_id) || run?.agent_id || item.agentId || '';
      const defaultId=draft.parent?.agentId || currentId;
      const agentId=draft.recipientId || defaultId;
      const runId=state==='running' && agentId && run?.agent_id===agentId ? run.id : '';
      return {currentId,defaultId,agentId,agentName:agentName(agentId),runId};
    }
    function updateRecipient({currentId,defaultId,agentId,agentName:name},enabled) {
      // 复用当前工作区目录，避免把回复接收人写回创建任务的默认设置。
      const agents=new Map();
      for (const id of [currentId,defaultId]) if (id) agents.set(id,agentName(id));
      for (const option of $('agent').options) {
        if (option.value && !option.disabled) agents.set(option.value,option.textContent);
      }
      if (agentId && !agents.has(agentId)) agents.set(agentId,name);
      const choices=[...agents].map(([id,label])=>[id,'@'+label+(id===currentId?t(' · 当前',' · Current'):'')]);
      if (!defaultId) choices.unshift(['',t('普通评论','Comment')]);
      // 仅在候选人或头像变化时重建选项，避免轮询打断选择。
      const avatars=choices.map(([id])=>ctx.agentImage?.(id));
      const key=JSON.stringify([choices,avatars]);
      if (menuKey!==key) {
        menuKey=key;
        recipient.replaceChildren(...choices.map(([id,label],index)=>{
          const option=node('option','',label);
          option.value=id;
          if (avatars[index]) option.dataset.avatar=avatars[index];
          return option;
        }));
      }
      if (recipient.value!==agentId) recipient.value=agentId;
      recipient.title=agentId?t('回复给 @','Reply to @')+name:t('普通评论','Comment');
      recipient.disabled=!!draft.busy || !enabled || choices.length<2;
      syncRecipient();
    }
    function redraw() {
      const target=destination();
      const {agentId,runId}=target;
      const enabled=draft.data.kind==='ready' && !!draft.data.issue?.id && !!config;
      updateRecipient(target,enabled);
      notice.textContent=typeof draft.notice==='function'?draft.notice():draft.notice;
      notice.hidden=!notice.textContent;
      chips.replaceChildren();
      if (draft.parent) {
        const {memberId,name}=draft.parent;
        const nickname=memberId && ctx.member?.({author_id:memberId}).name;
        chips.append(button(t('回复 ','Reply to ')+(nickname || name)+' ×',()=>{draft.parent=null;redraw();}));
      }
      for (const file of draft.files) {
        const group=node('span','board-file');
        const open=button(file.name,()=>ctx.openAttachmentPreview(file),'board-file-preview');
        const remove=button('×',()=>{draft.files=draft.files.filter(f=>f!==file);redraw();},'board-file-remove');
        open.title=t('预览附件','Preview attachment');
        remove.setAttribute('aria-label',t('移除 ','Remove ')+file.name);
        open.disabled=!!draft.busy || !ctx.openAttachmentPreview;remove.disabled=!!draft.busy;
        group.append(open,remove);chips.append(group);
      }
      chips.hidden=!chips.childElementCount;
      for (const el of [attach,screenshot,quote,box,...chips.children]) el.disabled=!!draft.busy;
      steer.hidden=!runId || !agentId || !!draft.parent || !!draft.files.length || draft.data.run?.can_supplement===false;
      send.disabled=steer.disabled=!!draft.busy || !enabled || !draft.text.trim();
    }
    update=redraw;
    box.oninput=()=>{draft.text=box.value;draft.notice='';redraw();};
    box.onkeydown=e=>{
      if (!e.isComposing && e.key==='Enter' && (e.metaKey || e.ctrlKey)) {e.preventDefault();send.click();}
    };
    async function submit(steer) {
      if (draft.busy || !ctx.enabled() || send.disabled) return;
      if (draft.uncertain && !window.confirm(t('上次回复结果未知。已刷新并确认需要再次发送吗？','Delivery is uncertain. Checked the thread and want to send again?'))) return;
      const issueId=draft.data.issue.id;
      const {agentId,agentName,runId}=destination();
      const options={agentId,agentName,runId,content:draft.text,parentId:draft.parent?.id,steer};
      draft.busy=true;draft.notice=t('正在发送…','Sending…');redraw();
      try {
        for (const file of draft.files) {
          if (!file.id) file.id=await ctx.uploadLocalAttachment(config,file);
        }
        options.attachmentIds=draft.files.map(f=>f.id);
        const result=await postReply(ctx.request(config),issueId,options);
        draft.text='';draft.parent=null;draft.recipientId='';draft.files=[];draft.uncertain=false;
        const posted=result.steered?t('已提交本轮补充','Supplement submitted'):t('回复已发布','Reply posted');
        const {author_type,author_id,author_name}=result.comment;
        const message=result.warning || posted;
        draft.notice=()=>{
          const by=author_type==='member'?ctx.member?.({author_id,author_name}).name:
            author_type==='agent'?t('智能体','Agent'):'';
          return [message,by].filter(Boolean).join(' · ');
        };
        if (active===draft) {
          input.value='';
          const area=$('board-timeline');area.scrollTop=area.scrollHeight;
          ctx.reload(author_type);
        }
      } catch (error) {
        draft.uncertain ||= !!error.uncertain;
        draft.notice=error.message || t('发送失败，请重试','Send failed. Try again.');
      } finally {draft.busy=false;if (active===draft) update();}
    }
    redraw();
  }
  function leave() {
    active=null;
    container.replaceChildren();
  }
  return {show,target,reset,leave,forget:item=>drafts.delete(item)};
}
