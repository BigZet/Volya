import {saves,archive,notebooks} from './saves'
import {hangars,tryHall} from './hangars'
import {Aviary} from './aviary'
import {prepareBirds} from './rig'
let aviary
import {birds} from './shared'
import {$,I,K,btn,square,sub,title,safe,toast,get,set,prefs,persist,iconMotion,showBox,hideBox,options,medals,guide,pickBird,bio} from './ui'
import {startSound,sfx,volumes,ambient} from './sound'
import {Session} from './session'

const back=$('#back'),screen=$('#screen'),modal=$('#modal'),stage=$('#stage'),wipe=$('#wipe')
const link=new URLSearchParams(location.search)
let invite=(link.get('room')||'').slice(0,5).toUpperCase()
if(link.has('lab')&&/^[1-3]$/.test(invite))invite=''
let page='',name=get('nick',''),code=invite,bird=get('bird',0),skin=get('skin',0),prize=get('unlock','')
let session,socket,netData,rejoin=false,tries=0,retryTimer
if(!prize&&bird===5)bird=0
const json=x=>JSON.stringify(x)
const settings={settings:options,medals,guide}
const titleFeather='<svg class="flair" viewBox="0 0 64 154" fill="#ffca3e"><path d="M8 108C6 89 4 72 12 52l9-6-8 1C22 27 40 10 61 2c2 14-1 32-6 47L43 61l10-4c-2 7-7 15-11 22L26 88l12-3c-8 12-20 20-26 24C23 73 41 43 50 27 27 52 16 83 8 108Z"/><path d="M4 121 26 118l-6 23-23 2Z"/></svg>'
function tools(){
 return '<nav class="util">'+square('mute',prefs.mute?'volume-x':'volume-2',prefs.mute?'Включить звук':'Выключить звук')+square('fullscreen',document.fullscreenElement?'minimize':'maximize','Во весь экран')+square('settings','settings','Настройки')+'</nav>'
}
function home(){
 page='home';back.className='';screen.hidden=false;back.hidden=false;stage.hidden=true
 screen.innerHTML=tools()+'<div class="home"><div class="eyebrow">Кооперативное приключение</div><h1 class="logo"><img src="title.svg" alt="На волю!">'+titleFeather+'</h1><div class="actions">'+btn('new','play','Создать игру','gold',I('chevron-right'))+btn('join','users-round','Войти по коду','',I('chevron-right'))+btn('hangars','wind','Тестовые комнаты','',I('chevron-right'))+'</div></div>'+
 '<div class="home-foot"><button data-do="guide">'+I('book-open')+'Как играть</button><i class="sep"></i><button data-do="birds">'+I('feather')+'Птицы</button><i class="sep"></i><button data-do="medals">'+I('trophy')+'Достижения</button><span class="cap">'+I('users-round',19)+'<b>1–6 игроков</b></span></div>'
 const old=last()
 if(saves().length)$('.home-foot').insertAdjacentHTML('afterbegin','<button data-do="saves">'+I('book-marked')+'Путешествия</button><i class="sep"></i>')
 if(old&&!invite){
  $('.actions').insertAdjacentHTML('afterbegin',btn('resume','rotate-ccw','Вернуться в '+safe(old.code),'gold',I('chevron-right')))
  $('[data-do="new"]').classList.remove('gold')
 }
}
function last(){return saves()[0]}
let prewarmed
function prewarm(){
 if(prewarmed)return
 const slide=prewarmed=new Image()
 slide.src='art/passage0.webp'
 prepareBirds().catch(()=>{prewarmed=null})
}
function setup(join){
 prewarm()
 page=join?'join':'new';back.className='blur'
 screen.innerHTML='<section class="center"><div class="box wide">'+square('back','x','В меню','close')+title('feather','Выберите птицу',join?'Войти в стаю':'Новая игра • 1–6 игроков')+pickBird(bird,prize,skin)+
 '<form id="profile" class="inputs"><label>Имя птицы<input autocomplete="off" spellcheck="false" maxlength="16" value="'+safe(name)+'" id="nick" placeholder="Кеша"></label>'+
 (join?'<label>Код комнаты<input autocomplete="off" spellcheck="false" maxlength="5" id="code" class="code" value="'+safe(code)+'" placeholder="ABCDE"></label>':'')+
 btn('connect','',join?'Войти в игру':'Создать комнату','gold',I('arrow-right'))+'</form></div></section>'
 if(join&&!code)$('#code').focus()
}
function lockUI(){
 const nick=$('#nick'),c=$('#code')
 if(nick)name=nick.value.trim()
 if(c)code=c.value.trim().toUpperCase()
}
function select(n){
 lockUI();if(bird!==n)skin=0;bird=n
 setup(page==='join')
 if(n!==5||prize)sfx('call',n,.55)
 const b=$('[data-do="connect"]');if(b)b.disabled=bird===5&&!prize
}
function send(m){if(socket?.readyState===1)socket.send(json(m))}
function reset(){
 if(session&&netData){
  archive(netData,session,true);bird=session.b;skin=session.skin
  name=netData.name||name
 }
 clearTimeout(retryTimer)
 wipe.hidden=true
 if(socket){socket.onclose=null;socket.close();socket=null}
 if(session){session.destroy();session=null}
 if(document.pointerLockElement)document.exitPointerLock()
 try{sessionStorage.removeItem('lastVolya')}catch{}
 history.replaceState({},'',location.pathname)
 netData=null;invite='';code='';tries=0;hideBox();home()
}
function loading(text,help='',s=null,from=-1){
 wipe.hidden=false;wipe.style.opacity='1'
 wipe.classList.toggle('travelling',!!s)
 if(!s){wipe.innerHTML=I('loader-circle',38)+'<h3>'+text+'</h3><small>'+help+'</small>';return}
 const z=s.zone,atSea=z===2&&from===1,fresh=z===0&&!s.open
 const area=atSea?'Рейс МРС-17':fresh?'С добрым утром!':['Дом смотрителя','Петербург','Старый сад'][z]
 const tip=atSea?'Три недели на «Заре». Стая объела полтрюма лимонов и научилась ругаться как боцман.':fresh?'Соседняя жёрдочка пуста уже три дня. За окном кто-то подаёт сигнал.':[
 'Кот по-прежнему охраняет стол. А дверцу клетки на этот раз оставим открытой.',
 s.postal?.sorted?'На почтамте считают марки. Во дворах шепчутся о кладе. На пристани ждут следующего рейса.':'Впереди почтамт. Бруно оставил нам конверт, но сначала надо понять, кому достанутся остальные.',
 'Местные говорят, на рассвете у водопада слышно, как кто-то зовёт стаю по именам.'
 ][z]
 const part=atSea?'Из Петербурга в Старый сад':'Глава '+(z+1)+'  /  '+['Квартира','Город','Заповедник'][z]
 wipe.innerHTML='<div class="passagePic" style="background-image:url(art/passage'+(atSea?3:z)+'.webp)"></div><div class="passageShade"></div>'+
 '<div class="passageStory"><b>'+I(atSea?'ship':z===2?'tree-palm':z===1?'mail':'feather',22)+' '+part+'</b><h2>'+area+'</h2><p>'+tip+'</p></div>'+
 '<div class="passageLower"><div class="passageMeter" role="progressbar" aria-label="Загрузка главы" aria-valuemin="0" aria-valuemax="100"><i></i></div><b>'+I('loader-circle',20)+'<span>'+text+'</span></b><small>'+help+'</small></div>'
}
function progress(x){
 const bar=$('#wipe .passageMeter')
 if(!bar)return
 bar.firstElementChild.style.transform='scaleX('+x+')'
 bar.setAttribute('aria-valuenow',Math.round(x*100))
}
function phase(text,tip,x){
 if(x)progress(x)
 let b=$('#wipe .passageLower b span'),p=$('#wipe .passageLower small')
 if(b)b.textContent=text
 if(p&&tip)p.textContent=tip
}
function done(){
 progress(1);wipe.style.opacity='0';setTimeout(()=>{if(wipe.style.opacity==='0')wipe.hidden=true},360)
}
function fail(err){
 if(!session){wipe.hidden=true;if(socket){socket.onclose=null;socket.close();socket=null}if(rejoin)reset()}
 else reset()
 toast(err,'triangle-alert',5800)
}
function connect(d,restore=false){
 if(socket){socket.onclose=null;socket.close()}
 rejoin=restore;netData=d
 loading(restore?'Возвращаемся в стаю':'Собираем стаю',restore?'Восстанавливаем связь…':'Готовим квартиру к побегу…')
 let ws=socket=new WebSocket((location.protocol==='https:'?'wss://':'ws://')+location.host+'/flock')
 let timeout=setTimeout(()=>{if(ws===socket&&ws.readyState!==1)ws.close()},9000)
 ws.onopen=()=>{clearTimeout(timeout);send({...d,link:session?d.link:undefined,t:'join',hat:get('hat',0),art:get('art',null),tickets:get('tickets',[])})}
 ws.onmessage=e=>{
  if(socket!==ws)return
  let m=JSON.parse(e.data)
  if(m.t==='error'){fail(m.text);return}
  if(m.t==='hello'){
   tries=0
   if(m.prize){prize=m.prize;set('unlock',prize)}
   netData={...d,token:m.token,code:m.code,time:Date.now(),bird:m.bird,skin:m.skin}
   // Only a transient network retry carries the live socket identifier.
   // The journal and the URL identify a saved game, never a live socket.
   Object.defineProperty(netData,'link',{value:m.link})
   try{sessionStorage.setItem('lastVolya',json(netData))}catch{}
   screen.hidden=true;back.hidden=true;stage.hidden=false;page='game'
   try{
    if(!session)session=new Session({send,reset,loading,done,phase,progress})
    session.receive(m);archive(netData,session,true)
   }catch(err){
    console.error(err);fail('Не удалось создать 3D-сцену. Проверьте WebGL 2 и аппаратное ускорение.');return
   }
   if(__DEV__)window.play=session
   return
  }
  if(m.t==='prize'){prize=m.prize;set('unlock',prize)}
  session?.receive(m)
  if(['zone','profile','info','saved','state'].includes(m.t))archive(netData,session,m.t==='saved')
 }
 ws.onclose=e=>{
  if(ws!==socket)return
  socket=null
  if(e.code===4001){fail('Связь восстановлена в другом окне.');return}
  if(!session||tries>7){fail('Связь с сервером потеряна. Попробуйте открыть игру ещё раз.');return}
  loading('Связь со стаей потеряна','Пробуем подключиться снова…')
  retryTimer=setTimeout(()=>connect(netData,true),Math.min(6000,650*++tries))
 }
}
function preview(i=bird){
 page='birds';back.hidden=true
 const exit=(n,k)=>{
  aviary?.destroy();aviary=null
  if(location.search.includes('birds'))history.replaceState({},'',location.pathname)
  if(n!==undefined){bird=n;skin=k;back.hidden=false;setup(false)}
  else home()
 }
 try{aviary=new Aviary(screen,i,skin,!!prize,exit)}catch(err){console.error(err);exit();toast('Не удалось открыть 3D-просмотр. Проверьте WebGL 2.')}
}
function go(id,e){
 if(aviary){aviary.click(id);return}
 if(id==='birds'){preview();return}
 if(!id)return
 if(id==='mute'){prefs.mute=!prefs.mute;persist();volumes();home();return}
 if(id==='fullscreen'){
  const r=document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()
  r?.catch(()=>toast('Полный экран недоступен'));return
 }
 if(page==='game'){session?.click(id,e);return}
 if(page==='home'&&!modal.hidden&&$('.flightHalls')&&tryHall(id,b=>{hideBox();preview(b)}))return
 if(id==='hangars'){hangars(bird,skin);return}
 if(id in settings){showBox(settings[id](),id==='settings'?'medium':'wide');return}
 switch(id){
 case'new':case'join':setup(id==='join');break
 case'close':hideBox();break
 case'back':lockUI();home();break
 case'saves':notebooks();break
 case'resume':if(last()){hideBox();connect(last(),true)}else home();break
 case'connect':
  lockUI()
  if(page==='join'&&!/^[A-Z2-9]{5}$/.test(code)){toast('Введите пять символов кода комнаты.');$('#code').focus();return}
  if(bird===5&&!prize){toast('Сначала соберите детали на верстаке.');return}
  name=name||'Кеша';set('nick',name);set('bird',bird);set('skin',skin)
  connect({name,bird,skin,code:page==='join'?code:'',prize});break
 default:
  if(id.startsWith('load')){let record=saves()[+id.slice(4)];if(record){hideBox();connect(record,true)};return}
  if(id.startsWith('bird'))select(+id.slice(-1))
  if(id.startsWith('skin')){skin=+id.at(-1);select(bird)}
 }
}
document.addEventListener('submit',e=>{e.preventDefault();if(e.target.id==='profile')go('connect',e)})
document.addEventListener('pointerdown',()=>{startSound()},{passive:true})
document.addEventListener('click',e=>{
 const t=e.target.closest('button')
 if(!t){if(e.target===modal&&$('.box .close'))go('close',e);return}
 e.preventDefault()
 if(!t.disabled)sfx('tick')
 if(t.dataset.value!==undefined){
  const k=t.parentElement.dataset.pref;prefs[k]=+t.dataset.value;persist();iconMotion();session?.applyPrefs()
 }else go(t.dataset.do,e)
})
document.addEventListener('pointerover',e=>{let a=e.target.closest('button');if(a&&!a.contains(e.relatedTarget))sfx('hover')})
document.addEventListener('input',e=>{
 if(e.target.id==='code')e.target.value=e.target.value.toUpperCase().replace(/[^A-Z0-9]/g,'')
 if(e.target.type==='range'){
  const k=e.target.dataset.pref;prefs[k]=+e.target.value;e.target.nextElementSibling.textContent=prefs[k]
  persist();volumes();session?.applyPrefs()
 }
})
document.addEventListener('fullscreenchange',()=>{if(page==='home')home()})
window.addEventListener('keydown',e=>{
 if(session)return
 startSound()
 if(aviary){aviary.key(e);return}
 if(e.code==='Escape'){if(!modal.hidden)hideBox();else if(page!=='home')go('back')}
 if(page==='home'&&e.code==='Enter'&&modal.hidden&&!e.target.closest('button'))go('new')
})
for(let i=0;i<44;i++){
 let el=document.createElement('i');el.style.cssText='left:'+Math.random()*89+'%;animation-duration:'+(11+Math.random()*18)+'s;animation-delay:-'+Math.random()*25+'s;filter:blur('+Math.random()*1.8+'px)'
 $('#dust').append(el)
}
setInterval(()=>{if(!session)ambient(-1)},210)
home()
if(invite)setup(true)
else if(new URLSearchParams(location.search).has('birds'))preview(Math.min(5,Math.max(0,Math.floor(+new URLSearchParams(location.search).get('birds')||0))))
