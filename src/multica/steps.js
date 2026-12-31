import {plainMessage} from './feedback.js';

const sensitive=/password|passwd|secret|authorization|cookie|token|api[_-]?key|private[_-]?key/i;
function display(value) {
  if (value==null) return '';
  let raw;
  try {
    raw=typeof value==='string'?value:JSON.stringify(value,(k,v)=>sensitive.test(k)?'[已隐藏]':v,2);
  } catch { return ''; }
  if (!raw || /<\/?(?:think(?:ing)?|reasoning|analysis|system|developer|tool_call)\b/i.test(raw)) return '';
  return raw.replace(/-----BEGIN [^-]*PRIVATE KEY-----[\s\S]*?(?:-----END [^-]*PRIVATE KEY-----|$)/g,'[已隐藏]')
    .replace(/(?:authorization|(?:set-)?cookie)\s*:[^\r\n]*/gi,'[已隐藏]')
    .replace(/\b(?:bearer|basic)\s+\S+|(?:token|password|passwd|api[_-]?key|secret)["']?\s*(?:[:=]\s*|\s+)(?:"[^"]*"|'[^']*'|\S+)|\b(?:sk-|gh[pousr]_|github_pat_)[\w-]{12,}/gi,'[已隐藏]')
    .replace(/(https?:\/\/)[^/\s@]+@/gi,'$1[已隐藏]@')
    .replace(/[A-Za-z0-9+/]{512,}={0,2}/g,'[长数据已隐藏]');
}

function pairing(row) {
  if (typeof row.call_id==='string' && row.call_id) return 'id:'+row.call_id;
  return typeof row.tool==='string' && /^[\w.-]{1,128}$/.test(row.tool)?'tool:'+row.tool:'';
}

// 只合并同轮、可见的工具消息。旧服务无 call_id 时按同名工具的调用顺序匹配。
export function mergeSteps(previous,rows) {
  const steps=[...(previous?.steps || [])];
  let since=previous?.since ?? -1;
  const open=new Map();
  function queue(step,index) {
    if (!step.pair || step.finished) return;
    if (!open.has(step.pair)) open.set(step.pair,[]);
    open.get(step.pair).push(index);
  }
  steps.forEach(queue);
  for (const row of [...rows].sort((a,b)=>a.seq-b.seq)) {
    if (row.seq<=since) continue;
    since=row.seq;
    if (row.hidden || row.redacted || row.restricted || (row.visibility && row.visibility!=='public') ||
      (row.role && row.role!=='assistant' && !(row.type==='tool_result' && row.role==='tool'))) continue;
    if (row.type==='tool_result') {
      const index=open.get(pairing(row))?.shift();
      if (index==null) continue;
      const output=row.tool_details_restricted || steps[index].restricted?'':display(row.output ?? row.content);
      steps[index]={...steps[index],finished:true,output:output.slice(0,16000),
        truncated:!!row.output_truncated || output.length>16000};
      continue;
    }
    const text=plainMessage(row);
    if (!text) continue;
    const step={seq:since,time:row.created_at,tool:row.type==='tool_use',text};
    if (step.tool) {
      step.pair=pairing(row);
      if (row.tool_details_restricted) {
        step.restricted=true;
        queue(step,steps.length);
        steps.push(step);
        continue;
      }
      const args=row.input;
      const command=args && typeof args==='object' && Object.keys(args).length===1 && (args.command || args.cmd);
      const input=display(typeof command==='string'?command:args);
      step.input=input.slice(0,8000);
      step.inputTruncated=input.length>8000;
      if (row.output!=null) {
        const output=display(row.output);
        step.output=output.slice(0,16000);
        step.truncated=!!row.output_truncated || output.length>16000;
      }
      queue(step,steps.length);
    } else {
      const detail=display(row.content);
      step.text=plainMessage({...row,content:detail});
      step.detail=detail.slice(0,16000);
      step.truncated=detail.length>16000;
    }
    steps.push(step);
  }
  return {steps,since};
}
