import {listItems} from './config.js';

const text=value=>typeof value==='string'?value.trim():'';

// 仅在当前连接的内存中保留用于显示的字段，不缓存邮箱或完整用户资料。
function profile(row) {
  return {userId:text(row.user_id || row.id),name:text(row.name),avatar:text(row.avatar_url)};
}

export function createMemberDirectory() {
  let me, members=new Map(), nextCheck=0, revision=0;

  function refresh(api,workspace,updated,force=false) {
    if (!force && Date.now()<nextCheck) return;
    const current=++revision;
    nextCheck=Date.now()+60000;
    // 两个接口独立更新，任何一方不可用都不应阻塞评论和运行步骤。
    async function read(path,apply) {
      try {
        const {status,data}=await api('GET',path);
        if (current!==revision || status!==200) return;
        apply(data);
      } catch { return; }
      updated();
    }
    void read('/api/me',data=>{
      if (text(data?.id)) me=profile(data);
    });
    void read('/api/workspaces/'+encodeURIComponent(workspace)+'/members',data=>{
      const next=new Map();
      for (const row of listItems(data,'members')) {
        if (!row || (row.workspace_id && row.workspace_id!==workspace)) continue;
        const member=profile(row);
        if (member.userId) next.set(member.userId,member);
        if (text(row.id)) next.set(row.id,member);
      }
      members=next;
    });
  }

  function resolve(comment) {
    const id=text(comment.author_id),member=members.get(id);
    const self=!!me && (id===me.userId || member?.userId===me.userId);
    return {
      self,
      name:(self && me.name) || member?.name || text(comment.author_name),
      avatar:(self && me.avatar) || member?.avatar || text(comment.author_avatar_url)
    };
  }
  return {refresh,resolve};
}
