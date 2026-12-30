import {Vector3} from 'three'
import {halfSpan} from './wingClearance'

const {min,max,sin,cos,floor,round,abs,fround}=Math
const clip=x=>min(1,max(0,x))

// A short test section moving with the observer. The tunnel seeds
// are fixed in space. Only the local velocity advects them. Recording
// or slowing time must not introduce a second particle clock.
export class TunnelTracers{
 constructor(def,seeds,positions){
  this.def=def
  this.points=seeds
  this.out=positions
  this.active=new Float32Array(seeds.length)
  this.q=new Vector3()
  this.v=new Vector3()
  this.mid=new Vector3()
 }
 step(f){
  const field=f.world.airAt
  const {w,h}=this.def,{points:a,active,out,q,v,mid}=this
  const jet=field.jet,wake=field.wake
  const span=wake?halfSpan[wake.b]:0
  const range=jet?10:13,half=range*.5
  const now=f.airTime,elapsed=(now-this.last)*.001
  const reset=this.previous!==field||!(elapsed>=0&&elapsed<=.133)
  const dt=reset?0:elapsed
  this.previous=field
  this.last=now
  for(let i=0;i<a.length;i+=3){
    // Compare in storage precision. A 13 m shift changes the ulp of
    // a float, and comparing against a double would constantly reseed.
    const z=fround(a[i+2]+range*round((f.p.z-a[i+2])/range))
    const age=.001*now+a[i+1]*.288
    const time=age-floor(age)
    if(reset||active[i+2]!==z||time<dt){
      if(jet){
        active[i]=jet.x+2.88*a[i]/w
        active[i+1]=a[i+1]
      }else{
        const r=span*(.136+.79*(a[i]+w*.5)/w)
        active[i]=wake.x+span*(i%2?.815:-.815)+r*cos(2.518*a[i+1])
        active[i+1]=wake.top-.079*(wake.z-z)+r*sin(2.518*a[i+1])
      }
      active[i+2]=z
    }
    q.fromArray(active,i)
    field(q,now-dt*1000,jet,v)
    if(dt>0){
      mid.copy(q).addScaledVector(v,.5*dt)
      field(mid,now-dt*500,jet,v)
      q.addScaledVector(v,dt)
      if(jet)q.y-=h*floor(q.y/h)
      q.toArray(active,i)
      q.fromArray(active,i)
      field(q,now,jet,v)
    }
    const fade=clip(half-abs(z-f.p.z))*clip(6*min(time,1-time))
    const length=(jet?.073:min(.119,.041/max(.05,v.length())))*fade
    q.toArray(out,2*i+3)
    q.addScaledVector(v,-length).toArray(out,2*i)
  }
 }
}
