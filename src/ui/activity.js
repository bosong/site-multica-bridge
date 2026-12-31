import {avatarSource,agentAvatar} from './agent-picker.js';
import {markdownSummary} from './markdown.js';
import {issueStatusLabel} from '../multica/tasks.js';

export function activityRows(ctx,data,api,all) {
  const {t,agentName,agentImage}=ctx;
  function actor(type,id,name,avatar) {
    if (type==='member') {
      const member=ctx.member({author_id:id,author_name:name,author_avatar_url:avatar});
      return {name:member.name || t('成员','Member')+(id?' · '+String(id).slice(0,6):''),image:avatarSource(member.avatar,api)};
    }
    if (type==='agent') return {name:name || agentName(id) || 'Agent',image:agentImage(id) || avatarSource(avatar,api)};
    return {name:name || (type==='squad'?t('团队','Squad'):t('系统','System'))};
  }
  function status(key) {
    return data.statusNames?.get(key) || (key===data.status && data.issue?.status_name) ||
      t(issueStatusLabel(key),String(key || '?').replaceAll('_',' '));
  }
  const entries=new Map();
  for (const entry of data.activity?.rows || []) entries.set(entry.type+entry.id,entry);
  // 评论接口先于动态返回时也要展示最新回复，同一评论只显示一次。
  if (all && data.detail) for (const c of data.comments) {
    const key='comment'+c.id,old=entries.get(key);
    entries.set(key,{...old,id:c.id,type:'comment',actor_type:c.author_type,actor_id:c.author_id,
      actor_name:c.author_name || old?.actor_name,actor_avatar_url:c.author_avatar_url || old?.actor_avatar_url,
      content:c.content,parent_id:c.parent_id,created_at:c.created_at});
  }
  const rows=[];
  for (const e of entries.values()) {
    const important=e.type==='activity' && ['assignee_changed','status_changed'].includes(e.action);
    if (!all && !important) continue;
    const d=e.details || {};
    const row={id:e.id,time:e.created_at,who:actor(e.actor_type,e.actor_id,e.actor_name,e.actor_avatar_url),
      comment:e.type==='comment',important};
    if (row.comment) {
      row.text=(e.parent_id?t('回复了','replied'):t('评论了','commented'))+' · '+markdownSummary(e.content).slice(0,160);
    } else if (e.action==='status_changed') {
      row.text=t('状态从 '+status(d.from)+' 改为 '+status(d.to),'changed status from '+status(d.from)+' to '+status(d.to));
      if (d.handoff_to_id) {
        row.to=actor(d.handoff_to_type,d.handoff_to_id,d.handoff_to_name);
        row.note=typeof d.handoff_note==='string'?d.handoff_note:'';
        row.outcome=d.handoff_to_type==='member'?t('（成员，不启动运行）',' (member, no run)'):
          String(d.handoff_run)==='true'?t('并开始运行','and started a run'):'';
      }
    } else if (e.action==='assignee_changed') {
      row.text=d.to_id?t('分配给','assigned to')+' '+actor(d.to_type,d.to_id,d.to_name).name:
        t('取消了指派','removed the assignee');
    } else {
      row.text=({
        created:t('创建了任务','created the issue'),
        priority_changed:t('修改了优先级','changed priority')+' · '+[d.from,d.to].join(' → '),
        title_changed:t('修改了标题','edited the title'),description_updated:t('更新了描述','updated the description'),
        task_cancelled:t('取消了运行','cancelled a run'),task_rerun:t('重新运行了任务','restarted the task'),
        label_added:t('添加标签','added label')+' '+(d.label_name || ''),label_removed:t('移除标签','removed label')+' '+(d.label_name || ''),
        project_changed:t('更改了项目','changed the project'),due_date_changed:t('修改了截止日期','changed the due date')
      })[e.action] || String(e.action || t('更新了任务','updated the issue')).replaceAll('_',' ');
    }
    rows.push(row);
  }
  return rows.sort((a,b)=>Date.parse(a.time)-Date.parse(b.time));
}

export function activityLine(row,{node,t,timestamp,fold}) {
  const line=node('div','activity-line');
  const body=node('div','activity-body');
  body.append(node('strong','',row.who.name),node('span','',' '+row.text));
  if (row.to) {
    const handoff=node('div','activity-handoff');
    handoff.append(node('span','',t('↳ 已交给','↳ Handed to')),agentAvatar(row.to.name,row.to.image),
      node('strong','',row.to.name),node('span','',row.outcome));
    body.append(handoff);
    if (row.note) {
      const note=fold('handoff:'+row.id,t('查看交接说明','Handoff notes'));
      note.append(node('div','board-body',row.note));body.append(note);
    }
  }
  line.append(agentAvatar(row.who.name,row.who.image),body,node('time','',timestamp(row.time)));
  return line;
}
