import {wingCentre} from './wingArc.js'
import {delivered,fromGlide,toGlide} from './wingPulse.js'
const {min,max,abs,PI}=Math,turn=2*PI
function force(t){
 const tip=delivered(t-.023,t)/(.023*3.858)
 return tip*(1.297-.297*tip)
}
function sternum(t,glide){
 const delayed=(t+.934)%1
 return (.864*force(delayed)-.509*wingCentre(delayed))*(1-glide)
}
// Interpolate small residuals against a shared wingbeat instead of
// joining isolated snapshots of the force and the elbows by straight
// lines. Exact on every received sample. No new fields on the wire.
export function sampleStroke(q,a,d,u,elapsed){
 if(!((a.flags&1)&&(d.flags&1))||a.surf||d.surf||a.landingTime<.31||d.landingTime<.31||
    !(a.strokeForce>=0&&d.strokeForce>=0&&a.gliding>=0&&d.gliding>=0)||
    elapsed<=0||elapsed>.122||max(a.rate,d.rate)<10||a.push>.125||d.push>.125)return
 let x=a.phase/turn,y=d.phase/turn
 let t=q.phase/turn
 const first=a.rate<.01,last=d.rate<.01
 const late=last&&d.gliding<.964&&d.phase>turn-.035&&a.gliding<.01
 // Arrivals from steady glide have no implicit wing motion before
 // toe-off or the actual keypress. The reverse holds for recovery.
 if(first){
   if(a.gliding<.964||y>elapsed*d.rate/turn+.064)return
   x=0
   t=max(0,y-(1-u)*max(y,elapsed*d.rate/turn))
   q.rate=t>0?d.rate:0
   q.phase=t*turn
 }else if(last){
   if((!late&&d.gliding<.964)||1-x>elapsed*a.rate/turn+.064)return
   y=1
   t=min(1,x+u*max(1-x,elapsed*a.rate/turn))
   q.rate=t>=1?0:a.rate
   q.phase=t*turn
 }
 // Reconstruct the start and end of the power envelope only when
 // transmitted samples match those arcs. Keep scripted poses intact.
 if(late){
   // A key released after the wrist has committed to the next lift
   // leaves a short levelling interval at the top of the recovery.
   q.gliding=t>=1?max(0,1-(1-d.gliding)*Math.exp(14.5*elapsed*(1-u))):0
 }else if(y>=x&&max(a.gliding,d.gliding)>.001){
   const start=fromGlide(x),end=toGlide(y)
   const take=start>.001?min(1,a.gliding/start):0
   const settle=end>.001?min(1,d.gliding/end):0
   const l=take*start+settle*toGlide(x),r=take*fromGlide(y)+settle*end
   if(abs(l-a.gliding)<.018&&abs(r-d.gliding)<.018)
     q.gliding=min(1,max(0,take*fromGlide(t)+settle*toGlide(t)+(1-u)*(a.gliding-l)+u*(d.gliding-r)))
 }
 if(a.power==null||d.power==null)return
 const power=min(1.3,max(a.power,d.power,a.strokeForce,d.strokeForce))
 const amp=power*.906
 const k=force(t)-(1-u)*force(x)-u*force(y)
 q.strokeForce=min(1.55,max(0,q.strokeForce+amp*k))
 const j=sternum(t,q.gliding)-(1-u)*sternum(x,a.gliding)-u*sternum(y,d.gliding)
 q.recoil=min(1,max(-1,q.recoil+amp*j))
}
