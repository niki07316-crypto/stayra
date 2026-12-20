(() => {
  const panel = document.querySelector('#panel');
  const status = document.querySelector('#status');
  const mode = '<input type="hidden" name="mode" value="guest">';
  const password = '<label>Новый пароль<input required name="password" type="password" minlength="12" maxlength="128" autocomplete="new-password"><small>От 12 до 128 символов</small></label>';
  const form = (action,fields,title) => `<form method="post" data-action="${action}">${fields}<button class="primary">${title}</button></form>`;
  let busy = false, waiting = false, retryTimer;
  function reconnect(){
    if(waiting&&!busy&&!document.hidden)send('me');
  }
  window.addEventListener('online',reconnect);
  document.addEventListener('visibilitychange',reconnect);
  function notify(message='',error=false){
    status.classList.toggle('error',error);
    status.textContent=message;
    if(message) status.scrollIntoView({block:'nearest'});
  }
  function auth(view){
    notify();
    const signup=view==='signup', recover=view==='recover';
    const title=signup?'Создать аккаунт':recover?'Восстановить доступ':'Войти';
    panel.innerHTML=`<h1>${recover?title:'Личный кабинет'}</h1>
      <div class="switch"><button data-view="signin" aria-pressed="${view==='signin'}">Вход</button>
      <button data-view="signup" aria-pressed="${signup}">Регистрация</button></div>
      ${form(view,`<label>Логин<input required name="login" autocomplete="username" autocapitalize="none" spellcheck="false" pattern="[a-zA-Z0-9_]{4,30}" maxlength="30">${signup?'<small>4–30 знаков (A–Z, a–z, 0–9, _)</small>':''}</label>
      ${recover?'<label>Резервный код<input required name="code" autocomplete="off" spellcheck="false" maxlength="40"></label>':''}
      ${signup||recover?password:'<label>Пароль<input required name="password" type="password" autocomplete="current-password"></label>'}
      ${signup?mode+'<small>Телефон и почта не нужны. Сохраните резервный код после регистрации, чтобы вернуть доступ, если забудете пароль.</small>':''}`,title)}
      ${view==='signin'?'<button class="link" data-view="recover">Забыли пароль?</button>':''}`;
    journeyMode(false);
  }
  function profile(user){
    panel.innerHTML=`<h1>Мой профиль</h1><p id="login"></p>
      ${form('save','<label>Псевдоним<input name="nickname" required maxlength="40"></label>'+mode,'Сохранить профиль')}
      <h2>Моя Простория</h2>
      <p>${user.mode==='host'?'<a href="/hub#today">Сегодня →</a> · ':''}<a href="/hub#stays">Мои поездки</a></p>
      <p><a href="/hub#messages">Сообщения</a> · <a href="/hub#notices">Уведомления</a></p>
      <p><a href="/hub#manage">${user.mode==='host'?'Моё жильё и календари':'Сдать жильё'} →</a></p>
      <details><summary>Изменить пароль</summary>
      ${form('change','<label>Текущий пароль<input name="old" required type="password" autocomplete="current-password"></label>'+password+'<small>Обновится резервный код. На других устройствах потребуется войти заново.</small>','Изменить пароль')}</details>
      <button data-view="logout" class="link">Выйти из аккаунта</button>`;
    panel.querySelector('#login').textContent='@'+user.login;
    panel.querySelector('input').value=user.nickname;
    panel.querySelector('[name=mode]').value=user.mode;journeyMode(user.mode==='host');

  }
  async function send(action,fields={}){
    if(busy) return;
    waiting=false;
    clearTimeout(retryTimer);
    busy=true;
    panel.inert=true;
    notify(action==='me'?'Проверяем вход…':'Подождите…');
    try{
      const response=await fetch('https://api.stayra.ru/',{
        method:'POST',credentials:'include',redirect:'error',signal:AbortSignal.timeout(15000),
        headers:{'Content-Type':'application/json'},body:JSON.stringify({action,...fields})
      });
      const data=await response.json();
      if(!response.ok){
        if(response.status===401 && action==='save') auth('signin');
        if(action==='me') throw Error();
        return notify(data.error||'Повторите попытку',true);
      }
      if(data.user&&['signin','signup','recover'].includes(action))await Saved.sync().catch(()=>{});
      if(data.code){
        panel.innerHTML='<h1>Сохраните резервный код</h1><p>Он понадобится для восстановления доступа. Запишите его вместе с логином в менеджер паролей. Повторно код не показывается.</p><b></b><code></code><button class="primary" data-view="me">Код сохранён, перейти в профиль</button>';
        panel.querySelector('b').textContent=data.user.login;
        panel.querySelector('code').textContent=data.code;
      } else if(data.user){
        const q=new URLSearchParams(location.search);
        if(['me','signin'].includes(action)&&/^[1-9][0-9]{0,8}$/.test(q.get('home'))){
          const back=new URLSearchParams();
          for(const k of ['home','start','finish','people'])if(q.has(k))back.set(k,q.get(k));
          location.replace('/hub?'+back+'#catalog');return
        }
        const next=q.get('next');
        if(['me','signin'].includes(action)&&['stays','today','messages','manage','notices','help','incoming'].includes(next)){
          location.replace('/hub#'+next);return
        }
        profile(data.user);
      }
      else auth(action==='me'&&location.hash==='#host'?'signup':'signin');
      window.scrollTo(0,0);
      notify(({save:'Профиль сохранён',logout:'Вы вышли из аккаунта'})[action]);
    } catch {
      if(action==='me'){
        waiting=true;
        retryTimer=setTimeout(reconnect,60000);
        panel.innerHTML='<h1>Личный кабинет</h1><button class="primary" data-view="me">Повторить подключение</button><p><a href="search.html">Перейти к поиску жилья →</a></p>';
        notify('Сейчас нет защищённого соединения с сервером. Проверим снова через минуту.',true);
      }else{
        notify('Не удалось получить ответ сервера. Проверьте подключение. Запрос не будет отправлен повторно автоматически.',true);
      }
    } finally {busy=false;panel.inert=false;}
  }
  panel.addEventListener('submit',event=>{
    event.preventDefault();
    send(event.target.dataset.action,Object.fromEntries(new FormData(event.target)));
  });
  panel.addEventListener('click',event=>{
    const button=event.target.closest('[data-view]');
    if(!button||busy)return;
    const view=button.dataset.view;
    if(view==='logout'||view==='me') send(view);
    else auth(view);
  });
  window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
  send('me');
})();
