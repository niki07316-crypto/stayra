(()=>{
 const input=document.querySelector('#metrics'),note=document.querySelector('#metrics-status')
 try{
  input.checked=localStorage.getItem('prostoria.metrics')==='yes'
  input.disabled=false
  input.onchange=()=>{
   try{
    if(input.checked)localStorage.setItem('prostoria.metrics','yes')
    else{localStorage.removeItem('prostoria.metrics');sessionStorage.removeItem('prostoria.steps.2')}
    note.textContent=input.checked?'Диагностика включена':'Диагностика выключена'
   }catch{input.checked=false;note.textContent='Не удалось сохранить выбор'}
  }
 }catch{note.textContent='Настройки браузера не позволяют сохранять выбор'}
})()
