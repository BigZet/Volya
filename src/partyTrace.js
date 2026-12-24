import {clamp} from './partyTracks.js'
import {recordKey} from './partyRules.js'

// One route per direction and gate size. No name, room or input stream is
// recorded, only the local bird's position, pose and verified gate times.
const stride=20,period=56,hardLimit=12800
const tau=2*Math.PI
export function fingerprint(course){
 return course.gates.length+':'+Math.round(course.meters*1000)+':'+course.start.join('/')
}
export function validLine(record,course){
 if(!record||record.route!==fingerprint(course)||!Number.isInteger(record.bird)||record.bird<0||record.bird>5||!Number.isFinite(record.time)||record.time<=0)return false
 if(!(record.line instanceof Float32Array)||record.line.length<stride*2||record.line.length%stride||record.line.length>hardLimit*stride)return false
 if(record.gates?.length!==course.gates.length||record.gates.at(-1)!==record.time)return false
 let last=-1
 for(let gate of record.gates){
  if(!Number.isFinite(gate)||gate<=last||gate<=0)return false
  last=gate
 }
 last=-1
 for(let i=0;i<record.line.length;i++){
  const q=record.line[i]
  if(!Number.isFinite(q))return false
  if(i%stride===0){
   if(q<last||q>record.time||q<0||!i&&q!==0)return false
   last=q
  }else if(Math.abs(q)>300)return false
 }
 return last===record.time
}
export class RaceLine{
 constructor(a,course,bird){
  this.key=recordKey(a)
  this.bird=bird
  this.course=course
  this.frames=new Float32Array(stride*1024)
  this.count=0;this.next=0
  this.gates=[]
 }
 capture(clock,f,force=false){
  if(this.lost||!Number.isFinite(clock)||clock<0||clock<this.next&&!force)return
  if(this.count===hardLimit){this.lost=true;return}
  const d=f.drive,v=this.frames,p=this.count*stride
  if(v.length<=p){
   this.frames=new Float32Array(Math.min(hardLimit*stride,2*v.length))
   this.frames.set(v)
  }
  this.frames.set([clock,f.p.x,f.p.y,f.p.z,f.heading,f.pitch,f.lean,f.flags,f.glide,f.land,d.phase,d.path,d.look,d.span,d.cruise,d.across||0,d.along??1,d.strideSpeed??18,d.brake,d.impact],p)
  this.count++
  this.next=clock+period
 }
 gate(index,clock){
  if(index===this.gates.length+1&&clock>(this.gates.at(-1)||0))this.gates.push(clock)
 }
 finish(f,time){
  if(this.lost||this.gates.at(-1)!==time)return
  // On a laggy connection the most recent sample may be later than the
  // host's finish time. Drop that tail rather than playing it backwards.
  while(this.count>1&&this.frames[(this.count-1)*stride]>=time)this.count--
  this.capture(time,f,true)
  let result={key:this.key,route:fingerprint(this.course),time,bird:this.bird,gates:this.gates.slice(),line:this.frames.slice(0,this.count*stride)}
  return validLine(result,this.course)?result:null
 }
}
export class Replay{
 constructor(record){
  this.record=record;this.frame=new Float32Array(stride);this.index=0
  this.pose={}
 }
 at(clock){
  const {record:r,frame:v,pose:d}=this
  if(clock<0||clock>r.time)return
  let data=r.line,k=this.index
  if(data[k]>clock)k=0
  while(k< data.length-stride*2&&data[k+stride]<clock)k+=stride
  this.index=k
  const gap=data[k+stride]-data[k]
  // Hide the ghost during a restoration penalty or a suspended tab.
  if(gap>330&&clock-data[k]>period*.75&&clock<data[k+stride])return
  const t=clamp((clock-data[k])/(gap||1))
  for(let i=0;i<stride;i++){
   const a=data[k+i],b=data[k+stride+i]
   let diff=b-a
   if(i===4||i===10)diff-=tau*Math.round(diff/tau)
   v[i]=i===7?(t<.5?a:b):a+t*diff
  }
  d.phase=v[10];d.path=v[11];d.look=v[12];d.span=v[13];d.cruise=v[14]
  d.across=v[15];d.along=v[16];d.strideSpeed=v[17];d.brake=v[18];d.impact=v[19];d.perch=!!(v[7]&32)
  return v
 }
}
const records=new Map()
function localLine(key,record=null){
 return new Promise((resolve,reject)=>{
  const request=indexedDB.open('volya-flight-lines',1)
  request.onupgradeneeded=()=>request.result.createObjectStore('lines',{keyPath:'key'})
  request.onerror=()=>reject(request.error)
  request.onsuccess=()=>{
   const db=request.result
   db.onversionchange=()=>db.close()
   const tx=db.transaction('lines',record?'readwrite':'readonly'),table=tx.objectStore('lines')
   const get=table.get(key)
   let item
   get.onsuccess=()=>{
    item=get.result
    if(record&&(!item||item.route!==record.route||item.time>record.time)){
     table.put(record)
     item=record
    }
   }
   tx.oncomplete=()=>{db.close();resolve(item)}
   tx.onabort=()=>{db.close();reject(tx.error)}
  }
 })
}
export async function loadLine(key,course){
 let line=records.get(key)
 if(validLine(line,course))return line
 try{
  line=await localLine(key)
  if(validLine(line,course)){records.set(key,line);return line}
 }catch{}
}
export async function saveLine(record){
 if(!record)return
 const k=record.key
 const earlier=records.get(k)
 if(earlier?.route===record.route&&earlier.time<=record.time)return
 records.set(k,record)
 // Private windows and a full disk still get a session-local best.
 try{
  const disk=await localLine(k,record),latest=records.get(k)
  if(disk?.route===latest?.route&&disk.time<latest.time)records.set(k,disk)
 }catch{}
}
