// Optional local restart check, run as a separate Node process. Artificial per-direction
// delays preserve delivery order. This program never connects to your active server.
const os=require('node:os')
const fs=require('fs'),path=require('path'), {spawn}=require('child_process'),{once}=require('events'),assert=require('assert/strict')
const root=path.resolve(__dirname,'..')
const data=fs.mkdtempSync(path.join(os.tmpdir(),'volya-lag-'))
let server,url,api
const real=global.WebSocket
let n=0,done=[]
global.WebSocket=class Latent {
 constructor(){
   assert.match(url,/^ws:\/\/127\.0\.0\.1:\d+\/flock$/)
   this.ws=new real(url);this.in=0;this.out=0
   this.latency=[60,69,78,87,96,105][n++%6]
   this.c=0
 }
 get readyState(){return this.ws.readyState}
 later(key,act){
   const now=Date.now(),j=[-3,0,3,5,1,-1][this.c++%6]
   const t=this[key]=Math.max(this[key]+1,now+this.latency+j)
   setTimeout(()=>{if(this.readyState===1)act()},t-now)
 }
 send(d){this.later('out',()=>this.ws.send(d))}
 addEventListener(type,fn){this.ws.addEventListener(type,e=>this.later('in',()=>fn(e)))}
 close(){this.ws.close()}
}
const t={after(fn){done.push(fn)}}
async function boot(){
 server=spawn(process.execPath,['server.cjs'],{cwd:root,windowsHide:true,stdio:['ignore','pipe','inherit'],env:{...process.env,HOST:'127.0.0.1',PORT:'0',DATA_DIR:data}})
 const port=await new Promise((resolve,reject)=>{
  const timer=setTimeout(()=>reject(Error('Local server startup timeout')),10000)
  timer.unref()
  let log=''
  server.once('error',reject)
  server.once('exit',()=>reject(Error('Test server closed')))
  server.stdout.on('data',part=>{
    log+=part
    const loc=log.match(/127\.0\.0\.1:(\d+)\//)
    if(loc){clearTimeout(timer);resolve(+loc[1])}
  })
 })
 assert.ok(port>0&&port!==4192)
 url='ws://127.0.0.1:'+port+'/flock'
 api=require('./escapeNetwork.cjs')
}
async function halt(){
 for (let cb of done)cb()
 done=[]
 if(server?.pid&&server.exitCode===null&&server.signalCode===null){const prom=once(server,'exit');server.kill();await prom}
}
async function check(){
 await boot()
 const {join,until,counterweight,route}=api
 const a=await join(t,0)
 const rest=await Promise.all([1,2,3,4,0].map((x,i)=>join(t,x,a.code,'','Лётчик '+i)))
 const [b,c]=rest,all=[a,...rest]
 await until(()=>all.every(k=>k.players.length===6))
 const sent=Date.now()
 a.send({t:'chat',text:'Как слышно?'})
 await until(()=>all.every(k=>k.all.some(m=>m.t==='chat'&&m.text==='Как слышно?')))
 console.log('Six players. Delayed message received on all clients within',Date.now()-sent,'ms')
 await counterweight(a,b);await until(()=>all.every(k=>k.s.open))
 console.log('Simultaneous counterweight and latch ok.')
 await route(a,b,c)
 await until(()=>all.every(k=>k.x.decoded))
 console.log('Scope, operator and observer coordinated, all six saw solved plot.')
 let bot=all[5]
 await bot.close();await until(()=>a.players.length===5)
 all[5]=await join(t,4,a.code,bot.token)
 await until(()=>all.every(k=>k.players.length===6))
 assert.equal(all[5].id,bot.id)
 await until(()=>all.every(k=>(k.all.findLast(q=>q.t==='profile')?.data.xp??k.stats.xp)>0))
 const old=all.map(k=>({token:k.token,id:k.id,bird:k.bird,xp:k.all.findLast(q=>q.t==="profile")?.data.xp??k.stats.xp}))
 a.send({t:'save'})
 await until(()=>a.all.find(m=>m.t==='saved'&&m.ok))
 const snapshot=JSON.parse(fs.readFileSync(path.join(data,'saves',a.code+'.json'),'utf8'))
 for (const k of old)assert.equal(snapshot.people.find(p=>p.id===k.id).stats.xp,k.xp)
 console.log('Server and client XP',old.map(k=>k.xp))
 console.log('Rejoin and manual save confirmed. Stopping test server abruptly.')
 await halt();await boot()
 const again=await Promise.all(old.map(k=>join(t,4,a.code,k.token)))
 await until(()=>again.every(k=>k.players.length===6))
 for(let i=0;i<6;i++){
  const u=again[i],k=old[i]
  assert.equal(u.id,k.id);assert.equal(u.bird,k.bird)
  assert(u.s.open&&u.x.decoded)
  assert.equal(u.x.seed,a.x.seed)
  assert.deepEqual(u.x.stations,{})
  assert.equal(u.stats.xp,k.xp)
 }
 console.log('Restored six unique players after full reboot, exact birds, XP, plotter result and no stuck holds.')
}
check().finally(async()=>{
 await halt()
 global.WebSocket=real
 const where=path.resolve(data)
 if(path.dirname(where)===path.resolve(os.tmpdir())&&/^volya-lag-[a-z0-9]+$/i.test(path.basename(where))){
  fs.rmSync(where,{recursive:true,maxRetries:3,retryDelay:150})
 }
}).catch(e=>{console.error(e.stack);process.exitCode=1})
