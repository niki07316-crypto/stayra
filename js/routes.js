'use strict';
window.Prostoria=(()=>{
 const paths=Object.freeze({search:'/',saved:'/search?favs=1&people=1',cities:'/cities',profile:'/account',terms:'/terms',rates:'/terms#rates',details:'/details',
  ...Object.fromEntries(['today','incoming','manage','messages','stays','help','notices','review','finance'].map(k=>[k,'/hub#'+k]))});
 const validDate=v=>/^\d{4}-\d\d-\d\d$/.test(v)&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v;
 function read(source=location.search){
  const q=new URLSearchParams(source);
  for(const [k,alias] of [['start','from'],['finish','to'],['people','guests']]){
   const value=q.get(k)||q.get(alias);
   q.delete(alias);
   if(k==='people'?/^[1-9]\d?$/.test(value)&&+value<=50:validDate(value))q.set(k,value);
   else q.delete(k)
  }
  return q
 }
 function pick(q,keys){
  const out=new URLSearchParams();
  for(const key of keys)if(q.has(key))out.set(key,q.get(key));
  return out
 }
 function share(home,q){
  const out=new URLSearchParams({home:String(home)}),trip=read(q);
  if(trip.has('start')&&trip.get('finish')>trip.get('start'))for(const k of ['start','finish'])out.set(k,trip.get(k));
  if(trip.has('people'))out.set('people',trip.get('people'));
  return out
 }
 function fee(minor,bps){
  if(!Number.isSafeInteger(minor)||minor<0||!Number.isInteger(bps)||bps<0||bps>10000)throw RangeError('Стоимость');
  return Number((BigInt(minor)*BigInt(bps)+5000n)/10000n)
 }
 function reset(){
  for(const key of ['areas','journey.v2','steps.1','steps.2','searchExits.v1','tripPreview','awaiting'])try{sessionStorage.removeItem('prostoria.'+key)}catch{}
 }
 addEventListener('storage',ev=>{
  if(ev.key!=='prostoria.sessionChange')return;
  reset();
  if(document.querySelector('#search-form'))location.reload()
 });
 return Object.freeze({paths,read,pick,share,fee,reset})
})();

addEventListener('DOMContentLoaded',()=>{
 const url=new URL(location.href);
 if(!window.routeRecovery&&url.searchParams.get('_ui')==='11'){
  url.searchParams.delete('_ui');history.replaceState(history.state,'',url)
 }
});
