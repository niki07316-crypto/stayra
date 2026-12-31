window.readStayraResponse=async response=>{
 const body=await response.json().catch(()=>null);
 const valid=body&&typeof body==='object'&&!Array.isArray(body);
 const trace=valid&&typeof body.trace==='string'&&/^[a-f0-9]{16}$/.test(body.trace)?body.trace:'';
 const status=response.status;
 const problem=message=>Object.assign(Error(message+(trace?' · Код '+trace:'')),{name:'StayraResponseError',status,trace});
 if(status===503)throw problem('Сервис временно недоступен. Перед повтором проверьте статус в кабинете. Если деньги списались, не платите повторно.');
 if(!valid)throw problem('Не удалось прочитать ответ сервера. Проверьте результат перед повтором.');
 if(!response.ok||body.error){
  const fallback=status===429?'Слишком много запросов. Повторите позже.':status>=500?'Сервис временно недоступен. Проверьте результат перед повтором.':'Запрос не выполнен. Проверьте введённые данные.';
  throw problem(status<500&&typeof body.error==='string'&&body.error.trim()&&body.error.length<=300?body.error:fallback)
 }
 return body
};
