const fs=require('node:fs')
const path=require('node:path')
const {initial}=require('./shared')
const version=7
const limitAway=30
// Only explicit fields cross a restart. Temporary sockets, holds, projectiles
// and live competitions are reconstructed from the restored room.
function capture(p){
 const {id,token,name,bird,skin,hat,art,secret,p:pos,rot,zone,stats}=p
 return {id,token,name,bird,skin,hat,art,secret,p:pos,rot,zone,stats,collection:[...p.collection]}
}
module.exports=function(root,rooms,prepare){
 const folder=path.join(root,'saves')
 fs.mkdirSync(folder,{recursive:true})
 const ok=id=>typeof id==='string'&&/^[A-Z2-9]{5}$/.test(id)
 const file=id=>path.join(folder,id+'.json')
 const exists=id=>ok(id)&&fs.existsSync(file(id))
 function save(r){
  if(!ok(r.code))return false
  try{
   const now=Date.now()
   const state={...r.s,held:0,depart:0,ready:{},distracted:0,hawk:0,ball:0}
   prepare?.(r,state)
   const people=[...r.list.values(),...[...r.away.values()].reverse().slice(0,limitAway)]
   const data=JSON.stringify({version,time:now,code:r.code,s:state,people:people.map(capture)})
   const out=file(r.code)
   fs.writeFileSync(out+'.tmp',data,{encoding:'utf8',mode:0o600})
   fs.renameSync(out+'.tmp',out)
   r.saved=now;r.dirty=false
   return true
  }catch(e){
   if(!r.failedOnce)console.warn('Save error: '+e.message)
   r.failedOnce=true;return false
  }
 }
 function restore(id){
  if(!exists(id))return
  try{
   const raw=JSON.parse(fs.readFileSync(file(id),'utf8'))
   if(raw.version!==version||raw.code!==id)return
   const now=Date.now(),s=Object.assign(initial(),raw.s)
   s.trip=null;s.ready={};s.depart=0;s.reached=Math.max(s.reached||0,s.zone)
   if(s.reached>=1&&s.route&&!s.ways.includes(s.route))s.ways.push(s.route)
   if(raw.s.reserve){
      const {reserveStart}=require('./reserveRules')
      s.reserve={...reserveStart(s.reserve.seed),...s.reserve}
    }
    if(!raw.s.reserve){
     // Old campaigns can still visit every area they opened. Preserve the
     // previous result and rewards while starting the new story in that room.
     if(s.finished){
       s.legacyWin={end:s.end,duration:Math.max(0,s.end-s.start)}
       s.start=raw.time-s.legacyWin.duration
       s.finished=false;s.end=0
     }
   }
   if(!raw.s.weather){
     s.vanes=[false,false,false];s.headings=[-1,-1,-1];s.beacon=false;s.rings=0
   }
   if(!s.finished)s.start+=Math.max(0,now-raw.time)
   const away=new Map()
   for(let p of raw.people){
    // The old landing strip is now a river. Re-enter at the new roost
    // exactly once, then keep positions saved on the replacement maps.
    if((p.zone===2&&!raw.s.reserve)||(p.zone===1&&!raw.s.weather))p.zone=-1
    p.left=now;p.cool=0;p.motion=null;p.flags=0;p.collection=new Set(p.collection)
    away.set(p.token,p)
   }
   const r={code:id,s,list:new Map(),away,last:now,saved:now,paused:now}
   rooms.set(id,r)
   return r
  }catch(e){
   console.warn('Unable to read save '+id+': '+e.message)
  }
 }
 const flush=()=>{for(const r of rooms.values())if(r.list.size||r.dirty)save(r)}
 setInterval(flush,14000).unref()
 process.on('exit',flush)
 for(const signal of ['SIGTERM','SIGINT'])process.once(signal,()=>process.exit(0))
 return {restore,save,exists,flush}
}
