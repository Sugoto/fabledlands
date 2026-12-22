if(typeof window.addEventListener==='function'&&/^https?:$/.test(location.protocol)){
 const bar=$('installBar'),install=$('installApp'),status=$('offlineStatus')
 const standalone=matchMedia('(display-mode: standalone)')
 let promptEvent=null,installed=standalone.matches||!!navigator.standalone
 function paint(){
  bar.hidden=installed&&!refreshApp&&status.textContent==='Ready offline'
  install.hidden=installed&&!refreshApp
  install.textContent=refreshApp?'Restart':'Install app'
 }
 const offline=msg=>{status.textContent=msg;paint()}
 // Ask the browser not to evict saves when space is low.
 const protect=()=>navigator.storage?.persist?.().catch(()=>{})
 if(installed)protect()
 window.addEventListener('beforeinstallprompt',event=>{
  event.preventDefault()
  promptEvent=event
  paint()
 })
 window.addEventListener('appinstalled',()=>{promptEvent=null;installed=true;protect();paint();closeBox()})
 install.onclick=async()=>{
  if(refreshApp)return refreshApp()
  if(promptEvent){
   const event=promptEvent
   promptEvent=null
   try{
    await event.prompt()
    const result=await event.userChoice
    if(result.outcome==='accepted')installed=true
    paint();return
   }catch{}
  }
  modal('Install Fabled Lands','<p>Open this site in Chrome on Android. Tap <b>⋮</b>, then <b>Add to Home screen</b> and <b>Install</b>. Some versions show <b>Install app</b> directly.</p><p>Wait for “Ready offline” before disconnecting. Launch from the Fabled Lands icon on your home screen.</p><p>Your saves stay on this device. Export a backup in Saves before clearing site data.</p>')
 }
 if('serviceWorker' in navigator&&window.isSecureContext){
  offline('Saving for offline play…')
  navigator.serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'}).then(async reg=>{
   function ready(){
    refreshApp=()=>{
     if(!reg.waiting)return location.reload()
     navigator.serviceWorker.addEventListener('controllerchange',()=>location.reload(),{once:true})
     reg.waiting.postMessage('activate')
    }
    document.documentElement.classList.add('update')
    offline('Update ready')
   }
   function observe(worker){worker?.addEventListener('statechange',()=>{
    if(worker.state==='redundant'&&!reg.active)offline('Offline setup failed · reload to retry')
    if(worker.state==='installed'&&reg.active)ready()
   })}
   observe(reg.installing)
   reg.addEventListener('updatefound',()=>observe(reg.installing))
   await navigator.serviceWorker.ready
   if(reg.waiting)ready();else offline('Ready offline')
  }).catch(()=>offline('Online only · reload to retry'))
 }
}
