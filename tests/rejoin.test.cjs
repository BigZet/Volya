const test=require('node:test'),assert=require('node:assert/strict')
const host=process.env.TEST_URL
const room=(name,fn)=>test(name,{skip:!host,timeout:16000},fn)
function enter(t,data={}){
 return new Promise((resolve,reject)=>{
   const ws=new WebSocket(host)
   t.after(()=>{if(ws.readyState===1)ws.close()})
   ws.onopen=()=>ws.send(JSON.stringify({t:'join',bird:1,name:'Блик',...data}))
   ws.onerror=()=>reject(new Error('Socket could not open'))
   ws.onmessage=e=>{
    const m=JSON.parse(e.data)
    if(m.t==='hello'||m.t==='error')resolve({...m,ws})
   }
 })
}
const leave=ws=>new Promise(resolve=>{
 if(ws.readyState===3)return resolve()
 ws.onclose=resolve
 ws.close()
})
room('Opening a notebook in two tabs preserves the bird, name, level and room size',async t=>{
 const first=await enter(t,{bird:0,skin:1,name:'Синий'})
 const {id,code,token}=first
 const again=await enter(t,{code,token})
 assert.equal(again.t,'error')
 assert.match(again.text,/уже в игре/)
 const other=await enter(t,{code})
 assert.notEqual(other.id,id)
 await leave(first.ws)
 const back=await enter(t,{code,token})
 assert.equal(back.id,id)
 assert.equal(back.bird,0)
 assert.equal(back.skin,1)
 assert.equal(back.stats.xp,first.stats.xp)
})
room('A stale connection can be replaced without creating a seventh bird',async t=>{
 const first=await enter(t,{bird:2})
 const {id,code,token,link}=first
 assert.ok(link)
 let guests=await Promise.all(Array.from({length:5},()=>enter(t,{code})))
 assert.ok(guests.every(g=>g.t==='hello'))
 const closed=new Promise(resolve=>first.ws.onclose=e=>resolve(e.code))
 const back=await enter(t,{code,token,link})
 assert.equal(back.t,'hello')
 assert.equal(back.id,id)
 assert.equal(back.bird,2)
 assert.equal(await closed,4001)
 assert.notEqual(back.link,link)
 assert.equal((await enter(t,{code})).t,'error')
 await leave(guests[2].ws)
 assert.equal((await enter(t,{code})).t,'hello')
})
room('A missing journal entry never silently replaces the saved character',async t=>{
 const first=await enter(t)
 const echo=await enter(t,{code:first.code,token:'missing-local-save'})
 assert.equal(echo.t,'error')
 assert.match(echo.text,/архиве/)
})
