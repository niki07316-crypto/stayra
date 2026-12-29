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
 let temporary=null;
 const local=()=>temporary??clean([...read(key),...['stayra.favs','stayra_favs'].flatMap(k=>read(k).filter(external))]);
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
  const guest=local();
  const data=await request({});
  window.savedProfileMode=data.profileMode;account=data.account;folderBar(data);
  scope=account?(data.historyScope||''):'guest';
  ids=account?clean(data.ids.map(String)):guest;
  refresh();
  if(mode==='favs'&&account&&guest.length){
   const offer=()=>{
    const note=document.getElementById('saved-note');
    if(!note||document.getElementById('import-favorites'))return;
    const btn=document.createElement('button');btn.id='import-favorites';btn.type='button';
    btn.textContent='Добавить избранное из этого браузера в аккаунт';
    btn.onclick=async()=>{
     if(!confirm('Перенести гостевые отметки в текущий аккаунт? На общем устройстве они могут принадлежать другому человеку. Повторы не добавятся.'))return;
     btn.disabled=true;
     try{
      const current=await request({});
      if(!current.account||!scope||current.historyScope!==scope)throw Error();
      const result=await request({add:guest.join(',')});
      if(!result.account||result.historyScope!==scope)throw Error();
      const moved=new Set(result.ids.map(String));
      store(key,local().filter(id=>!moved.has(id)));
      for(const k of ['stayra.favs','stayra_favs'])if(moved.has('1')&&read(k).includes('l2294462'))store(k,read(k).filter(id=>id!=='l2294462'));
      if(guest.every(id=>!moved.has(id)))throw Error();
      location.reload()
     }catch{btn.disabled=false;btn.textContent='Проверьте доступность жилья и аккаунт · повторить перенос'}
    };
    note.after(btn)
   };
   if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',offer,{once:true});else offer()
  }
 }
 function refresh(){
  window.StayraUI?.updateFavBadge();
  for(const b of document.querySelectorAll('[data-save-id]')){
   const on=ids.includes(b.dataset.saveId);
   b.setAttribute('aria-pressed',String(on));b.textContent=on?(temporary&&!account?'♥ Только до обновления страницы':'♥ В избранном'):'♡ Сохранить';
  }
  const note=document.getElementById('saved-note');
  if(note)note.hidden=!mode;
  if(note)note.textContent=mode==='recent'?'Последние просмотры в этом браузере':account?'Избранное в аккаунте':'Избранное в этом браузере · после входа можно перенести в аккаунт';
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
    if(on&&!confirm('Убрать жильё из избранного?'+(account?' Оно исчезнет и из папок.':'')))return;
    if(account&&!external(x)){
     const data=await request({[on?'remove':'add']:x});
     if(!data.account)throw Error('Сессия истекла. Обновите страницу.');
     ids=[...ids.filter(external),...data.ids.map(String)]
    }else{
     const updated=on?local().filter(v=>v!==x):clean([x,...local()]);
     if(updated.filter(v=>!external(v)).length>200)throw Error('Сохранено уже 200 объектов');
     try{store(key,updated);temporary=null}catch{temporary=updated}
     for(const k of ['stayra.favs','stayra_favs'])if(read(k).includes(x))store(k,read(k).filter(v=>v!==x));
     ids=account?[...ids.filter(v=>!external(v)),...updated.filter(external)]:updated
    }
    refresh();if(mode==='favs'&&on&&!temporary)location.reload();
   }catch(err){b.textContent=err.message.includes('200')?err.message:'Не сохранено · повторить'}
   finally{b.disabled=false;b.removeAttribute('aria-busy')}
  };
  queueMicrotask(refresh);return b
 }
 let folders=[],selected;
 const contains=(f,id)=>String(f.members||'').split(',').includes(String(id));
 const list=()=>mode==='recent'?clean(historyData().recent):mode==='favs'&&selected?ids.filter(id=>contains(selected,id)):ids;
 async function change(control,action,fields){
  control.disabled=true;
  try{
   const data=await request({folderAction:action,...fields});
   if(!data.account||!data.folders)throw Error('Обновите страницу и войдите в аккаунт');
   if(action==='create')openFolder(data.folders.find(f=>f.title===fields.title)?.id);
   else if(action==='delete')openFolder();
   else location.reload()
  }catch(err){alert(err.message);control.disabled=false;control.value=''}
 }
 function openFolder(id){
  const u=new URL(location.href);
  if(id)u.searchParams.set('folder',id);else u.searchParams.delete('folder');
  location.assign(u.href)
 }
 function folderMenu(card,id){
  if(mode!=='favs'||!folders.length)return;
  const menu=document.createElement('select');
  menu.className='folder-select';menu.setAttribute('aria-label','Папки избранного');
  menu.add(new Option('Управлять папками',''));
  for(const f of folders)menu.add(new Option((contains(f,id)?'Убрать из «':'Добавить в «')+f.title+'»',f.id));
  menu.onchange=()=>{
   const f=folders.find(f=>String(f.id)===menu.value);
   if(f)change(menu,contains(f,id)?'exclude':'include',{folder:menu.value,home:String(id)})
  };
  card.append(menu)
 }
 function folderBar(data){
  const note=document.getElementById('saved-note');
  if(mode!=='favs'||!data.account||!data.folders)return;
  folders=data.folders;selected=folders.find(f=>String(f.id)===query.get('folder'));
  if(!note){document.addEventListener('DOMContentLoaded',()=>folderBar(data),{once:true});return}
  document.getElementById('folder-bar')?.remove();
  const bar=document.createElement('div');bar.id='folder-bar';
  bar.innerHTML='<select aria-label="Показать папку"><option value="">Всё избранное</option></select><button type="button">＋ Новая папка</button>';
  const [menu,add]=bar.children;
  for(const f of folders)menu.add(new Option(f.title,f.id,false,f===selected));
  menu.onchange=()=>openFolder(menu.value);
  add.onclick=()=>{
   const title=prompt('Название папки · до 40 символов')?.trim();
   if(title)change(add,'create',{title})
  };
  if(selected){
   const del=document.createElement('button');del.type='button';del.textContent='Удалить папку';
   del.onclick=()=>{if(confirm('Удалить папку? Жильё останется в избранном.'))change(del,'delete',{folder:String(selected.id)})};
   bar.append(del)
  }
  note.parentElement.after(bar)
 }

 function historyButton(card,id){
  if(mode!=='recent')return;
  const btn=document.createElement('button');btn.type='button';btn.className='forget-view';
  btn.textContent='Убрать из истории';
  btn.onclick=()=>{
   const recent=historyData().recent.filter(x=>String(x)!==String(id));
   writeHistory({recent});
   if(historyData().recent.some(x=>String(x)===String(id))){btn.textContent='Не удалось удалить просмотр';return}
   location.reload()
  };
  card.append(btn)
 }
 window.Saved={historyButton,folderMenu,clearHistory,hasRecent:()=>historyData().recent.length>0,last:()=>historyData().query,remember:query=>writeHistory({query}),account:()=>account,favorites:()=>ids.slice(),mode,button,ready,sync,recent,list,refresh};
 addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
})();
