const test=require('node:test')
const assert=require('node:assert/strict')
const {join,until}=require('./escapeNetwork.cjs')

function stream(p){
 const rows=[]
 p.ws.addEventListener('message',e=>{
  const m=JSON.parse(e.data)
  if(m.t==='frame')rows.push(m)
 })
 return rows
}
function pose(p,phase,zone=p.s.zone){
 const motion=Array(63).fill(0)
 motion[0]=phase;motion[1]=19;motion[6]=motion[7]=1
 motion[59]=.22;motion[60]=-.17
 p.send({t:'move',zone,a:[...p.p,0,0,1],motion})
}
const sample=(frame,id)=>frame.people.find(row=>row[0]===id)?.[7]

test('Joining and rejoining wait for the viewer to finish loading before streaming flight poses',async t=>{
 const pilot=await join(t,0),out=stream(pilot)
 pose(pilot,.217)
 const watcher=await join(t,1,pilot.code),input=stream(watcher)
 await until(()=>pilot.players.length===2&&watcher.players.length===2)
 pose(watcher,.982,1) // previous scene's in-flight move
 await until(()=>out.length>=5)
 assert.equal(input.length,0)
 pose(pilot,.849);pose(watcher,1.25)
 await until(()=>input.some(x=>sample(x,pilot.id)?.[0]===.849))
 await until(()=>out.some(x=>sample(x,watcher.id)?.[0]===1.25))
 assert.equal(sample(input.at(-1),pilot.id).length,63)
 assert.equal(sample(input.at(-1),pilot.id)[60],-.17)
 await watcher.close()
 const other=await join(t,1,pilot.code,watcher.token)
 assert.equal(other.id,watcher.id)
 const second=stream(other),n=out.length
 await until(()=>out.length>=n+4)
 assert.equal(second.length,0)
 pose(other,2)
 await until(()=>second.some(x=>sample(x,pilot.id)?.[0]===.849))
})

test('A scene change stops the old stream until each new camera has a valid pose',{skip:!process.env.TEST_URL||process.env.VOLYA_COMMANDS==='0'},async t=>{
 const a=await join(t,4),b=await join(t,3,a.code)
 const tx=stream(a),rx=stream(b)
 pose(a,.4);pose(b,.5)
 await until(()=>tx.length&&rx.length)
 a.send({t:'testCmd',line:'/tp город'})
 await until(()=>a.s.zone===1&&b.s.zone===1)
 pose(a,1)
 await until(()=>tx.filter(m=>m.zone===1).length>=4)
 assert.equal(rx.filter(m=>m.zone===1).length,0)
 pose(b,2)
 await until(()=>rx.some(m=>m.zone===1&&sample(m,a.id)?.[0]===1))
})

test('A suspended viewer resumes at the current wing phase without a backlog',async t=>{
 const pilot=await join(t,0),b=await join(t,2,pilot.code)
 const rx=stream(b),tx=stream(pilot)
 pose(b,.1);pose(pilot,1.53)
 await until(()=>rx.some(m=>sample(m,pilot.id)?.[0]===1.53))
 await new Promise(resolve=>setTimeout(resolve,2850))
 const n=tx.length
 pose(pilot,2.77)
 await until(()=>tx.length>n+3)
 assert.ok(!rx.some(m=>sample(m,pilot.id)?.[0]===2.77))
 pose(pilot,4.27)
 await until(()=>tx.some(m=>sample(m,pilot.id)?.[0]===4.27))
 pose(b,1)
 await until(()=>rx.some(m=>sample(m,pilot.id)?.[0]===4.27))
 assert.ok(!rx.some(m=>sample(m,pilot.id)?.[0]===2.77))
})
