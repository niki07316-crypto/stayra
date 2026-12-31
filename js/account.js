(() => {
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

  const panel = document.querySelector('#panel');
  new MutationObserver(()=>{
    const heading=panel.querySelector('h1');
    if(heading)document.title=heading.textContent+' — Простория';
  }).observe(panel,{childList:true});
  const status = document.querySelector('#status');
  const mode = '<input type="hidden" name="mode" value="guest">';
  const password = '<label>Новый пароль<input required name="password" type="password" minlength="8" maxlength="128" autocomplete="new-password"><small>От 8 символов. Можно использовать фразу без цифр и спецзнаков.</small></label>';
  const form = (action,fields,title) => `<form method="post" data-action="${action}">${fields}<button class="primary">${title}</button></form>`;
  let busy = false, waiting = false, retryTimer;
  function reconnect(){
    if(waiting&&!busy&&!document.hidden)send('me');
  }
  window.addEventListener('online',reconnect);
  document.addEventListener('visibilitychange',reconnect);
  function notify(message='',error=false){
    status.classList.toggle('error',error);
    status.dataset.tone=error?'error':message.endsWith('…')?'pending':'success';
    status.textContent=message;
    if(message) status.scrollIntoView({block:'nearest'});
  }
  let legacy=false;
  const query=Prostoria.read();
  const booking=/^[1-9]\d{0,8}$/.test(query.get('home'));
  const hosting=query.get('next')==='manage'||location.hash==='#host';
  const mobile='<label>Мобильный телефон<input required type="tel" inputmode="tel" name="phone" autocomplete="tel" maxlength="24" placeholder="+7 9XX XXX-XX-XX"><small>Номер России · можно начать с +7, 8 или 9</small></label>';
  const tripKeys=['home','city','start','finish','people','early','ask','prior','kids','animal'];
  function returnToRoom(){
    const back=Prostoria.pick(query,tripKeys);
    return '/hub?'+back+'#catalog'
  }
  function showTrip(){
    if(!booking)return;
    const link=panel.querySelector('.explore');
    link.href=returnToRoom();link.textContent='← Вернуться к жилью без входа';
    if(query.get('ask')==='1')return;
    try{
      const key='prostoria.tripPreview',trip=JSON.parse(sessionStorage.getItem(key));
      if(!trip)return;
      if(!Number.isFinite(trip.at)||Date.now()-trip.at>900000||trip.at>Date.now()){
        sessionStorage.removeItem(key);return
      }
      if(['home','start','finish','people'].some(k=>trip[k]!==query.get(k))||String(trip.total)!==query.get('prior')||!(+trip.total>0))return;
      const date=d=>new Date(d+'T00:00:00Z').toLocaleDateString('ru',{day:'numeric',month:'short',timeZone:'UTC'});
      const money=n=>Number(n).toLocaleString('ru')+' ₽';
      const card=document.createElement('div');
      card.className='auth-trip';
      const add=(tag,text)=>{const el=document.createElement(tag);el.textContent=text;card.append(el)};
      add('b',trip.title);
      add('span',trip.city+' · гостей — '+trip.people);
      add('span',date(trip.start)+(trip.start.slice(0,4)!==trip.finish.slice(0,4)?' '+trip.start.slice(0,4):'')+' — '+date(trip.finish)+' '+trip.finish.slice(0,4));
      add('b','Предварительно за весь срок · '+money(trip.total));
      add('small',+trip.deposit>0?'Возвратный залог отдельно · '+money(trip.deposit):trip.deposit==null?'Залог уточните у хозяина':'Предварительный расчёт');
      panel.querySelector('.switch').before(card)
    }catch{}
  }
  function auth(view){
    notify();
    const previous=panel.querySelector('[name=phone]')?.value||'';
    const signup=view==='signup', recover=view==='recover';
    if(signup)legacy=false;
    const title=signup?'Создать аккаунт':recover?'Восстановить доступ':'Войти';
    const intro=query.get('ask')==='1'?'После входа откроем переписку по этому жилью.':booking?'После входа проверьте условия и подтвердите отправку. Сейчас платить не нужно.':hosting?'Для размещения жилья нужен аккаунт. В нём же можно бронировать поездки.':'Один аккаунт для поездок и сдачи жилья.';
    const identity=legacy?'<label>Прежний логин<input required name="login" autocomplete="username" autocapitalize="none" spellcheck="false" maxlength="30"></label>':mobile;
    panel.innerHTML=`<h1>${recover?title:hosting?'Сдать жильё':query.get('ask')==='1'?'Вопрос хозяину':booking?'Ваша поездка':'Моя Простория'}</h1>
      <p>${recover?'Введите последний резервный код. После восстановления вы получите новый код, а на других устройствах потребуется войти заново. По одному номеру без кода доступ восстановить нельзя.':intro}</p>
      <div class="switch"><button data-view="signin" aria-pressed="${view==='signin'}">Вход</button>
      <button data-view="signup" aria-pressed="${signup}">Регистрация</button></div>
      ${form(view,identity+
      (recover?'<label>Резервный код<input required name="code" autocomplete="off" spellcheck="false" maxlength="40"></label>':'')+
      (signup||recover?password:'<label>Пароль<input required name="password" type="password" autocomplete="current-password"></label>')+
      (signup?'<small>Без СМС. Используйте свой номер. Для восстановления доступа сохраните резервный код на следующем шаге.</small>':''),title)}
      <div class="options">${view==='signin'?'<button class="link" data-view="recover">Забыли пароль?</button>':''}
      ${!signup?'<button class="link" data-legacy>'+ (legacy?'Вход по телефону':'У меня старый логин')+'</button>':''}</div>
      <a class="explore" href="/">Смотреть жильё без входа →</a>`;
    showTrip();
    const phone=panel.querySelector('[name=phone]');
    if(phone){
      phone.value=previous;
      const issue=document.createElement('small');
      issue.id='phone-issue';issue.setAttribute('role','alert');issue.hidden=true;
      phone.after(issue);phone.setAttribute('aria-describedby',issue.id);
      phone.oninvalid=()=>{
        phone.setAttribute('aria-invalid','true');phone.setAttribute('aria-errormessage',issue.id);issue.hidden=false;
        issue.textContent=phone.value?'Проверьте номер. Пример формата +7 900 000-00-00':'Введите номер телефона';
      };
      phone.oninput=()=>{
       const digits=phone.value.replace(/[ ()\u00a0\u202f-]/g,'');
       phone.setCustomValidity(digits&&!/^(?:\+7|7|8)?9\d{9}$/.test(digits)?'Введите российский мобильный номер полностью':'');phone.removeAttribute('aria-invalid');phone.removeAttribute('aria-errormessage');issue.hidden=true;issue.textContent=''};
      phone.onblur=()=>{
        const digits=phone.value.replace(/[ ()\u00a0\u202f-]/g,'').match(/^(?:\+7|7|8)?(9\d{9})$/)?.[1];
        if(digits)phone.value='+7 '+digits.slice(0,3)+' '+digits.slice(3,6)+'-'+digits.slice(6,8)+'-'+digits.slice(8);
      }
    }
    const input=panel.querySelector('[name=password]');
    const show=document.createElement('button');
    show.type='button';show.className='reveal';show.textContent='Показать пароль';
    show.onclick=()=>{input.type=input.type==='password'?'text':'password';show.textContent=input.type==='text'?'Скрыть пароль':'Показать пароль'};
    input.closest('label').after(show);
    journeyMode(false);
  }
  function profile(user){
    panel.innerHTML=`<h1>Мой профиль</h1><p id="login"></p>
      ${form('save','<label>Псевдоним<input name="nickname" required maxlength="40"></label>'+mode,'Сохранить профиль')}
      <nav class="profile-sections" aria-label="Моя Простория">${journeySections(user.mode==='host',false,false,'profile')}</nav>
      <details class="access-devices"><summary>Безопасность и устройства</summary>
      <p>Показаны открытые сеансы. На одном устройстве их может быть несколько.</p>
      <ul data-devices aria-live="polite"><li>Проверяем сеансы…</li></ul>
      <button type="button" class="link" data-reload>Обновить список</button>
      ${['rotateRecovery','logoutAll'].map((op,i)=>form(op,'<label>Текущий пароль<input name="password" type="password" autocomplete="current-password" required></label><small>'+(i?'Завершатся все сеансы, включая этот.':'Старый код перестанет действовать. Новый будет показан один раз.')+'</small>',i?'Выйти на всех устройствах':'Получить новый резервный код')).join('')}
      </details>
      <details><summary>Изменить пароль</summary>
      ${form('change','<label>Текущий пароль<input name="old" required type="password" autocomplete="current-password"></label>'+password+'<small>Обновится резервный код. На других устройствах потребуется войти заново.</small>','Изменить пароль')}</details>
      <details><summary>Данные и подписки</summary>
      <p data-watch-summary role="status">Загружаем подписки…</p>
      <p>Подписка даёт одно уведомление в кабинете, если даты освободятся. Бронь не создаётся.</p>
      ${['stopWatches','forgetExtras'].map((op,i)=>form(op,'<label>Текущий пароль<input name="password" autocomplete="current-password" type="password" required></label><label><input type="checkbox" name="confirm" required value="yes"> '+(i?'Удалить псевдоним, избранное, папки, подписки и историю этой вкладки. Аккаунт, поездки, сообщения и записи об операциях сохранятся.':'Отключить все уведомления о свободных датах')+'</label>',i?'Удалить указанные данные':'Отозвать согласие')).join('')}
      </details>
      <button data-view="logout"  class="link">Выйти из аккаунта</button>`;
    window.lucide?.createIcons();
    panel.querySelector('#login').textContent=user.phoneVerified===false?user.login+' · номер не подтверждён':'@'+user.login;
    const devices=panel.querySelector('[data-devices]'),reload=panel.querySelector('[data-reload]');
    reload.onclick=async()=>{
      reload.disabled=true;
      try{
        const r=await fetch('https://api.stayra.ru/',{method:'POST',credentials:'include',redirect:'error',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'sessions'}),signal:AbortSignal.timeout(8000)});
        if(r.status===401){auth('signin');return}
        if(!r.ok)throw Error();
        const data=await r.json();
        devices.replaceChildren(...data.devices.map(x=>{
          const li=document.createElement('li');
          li.textContent=(+x.current?'Сейчас · ':'')+(x.label||'Ранее открытый сеанс')+' · до '+new Date(x.expires*1000).toLocaleString('ru');
          return li
        }))
      }catch{devices.textContent='Не удалось обновить список. Повторите попытку.'}
      finally{reload.disabled=false}
    };
    reload.onclick();
    const summary=panel.querySelector('[data-watch-summary]');
    fetch('https://api.stayra.ru/',{method:'POST',credentials:'include',redirect:'error',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'privacySummary'}),signal:AbortSignal.timeout(8000)})
     .then(r=>r.json()).then(({count,latest})=>{
      if(!Number.isInteger(count))throw Error();
      summary.textContent='Активные подписки — '+count+(latest?' · '+({stop:'Отключены все',drop:'Отмена',allow:'Согласие'}[latest.choice])+' · '+latest.policy+' · '+new Date(latest.created*1000).toLocaleString('ru'):'')
     }).catch(()=>summary.textContent='Не удалось проверить подписки');
    panel.querySelector('input').value=user.nickname;
    panel.querySelector('[name=mode]').value=user.mode;journeyMode(user.mode==='host');

  }
  async function send(action,fields={}){
    if(busy) return;
    waiting=false;
    clearTimeout(retryTimer);
    busy=true;
    const trigger=panel.querySelector('button:focus')||panel.querySelector('form button.primary');
    if(trigger&&action!=='me')trigger.setAttribute('aria-busy','true');
    if(trigger&&action!=='me')trigger.disabled=true;
    panel.inert=true;
    notify(action==='me'?'Проверяем вход…':'Подождите…');
    try{
      const response=await fetch('https://api.stayra.ru/',{
        method:'POST',credentials:'include',redirect:'error',signal:AbortSignal.timeout(15000),
        headers:{'Content-Type':'application/json'},body:JSON.stringify({action,...fields})
      });
      if(response.status===401&&action==='save'){
        auth('signin');notify('Сеанс завершён. Войдите снова и повторите сохранение профиля.',true);return
      }
      const data=await window.readStayraResponse(response);
      if(action==='forgetExtras'){
       Prostoria.reset();
       Saved.clearHistory();
       try{localStorage.removeItem('prostoria.favs');for(const k of ['prostoria.steps.1','prostoria.searchExits.v1'])sessionStorage.removeItem(k)}catch{}
      }
      if(['logoutAll','logout','signin','signup','recover'].includes(action)){Saved.clearHistory();Prostoria.reset();try{localStorage.setItem('prostoria.sessionChange',String(Date.now()));sessionStorage.removeItem('prostoria.awaiting')}catch{}}
      if(data.user&&['signin','signup','recover'].includes(action))await Saved.sync().catch(()=>{});
      if(data.code){
        panel.innerHTML='<h1>Сохраните резервный код</h1><p>Он понадобится для восстановления доступа. Запишите его вместе с данными для входа в менеджер паролей. Повторно код не показывается.</p><b></b><code></code><button class="primary" data-view="me">Код сохранён, продолжить</button>';
        panel.querySelector('b').textContent=data.user.login;
        panel.querySelector('code').textContent=data.code;
        if(booking){
          const ask=query.get('ask')==='1';
          const note=document.createElement('p');
          note.textContent=ask?'После сохранения кода откроем переписку.':'Даты и число гостей сохранены. Перед бронированием ещё раз проверьте цену и доступность.';
          const next=panel.querySelector('[data-view=me]');
          next.before(note);
          next.textContent=ask?'Код сохранён · к переписке':'Код сохранён · к поездке';
        }
      } else if(data.user){
        const q=Prostoria.read();
        if(['me','signin'].includes(action)&&/^[1-9][0-9]{0,8}$/.test(q.get('home'))){
          try{sessionStorage.removeItem('prostoria.tripPreview')}catch{}
          location.replace(returnToRoom());return
        }
        const next=q.get('next')||(hosting?'manage':'');
        if(['me','signin'].includes(action)&&['stays','today','messages','manage','notices','help','incoming'].includes(next)){
          location.replace('/hub#'+next);return
        }
        profile(data.user);
      }
      else auth(action==='me'&&location.hash==='#host'?'signup':'signin');
      window.scrollTo(0,0);
      notify(({logoutAll:'Все сеансы завершены',forgetExtras:'Указанные данные удалены',stopWatches:'Подписки отключены',save:'Профиль сохранён',logout:'Вы вышли из аккаунта'})[action]);
    } catch (error) {
      const message=error.name==='StayraResponseError'?error.message:'';
      if(action==='me'){
        waiting=true;
        retryTimer=setTimeout(reconnect,60000);
        panel.innerHTML='<h1>Личный кабинет</h1><button class="primary" data-view="me">Повторить подключение</button><p><a href="search.html">Перейти к поиску жилья →</a></p>';
        notify((message||'Нет ответа от сервера.')+' Проверим снова через минуту.',true);
      }else{
        notify(message||'Не удалось получить ответ сервера. Проверьте подключение. Запрос не будет отправлен повторно автоматически.',true);
      }
    } finally {busy=false;panel.inert=false;if(trigger&&action!=='me'){
        trigger.removeAttribute('aria-busy');trigger.disabled=false;
        if(status.classList.contains('error')&&trigger.isConnected)trigger.focus({preventScroll:true})
      }}
  }
  panel.addEventListener('submit',event=>{
    event.preventDefault();
    const op=event.target.dataset.action;
    if(op==='logoutAll'&&!confirm('Завершить все сеансы, включая текущий?'))return;
    if(op==='rotateRecovery'&&!confirm('Заменить резервный код? Старый код сразу перестанет действовать.'))return;
    const phone=event.target.elements.phone;
    if(phone&&!/^(?:\+7|7|8)?9\d{9}$/.test(phone.value.replace(/[ ()\u00a0\u202f-]/g,''))){
      phone.setCustomValidity('Введите российский мобильный номер, начиная с +7 9');phone.reportValidity();return
    }
    send(event.target.dataset.action,Object.fromEntries(new FormData(event.target)));
  });
  panel.addEventListener('click',event=>{
    if(!busy&&event.target.closest('[data-legacy]')){
      legacy=!legacy;auth(panel.querySelector('form').dataset.action);return
    }
    const button=event.target.closest('[data-view]');
    if(!button||busy)return;
    const view=button.dataset.view;
    if(view==='logout'||view==='me') send(view);
    else auth(view);
  });
  window.addEventListener('pagehide',()=>panel.replaceChildren());
  window.addEventListener('storage',ev=>{if(ev.key==='prostoria.sessionChange'){panel.replaceChildren();location.reload()}});
  window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
  send('me');
})();
