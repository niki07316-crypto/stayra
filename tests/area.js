const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const guide={},nodes={};
const root={querySelector:s=>nodes[s]??=( {innerHTML:'',textContent:'',replaceChildren(){this.innerHTML='';this.textContent=''}} ),querySelectorAll:()=>[]};
let response={total:100,available:14};
vm.runInNewContext(fs.readFileSync(require.resolve('../js/area.js'),'utf8'),{
 window:guide,URLSearchParams,AbortController,Stayra:{esc:String,TODAY:'2026-12-01'},location:{protocol:'https:'},navigator:{onLine:true},fetch:async()=>({ok:true,json:async()=>response})
});
(async()=>{
 const update=guide.areaGuide({city:'Казань',id:'l16',area:'Центр'},root);
 const wait=()=>new Promise(resolve=>setImmediate(resolve));
 update({from:'2027-05-01',to:'2027-05-04'});await wait();
 assert.match(nodes['.area-event'].innerHTML,/Казанский марафон/);
 assert.match(nodes['.area-stock'].textContent,/14 из 100/);
 response={total:3,available:0};
 update({from:'2027-04-30',to:'2027-05-01'});await wait();
 assert.equal(nodes['.area-stock'].textContent,'');assert.equal(nodes['.area-event'].innerHTML,'');
 response=null;update({from:'2027-05-02',to:'2027-05-03'});await wait();
 assert.equal(nodes['.area-stock'].textContent,'');
 update({from:'',to:''});assert.equal(nodes['.area-event'].innerHTML,'');
 console.log('PASS event overlap, minimum sample, unavailable data, reset')
})();
