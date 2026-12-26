(()=>{
 const query=new URLSearchParams(location.search);
 const mode=query.get('favs')==='1'?'favs':query.get('recent')==='1'?'recent':'';
 const key='prostoria.favs';
 let scope='';
 const memoryKey='prostoria.journey.v2';
 function historyData(){
  try{
   const value=JSON.parse(sessionStorage.getItem(memoryKey));
   if(scope&&value?.scope===scope&&Array.isArray(value.recent))return value
  }catch{}
  return {scope,recent:[],query:''}
 }
 function writeHistory(change){
  if(scope)try{sessionStorage.setItem(memoryKey,JSON.stringify({...historyData(),...change}))}catch{}
 }
 function clearHistory(){
  try{sessionStorage.removeItem(memoryKey);localStorage.removeItem('prostoria.recent')}catch{}
 }
 function read(k){
  try{const a=JSON.parse(localStorage.getItem(k)||'[]');return Array.isArray(a)?a.map(String):[]}catch{return []}
 }
 const clean=a=>[...new Set(a.map(x=>x==='l2294462'?'1':x).filter(x=>/^[1-9]\d{0,8}$/.test(x)))];
 const external=x=>x.startsWith('l');
 const local=()=>clean([...read(key),...['stayra.favs','stayra_favs'].flatMap(k=>read(k).filter(external))]);
 let ids=local(),account=false;
 function store(k,a){localStorage.setItem(k,JSON.stringify(a))}
 function recent(x){
  ready.then(()=>writeHistory({recent:clean([String(x),...historyData().recent]).slice(0,20)}))
 }
 async function request(fields){
  const res=await fetch('https://api.stayra.ru/',{method:'POST',credentials:'include',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'favorites',...fields}),signal:AbortSignal.timeout(8000)});
  const data=await res.json();
  if(!res.ok||!Array.isArray(data.ids))throw Error(data.error||'Избранное недоступно');
  return data
 }
 async function sync(){
  const guest=local(),add=guest.filter(x=>!external(x)).join(',');
  const data=await request({add});
  account=data.account;
  scope=account?(data.historyScope||''):'guest';
  if(account&&add)store(key,guest.filter(external));
  ids=account?[...guest.filter(external),...data.ids.map(String)]:guest;
  refresh();
 }
 function refresh(){
  window.StayraUI?.updateFavBadge();
  for(const b of document.querySelectorAll('[data-save-id]')){
   const on=ids.includes(b.dataset.saveId);
   b.setAttribute('aria-pressed',String(on));b.textContent=on?'♥ В избранном':'♡ Сохранить';
  }
  const note=document.getElementById('saved-note');
  if(note)note.hidden=!mode;
  if(note)note.textContent=mode==='recent'?'Последние просмотры в этом браузере':account?'Избранное в аккаунте · часть объектов только в этом браузере':'Избранное в этом браузере · после входа объекты с прямой бронью добавятся в аккаунт';
 }
 const ready=sync().then(()=>true,()=>false);
 function button(id){
  const x=String(id),b=document.createElement('button');
  b.type='button';b.dataset.saveId=x;b.className='save-home';
  b.title=external(x)?'Сохранение только в этом браузере':'Добавить в избранное или удалить';
  b.onclick=async()=>{
   b.disabled=true;b.setAttribute('aria-busy','true');
   try{
    if(!await ready&&!external(x))await sync();
    const on=ids.includes(x);
    if(account&&!external(x)){
     const data=await request({[on?'remove':'add']:x});
     if(!data.account)throw Error('Сессия истекла. Обновите страницу.');
     ids=[...ids.filter(external),...data.ids.map(String)]
    }else{
     const updated=on?local().filter(v=>v!==x):clean([x,...local()]);
     if(updated.filter(v=>!external(v)).length>200)throw Error('Сохранено уже 200 объектов');
     store(key,updated);
     for(const k of ['stayra.favs','stayra_favs'])if(read(k).includes(x))store(k,read(k).filter(v=>v!==x));
     ids=account?[...ids.filter(v=>!external(v)),...updated.filter(external)]:updated
    }
    refresh();if(mode==='favs'&&on)location.reload();
   }catch(err){b.textContent=err.message.includes('200')?err.message:'Не сохранено · повторить'}
   finally{b.disabled=false;b.removeAttribute('aria-busy')}
  };
  queueMicrotask(refresh);return b
 }
 const list=()=>mode==='recent'?clean(historyData().recent):ids;
 window.Saved={clearHistory,hasRecent:()=>historyData().recent.length>0,last:()=>historyData().query,remember:query=>writeHistory({query}),account:()=>account,favorites:()=>ids.slice(),mode,button,ready,sync,recent,list,refresh};
 addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
})();
