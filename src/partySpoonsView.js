import {ArenaView,cd,stamp} from './partyArenaView'
import {V} from './geo'
import {I,K,face,safe} from './ui'
import {keyCap} from './partyHud'
import {sfx} from './sound'
import {dist,delta,unit,dot,sum} from './partyTracks.js'
import {taggedName,distanceText} from './partyRules.js'
import {spoonProfiles,spoonSigns,spoonLetters,spoonEye,spoonDial,spoonAim,spoonReady,spoonReport,spoonStatements} from './partySpoons.js'
import {CaseProps} from './partySpoonsArt'

const spark='#94ffda',stale='#ffa78e',gold='#ffd988'
const stampMark=(mark,size=19)=>{
 const sign=spoonSigns[mark]
 return sign?'<i class="pSign" style="--seal:'+sign.tone+'" title="'+sign.word+'">'+I(sign.icon,size)+'</i>':'<i class="pSign ghost">?</i>'
}
const scanClock='<aside class="pTumbler" hidden>'+
 '<div class="pDrum"><b></b><div class="pArc"></div><em></em><i></i><strong>'+K('E')+'<u></u></strong></div>'+
 '<div class="pTicker"></div></aside>'
const keyIcon=(letter,text)=>'<span>'+K(letter)+' '+text+'</span>'
const ownCount=a=>a.members.filter(x=>!x.bot&&!x.offline&&!x.left).length
const roleTitle=(spy,bot)=>spy?'Вы сорока':bot?'Сыщики против сороки':'Вы сыщик'
const label=i=>'Ложка '+spoonLetters[i]
const brief=(a,role)=>{
 const team=ownCount(a)>1,d=a.data,report=spoonStatements[a.round-1]||spoonStatements[0]
 if(!role)return ''
 const spy=role.spy
 return '<article class="pInquiry compact'+(spy?' spy':'')+'">'+
  '<header><span>'+I('stamp',18)+' Дело № '+a.round+' / '+a.total+'</span><strong>'+report[0]+'</strong></header>'+
  '<div class="pIdentity"><i>'+I(spy?'drama':'scan-search',32)+'</i><div><h3>'+roleTitle(spy,d.bots)+'</h3><p>'+
  (spy?'Убедите стаю, что ложки стащила другая птица. Действуйте как все.':d.bots?'Ложки утащила одна из четырёх птиц на стойках. Сравните следы с их печатями.':'Ложки стащил кто-то из вас. У сороки есть одна поддельная печать.')+'</p></div></div>'+
  '<ol><li>'+K('E')+'<b>У стойки клюйте в момент, когда стрелка в жёлтом секторе.</b></li>'+
  '<li>'+K(spy?'R':'F')+'<b>'+(spy?'Подделайте знак одной ложки. Облетайте чужие рамки.':'Поставьте рамку на пути к чашке. '+(team?'Пусть напарник пронесёт сквозь неё ложку.':'Пронесите сквозь неё ложку для проверки.'))+'</b></li>'+
  '<li>'+K('ЛКМ')+'<b>Бросьте ложку в чашку. '+(spy?'При голосовании укажите на другого.':'В конце проголосуйте по следам.')+'</b></li></ol>'+
  '<footer>'+keyIcon('Tab','Досье')+keyIcon('Q','Сменить цель')+'</footer></article>'
}
function docket(m,role){
 const {a,g}=m,d=a.data,r=d.found,vote=d.stage==='vote',runoff=d.runoff.length>0,spy=role?.spy
 const picked=role?.vote??-1
 const clue=i=>d.posts[i].shown>=0?d.posts[i].shown:role?.clues?.[i]??-1
 const cols=spoonLetters.map((letter,i)=>'<div><b>'+letter+'</b>'+stampMark(clue(i),22)+(d.posts[i].checked?I('shield-check',13):'')+'</div>').join('')
 const rows=d.suspects.map((p,i)=>{
  const available=!runoff||d.runoff.includes(i)
  const mine=p.id===g.id,cast=vote&&picked===i
  const stolen=!!r&&r.guilty===i,accused=!!r&&r.choice===i&&!stolen
  const pick=vote&&available?K(i+1):stolen?I('drama',22):accused?I('x',20):'·'
  const marks=p.marks.map((n,k)=>{
   const verified=d.posts[k].checked&&clue(k)===n,correct=stolen&&r.fake===k
   return '<div class="'+(verified?'seal-ok':correct?'seal-fake':'')+'">'+stampMark(n)+'</div>'
  }).join('')
  const ballot=r?r.votes.filter(b=>b.index===i).length:0
  return '<button class="pCaseLine'+(stolen?' stolen':'')+(accused?' accused':'')+(cast?' cast':'')+(vote&&!available?' discarded':'')+
    '" '+(vote&&available?'data-do="party-input-suspect-'+i+'" aria-pressed="'+cast+'"':'disabled')+'>'+
    '<span>'+pick+'</span><div>'+face(p.bird,'',g.players.get(p.id)?.skin)+'<strong>'+safe(p.name)+(mine?' <small>вы</small>':'')+'</strong></div>'+
    marks+'<em>'+(r?ballot||'·':cast?I('check',22):'')+'</em></button>'
 }).join('')
 let head='',line='',tail='',result=''
 if(r){
  head=r.solved?'Сороку вычислили!':r.deny?'Не хватило улик':r.tie?'Голоса разделились':'Сорока ускользнула'
  const belongs=safe(d.suspects[r.guilty].name)
  line='Ложки забирает <b>'+belongs+'</b>. '+(r.deny?'Нужны хотя бы две улики.':r.fake>=0?'На ложке '+spoonLetters[r.fake]+' стоял чужой знак.':'Поддельных печатей в деле нет.')
  if(r.solved)line='Ложки стащил попугай <b>'+belongs+'</b>. '+(r.fake>=0?'След '+spoonLetters[r.fake]+' подделан.':'Все собранные следы подлинные.')
  result=r.winners.includes(g.id)?'good':'bad'
  tail='<div class="pBallots">'+r.votes.filter(q=>q.index>=0).map(q=>'<span>'+safe(taggedName(a,q.id))+' '+I('arrow-right',13)+' '+safe(d.suspects[q.index].name)+'</span>').join('')+'</div>'
 }else{
  head=vote?runoff?'Второй тур':'Кто свистнул?':'Сравните печати'
  line=spy?'Не дайте стае выбрать вас. '+(role.inked>=0?'Подмена на ложке <b>'+spoonLetters[role.inked]+'</b>.':'Можно подменить один знак у стойки на '+K('R')+'.'):
      'Следы совпадают с печатями сороки. <b>Один знак может быть чужим.</b> Метки со щитом проверены.'
  if(vote){
   const selected=d.suspects[picked]
   tail='<span>'+I('users-round',16)+' Голоса '+d.votes+' / '+ownCount(a)+'</span><span>'+(selected?'Ваш голос за '+safe(selected.name):'Выберите птицу цифрой или мышью')+'</span>'
  }else tail=keyIcon('Tab','Отпустите, чтобы вернуться')+keyIcon('Q','Следующая ложка')
 }
 return '<article class="pInquiry '+result+(spy?' spy':'')+'">'+
  '<header><span>'+I('notebook-pen',17)+' Дело № '+a.round+'</span><strong>'+roleTitle(spy,d.bots)+'</strong></header>'+
  '<h3>'+head+'</h3><p>'+line+'</p>'+
  '<div class="pCaseTable"><div class="pCaseLine heading"><span>'+I('utensils',20)+'</span><span>Следы на ложках</span>'+cols+'<em>'+(r?I('users',15):'')+'</em></div>'+rows+'</div>'+
  '<footer>'+tail+'</footer></article>'
}
function highlight(h,post,i,now,hard){
 const q=spoonDial(post,i,now,hard),progress=post.hits+'/'+(hard?3:2)
 h.arc.style.transform='rotate('+q.target+'rad)'
 h.drum.style.setProperty('--arc',q.arc+'rad')
 h.needle.style.transform='rotate('+q.angle+'rad)'
 h.drum.classList.toggle('yes',q.match&&now>=post.since)
 stamp(h.hit,progress)
 stamp(h.ticker,'<b>'+label(i)+'</b> · '+(now<h.miss?'Подождите…':q.match&&now>=post.since?'Клюйте!':'Ловите жёлтый сектор'))
 h.drum.classList.toggle('miss',now<h.miss)
}

export class SpoonsView extends ArenaView{
 constructor(m){
  super(m)
  this.layout=spoonProfiles[m.a.zone];this.props=new CaseProps(m)
  this.role=null;this.round=0;this.nextRead=0
  this.dossier=false;this.vote=false
  window.addEventListener('blur',()=>{this.dossier=false},{signal:this.signal.signal})
 }
 start(){
  const h=this.m.hud
  h.pDetail.className='pDetail pCase'
  h.pCross.className='pCross pAim'
  stamp(h.pCross,'<b></b>'+[0,1,2,3].map(n=>'<i style="--i:'+n+'"></i>').join(''))
  stamp(h.pDetail,scanClock+'<div class="pDossier" hidden></div>')
  const el=h.pDetail
  this.sheet=el.querySelector('.pDossier')
  this.clock={root:el.querySelector('.pTumbler'),drum:el.querySelector('.pDrum'),arc:el.querySelector('.pArc'),needle:el.querySelector('.pDrum>i'),
     hit:el.querySelector('.pDrum u'),ticker:el.querySelector('.pTicker'),miss:0}
  this.state()
 }
 state(){
  const {m,g}=this,{a,me}=m,d=a.data
  if(a.round!==this.round){
   this.round=a.round;this.nextRead=0;this.dossier=false
   if(this.role?.round!==this.round)this.role=null
   this.target=me.place%4
  }
  this.props.sync()
  if(d.stage==='vote'&&!this.vote){
   this.vote=true;this.dossier=false;g.release();g.keys.clear()
  }else if(d.stage==='field')this.vote=false
  if(me.post>=0)this.target=me.post
  else if(me.load<0&&!spoonReady(d.posts[this.target]))this.cycle(false)
 }
 help(){
  return 'Найдите стойку по метке. На E запустите замок и клюйте, пока стрелка в секторе. Бросьте ложку в чашку левой кнопкой. На F поставьте рамку на обратном пути. Она проверит знак у напарника, а в одиночку у вас. В досье на Tab сравните следы с подозреваемыми. Нужны две улики, лучше четыре. Сорока может один раз сменить знак на R у стойки или с ложкой в клюве.'
 }
 send(action,p={}){
  this.m.input(action,{round:this.round,...p})
 }
 cycle(force=true){
  const {posts}=this.m.a.data
  if(this.m.me.post>=0){
   if(force)this.send('cancel')
   return
  }
  const i=this.target
  for(let offset=1;offset<=4;offset++){
   const k=(i+offset)%4
   if(spoonReady(posts[k])&&!posts[k].reading){
    this.target=k
    if(force)sfx('switch',0,.52)
    return
   }
  }
  if(force)this.m.hud.toast('Все ложки уже в пути','utensils',gold,840)
 }
 eye(){
  const f=this.g.flight
  return spoonEye(f.p.toArray(),this.m.me.bird,f.fly)
 }
 nearest(){
  const e=this.eye(),d=this.m.a.data
  const held=this.m.me.post
  if(held>=0)return held
  let best=-1,range=this.layout.reach*1.038
  for(let [i,p]of d.posts.entries())if(spoonReady(p)&&!p.reading){
   const r=dist(e,p.q)
   if(r<range){best=i;range=r}
  }
  return best
 }
 aim(){
  const map=this.layout,cam=this.g.aimCam,v=cam.getWorldDirection(V()).toArray(),q=cam.position.toArray(),e=this.eye()
  // Third-person cameras sit behind the beak. Intersect the actual
  // crosshair ray at cup depth before computing the launch direction.
  const k=dot(delta(map.center,q),v)
  const dir=k>.14?unit(delta(sum(q,v,k),e)):v
  const a=spoonAim(map,e,dir)
  const clear=!a.near||this.clearShot(e,map.center)
  return {...a,dir,clear}
 }
 peck(){
  const {a,me,hud}=this.m,d=a.data
  if(a.phase!=='live'||this.dossier)return
  if(me.load>=0){
   const p=d.posts[me.load]
   if(p.shot)return
   const aim=this.aim()
   if(!aim.near){hud.toast('Подлетите ближе к чашке','cup-soda',gold,795);return}
   if(!aim.clear){hud.toast('Чашка за преградой','eye-off',stale,913);return}
   this.send('toss',{dir:aim.dir})
  }else{
   const i=this.nearest()
   if(i<0){hud.toast('Подлетите к стойке','utensils',gold,716);return}
   const post=d.posts[i]
   this.send('tap',{i,hit:post.hits,stamp:post.since,at:this.g.now()})
  }
 }
 button(name,v){
  const d=this.m.a.data
  if(name==='suspect'&&d.stage==='vote')this.send('vote',{index:+v,runoff:Number(!!d.runoff.length)})
 }
 key(code,repeat){
  const {a}=this.m,d=a.data
  if(d.stage==='vote'&&/^(Digit|Numpad)[1-6]$/.test(code)){
   if(!repeat)this.button('suspect',+code.slice(-1)-1)
   return true
  }
  if(code==='Tab'){
   this.dossier=a.phase==='live'
   return true
  }
  if(!['KeyQ','KeyR','KeyE','KeyF'].includes(code))return
  if(repeat||a.phase!=='live'||this.dossier)return true
  if(code==='KeyQ'&&this.m.me.load<0)this.cycle()
  if(code==='KeyE')this.peck()
  if(code==='KeyF')this.send('gate')
  if(code==='KeyR'&&this.role?.spy&&this.role.inked<0)this.send('forge')
  return true
 }
 release(code){if(code==='Tab')this.dossier=false}
 before(dt,input){
  const {m,g}=this
  if(m.a.phase!=='live')return
  if(m.me.post>=0||this.dossier){
   const f=g.flight
   f.v.multiplyScalar(Math.exp(-dt*47))
   f.flaps=f.queued=0
   this.float(dt,{})
   return true
  }
  return this.float(dt,input)
 }

 event(e){
  const {m,g}=this,h=m.hud,own=e.id===g.id
  switch(e.what){
   case'spoon-role':
    if(e.round===m.a.round){this.role=e;this.nextRead=0}
    break
   case'spoon-dial':if(own){this.clock.miss=0;sfx('latch',0,.61)}break
   case'spoon-rattle':
    if(own){this.clock.miss=e.at+474;sfx('fail',0,.62)}
    else h.toast('Грохот у стойки '+spoonLetters[e.i],'bell-ring',stale,881)
    break
   case'spoon-touch':if(own)sfx('switch',0,.86);break
   case'spoon-taken':
    if(own){sfx('open',0,.71);h.toast('Ложка у вас! Летите к чашке','utensils',gold,1324)}
    break
   case'spoon-drop':h.toast(label(e.i)+' вернулась на стойку','rotate-ccw',stale,1045);break
   case'spoon-gate':if(own){h.toast('Рамка установлена','scan-line',spark,924);sfx('power',0,.46)}break
   case'spoon-proved':
    h.toast(label(e.i)+' · знак проверен','shield-check',spark,1090)
    if(own||e.owner===g.id)sfx('bell',0,.66)
    break
   case'spoon-ink':h.toast(label(e.i)+' · след подменён','stamp',stale,1260);sfx('shutter',0,.68);break
   case'spoon-lob':
    if(own){
     sfx(e.hit?'jump':'fail',0,.55)
     if(!e.hit)h.toast('Промах! Попробуйте ещё раз','crosshair',stale,740)
    }
    break
   case'spoon-delivery':{
    const sign=spoonSigns[e.mark]
    h.toast(label(e.i)+' · '+sign.word,sign.icon,sign.tone,1472)
    sfx('bell',0,.68)
    g.effects.burst(V(...this.layout.center),'puff',g.b,10,this.layout.scale)
    break
   }
   case'spoon-return':h.toast('За пределами поиска','map-pinned',stale);break
   case'spoon-trial':
    if(this.role)this.role.vote=-1
    sfx('page',0,.84)
    break
   case'spoon-truth':sfx('latch',0,.64);break
  }
 }
 frame(now,dt){
  const {m,g}=this,{a,me,hud:h}=m,d=a.data
  if(!this.role&&now>=this.nextRead){this.send('read');this.nextRead=now+928}
  this.point=me.load>=0?this.aim():null
  this.props.update(now,dt,this.point)
  const open=this.dossier||d.stage!=='field'||a.phase==='ready'&&a.end>now+2530&&!!this.role
  this.sheet.hidden=!open
  h.el.classList.toggle('pSheetOpen',open)
  if(open&&now>=(this.nextPage||0)){
   stamp(this.sheet,a.phase==='ready'?brief(a,this.role):docket(m,this.role))
   this.nextPage=now+134
  }else if(!open)this.nextPage=0
  this.clock.root.hidden=me.post<0||open
  h.pCross.hidden=me.load<0||open||a.phase!=='live'
  h.pCross.classList.toggle('lock',!!(this.point?.ok&&this.point.near&&this.point.clear))
  if(!this.clock.root.hidden)highlight(this.clock,d.posts[me.post],me.post,now,a.opt.hard)
  if(g.dialog)this.dossier=false
 }
 time(h,now){
  const a=this.m.a,d=a.data,vote=d.stage==='vote',rush=d.rush&&d.complete===3
  const remain=Math.max(0,Math.min(a.end,d.voteLock&&vote?d.voteLock:a.end)-now)
  const title=a.phase==='ready'?'До поиска':vote?d.voteLock?'Последнее слово':'Голосование':d.found?'Вердикт':d.complete===4?'До голосования':rush?'Последняя ложка':'Дело '+a.round+' / '+a.total
  h.time(title,remain,false,remain<7900&&a.phase==='live')
  if(d.stage==='field')h.count(now,'Вперёд!')
 }
 hud(h,now){
  const {m,g}=this,{me,a}=m,d=a.data,map=this.layout
  if(d.stage!=='field')return
  const spy=this.role?.spy,role=spy?'Сорока':'Сыщик',all=d.posts
  const top=role+' · '+d.complete+' / 4 ложек'
  const held=me.load>=0,tuning=me.post>=0,i=held?me.load:tuning?me.post:this.target
  const current=all[i],near=this.nearest()
  stamp(h.pStand,all.map((post,j)=>{
   const sign=spoonReport(post)
   const by=post.carrier||post.reading
   const info=sign?sign.word:by?(by===g.id?'Вы':taggedName(a,by)):post.area
   const glyph=post.checked?'shield-check':sign?sign.icon:post.shot?'send':post.carrier?'utensils':post.reading?'key-round':j===i?'navigation':'map-pin'
   const tone=sign?sign.tone:post.checked?spark:j===i?gold:'#c2d3cf'
   return '<span class="'+(j===i?'own':'')+'" style="--pilot:'+tone+'"><i>'+spoonLetters[j]+'</i><b>'+safe(info)+'</b><em>'+I(glyph,16)+'</em></span>'
  }).join(''))
  let line='',shortcut=''
  if(me.awayAt){
   h.action('Вернитесь к чашке','До возврата '+cd(me.awayAt,now)+' с',null,top)
   line='Вы покинули район поиска'
  }else if(tuning){
   h.action('Поймайте стрелку','Каждый щелчок меняет направление.',current.hits/(a.opt.hard?3:2),top)
   shortcut=keyCap('Q','отпустить')
  }else if(held){
   const aim=this.point||this.aim(),time=cd(me.stamp,now)
   const next=current.shot?'Ложка в полёте':!aim.near?'К чашке · '+distanceText(aim.range):!aim.clear?'Облетите преграду':aim.ok?'Бросайте в чашку':'Цельтесь в чашку'
   h.action(next,label(i)+' · '+time+' с до возврата',(me.stamp-now)/(a.opt.hard?24700:33300),top)
   line=current.shot?'':aim.near&&aim.clear?aim.ok?K('ЛКМ')+' Бросить':'Поймайте чашку в прицел':current.checked?I('shield-check',17)+' След проверен':'Бирюзовая рамка проявит подлинный след'
  }else if(near>=0){
   h.action(label(near)+' · '+all[near].area,'Откройте замок у стойки.',d.complete/4,top)
   line=K('E')+' Открыть замок'
  }else if(!spoonReady(current)||current.reading){
   h.action(d.complete===4?'Все улики в деле':'Ждите напарников','Сравните следы с печатями в досье.',d.complete/4,top)
   line=K('Tab')+' Досье'
  }else{
   const distance=dist(this.eye(),current.q)
   h.action(label(i)+' · '+distanceText(distance),current.area+' · Летите к стойке',d.complete/4,top)
   line=d.complete<2?'Соберите хотя бы две улики':d.complete===3?'Остался последний след!':'Уже можно судить. Ищем ещё?'
  }
  h.line(line)
  const gate=me.gate?keyCap('F','рамка ×'+me.gate):''
  const cheat=spy&&this.role.inked<0?keyCap('R','подмена'):''
  if(!shortcut&&!held)shortcut=keyCap('Q','цель')
  h.control(keyCap(held?'ЛКМ':'E',held?'бросок':'клюнуть')+shortcut+(tuning?'':gate)+cheat+keyCap('Tab','досье'))
 }
 scan(o){
  const {m,g}=this,{a,me}=m,d=a.data,map=this.layout
  if(a.phase!=='live'||this.dossier||me.post>=0)return
  const e=this.eye()
  if(me.awayAt||me.load>=0){
   const ready=this.point?.near&&this.point.clear
   if(me.awayAt||!ready)o.pin('pTeacup',map.center,'cup-soda','Чашка','pPartySpoon',true)
   if(me.load>=0&&!d.posts[me.load].checked){
    const multi=ownCount(a)>1
    let best=null,distG=Infinity
    for(const gate of d.gates)if(gate.id!==g.id||!multi){
     const x=dist(e,gate.q)
     if(x<distG){distG=x;best=gate}
    }
    if(best&&distG>map.ring*1.6)o.pin('pXray',sum(best.q,[0,map.ring,0]),'scan-line','Проверка','pPartyHome')
   }
   return
  }
  const i=this.target,post=d.posts[i]
  if(spoonReady(post)&&!post.reading){
   const close=dist(e,post.q)<map.reach
   if(!close)o.pin('pSpoon'+i,sum(post.q,[0,map.height*.94,0]),'utensils',label(i),'pPartySpoon',true)
  }
 }
 destroy(){
  this.props.destroy()
  super.destroy()
 }
}
