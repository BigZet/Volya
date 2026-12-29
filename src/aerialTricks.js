import {MathUtils} from 'three'
import {sideUnit,deepUnit} from './footwork'
const {abs,sin,cos,PI,max,min}=Math
const {damp,smoothstep:ease,lerp,clamp}=MathUtils
const bell=x=>sin(PI*clamp(x,0,1))**2
const stride=[.093,.078,.073,.085,.093,.083]
const height=[.328,.254,.202,.293,.337,.248]
const folded=[-.573,-.587,-.507,-.46,-.543,-.371]

export function tricks(a,f,dt,fly=false,lean=0){
 const h=a.tricks??(a.tricks={side:-1,after:2,angle:0})
 const time=f?.hopTime
 const ceiling=h.ceiling=clamp(f?.invert||0,0,1)
 const hop=Number.isFinite(time)&&time>=0&&ceiling<.001
 if(hop&&!h.hop){h.load=0;h.charge=0}
 h.after=(!hop&&h.hop&&h.phase>.61)?0:h.after+dt
 h.hop=hop
 h.phase=hop?clamp(time,0,1):0
 const skate=fly||hop||ceiling>.013?0:clamp(f?.skate||0,0,1)
 h.riding=skate>.01
 h.board=damp(h.board||0,h.riding?1:0,26,dt)
 h.pace=damp(h.pace||0,skate,19,dt)
 h.deckTurn=damp(h.deckTurn||0,clamp(lean*3.46,-1,1)*h.board,15,dt)
 h.trick=damp(h.trick||0,h.riding?clamp(f?.skateAir||0,0,1):0,33,dt)
 h.busy=hop||ceiling>.013||h.riding
 return h
}

// The physics body supplies the complete ballistic displacement. Here
// the toes leave last, the wrists stay folded and the knees take the
// impact at the opposite end of the arc.
export function spring(a,h,r,fly){
 const u=h.phase
 if(!fly&&h.after<.246){
   const landing=bell((h.after+.013)/.164),unload=bell((h.after-.096)/.144)
   r.compression+=.081*landing-.016*unload
   r.balance+=-.114*landing+.057*unload
   r.pressure=max(r.pressure,.69*landing)
 }
 if(h.hop){
   // A held hop loads both hips. A release must unwind that same crouch
   // gradually: physics has already started translating the whole bird.
   if(r.windup>0){
     h.load=ease(r.windup,.016,.421)
     h.charge=ease(r.windup,.419,.611)
   }
   const release=1-ease(u,0,.18)
   const load=h.loaded=(h.load||0)*release
   const strong=(h.charge||0)*release
   const kick=h.kick=ease(u,0,.116)*(1-ease(u,.119,.37))
   const rise=h.rise=ease(u,.081,.458)*(1-ease(u,.46,.86))
   const land=h.land=ease(u,.469,.853)*(1-ease(u,.89,1))
   r.opening=0;r.push=0
   r.flare=0;r.braking=0;r.contact=0
   r.light=max(r.light,kick)
   r.compression=(.089*load+.043*strong)*[1,.887,.801,.909,.957,.808][a.b]-.034*kick+.024*rise
   r.headStart=-.113*load-.061*strong
   r.balance=-.189*kick-.021*rise+.144*land
   r.translate=.027*load+.017*strong-.038*kick-.019*rise+.024*land
 }
 if(h.ceiling){
   const steady=1-ease(h.ceiling,0,.76)
   r.contact*=steady;r.opening*=steady;r.flare*=steady
   r.braking*=steady;r.compression*=steady
 }
}
function jumpPose(h,m){
 const {rise,kick,land}=h
 m.hop=m.crouch=m.stow=0
 m.nod+=.087*h.loaded-.036*kick+.037*rise+.052*land
 m.leadZ+=.031*h.loaded+.027*kick+.018*land
 m.leadX*=.2
 m.tilt*=.33
 m.puff+=.171*rise
 for(let i=0;i<2;i++){
   const k=i?1:-1,leg=m.legs[i],w=m.wings[i]
   w.raise=w.bound=w.windup=w.release=w.fan=w.salute=0
   w.puff+=.123*kick+.173*land
   leg.pinned=false;leg.hold=leg.rest=leg.extend=0
   leg.tuck=.386*rise
   leg.lift=.481*rise
   leg.kick=.465*kick
   leg.point=.442*land
   leg.x=k*(.127*kick-.137*rise+.096*land)
   leg.z=.071*kick+.023*rise-.067*land
   leg.toe=-.343*kick-.319*land
   leg.curl=clamp(.171*kick+.771*rise+.138*land,0,1)
 }
}

function hang(a,h,m,flight,t){
 const b=a.b,s=h.ceiling
 const dx=-clamp(flight.grabX||0,-1,1)*stride[b]
 const dz=-clamp(flight.grabY||0,-1,1)*.076
 const u=clamp(flight.grabPhase||0,0,1)
 if(h.cross>.718&&u<.36)h.side=-h.side
 h.cross=u
 const lead=abs(dx)>.001?Math.sign(dx):h.side
 const carry=ease(u,.21,.74),step=abs(dx)+abs(dz)>.001?1:0
 const move=step*bell(u)
 const sway=step*sin(2*PI*u)*lead
 const wave=sin(t*3.371+a.phase)
 const shift=sin(t*2.568+a.phase)
 h.angle=folded[b]-.095*move+.047*wave+.077*(dz/.076)*move
 m.rock+=s*(.128*sway+.059*shift)
 m.stow=lerp(m.stow,.489*sway,s)
 m.rise+=s*(.014+.018*wave-.026*move)
 m.nod+=s*(.088*shift+.166-.083*move)
 m.tilt+=s*(.19*lead*move+.142*wave)
 m.puff+=s*(.141+.067*shift)
 m.pelvis+=s*(.147*sway-.143*dx/.093*move)
 m.transfer=lerp(m.transfer,.294*sway,s)
 m.translate+=s*(.053*wave+.086*dz/.076*move)
 m.hop*=1-s
 for(let i=0;i<2;i++){
   const k=i?1:-1,w=m.wings[i],leg=m.legs[i],first=k===lead
   const start=first?.068:.533,end=first?.438:.914
   const where=ease(u,start,end)
   const toe=clamp((u-start)/(end-start),0,1)
   const release=step*ease(toe,0,.214)*(1-ease(toe,.783,1))
   const free=step*sin(PI*toe)**1.39
   const x=(dx*(where-carry)+k*.026*height[b]*free)/sideUnit[b]
   const z=dz*(where-carry)/deepUnit[b]
   leg.pinned=false
   leg.ceiling=s
   leg.x=lerp(leg.x,x,s);leg.z=lerp(leg.z,z,s)
   leg.toe=lerp(leg.toe,.372*sin(2*PI*toe)*release,s)
   leg.lift=lerp(leg.lift,.954*free,s)
   leg.yaw=lerp(leg.yaw,-k*.216*free,s)
   leg.curl=lerp(leg.curl,1-.864*release,s)
   leg.take=lerp(leg.take,1-release,s)
   leg.hold*=1-s;leg.extend*=1-s;leg.tuck*=1-s
   leg.rest*=1-s;leg.kick*=1-s;leg.point*=1-s
   w.raise*=1-s;w.fan*=1-s;w.salute*=1-s
   w.puff+=s*(.126+.093*free+.053*wave)
 }
}
// A moving deck is a support, including on a ramp. The outer wing
// balances a turn. Only an actual gap above the board frees the toes.
function skate(a,h,m,f,t,air){
 const {board,pace,deckTurn:turn,trick}=h
 const weight=board*(1-air)
 const roll=turn*weight
 const speed=ease(pace,.07,.87)*weight
 const slide=(.68+.26*sin(t*4.631+a.phase))*.793
 const beat=sin(t*8.371+.571*a.phase)*speed
 const land=clamp(f?.impact||0,0,1)*weight
 const release=ease(trick,.026,.441)*weight
 m.crouch+=.046*speed+.048*land+.016*abs(roll)
 m.hop*=1-weight;m.stow*=1-weight
 m.transfer+=.376*roll
 m.rock+=-.198*roll+.016*beat
 m.pelvis+=.119*weight-.169*roll
 m.translate+=.037*speed-.022*land
 m.nod+=-.076*speed-.04*land+.022*beat
 m.tilt+=.173*roll
 m.puff+=.154*land+.097*release
 for(let i=0;i<2;i++){
   const k=i?1:-1,w=m.wings[i],leg=m.legs[i]
   const outside=-k*roll
   const lift=clamp(.634*speed+.187*abs(roll)+.224*outside+.162*land+.149*release,0,.976)
   w.skate=lift;w.bankDeck=outside
   w.raise=max(w.raise,lift*slide+.213*speed+.146*release)
   w.puff+=.148*lift
   if(weight<.003)continue
   leg.pinned=false
   leg.lift=lerp(leg.lift,.463*release,weight)
   leg.x=lerp(leg.x,k*(.104-.218*release),weight)
   leg.z=lerp(leg.z,k*(.098-.057*release),weight)
   leg.yaw=lerp(leg.yaw,.187-k*.107,weight)
   leg.toe*=1-weight;leg.take=lerp(leg.take,.51-.286*k*roll,weight)
   leg.rest*=1-weight;leg.extend*=1-weight;leg.tuck*=1-weight
   leg.curl=lerp(leg.curl,.467*release,weight)
 }
}
export function maneuver(a,h,m,flight,t){
 for(const w of m.wings)w.skate=w.bankDeck=0
 if(h.board>.001)skate(a,h,m,flight,t,a.air)
 if(h.hop)jumpPose(h,m)
 else if(h.after<.165)for(const w of m.wings)w.raise*=ease(h.after,.101,.165)
 if(h.ceiling)hang(a,h,m,flight,t)
}
