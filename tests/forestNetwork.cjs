const assert=require('node:assert/strict')
const {wait,until}=require('./escapeNetwork.cjs')
const {sightLine,sightings}=require('../src/reserveRules.js')
const {relief,owner,answer}=require('../src/templeRules.js')
const {cords,basket,fallTime,dialOwn,dialTip,dialNext,carrier}=require('../src/rescueRules.js')
const {seats,route,travel,legMs,perchAt,tasks,segment}=require('../src/homingRules.js')
const lands=(a,b,n)=>n?b:a
const q=p=>p.s.reserve
const post=(p,a)=>p.send({t:'action',a})
async function photographs(a,b){
 await a.use('tree');assert.ok(!b.s.finished&&q(a).nest)
 await b.use('rune');await until(()=>q(a).shrine)
 for(let i=0;i<3;i++){
    let actor=i%2?a:b,assist=i%2?b:a
    await actor.use('field'+i);assist.go('field'+i)
    await wait(224)
    for(let k=0;k<3;k++){
       let z=sightLine(i,k)
       await until(()=>Date.now()>q(actor).rest[i],6600)
       if(k===2){
         post(assist,'call')
         await until(()=>Date.now()-q(actor).call[i]>440&&q(actor).call[i]>0)
       }
       actor.send({t:'observe',a:'take',i,k,yaw:z.yaw,pitch:z.pitch,focus:z.r,zoom:z.mag})
       await until(()=>q(a).observed[i]>k&&q(b).observed[i]>k)
    }
 }
 assert.ok(a.achieved('observer')&&b.achieved('observer')&&a.achieved('eyes'))
}
async function maps(a,b){
 await a.use('shrineC');await b.use('shrineL')
 const d=()=>q(a).island
 await until(()=>d().crew.length===2)
 for(let stage=0;stage<3;stage++){
   const l=relief(q(a).seed,stage),sol=answer(l)
   for(let i=0;i<sol.length;i++)for(let n=0;n<sol[i];n++){
      const p=lands(a,b,owner(l,i,2))
      p.send({t:'bridges',a:'build',stage,i,value:n,v:d().v})
      await until(()=>d().paths[i]===n+1)
      await wait(61)
   }
   await until(()=>d().stage===stage+1)
 }
 assert.ok(a.s.temple&&a.achieved('cartographer')&&b.achieved('menders'))
}

async function supplies(a,b){
 await a.use('tideBook')
 await b.use('tideArch')
 await a.use('northLog')
 for(let i=0;i<cords.length;i++){
   b.go(cords[i].p,1);post(b,'peck')
   await until(()=>q(a).straps>>i&1);await wait(252)
 }
 await until(()=>Date.now()>q(a).drop+fallTime)
 b.go(basket(q(b).drop,Date.now()),1)
 await until(()=>q(a).sling)
 assert(b.achieved('skimmer'))
 await b.use('northLog')
 await until(()=>q(a).receiver.crew.length===2)
 for(let stage=0;stage<3;stage++){
   const lock=carrier(q(a).seed,stage)
   const d=()=>q(a).receiver
   for(;;){
     let step=dialTip(lock,d().knobs)
     if(!step)break
     const i=step.index,p=lands(a,b,dialOwn(i,2,stage+1))
     let after=dialNext(d().knobs,i,step.dir)
     p.send({t:'tune17',a:'turn',stage,step:step.dir,i})
     await until(()=>d().knobs[i]===after[i]);await wait(56)
   }
   await until(()=>q(a).transmit||d().stage===stage+1)
 }
 assert(a.achieved('oscillation')&&b.achieved('dial'))
}

async function flyHome(a,b){
 for(let p of [a,b]){
   await p.use('highNest')
   p.send({t:'tutor',a:'join'})
 }
 await until(()=>q(a).tutors.length===2)
 for(let lesson=0;lesson<3;lesson++){
    const plan=tasks(q(a).seed,lesson)
    await until(()=>!segment(q(a),Date.now()).demo,12150)
    for(let i=0;i<plan.length;i++){
       const id=q(a).tutors[i%2]
       post(id===a.id?a:b,plan[i])
       await until(()=>q(a).gesture===i+1||q(a).lesson>lesson)
       await wait(309)
    }
 }
 assert(q(b).train===2&&a.achieved('ear'))
 for(let i=0;i<seats;i++){
   const p=i%2?b:a
   p.go(perchAt(i))
   post(p,'call')
   await until(()=>q(a).departed)
   const t=q(a).departed,leg=legMs(i)
   for(let k=0;k<2;k++){
     await until(()=>Date.now()>=t+leg*(k?.68:.218),7300)
     let mark=travel(q(a),Date.now()).p
     let actor=k?a:b
     actor.go(mark,1);post(actor,'call')
     await until(()=>q(a).echoes[k]===actor.id)
   }
   await until(()=>q(a).stops===i+1,7900)
   await wait(736)
 }
 a.go('tree');post(a,'call')
 await until(()=>a.s.finished&&b.s.finished)
 assert(a.achieved('kin')&&b.achieved('flightpath'))
 assert(a.s.end>=a.s.start&&q(a).bestCalls===12)
}
async function forest(a,b){
 assert.equal(a.s.zone,2);assert.equal(b.s.zone,2)
 await photographs(a,b)
 await maps(a,b)
 await supplies(a,b)
 await flyHome(a,b)
}
module.exports={forest,photographs,maps,supplies,flyHome}
