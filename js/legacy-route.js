(()=>{
 const page=location.pathname.slice(1).replace(/\.html$/,'');
 const old=new URLSearchParams(location.search), query=new URLSearchParams();
 const number=v=>/^[1-9]\d{0,8}$/.test(v||'')?v:'';
 const date=v=>/^\d{4}-\d\d-\d\d$/.test(v||'')&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v;
 const city=(old.get('city')||'').trim();
 if(city&&city.length<=120)query.set('city',city);
 for(const [name,alias] of [['start','from'],['finish','to']]){
  const value=old.get(name)||old.get(alias);
  if(date(value))query.set(name,value)
 }
 const guests=number(old.get('people')||old.get('guests'));
 if(guests&&+guests<=50)query.set('people',guests);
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
