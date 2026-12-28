(()=>{
// Recover once when a cached document references a newer script.
if(!window.Prostoria){
 if(!window.routeRecovery){
  window.routeRecovery=true;
  const url=new URL(location.href);
  if(!url.searchParams.has('_ui')){
   url.searchParams.set('_ui','11');location.replace(url.href)
  }else{
   const hint=document.createElement('a');hint.href=url.href;
   hint.textContent='Не удалось загрузить страницу. Проверить подключение и повторить';
   (document.body||document.documentElement).prepend(hint)
  }
 }
 return
}

 const page=location.pathname.slice(1).replace(/\.html$/,'');
 const old=Prostoria.read(), query=new URLSearchParams();
 const number=v=>/^[1-9]\d{0,8}$/.test(v||'')?v:'';
 const city=(old.get('city')||'').trim();
 if(city&&city.length<=120)query.set('city',city);
 for(const k of ['start','finish','people'])if(old.has(k))query.set(k,old.get(k));
 const anchor=location.hash.slice(1);
 const listing=['booking','listing'].includes(page);
 let target='/hub',section='';
 if(listing){
  const id=number(old.get('home')||old.get('id')||old.get('object'));
  if(id){query.set('home',id==='2294462'&&!old.has('home')?'1':id);section='catalog'}
  else{target='/search';section=['heading','cards','search-form'].includes(anchor)?anchor:''}
 }else if(page==='cabinet'){
  const id=number(old.get('request'));
  section=id?'incoming/'+id:/^(today|manage|incoming(?:\/[1-9]\d{0,8})?)$/.test(anchor)?anchor:'manage';
 }else{
  const id=number(old.get('stay')||old.get('b'));
  section=id?'stays/'+id:/^stays\/[1-9]\d{0,8}$/.test(anchor)?anchor:'stays';
 }
 const url=target+(query.toString()?'?'+query:'')+(section?'#'+section:'');
 document.querySelector('a').href=url;
 location.replace(url)
})();
