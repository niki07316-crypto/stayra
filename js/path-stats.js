// Tab-local diagnostics. No network, form values, URLs or contact details.
(()=>{
 const key='prostoria.steps.1';
 function update(fn){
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
  search(){update(d=>{d.search=1;d.nonempty=(d.nonempty||0)+1})},
  open(){update(d=>{if(d.search)d.card=1})},
  sent(id){update(d=>{if(d.card)mark(d.guest,id,'request')})},
  workspace(w){update(d=>{
   for(const h of w.mine||[]){
    if(h.status==='draft')mark(d.host,h.id,'draft');
    if(d.host[h.id]?.draft&&['pending','live'].includes(h.status))mark(d.host,h.id,'submitted');
    if(d.host[h.id]?.submitted&&h.status==='live')mark(d.host,h.id,'published')
   }
   for(const r of w.stays||[]){
    if(+r.owner===0&&d.guest[r.id]?.request&&r.state==='approved'&&(!r.license||r.license.phase==='paid'))mark(d.guest,r.id,'confirmed');
    if(+r.owner===1&&d.host[r.home]?.published&&['approved','declined'].includes(r.state))mark(d.host,r.home,'response')
   }
  })},
  totals(){
   const out={search:0,card:0,request:0,confirmed:0,draft:0,submitted:0,published:0,response:0};
   update(d=>{
    out.guides=d.guide||0;out.nonempty=d.nonempty||0;out.search=+!!d.search;out.card=+!!d.card;
    for(const group of [d.guest,d.host])for(const row of Object.values(group))for(const k of Object.keys(row))if(Object.hasOwn(out,k))out[k]++
   });return out
  }
 }
})();
