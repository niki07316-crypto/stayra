// Tab-local diagnostics. No network, form values, URLs or contact details.
(()=>{
 const key='prostoria.steps.2';
 const enabled=location.origin==='https://stayra.ru'&&!navigator.webdriver;
 function update(fn){
  try{if(!enabled||localStorage.getItem('prostoria.metrics')!=='yes'){sessionStorage.removeItem(key);return}}catch{return}
  try{
   const data=JSON.parse(sessionStorage.getItem(key)||'{"guest":{},"host":{}}');
   fn(data);
   sessionStorage.setItem(key,JSON.stringify(data))
  }catch{}
 }
 const valid=x=>/^[1-9]\d{0,8}$/.test(String(x));
 function mark(group,id,step){
  if(!valid(id))return;
  const row=group[id]??={};
  row[step]=1;
 }
 window.pathStats={
  guide(){update(d=>{d.guide=(d.guide||0)+1})},
  search(found){
   update(d=>{
    d.search=1;d.searches=(d.searches||0)+1;
    delete d.target;delete d.opened;
    if(found)d.nonempty=(d.nonempty||0)+1
   })
  },
  choose(home){update(d=>{if(d.search&&valid(home))d.target=String(home)})},
  open(home){update(d=>{
   delete d.opened;
   if(valid(home)&&d.target===String(home)){d.opened=d.target;d.card=1}
   delete d.target
  })},
  sent(id,home){update(d=>{if(valid(home)&&d.opened===String(home))mark(d.guest,id,'request')})},
  workspace(w){update(d=>{
   for(const h of w.mine||[]){
    if(h.status==='draft')mark(d.host,h.id,'draft');
    if(d.host[h.id]?.draft&&['pending','live'].includes(h.status))mark(d.host,h.id,'submitted');
    if(d.host[h.id]?.submitted&&h.status==='live')mark(d.host,h.id,'published')
   }
   for(const r of w.stays||[]){
    if(+r.owner===0&&d.guest[r.id]?.request){
     const row=d.guest[r.id];
     const approved=r.state==='approved'&&(!r.license||r.license.phase==='paid');
     if(approved)row.confirmed=1;
     if(approved&&r.group==='past'&&!r.stayCheck&&Object.hasOwn(r,'reviewed'))row.completed=1;
     else delete row.completed
    }
    if(+r.owner===1&&d.host[r.home]?.published&&['approved','declined'].includes(r.state))mark(d.host,r.home,'response')
   }
  })},
  totals(){
   const out={search:0,card:0,request:0,confirmed:0,completed:0,searches:0,nonempty:0,guides:0,draft:0,submitted:0,published:0,response:0};
   update(d=>{
    out.searches=d.searches||0;out.guides=d.guide||0;out.nonempty=d.nonempty||0;out.search=+!!d.search;out.card=+!!d.card;
    for(const group of [d.guest,d.host])for(const row of Object.values(group))for(const k of Object.keys(row))if(Object.hasOwn(out,k))out[k]++
   });return out
  }
 }
})();
