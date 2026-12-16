(function(){
  var S=Stayra, D=StayraData, B=StayraBookings, esc=S.esc, $=function(i){return document.getElementById(i);};
  var KEY='stayra.chats';
  var SEED=[
    {id:'Анна Соколова|l1',host:'Анна Соколова',listing:'l1',msgs:[{f:'me',t:'Добрый день! Можно ли оставить чемодан после выезда?',at:'вчера, 18:02'},{f:'host',t:'Здравствуйте! Да, можно до 18:00. Ключ оставите в ячейке.',at:'вчера, 18:10'}],paidSeed:true},
    {id:'Игорь Беляев|l16',host:'Игорь Беляев',listing:'l16',msgs:[{f:'host',t:'Здравствуйте! Квартира свободна на ваши даты. Напишите, если нужны детали.',at:'13 дек, 12:30'}]},
    {id:'Мария Орлова|l11',host:'Мария Орлова',listing:'l11',msgs:[]}
  ];
  var data=S.store.get(KEY,null);
  if(!data){ data={convs:SEED.map(function(c){return {id:c.id,host:c.host,listing:c.listing,msgs:c.msgs};})}; S.store.set(KEY,data); }
  var q=new URLSearchParams(location.search), cur=null;
  if(q.get('host')&&q.get('listing')){
    var cid=q.get('host')+'|'+q.get('listing');
    if(!data.convs.some(function(c){return c.id===cid;})&&D.byId(q.get('listing'))){ data.convs.unshift({id:cid,host:q.get('host'),listing:q.get('listing'),msgs:[]}); S.store.set(KEY,data); }
    cur=cid;
  }
  if(!cur) cur=data.convs[0].id;
  function paid(c){
    if(SEED.some(function(s){return s.id===c.id&&s.paidSeed;})) return true;
    return B.all().some(function(b){return b.listing===c.listing&&['prepaid','checkedin','completed'].indexOf(b.status)>-1;});
  }
  /* антиобход: до предоплаты нельзя передавать телефон, почту, ссылки, мессенджеры */
  var RULES=[[/\d[\d\s().\-]{7,}\d/,'номер телефона'],[/[^\s@]+@[^\s@]+/,'почту или ник'],[/https?:|www\.|\.(ru|com|рф|net)\b/i,'ссылку'],[/telegram|телеграм|whatsapp|вотсап|ватсап|вайбер|viber|\btg\b/i,'мессенджер']];
  function violation(t){ for(var i=0;i<RULES.length;i++) if(RULES[i][0].test(t)) return RULES[i][1]; return null; }
  function now(){ var d=new Date(); return 'сегодня, '+String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0'); }
  function save(){ S.store.set(KEY,data); }
  function renderList(){
    $('chat-list').innerHTML=data.convs.map(function(c){
      var l=D.byId(c.listing), last=c.msgs[c.msgs.length-1];
      return '<button type="button" class="conv'+(c.id===cur?' is-active':'')+'" data-conv="'+esc(c.id)+'"><span class="avatar">'+esc(c.host.split(' ').map(function(w){return w[0];}).join(''))+'</span><span class="t"><b>'+esc(c.host)+'</b><span>'+esc(l?l.title:'')+'</span><span>'+(last?esc(last.t):'Начните разговор')+'</span></span></button>';
    }).join('');
  }
  var warn='';
  function renderMain(){
    var c=data.convs.filter(function(x){return x.id===cur;})[0], l=D.byId(c.listing), p=paid(c), hh=S.findHost(c.host);
    $('chat-main').innerHTML='<div class="chat-head"><div><b>'+esc(c.host)+'</b><div class="muted" style="font-size:14px"><a href="listing.html?id='+c.listing+'">'+esc(l?l.title:'')+'</a></div></div>'+
      (p?'<span class="chip chip-ok">Контакты открыты: '+esc(hh?hh.phone:'')+'</span>':'<span class="chip chip-warn">Контакты откроются после предоплаты</span>')+'</div>'+
      '<div class="chat-msgs" id="msgs" aria-live="polite">'+(c.msgs.length?c.msgs.map(function(m){return '<div class="bub '+m.f+'">'+esc(m.t)+'<small>'+esc(m.at)+'</small></div>';}).join(''):'<div class="empty" style="margin:auto"><div class="ico">💬</div><h3>Начните разговор</h3><p>Спросите о заселении, парковке или сроках.</p></div>')+'</div>'+
      (warn?'<div class="chat-warn bad" role="alert" id="chat-warn">'+esc(warn)+'</div>':(p?'':'<div class="chat-warn">До предоплаты нельзя передавать телефон, почту, ссылки и мессенджеры. Это защищает и гостя, и хозяина.</div>'))+
      '<form class="chat-form" id="chat-form"><input class="input pill" id="chat-in" placeholder="Напишите сообщение" aria-label="Сообщение" autocomplete="off"><button class="btn" type="submit">Отправить</button></form>';
    var m=$('msgs'); m.scrollTop=m.scrollHeight;
    $('chat-form').addEventListener('submit',function(e){
      e.preventDefault(); var t=$('chat-in').value.trim(); if(!t) return;
      if(!paid(c)){ var v=violation(t); if(v){ warn='Сообщение не отправлено: до предоплаты нельзя передавать '+v+'. Контакты хозяина откроются после предоплаты.'; renderMain(); $('chat-in').value=t; return; } }
      warn=''; c.msgs.push({f:'me',t:t,at:now()}); save(); renderList(); renderMain();
      setTimeout(function(){ c.msgs.push({f:'host',t:'Спасибо за сообщение. Отвечу в ближайшее время.',at:now()}); save(); if(cur===c.id){ renderList(); renderMain(); } },700);
    });
  }
  document.addEventListener('click',function(e){ var b=e.target.closest('[data-conv]'); if(b){ cur=b.dataset.conv; warn=''; renderList(); renderMain(); } });
  renderList(); renderMain();
})();
