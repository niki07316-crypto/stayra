(function(){
  var S=Stayra, D=StayraData, esc=S.esc, $=function(i){return document.getElementById(i);};
  var KEY='stayra.wizard', host=(S.store.get('stayra.host',{name:'Анна Соколова'}).name||'').trim();
  var EMO={flat:'🏢',house:'🏡',room:'🚪',hotel:'🏨',hostel:'🛏️'};
  var st=S.store.get(KEY,null)||{step:1,type:'',city:'',address:'',title:'',desc:'',guests:2,price:'',minNights:1,rooms:[{name:'',count:1,price:'',guests:2}],photos:0,sent:false};
  var errs={};
  function save(){ S.store.set(KEY,st); }
  function multi(){ return st.type==='hotel'||st.type==='hostel'; }
  function validate(step){
    var e={};
    if(step===1&&!st.type) e.type='Выберите тип жилья.';
    if(step===2){ if(!st.city.trim()) e.city='Укажите город.'; if(st.address.trim().length<5) e.address='Укажите адрес: улица и дом.'; if(st.title.trim().length<5) e.title='Название не короче 5 символов.'; if(st.desc.trim().length<30) e.desc='Опишите объект подробнее: минимум 30 символов, сейчас '+st.desc.trim().length+'.'; }
    if(step===3){
      if(multi()){ st.rooms.forEach(function(r,i){ if(!r.name.trim()) e['rn'+i]='Название типа'; if(!(+r.price>0)) e['rp'+i]='Цена'; if(!(+r.count>0)) e['rc'+i]='Количество'; }); }
      else if(!(+st.price>0)) e.price='Укажите цену за ночь.';
    }
    if(step===4&&st.photos<5) e.photos='Добавьте не меньше 5 фото. Сейчас: '+st.photos+'.';
    return e;
  }
  function go(n){ st.step=n; save(); render(); }
  function next(){ errs=validate(st.step); if(Object.keys(errs).length){ render(); return; } go(st.step+1); }
  function tabs(){ document.querySelectorAll('#w-steps .tab').forEach(function(b){ var n=+b.dataset.step; b.classList.toggle('is-active',n===st.step); b.setAttribute('aria-selected',n===st.step); }); }
  function fe(k){ return errs[k]?'<div class="field-error">'+esc(errs[k])+'</div>':''; }
  function field(label,id,val,extra){ return '<div class="field"><label for="'+id+'">'+label+'</label><input class="input" id="'+id+'" value="'+esc(val)+'" '+(extra||'')+'>'+fe(id.replace('w-',''))+'</div>'; }
  function side(){
    var info=S.tariffOf(host), n=(info.known?info.objects:0)+1, t=S.tariffByCount(n,info.verified);
    $('w-side').innerHTML='<h3>Тариф после публикации</h3><div class="muted" style="font-size:14px">Хозяин: '+esc(host||'не указан')+'</div>'+
      '<div class="bk-lines"><div class="ln"><span>Сейчас объектов</span><b>'+(info.known?info.objects:0)+'</b></div><div class="ln"><span>Будет объектов</span><b>'+n+'</b></div><div class="ln big"><span>Тариф «'+t.name+'»</span><b>'+t.pct+'%</b></div></div>'+
      '<p class="bk-note">Тариф определяется автоматически: «Старт» — 1 объект, «Дом» — от 3 объектов или статус «Проверено», «Сеть» — от 10 объектов. Гость вносит предоплату, равную комиссии, остаток платит вам при заезде.</p>';
  }
  function render(){
    tabs(); side();
    var p=$('w-panel'), h='';
    if(st.sent){ p.innerHTML='<div class="empty"><div class="ico">✓</div><h3>Объект отправлен на проверку</h3><p>Мы проверим его вручную и напишем, когда он появится в поиске.</p><div style="display:flex;gap:10px;flex-wrap:wrap;justify-content:center"><a class="btn" href="cabinet.html#objects">В кабинет</a><button class="btn btn-ghost" type="button" id="w-new">Добавить ещё один</button></div></div>'; return; }
    if(st.step===1){
      h='<h2>Какой тип жилья</h2><p class="muted">Один мастер для всех типов. У отеля и хостела дальше появятся типы номеров.</p><div class="types" role="radiogroup" aria-label="Тип жилья">'+Object.keys(D.TYPES).map(function(k){return '<button type="button" class="type-card'+(st.type===k?' on':'')+'" data-type="'+k+'" role="radio" aria-checked="'+(st.type===k)+'"><span class="e">'+EMO[k]+'</span>'+D.TYPES[k]+'</button>';}).join('')+'</div>'+fe('type');
    } else if(st.step===2){
      h='<h2>Адрес и описание</h2><div class="w-form"><div class="two"><div class="field"><label for="w-city">Город</label><input class="input" id="w-city" list="w-cities" value="'+esc(st.city)+'"><datalist id="w-cities"><option>Москва</option><option>Санкт-Петербург</option><option>Сочи</option><option>Казань</option><option>Калининград</option><option>Нижний Новгород</option></datalist>'+fe('city')+'</div>'+field('Улица и дом','w-address',st.address)+'</div>'+field('Название','w-title',st.title,'placeholder="Например, Светлая квартира у метро"')+
        '<div class="field"><label for="w-desc">Описание</label><textarea class="textarea" id="w-desc" placeholder="Что рядом, как добраться, чем жильё удобно гостям">'+esc(st.desc)+'</textarea>'+fe('desc')+'</div>'+(multi()?'':'<div class="field" style="max-width:200px"><label for="w-guests">Сколько гостей</label><input class="input" type="number" min="1" id="w-guests" value="'+st.guests+'"></div>')+'</div>';
    } else if(st.step===3){
      if(multi()){
        h='<h2>Типы '+(st.type==='hotel'?'номеров':'мест и комнат')+'</h2><p class="muted">Укажите, что продаёте и сколько единиц есть. Остаток по типам виден гостям в карточке.</p><div class="w-form">'+st.rooms.map(function(r,i){
          return '<div class="room-row"><div class="field"><label for="rn'+i+'">Название</label><input class="input" id="rn'+i+'" data-r="'+i+'" data-k="name" value="'+esc(r.name)+'" placeholder="'+(st.type==='hotel'?'Стандарт':'Койко-место в 4-местном')+'">'+fe('rn'+i)+'</div><div class="field"><label for="rc'+i+'">Количество</label><input class="input" type="number" min="1" id="rc'+i+'" data-r="'+i+'" data-k="count" value="'+r.count+'">'+fe('rc'+i)+'</div><div class="field"><label for="rp'+i+'">Цена за ночь, ₽</label><input class="input" type="number" min="0" id="rp'+i+'" data-r="'+i+'" data-k="price" value="'+esc(r.price)+'">'+fe('rp'+i)+'</div><div class="field"><label for="rg'+i+'">Гостей</label><input class="input" type="number" min="1" id="rg'+i+'" data-r="'+i+'" data-k="guests" value="'+r.guests+'"></div>'+(st.rooms.length>1?'<button type="button" class="btn btn-ghost btn-sm" data-del="'+i+'" aria-label="Удалить тип">×</button>':'<span></span>')+'</div>';
        }).join('')+'<div><button type="button" class="btn btn-ghost btn-sm" id="w-addroom">Добавить тип</button></div></div><p class="muted" style="font-size:13px;margin-top:10px">Единица продажи для хостелов (место или комната) и учёт отеля как одного объекта или нескольких — открытый вопрос продукта.</p>';
      } else h='<h2>Цена</h2><div class="w-form"><div class="two"><div class="field"><label for="w-price">Цена за ночь, ₽</label><input class="input" type="number" min="0" id="w-price" value="'+esc(st.price)+'">'+fe('price')+'</div><div class="field"><label for="w-min">Минимум ночей</label><input class="input" type="number" min="1" id="w-min" value="'+st.minNights+'"></div></div><p class="muted" style="font-size:14px">Цена, которую видит гость, равна цене проживания. Сборов сверху Stayra не добавляет.</p></div>';
    } else if(st.step===4){
      h='<h2>Фото</h2><p class="muted">Нужно не меньше 5 фото. Хорошие фото повышают качество карточки, а значит и позицию в выдаче. Платного продвижения нет.</p><div class="w-form"><div class="field"><label for="w-files">Выберите файлы</label><input class="input" type="file" id="w-files" accept="image/*" multiple></div><div class="chip '+(st.photos>=5?'chip-ok':'chip-warn')+'" style="width:fit-content">Добавлено фото: '+st.photos+'</div>'+fe('photos')+'<ul class="muted" style="margin:0;padding-left:20px;font-size:14px"><li>Снимайте при дневном свете, по одному кадру на комнату.</li><li>Первое фото покажет жильё целиком.</li><li>Файлы не загружаются на сервер: это макет.</li></ul></div>';
    } else {
      var t=st.type; h='<h2>Проверьте объявление</h2><div class="card card-pad" style="box-shadow:none;background:var(--cream);margin-top:12px"><span class="chip chip-terra">'+D.TYPES[t]+'</span><h3 style="margin-top:8px">'+esc(st.title)+'</h3><div class="muted">'+esc(st.city)+', '+esc(st.address)+'</div><p style="margin-top:8px">'+esc(st.desc)+'</p>'+
        (multi()?'<ul style="padding-left:20px">'+st.rooms.map(function(r){return '<li>'+esc(r.name)+': '+S.count(+r.count,['единица','единицы','единиц'])+', '+S.money(+r.price)+' за ночь</li>';}).join('')+'</ul>':'<p><b>'+S.money(+st.price)+'</b> за ночь · '+S.count(+st.guests,['гость','гостя','гостей'])+'</p>')+'<p class="muted">Фото: '+st.photos+'</p></div><p class="muted" style="font-size:14px;margin-top:12px">После отправки объект проверит модератор. Публикация происходит после проверки.</p>';
    }
    h+='<div class="w-actions"><button type="button" class="btn btn-ghost" id="w-back"'+(st.step===1?' style="visibility:hidden"':'')+'>Назад</button>'+(st.step<5?'<button type="button" class="btn" id="w-next">Далее: '+['','описание','цены и номера','фото','проверка'][st.step]+'</button>':'<button type="button" class="btn" id="w-send">Отправить на проверку</button>')+'</div>';
    p.innerHTML=h;
  }
  document.addEventListener('click',function(e){
    var t=e.target.closest('[data-type]'); if(t){ st.type=t.dataset.type; errs={}; save(); render(); return; }
    var s=e.target.closest('#w-steps .tab'); if(s){ var n=+s.dataset.step; if(n<=st.step){ errs={}; go(n); } else { /* нельзя перескочить вперёд без проверки */ for(var i=st.step;i<n;i++){ var er=validate(i); if(Object.keys(er).length){ st.step=i; errs=er; save(); render(); return; } } go(n); } return; }
    if(e.target.id==='w-next') next();
    else if(e.target.id==='w-back'){ errs={}; go(st.step-1); }
    else if(e.target.id==='w-addroom'){ st.rooms.push({name:'',count:1,price:'',guests:2}); save(); render(); }
    else if(e.target.dataset.del){ st.rooms.splice(+e.target.dataset.del,1); save(); render(); }
    else if(e.target.id==='w-send'){
      var all=S.store.get('stayra.drafts',[]); all.unshift({host:host,type:st.type,title:st.title,city:st.city,status:'moderation'}); S.store.set('stayra.drafts',all);
      st.sent=true; save(); render();
    } else if(e.target.id==='w-new'){ S.store.set(KEY,null); st={step:1,type:'',city:'',address:'',title:'',desc:'',guests:2,price:'',minNights:1,rooms:[{name:'',count:1,price:'',guests:2}],photos:0,sent:false}; render(); }
  });
  document.addEventListener('input',function(e){
    var t=e.target;
    if(t.dataset&&t.dataset.r!==undefined){ st.rooms[+t.dataset.r][t.dataset.k]=t.value; save(); return; }
    var map={'w-city':'city','w-address':'address','w-title':'title','w-desc':'desc','w-guests':'guests','w-price':'price','w-min':'minNights'};
    if(map[t.id]){ st[map[t.id]]=t.value; save(); }
  });
  document.addEventListener('change',function(e){ if(e.target.id==='w-files'){ st.photos=e.target.files.length; errs={}; save(); render(); } });
  render();
})();
