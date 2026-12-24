const test=require('node:test'),assert=require('node:assert/strict')
const {createHash}=require('node:crypto')
const host=process.env.GAME_ORIGIN
const pack=(name,fn)=>test(name,{skip:!host},fn)
pack('Distribution serves a production client and keeps local profiles out of its public files',async()=>{
 const home=await fetch(host)
 assert.equal(home.status,200)
 assert.match(await home.text(),/<title>На волю!/)
 const res=await fetch(host+'game.js'),code=await res.text()
 assert.equal(res.status,200)
 assert.ok(code.length>100000)
 assert.equal(code.includes('window.play='),false)
 const cached=await fetch(host+'game.js',{headers:{'If-None-Match':res.headers.get('etag')}})
 assert.equal(cached.status,304)
 assert.deepEqual(await (await fetch(host+'health')).json(),{ok:true})
 for(let route of ['data/key','server.cjs','src/session.js','tests/run.cjs','.serena/project.yml']){
   const r=await fetch(host+route,{method:'HEAD'})
   assert.equal(r.status,404)
 }
})
pack('All guide pages work with their local fonts, scripts, images and links',async()=>{
 const root=new URL('guide/',host)
 let count=0
 for(let chapter of ['','flat.html','city.html','forest.html','party.html']){
  let res=await fetch(new URL(chapter,root))
  assert.equal(res.status,200)
  const html=await res.text(),csp=res.headers.get('content-security-policy')
  assert.match(html,/<h1[ >]/)
  for(let [_,script] of html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)){
   if(!script.trim())continue
   const digest=createHash('sha256').update(script.replace(/\r\n?/g,'\n')).digest('base64')
   assert.ok(csp.includes("'sha256-"+digest+"'"))
  }
  const refs=new Set([...html.matchAll(/(?:src|href)="([-.\w/]+\.(?:webp|png|jpg|html|svg))(?:#[^"]*)?"/gi)].map(m=>m[1]))
  for(let file of refs){
    const img=await fetch(new URL(file,root),{method:'HEAD'})
    assert.equal(img.status,200,file);count++
  }
 }
 assert.ok(count>50)
})
