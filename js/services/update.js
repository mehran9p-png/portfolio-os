export function updates(){
 const sw=navigator.serviceWorker
 if(!sw)return
 let requested=false
 sw.addEventListener('controllerchange',()=>{if(requested)location.reload()})
 sw.register('./sw.js',{updateViaCache:'none'}).then(reg=>{
   const notice=()=>{
     if(!reg.waiting||!sw.controller||document.getElementById('release'))return
     const box=document.createElement('aside'),button=document.createElement('button')
     box.id='release';box.className='strip';box.textContent='نسخهٔ جدید آماده است '
     button.type='button';button.textContent='به‌روزرسانی'
     button.onclick=()=>{if(reg.waiting){requested=true;reg.waiting.postMessage('update')}}
     box.append(button);document.body.prepend(box)
   }
   const observe=()=>reg.installing?.addEventListener('statechange',notice)
   reg.addEventListener('updatefound',observe);observe();notice()
 }).catch(()=>{document.querySelector('#toast').textContent='کش آفلاین در دسترس نیست.'})
}
