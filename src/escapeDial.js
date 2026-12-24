import {jobs,clockSteps,match,nearest} from './escapeRules.js'

export function movements(state,hands,now){
 const time=(now-state.start)/state.duration
 // A short overshoot then recoil, like a gear engaging a spring detent.
 const t=Math.max(0,Math.min(1,time))-1
 const k=1+2.22*t*t*t+1.22*t*t
 const pose=state.from.map((v,i)=>v+(state.to[i]-v)*k)
 if(match(state.target,hands))return pose
 const increments=hands.map((v,i)=>nearest(v-state.target[i],12))
 const gear=clockSteps(state.target,hands)
 state.from=pose
 state.to=state.to.map((v,i)=>v+(i<3?increments[i]*30:gear[i-3]*30))
 state.target=hands.slice()
 state.start=now
 state.end=now+state.duration;state.moving=true
 return pose
}
export function readDial(ctx){
 const {local,x,n,id}=ctx
 const values=[...x.hands.map(k=>k*30),0,60,-60]
 const state=local.dial??={from:values,to:values,target:x.hands.slice(),duration:window.matchMedia('(prefers-reduced-motion:reduce)').matches?1:202,start:0,end:0,choice:-1}
 const controls=jobs(x,n)
 state.owned=controls.map(s=>s===id)
 if(!state.owned[state.choice])state.choice=state.owned.indexOf(true)
 const current=movements(state,x.hands,performance.now())
 return {choice:state.choice,current}
}
export function selectDial(ctx,k){
 const dial=ctx.local.dial
 if(!dial?.owned[k])return false
 dial.choice=k
 if(dial.host){
  for(let row of dial.host.querySelectorAll('[data-es-rotor]')){
   const active=+row.dataset.esRotor===k
   row.classList.toggle('selected',active)
   row.querySelector('button.esRotor')?.setAttribute('aria-pressed',String(active))
  }
 }
 return true
}
function turn(ctx,k,sign){
 const {g}=ctx
 const x=g.s.escape,site=x?.stations[g.id]
 if(!site||x.ready||!x.decoded||jobs(x,g.players.size)[k]!==site)return
 if(selectDial(ctx,k))ctx.send('turn',[k,sign])
}
export function clockKey(ctx,code,down){
 const fx=ctx.local.dial
 if(!fx||fx.choice<0)return
 if(['ArrowRight','ArrowLeft'].includes(code)){
  if(down)turn(ctx,fx.choice,code==='ArrowRight'?1:-1)
  return true
 }
 if(/^Digit[1-3]$/.test(code)){
  if(down)selectDial(ctx,+code.at(-1)-1)
  return true
 }
}
const needleAngle=(e,r)=>Math.atan2(e.clientX-r.x,r.y-e.clientY)
export function tickDial(ctx){
 const fx=ctx.local.dial,root=document.querySelector('#esBody')
 if(!fx||!root)return
 const now=performance.now()
 if(fx.moving||fx.end>now){
  fx.moving=fx.end>now
  const pose=movements(fx,ctx.x.hands,now)
  root.querySelectorAll('.esNeedles>g').forEach((g,i)=>g.setAttribute('transform','rotate('+pose[i]+')'))
  root.querySelectorAll('.esRotor').forEach((g,i)=>g.style.setProperty('--gear',pose[3+i]+'deg'))
 }
 if(fx.host===root)return
 fx.host=root
 let drag=null,carry=0,lastTick=0
 const release=()=>{drag=null;root.classList.remove('esTurning')}
 root.addEventListener('wheel',e=>{
  if(!e.target.closest('.esClockLayout')||fx.choice<0||!e.deltaY)return
  const knob=e.target.closest('.esShaft.mine')
  if(!knob&&!e.target.closest('.esFace'))return
  e.preventDefault()
  const now=performance.now()
  if(now-lastTick<62)return
  carry+=e.deltaY
  if(Math.abs(carry)<22)return
  turn(ctx,knob?+knob.dataset.esRotor:fx.choice,carry>0?-1:1)
  carry=0;lastTick=now
 },{passive:false})
 root.addEventListener('pointerdown',e=>{
  const dial=e.target.closest('.esClockLayout .esFace')
  if(!dial||fx.choice<0||e.button!==0||drag)return
  const r=dial.getBoundingClientRect()
  const origin={x:r.left+r.width*.5,y:r.top+r.height*.5}
  if(Math.hypot(e.clientX-origin.x,e.clientY-origin.y)<r.width*.108)return
  e.preventDefault()
  root.setPointerCapture(e.pointerId)
  root.classList.add('esTurning')
  drag={origin,pointer:e.pointerId,angle:needleAngle(e,origin),shaft:fx.choice}
 })
 root.addEventListener('pointermove',e=>{
  if(!drag||drag.pointer!==e.pointerId)return
  const {origin,shaft}=drag
  if(Math.hypot(e.clientX-origin.x,e.clientY-origin.y)<16){drag.angle=needleAngle(e,origin);return}
  const delta=needleAngle(e,origin)-drag.angle
  const angle=Math.atan2(Math.sin(delta),Math.cos(delta))
  const steps=Math.min(3,Math.floor(Math.abs(angle)*6/Math.PI+.22)),sign=Math.sign(angle)
  for(let i=0;i<steps;i++){
   turn(ctx,shaft,sign)
   drag.angle+=sign*Math.PI/6
  }
 })
 for(let type of ['pointerup','pointercancel','lostpointercapture'])root.addEventListener(type,release)
}
