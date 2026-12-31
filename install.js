/* Install button. Chrome, Edge and Samsung Internet hand us a real install prompt.
   iPhones and other browsers have none, so they get the steps instead. */
{
const LIVE='https://ayanasarkar.github.io/arthbhed/demo.html',framed=self!==top,ua=navigator.userAgent;
const ios=/iPhone|iPad|iPod/.test(ua)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1),phone=ios||/Android/i.test(ua);
const buttons=()=>document.querySelectorAll('[data-install],[data-install-box]'),inApp=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
let ask=null;
const hide=v=>buttons().forEach(b=>b.hidden=v);
addEventListener('beforeinstallprompt',e=>{e.preventDefault();ask=e});
addEventListener('appinstalled',()=>{ask=null;hide(true);box?.close()});
const li=(i,t)=>`<li>${ic(i,22)}<span>${t}</span></li>`,step=(n,t)=>`<li><i>${n}</i><span>${t}</span></li>`;
const FULL='<path d="M8 3H5a2 2 0 0 0-2 2v3M16 3h3a2 2 0 0 1 2 2v3M8 21H5a2 2 0 0 1-2-2v-3M16 21h3a2 2 0 0 0 2-2v-3"/>',OFF='<path d="M2 2l20 20"/><path d="M8.5 16.4a5 5 0 0 1 7 0"/><path d="M5 12.9a10 10 0 0 1 5-2.7"/><path d="M19 12.9a10 10 0 0 0-2-1.5"/><path d="M12 20h.01"/>';
const good=`<ul>${li(FULL,'<b>Opens full screen</b>, from its own icon')}${li(OFF,'<b>Works offline</b> once it is installed')}${li(MIC,'This is the demo app. The keyboard comes later')}</ul>`;
let box;
function open(){
 const kind=framed?'link':ask?'ask':ios?'ios':'menu';box?.remove();box=document.createElement('dialog');box.className='ins';box.setAttribute('aria-labelledby','inst');
 const head=(t,s)=>`<div class="ih"><img src="icons/icon-192.png" alt="" width="68" height="68"><div><h2 id="inst">${t}</h2><span>${s}</span></div></div>`,ok=t=>`<button class="big" value="ok">${t}</button>`,no='<button class="no" value="no">Not now</button>';
 box.innerHTML=`<form method="dialog">${{
  ask:head('Install ArthBhed','Free, under 2 MB')+good+ok('Install')+no,
  ios:head('Add it to your iPhone or iPad','Two steps in Safari')+`<ol>${step(1,'Open the <b>Share</b> menu')}${step(2,'Choose <b>Add to Home Screen</b>, then Add')}</ol>`+ok('Got it'),
  menu:head('Install ArthBhed','From your browser’s menu')+`<ol>${phone?step(1,'Open the browser menu')+step(2,'Choose <b>Install app</b> or <b>Add to Home screen</b>'):step(1,'Open this page in <b>Chrome</b> or <b>Edge</b>')+step(2,'Choose <b>Install</b> in the address bar or the menu')}</ol>`+ok('Got it'),
  link:head('Install ArthBhed','From the live site')+good+`<a class="big" href="${LIVE}" target="_blank" rel="noopener">Open the live site</a>`+no}[kind]}</form>`;
 document.body.append(box);box.addEventListener('click',e=>{if(e.target===box)box.close()});
 box.addEventListener('close',async()=>{if(kind==='ask'&&box.returnValue==='ok'&&ask){const a=ask;ask=null;a.prompt();const r=await a.userChoice.catch(()=>null);if(r?.outcome==='accepted')hide(true)}});box.showModal()}
addEventListener('click',e=>{if(e.target.closest('[data-install]'))open()});
if(inApp())hide(true);
if('serviceWorker'in navigator&&!framed)addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));
}
