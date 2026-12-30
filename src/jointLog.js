import {Quaternion} from 'three'

const fromQ=new Quaternion(),toQ=new Quaternion()
const mix=(a,b,t)=>a+(b-a)*t

// Both flight analysis and the in-game replay keep the last few seconds.
// A motionless joint costs one bind transform, even if the player takes
// off after the ring has already wrapped. Absolute sample numbers decide
// whether a key exists. Only the array access uses a circular index.
function rigid(o,v,k){
 const p=o.position,q=o.quaternion
 v[k]=p.x;v[k+1]=p.y;v[k+2]=p.z
 v[k+3]=q.x;v[k+4]=q.y;v[k+5]=q.z;v[k+6]=q.w
}
function size(o,v,k){
 const s=o.scale
 v[k]=s.x;v[k+1]=s.y;v[k+2]=s.z;v[k+3]=+o.visible
}

export class JointLog{
 constructor(o,capacity){
  this.o=o
  this.capacity=capacity
  this.initial=new Float64Array(11)
  rigid(o,this.initial,0);size(o,this.initial,7)
  this.values=this.sizes=null
  this.start=this.resize=Infinity
  this.last=null
 }
 capture(n,slot){
  const o=this.o,p=o.position,q=o.quaternion,s=o.scale,v=this.initial
  // The laboratory allows a restart with the same meshes and buffers.
  if(n===0){
    this.start=this.resize=Infinity
    rigid(o,v,0);size(o,v,7)
    return
  }
  if(n>=this.start||p.x!==v[0]||p.y!==v[1]||p.z!==v[2]||q.x!==v[3]||q.y!==v[4]||q.z!==v[5]||q.w!==v[6]){
    if(n<this.start){
      this.start=n
      this.values??=new Float32Array(this.capacity*7)
    }
    rigid(o,this.values,slot*7)
  }
  // The vast majority of feather shafts never change scale or visibility.
  if(n>=this.resize||s.x!==v[7]||s.y!==v[8]||s.z!==v[9]||+o.visible!==v[10]){
    if(n<this.resize){
      this.resize=n
      this.sizes??=new Float32Array(this.capacity*4)
    }
    size(o,this.sizes,slot*4)
  }
 }
 get moving(){return this.start!==Infinity||this.resize!==Infinity}
 // Exact sample in the analysis room.
 pose(n,slot){
  const o=this.o,a=n<this.start?0:slot*7,b=n<this.resize?7:slot*4
  const p=n<this.start?this.initial:this.values
  const s=n<this.resize?this.initial:this.sizes
  o.position.fromArray(p,a)
  o.quaternion.fromArray(p,a+3).normalize()
  o.scale.fromArray(s,b);o.visible=!!s[b+3]
 }
 sample(n){this.capture(n,n%this.capacity)}
 // Sub-frame interpolation for the live player's take. Save the original
 // double-precision transform so scrubbing never feeds back into the rig.
 apply(i,j,u,left,right){
  if(!this.moving)return
  const o=this.o,base=this.initial
  const last=this.last??=new Float64Array(11)
  rigid(o,last,0);size(o,last,7)
  const a=left<this.start?0:i*7,b=right<this.start?0:j*7
  const p=left<this.start?base:this.values,q=right<this.start?base:this.values
  o.position.set(mix(p[a],q[b],u),mix(p[a+1],q[b+1],u),mix(p[a+2],q[b+2],u))
  o.quaternion.slerpQuaternions(fromQ.fromArray(p,a+3),toQ.fromArray(q,b+3),u)
  if(this.resize===Infinity)return
  const x=left<this.resize?7:i*4,y=right<this.resize?7:j*4
  const v=left<this.resize?base:this.sizes,w=right<this.resize?base:this.sizes
  o.scale.set(mix(v[x],w[y],u),mix(v[x+1],w[y+1],u),mix(v[x+2],w[y+2],u))
  o.visible=!!(u<.5?v[x+3]:w[y+3])
 }
 restore(){
  const o=this.o,v=this.last
  if(!v)return
  o.position.fromArray(v);o.quaternion.fromArray(v,3)
  o.scale.fromArray(v,7);o.visible=!!v[10]
 }
}
