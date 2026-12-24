import {cast} from './flight'
import {group,V,box,plane,rod,pack} from './geo'
import {I,btn,K,safe,toast} from './ui'
import {refresh} from './dialogs'
import {sfx} from './sound'
import {mouth} from './cargo'
import {sorting} from './sorting'
import {arcAt,letterArc,boxAt,roofPosts,progressOf,parcel} from './postalRules'
import {mailProps} from './postalArt'

const {hypot,min,max}=Math
function obstructed(f,arc){
  let start=V(...arc.origin),end=V(),travel=V()
  const checks=7
  for(let t=1;t<=checks;t++){
    end.fromArray(arcAt(arc,arc.duration*(t/checks)*.982))
    travel.copy(end).sub(start)
    let length=travel.length()
    if(length>.02&&cast(f.boxes,f.limits,start,travel.normalize(),length,.014)+.002<length)return true
    start.copy(end)
  }
  return false
}
function courierPouch(world){
 const c=group(world.live)
 const a=group(c,0,-.026,-.011)
 box(a,0,0,0,.113,.066,.0049,0xffecc1,.002)
 box(a,.034,.015,-.0029,.026,.025,.0015,0x296b89)
 box(a,.034,.015,-.0039,.021,.02,.001,0xb84b30)
 for(let k=0;k<10;k++){
   for(let j of [-1,1])box(a,-.049+k*.0106,.03*j,-.00266,.004,.005,.00075,k%2?0x285f87:0xb84026).rotation.z=-.3
 }
 for(let s of [-1,1])rod(a,[s*.056,.032,.0025],[0,.001,.003],.00068,0xb98654)
 c.visible=false;return pack(c)
}
export function postal(g){
 const sort=sorting(g)
 const bar=document.createElement('div');g.overlay.root.append(bar);bar.className='poHud';bar.hidden=true
 let art=null,parcels=[],holding=false,until=0,html='',aim=null
 const mine=()=>g.s.postal.delivery.indexOf(g.id)
 const valid=()=>g.s?.zone===1&&g.s.postal?.sorted
 const idle=()=>g.wx?.busy()||g.dialog||g.story||g.party?.busy()||g.rides?.busy()||g.alley?.busy()||g.quay?.busy()||g.darkroom?.active()
 function send(a,q={}){g.send({t:'postal',a,...q})}
 function load(w){
   if(w.zone!==1)return
   art=mailProps(w)
   parcels=roofPosts.map(()=>courierPouch(w))
 }
 function clear(){art=null;parcels=[];bar.hidden=true;holding=false;aim=null;until=0;html=''}
 function state(prev){
   sort.state(prev)
   if(!valid())return
   let d=g.s.postal,i=mine()
   if(i!==prev.postal?.delivery?.indexOf(g.id)){holding=false;aim=null;until=0;g.track=null}
   if(d.sorted&&!prev.postal?.sorted||parcel(g.s)&&progressOf(prev.postal)<6)g.track=null
 }
 function visit(i){
   let [x,y,z]=boxAt(i)
   return g.flight.p.distanceTo({x,y,z})
 }
 function before(dt,input){
    if(!holding||!art||idle())return
    const f=g.flight
    // A short braking hover. Fine aim stays under mouse control while
    // gravity and wing strokes continue to shape the flight.
    if(f.fly){
      input.forward=0;input.right=0;input.run=false
      f.v.x*=Math.exp(-7.47*dt);f.v.z*=Math.exp(-7.47*dt)
      f.v.y*=Math.exp(-19*dt)
      if(!input.up&&!input.down&&f.v.y<-.268&&!f.severelyTired){f.queued=true;f.assisted=true}
    }
 }
 function calc(i){
    const f=g.flight
    let arc=letterArc(i,f.p.toArray(),f.yaw,f.pitch,g.now(),g.s.postal.handed[i])
    if(!arc.issue&&obstructed(f,arc)){arc.hit=false;arc.issue='Путь закрыт. Смените ракурс.'}
    return arc
 }
 let cameraLift=0
 function camera(dt){
   if(!art)return
   cameraLift+=(Number(holding)-cameraLift)*(1-Math.exp(-11*dt))
   if(cameraLift<.001||idle())return
   const cam=g.cam
   cam.rotateX(cameraLift*.142)
   cam.updateMatrixWorld()
 }
 function frame(dt){
    if(!art||!g.flight)return
    let d=g.s.postal,now=g.now(),i=mine(),stop=!!(idle()||!valid()||i<0)
    const far=i>=0&&visit(i)>28
    if(stop||far)holding=false
    aim=holding?calc(i):null
    art.draw(d,i,g.flight.p,g.t,now,aim,stop)
    for(let j=0;j<6;j++){
      const obj=parcels[j],id=d.delivery[j],bird=g.players.get(id)?.actor
      obj.visible=!!(bird&&bird.head&&bird.obj.visible&&!g.party.busy()&&(id!==g.id||until<now))
      if(obj.visible){
        mouth(bird,obj.position);bird.head.getWorldQuaternion(obj.quaternion)
        obj.rotateX(.197*Math.sin(g.t*4.37)+.278+(bird.air||0)*.52)
      }
    }
    bar.hidden=!!(stop||far)
    if(bar.hidden)return
    const text=aim?(aim.issue?aim.issue:aim.hit?'Отпускайте!':Math.abs(aim.point[1]-boxAt(i)[1])>.11?'Приподнимите клюв':'Ведите дугу в корзину'):
      now<until?'Письмо в полёте':K('E')+' Держите, чтобы прицелиться'
    const line=aim?I('wind',16)+' '+hypot(...aim.wind).toFixed(1).replace('.',',')+' м/с · Мышью меняйте угол':K('Y')+' Почта '+(g.players.size>1?K('F')+' Передать':'')
    const next='<strong class="'+(aim?.hit?'poHit':'')+'">'+text+'</strong><span>'+line+'</span>'
    if(html!==next){html=next;bar.innerHTML=next}
 }
 function key(e,down){
    if(!art||!valid())return
    const i=mine()
    if(e.code==='KeyY'&&down&&!e.repeat){
       if(g.dialog==='airmail')g.dismiss()
       else if(!idle())g.show('airmail')
       else return
       e.preventDefault();return true
    }
    if(i<0||idle())return
    if(e.code==='KeyF'&&down&&!holding&&g.players.size>1&&!g.focus&&g.now()>=until){
      if(!e.repeat){g.network();send('pass')}
      e.preventDefault();return true
    }
    if(e.code!=='KeyE')return
    if(down){
      if(e.repeat)return holding
      if(visit(i)>28||g.focus&&g.focus!=='mailSlot'+i)return
      if(g.now()<until)return true
      holding=true
    }else{
      if(!holding)return
      holding=false
      const arc=calc(i)
      if(arc.issue){toast(arc.issue,'mail');return true}
      g.network();send('toss',{yaw:g.flight.yaw,pitch:g.flight.pitch})
      until=g.now()+215
    }
    e.preventDefault();return true
 }
 function receive(m){
    if(!art)return
    if(m.t==='postToss'){
      art.toss(m.arc)
      if(g.id===m.id){sfx('page',0,.82);until=m.arc.time+m.arc.duration*1000+45;g.act('peck')}
    }else if(m.t==='postPass'){art.pass(m,g.now());sfx('page',0,.571)}
    else if(m.t==='postStart'){
      if(g.dialog==='airmail')g.dismiss()
      g.track=null
      toast('Письмо на крышу · '+roofPosts[m.i][0]+'  ·  Y — маршрут','mail')
    }else if(m.t==='postNote'){
      if(m.bad)sfx('fail',0,.514)
      else if(m.won){sfx('catch');toast((m.plus?'Точно в цель! ':'')+roofPosts[m.i][4],'mail-open',6930)}
      else{until=0;sfx('fail',0,.621);toast('Мимо на '+m.miss.toFixed(1).replace('.',',')+' м. Попробуйте ещё раз.','mail')}
    }else return
    return true
 }
 function hide(id){if(id.startsWith('mailSlot')&&g.s.zone===1)return !valid()||mine()!==+id.at(-1)||holding}
 function scan(o){
    if(art&&holding&&aim&&!idle())o.pin('postal',boxAt(aim.i),'mail','','dot')
 }
 function verb(id){if(id==='letterpress')return valid()?'Забрать почту':'Разобрать письма';if(id.startsWith('mailSlot'))return 'Отлетите на 5–15 м'}
 function objective(){
    if(g.s.zone!==1)return
    const d=g.s.postal
    if(!d.sorted)return ['Синий почтовый ящик','Бруно оставил письмо на почтамте. Ящик на стене справа от входа.',['letterpress']]
    const i=mine()
    const n=progressOf(d)
    if(i>=0)return [roofPosts[i][0]+'  ·  Почта '+n+'/6','С высоты крыши зажмите E и нацельтесь в корзину. Список писем на Y.',['mailSlot'+i]]
    if(n<6&&d.delivery.includes(''))return ['Воздушная почта  ·  '+n+'/6','Нажмите Y и возьмите письмо. Каждый может выбрать свой адрес.',[]]
 }
 return {...sort,load,camera,state,frame,before,key,clear,verb,receive,hide,objective,scan}
}
