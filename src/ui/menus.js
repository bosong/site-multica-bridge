import {normalizeLanguage} from './i18n.js';

export function createLocalizedMenus({register,unregister,open,initialLanguage='en'}) {
  let ids=[],current='';
  const setLanguage=next=>{
    const language=normalizeLanguage(next);
    if(language===current || ids.length && typeof unregister!=='function') return;
    for(const id of ids) unregister(id);
    ids=[];current=language;
    if(typeof register!=='function') return;
    ids.push(register(language==='zh'?'打开 Issues处理工作台':'Open Issues workspace',()=>open()));
    ids.push(register(language==='zh'?'设置入口显示范围':'Set launcher visibility',()=>open('settings')));
  };
  setLanguage(initialLanguage);
  return {setLanguage};
}
