(()=>{
 if('serviceWorker' in navigator&&location.protocol!=='file:')navigator.serviceWorker.register('/sw.js').catch(()=>{});
 let prompt;
 const footer=document.querySelector('.journey-footer');
 const standalone=matchMedia('(display-mode: standalone)').matches||navigator.standalone;
 if(footer&&!standalone){
  const button=document.createElement('button');
  button.className='install-action';button.textContent='Установить приложение';
  footer.append(button);
  addEventListener('beforeinstallprompt',event=>{event.preventDefault();prompt=event});
  addEventListener('appinstalled',()=>button.remove());
  button.onclick=async()=>{
   if(prompt){const event=prompt;prompt=null;await event.prompt();return}
   const d=document.createElement('dialog');d.className='install-guide';
   d.setAttribute('aria-labelledby','install-title');
   d.innerHTML='<h2 id="install-title">Простория на телефоне</h2><p><b>iPhone</b> · в Safari откройте «Поделиться» и выберите «На экран Домой».</p><p><b>Android</b> · в меню браузера выберите «Установить приложение» или «Добавить на главный экран», если доступно.</p><p>Для поиска и бронирования нужен интернет.</p><button autofocus>Понятно</button>';
   document.body.append(d);d.querySelector('button').onclick=()=>d.close();d.onclose=()=>d.remove();d.showModal()
  }
 }
 const notice=document.createElement('div');notice.className='network-state';notice.setAttribute('role','status');
 document.body.prepend(notice);
 function connection(){
  notice.hidden=navigator.onLine;
  const selector='[data-action=reserve] button,[data-action=moveQuote] button,[data-action=decision] button';
  if(notice.hidden){
   for(const b of document.querySelectorAll('[data-offline-lock]')){b.disabled=false;delete b.dataset.offlineLock}
   return
  }
  for(const b of document.querySelectorAll(selector)){if(!b.disabled){b.disabled=true;b.dataset.offlineLock='1'}}
  if(!notice.textContent)notice.textContent='Нет сети. Цены и даты устарели. Отправка заявок недоступна.';
  for(const d of document.querySelectorAll('dialog.offer-check[open]'))d.close('cancel')
 }
 new MutationObserver(()=>{if(!navigator.onLine)connection()}).observe(document.body,{childList:true,subtree:true});
 addEventListener('offline',connection);addEventListener('online',connection);connection()
})();
