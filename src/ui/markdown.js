import {Lexer} from 'marked';

const options={gfm:true,breaks:true};
const tags=new Map([
  ['paragraph','p'],['blockquote','blockquote'],['list_item','li'],
  ['strong','strong'],['em','em'],['del','del'],['codespan','code'],['hr','hr'],['br','br']
]);

function linkUrl(href) {
  try {
    const url=new URL(href);
    if (['https:','http:'].includes(url.protocol) && !url.username && !url.password) return url.href;
  } catch { /* 相对路径不能使用当前浏览站点作为基准 */ }
  return '';
}

function tableRows(token) {
  return [token.header,...token.rows];
}

// 只使用词法分析结果构建允许的 DOM。回复里的 HTML、样式和属性一律不执行。
export function renderMarkdown(content,doc=document) {
  const source=String(content ?? '');
  const element=tag=>doc.createElement(tag);
  const root=element('div');
  root.className='board-body board-markdown';

  function append(parent,tokens) {
    for (const token of tokens) {
      if (token.type==='space') continue;
      if (token.type==='checkbox') {
        parent.append(token.checked?'☑ ':'☐ ');
        continue;
      }
      if (token.type==='table') {
        const wrap=element('div'),table=element('table');
        wrap.className='markdown-table';
        for (const [i,cells] of tableRows(token).entries()) {
          const row=element('tr');
          for (const cell of cells) {
            const td=element(i?'td':'th');
            if (cell.align) td.style.textAlign=cell.align;
            append(td,cell.tokens);
            row.append(td);
          }
          table.append(row);
        }
        wrap.append(table);parent.append(wrap);
        continue;
      }
      if (token.type==='code') {
        const pre=element('pre'),code=element('code');
        code.textContent=token.text;
        pre.append(code);parent.append(pre);
        continue;
      }
      let tag=tags.get(token.type);
      if (token.type==='heading') tag='h'+token.depth;
      if (token.type==='list') tag=token.ordered?'ol':'ul';
      const image=token.type==='image';
      const href=(image || token.type==='link') && linkUrl(token.href);
      if (href) tag='a';
      const el=tag?element(tag):parent;
      if (href) {
        el.href=href;el.target='_blank';el.rel='noopener noreferrer';
        el.title=href;
      }
      if (image) el.append('↗ '+(token.text || href || 'Image'));
      else if (token.type==='list') {
        if (token.ordered) el.start=token.start;
        append(el,token.items);
      } else if (token.tokens) append(el,token.tokens);
      else if (token.text) el.append(token.text);
      if (token.type==='list_item' && token.task) el.className='markdown-task';
      if (tag) parent.append(el);
    }
  }

  try { append(root,Lexer.lex(source,options)); }
  catch {
    root.className='board-body';
    root.textContent=source;
  }
  return root;
}

export function markdownSummary(content) {
  const source=String(content ?? '').slice(0,1000);
  function plain(tokens) {
    return tokens.map(token=>{
      if (token.type==='space' || token.type==='br') return ' ';
      if (token.type==='list') return token.items.map(item=>plain(item.tokens)).join(' ')+' ';
      if (token.type==='table') return tableRows(token).flatMap(row=>row.map(cell=>plain(cell.tokens))).join(' ')+' ';
      const text=token.tokens?plain(token.tokens):token.text || '';
      return ['heading','paragraph','blockquote','code'].includes(token.type)?text+' ':text;
    }).join('');
  }
  try { return plain(Lexer.lex(source,options)).replace(/\s+/g,' ').trim(); }
  catch { return source; }
}
