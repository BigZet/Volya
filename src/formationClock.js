// This timeline only drives rendering. None of the gameplay or reward
// checks trust client time. The server bounds all pose stamps to its own
// recent past, and handles old browsers, focus changes and reconnects.
const {min,max,abs}=Math
export function sourceFrame(p,lo,now,zone){
 if(!Number.isFinite(lo)||lo<0||lo>864e6){p.animationClock=null;return now}
 let q=p.animationClock
 const dt=lo-q?.lo
 if(!q||dt<0||dt>418||q.zone!==zone||now-q.last>433||now<q.last){
  p.animationClock={lo,last:now,value:now,zone}
  return now
 }
 if(dt===0)return q.value
 // A burst of packets can share the same receive time; preserve the
 // sender's separation using a slowly adapting lower envelope for delay.
 const want=q.value+dt,late=now-want
 q.value=min(now,max(now-172,want+min(.534,max(0,late*.038))))
 q.last=now;q.lo=lo
 return q.value
}

// Shared time for wind, moving perches and cooperative choreography.
// Filter asymmetrical lag by preferring short RTT samples. Correct phase
// continuously between frames instead of stepping it on every state packet.
export class FormationClock{
 constructor(){this.bias=null;this.last=null;this.best=Infinity;this.goal=0}
 read(local){
  if(this.bias==null)return Date.now()
  const step=min(8,max(0,local-this.last)*.026)
  this.bias+=max(-step,min(step,this.goal-this.bias))
  this.last=local
  return local+this.bias
 }
 receive(local,server,rtt=null){
  if(!Number.isFinite(server)||!Number.isFinite(local))return
  const trip=rtt!==null&&Number.isFinite(rtt)&&rtt>=0&&rtt<=4000
  const sample=server-local+(trip?rtt*.5:0)
  if(this.bias==null||abs(sample-this.bias)>6000){
   this.goal=this.bias=sample;this.last=local;this.best=trip?rtt:Infinity
   return
  }
  this.read(local)
  if(trip){
   this.best=min(rtt,this.best+2.3)
   const delay=rtt-this.best
   const weight=delay<=8?.74:delay<38?.19:0
   this.goal+=(sample-this.goal)*weight
  }else if(sample>this.goal&&sample<this.goal+300)this.goal+=(sample-this.goal)*.38
 }
}
