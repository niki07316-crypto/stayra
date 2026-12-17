(() => {
  const panel = document.querySelector('#panel');
  const status = document.querySelector('#status');
  const mode = '<label>Режим кабинета<select name="mode"><option value="guest">Путешественник</option><option value="host">Хозяин жилья</option></select></label>';
  const password = '<label>Новый пароль<input required name="password" type="password" minlength="12" maxlength="128" autocomplete="new-password"><small>От 12 до 128 символов</small></label>';
  const form = (action,fields,title) => `<form method="post" data-action="${action}">${fields}<button class="primary">${title}</button></form>`;
  let busy = false;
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
    if(signup && location.hash==='#host') panel.querySelector('select').value='host';
  }
  function profile(user){
    const host=user.mode==='host';
    panel.innerHTML=`<h1>Мой профиль</h1><p id="login"></p>
      ${form('save','<label>Псевдоним<input name="nickname" required maxlength="40"></label>'+mode,'Сохранить профиль')}
      ${host?`<h2>Мои черновики</h2><p>Видны только вам. Публикация пока недоступна.</p>
      <div id="homes"></div><details><summary>Добавить жильё</summary>
      ${form('draft','<label>Город<input name="city" required maxlength="60"></label><label>Название<input name="title" required maxlength="100"></label><label>Цена за ночь, ₽<input name="price" required inputmode="numeric" pattern="[1-9][0-9]{0,6}"></label>','Сохранить черновик')}</details>`:
      '<h2>Мои поездки</h2><a href="search.html">Найти жильё →</a><p>Избранное и демо-поездки хранятся в этом браузере и доступны другим пользователям устройства.</p><a href="trips.html">Демо-поездки</a>'}
      <details><summary>Изменить пароль</summary>
      ${form('change','<label>Текущий пароль<input name="old" required type="password" autocomplete="current-password"></label>'+password+'<small>Обновится резервный код. На других устройствах потребуется войти заново.</small>','Изменить пароль')}</details>
      <button data-view="logout" class="link">Выйти из аккаунта</button>`;
    panel.querySelector('#login').textContent='@'+user.login;
    panel.querySelector('input').value=user.nickname;
    panel.querySelector('select').value=user.mode;
    if(!host) return;
    const homes=panel.querySelector('#homes');
    if(!user.homes.length) homes.textContent='Вы пока не добавили жильё.';
    for(const home of user.homes){
      const item=document.createElement('article');
      item.innerHTML='<b></b><p></p><button class="link" data-view="remove">Удалить черновик</button>';
      item.querySelector('b').textContent=home.title;
      item.querySelector('p').textContent=home.city+' · '+Number(home.price).toLocaleString('ru')+' ₽ за ночь';
      item.querySelector('button').dataset.id=home.id;
      homes.append(item);
    }
  }
  async function send(action,fields={}){
    if(busy) return;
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
        if(response.status===401 && ['draft','save','remove'].includes(action)) auth('signin');
        if(action==='me') throw Error();
        return notify(data.error||'Повторите попытку',true);
      }
      if(data.code){
        panel.innerHTML='<h1>Сохраните резервный код</h1><p>Он понадобится для восстановления доступа. Запишите его вместе с логином в менеджер паролей. Повторно код не показывается.</p><b></b><code></code><button class="primary" data-view="me">Код сохранён, перейти в профиль</button>';
        panel.querySelector('b').textContent=data.user.login;
        panel.querySelector('code').textContent=data.code;
      } else if(data.user) profile(data.user);
      else auth(action==='me'&&location.hash==='#host'?'signup':'signin');
      window.scrollTo(0,0);
      notify(({save:'Профиль сохранён',draft:'Черновик сохранён',remove:'Черновик удалён',logout:'Вы вышли из аккаунта'})[action]);
    } catch {
      if(action==='me') panel.innerHTML='<h1>Личный кабинет</h1><button class="primary" data-view="me">Повторить подключение</button><p><a href="search.html">Перейти к поиску жилья →</a></p>';
      notify('Защищённое подключение недоступно. Вход и регистрация временно закрыты. Попробуйте позже.',true);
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
    if(view==='remove'){
      if(confirm('Удалить этот черновик?')) send(view,{id:button.dataset.id});
    }else if(view==='logout'||view==='me') send(view);
    else auth(view);
  });
  window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
  send('me');
})();
