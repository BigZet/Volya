import {I,K,safe} from './ui'
import {V} from './geo'
import {diveName,coordinate,depth,clamp,distance,paint} from './diveRules'
import {SonarChart,flagLocation} from './diveChart'
import {helmReadings,makeOrder,actionKeys,digit,metres} from './diveHelm'
import {diveSheet,fleet,flagButtons} from './diveSheet'
const stamp=(node,text='')=>{if(node.dv!==text){node.dv=text;node.innerHTML=text}}
const {abs}=Math
export class DiveHud{
 constructor(m){
  this.m=m;this.root=m.g.overlay.root
  this.node=document.createElement('div')
  this.node.id='diveOverlay';this.node.hidden=true
  this.node.innerHTML='<div class="dvPanel"></div><div class="dvMeters"></div><div class="dvCue"></div><div class="dvKeys"></div>'+
   '<div class="dvTargets"></div><div class="dvChart"><header></header><canvas width="1050" height="376"></canvas>'+
   '<footer>'+flagButtons()+'<section></section></footer></div><div class="dvFilm"></div><div class="dvMat"></div><div class="dvNote"></div>'
  this.root.append(this.node)
  for(const name of ['Panel','Meters','Cue','Keys','Targets','Chart','Film','Mat','Note'])this[name]=this.node.querySelector('.dv'+name)
  this.map=new SonarChart(this.Chart.querySelector('canvas'))
  this.map.canvas.addEventListener('pointerdown',e=>{
   if(e.button===0&&m.chart&&!m.sheet&&m.u)m.send('flag',{i:0,...flagLocation(this.map.canvas,e)})
  })
  this.offer=document.createElement('button')
  this.offer.className='dvOffer';this.offer.hidden=true
  this.root.append(this.offer)
  this.ttl=this.next=0;this.pins=[]
 }
 note(word,icon='info',duration=2184){
  stamp(this.Note,I(icon,18)+'<b>'+safe(word)+'</b>')
  this.ttl=this.m.g.now()+duration
  this.Note.hidden=false
 }
 prompt(){
  const m=this.m,{g}=m
  const allowed=m.free()&&!g.dialog&&!g.story
  const invite=allowed&&m.offered()
  const near=allowed&&m.near
  this.offer.hidden=!near&&!invite
  if(this.offer.hidden)return
  this.offer.dataset.do='dive:open'
  this.offer.classList.toggle('near',!!near)
  stamp(this.offer,I('anchor',22)+'<span><b>'+diveName+'</b><small>'+
   (invite?safe(invite.by)+' зовёт в глубину · '+invite.n+' / 6':'Батискафы · 1–6 пилотов')+'</small></span>'+K(near?'E':'U'))
 }
 set(panel,active){
  this.node.hidden=!active;this.offer.hidden=true
  this.root.classList.toggle('dvOn',active)
  this.node.classList.toggle('dvPaper',!!panel)
  this.Mat.hidden=!panel;this.next=0;this.panelId=''
  if(!panel)stamp(this.Mat)
  if(!active)this.ttl=0
 }
 panel(){
  const m=this.m,d=m.d
  const key=[d?.sid,m.sheet,m.page,m.print,!!m.pencil,m.sheet==='inquest'?[...m.notes].join(';'):'',
   d?.leader,d?.trip,d?.hard,d?.crew.map(u=>u.id+(u.offline?'o':u.signature?'s':u.watch?'w':'')).join('.'),
   d?.judge?.revision,d?.judge?.signal?.until,d?.cargo?.liftedBy?.length,d?.album.filter(v=>v.by).length].join('|')
  if(!d||key===this.panelId)return
  this.panelId=key
  const scroll=this.Mat.firstChild?.scrollTop||0
  stamp(this.Mat,diveSheet(m))
  if(this.Mat.firstChild)this.Mat.firstChild.scrollTop=scroll
 }
 project(marks,u){
  const g=this.m.g,cam=this.m.aqua.cam
  const W=g.width,H=g.height,screen=V()
  let count=0
  for(const point of marks){
   const {q,color,prime,tag}=point
   const gap=distance(q,u.q)
   screen.fromArray(q);screen.y+=point.offset
   screen.applyMatrix4(cam.matrixWorldInverse)
   const behind=screen.z>-.01
   if(behind)screen.z=-Math.max(.01,screen.z)
   screen.applyMatrix4(cam.projectionMatrix)
   let x=screen.x,y=-screen.y
   const off=behind||abs(x)>.872||abs(y)>.609
   if(off&&!prime&&tag!=='flag')continue
   if(off&&behind&&abs(x)<.68&&abs(y)<.41)x=x<0?-1:1
   const dir=Math.atan2(y*H,x*W)
   if(off){
    const scale=Math.min(.852/(abs(x)||.001),.543/(abs(y)||.001))
    x*=scale;y*=scale
   }
   let node=this.pins[count++]
   if(!node){
    node=document.createElement('div');this.pins.push(node)
    this.Targets.append(node)
   }
   const show=!!point.text&&(prime||tag||gap<7.64)
   const arrow=off?'<i style="transform:rotate('+dir+'rad)">'+I('chevron-right',18)+'</i>':''
   const short=prime&&!u.line&&gap>.86
   stamp(node,'<b>'+I(point.icon,prime?17:14)+'</b>'+arrow+(show?'<span>'+safe(point.text)+
    (short?' · '+metres(gap):'')+'</span>':''))
   node.className=(prime?'dvFocus ':'')+(tag||'')
   node.style.setProperty('--pin',color)
   node.style.transform='translate3d('+Math.round((1+x)*W*.5)+'px,'+Math.round((1+y)*H*.5)+'px,0)'
   node.hidden=false
  }
  for(let i=count;i<this.pins.length;i++)this.pins[i].hidden=true
 }
 update(now){
  const m=this.m,d=m.visual||m.d
  this.Note.hidden=now>this.ttl
  if(!m.busy()){this.prompt();return}
  if(m.sheet){this.panel();return}
  const u=d.crew.find(w=>w.id===m.g.id)
  if(!u||!m.aqua||!m.aqua.d)return
  const feast=d.phase==='feast'
  this.node.classList.toggle('dvFeast',feast)
  if(feast){stamp(this.Film,I('fish',19)+' Ужин на шестерых? Тут уже целая стая!');return}
  if(now>=this.next||this.big!==m.chart){
   this.next=now+72
   this.big=m.chart
   this.node.classList.toggle('dvFull',m.chart)
   const order=makeOrder(d,u,now)
   this.marks=order.marks
   this.Cue.classList.toggle('dvDanger',order.hazard)
   this.Panel.classList.toggle('dvDanger',order.hazard)
   stamp(this.Panel,order.panel)
   stamp(this.Cue,order.cue)
   stamp(this.Keys,actionKeys(d,u,m.aqua.sight.mode))
   stamp(this.Meters,helmReadings(d,u,now))
   this.map.draw(d,u,now,m.chart)
   stamp(this.Chart.firstChild,'<b>'+I('compass',16)+' '+coordinate(u.q)+' · '+digit(depth(u.q))+' м</b><span>'+
    (m.chart?'Щёлкните на карте, чтобы поставить метку':K('Tab')+' Карта')+'</span>')
   if(m.chart)stamp(this.Chart.querySelector('section'),fleet(d))
  }
  if(!m.chart&&this.marks)this.project(this.marks,u)
 }
 destroy(){this.offer.remove();this.node.remove()}
}
