const test=require('node:test'),assert=require('node:assert/strict')
const {remember,samplePath}=require('../src/remote.js')
const output=()=>({x:0,y:0,z:0,set(x,y,z){Object.assign(this,{x,y,z})}})
test('A 60 Hz display gets smooth motion from delayed, repeated 20 Hz samples',()=>{
 const p={goal:output()},view=output()
 let last=0,prev=0,pack=1000,prior=pack-60,seq=0,moving=[],old=[]
 for(let k=0;k<840;k++){
   const clock=1000+k*1000/60
   if(clock>=pack){
    const step=Math.floor((pack-1000)/33.3333)
    const sample=++seq%14===0?prior:1000+step*33.3333
    prior=sample
    const position=(sample-1000)*.01
    p.goal.set(position,30,10)
    remember(p,pack,sample,clock,1)
    pack+=50+1.04*Math.cos(seq*.5236)
   }
   const value=samplePath(view,p,clock)
   const target=prev+(p.goal.x-prev)*(1-Math.exp(-17/60))
   if(k>120){
    assert.ok(value)
    moving.push((view.x-last)*60-10)
    old.push((target-prev)*60-10)
    assert.ok(Math.abs(view.x-(clock-1081)*.01)<.38)
   }
   prev=target;last=view.x
 }
 const rms=v=>Math.sqrt(v.reduce((a,b)=>a+b*b,0)/v.length)
 assert.ok(rms(moving)<rms(old)*.38,JSON.stringify({old:rms(old),new:rms(moving)}))
})
test('Perch landing stays level, never passes below the branch, and ignores the old path on respawn',()=>{
 const p={goal:output()},v=output()
 for(let i=0;i<6;i++){
   p.goal.set(1,Math.max(2.1,3-i*.31),-2)
   remember(p,1000+50*i,1000+50*i,1000+50*i,1)
 }
 for(let n=1082;n<=1349;n++){
   assert.ok(samplePath(v,p,n))
   assert.ok(v.y>=2.09999&&v.y<=3.00001)
 }
 p.goal.set(70,40,0)
 remember(p,1350,1350,1350,1)
 assert.equal(samplePath(v,p,1351),false)
 assert.equal(p.path.points.length,1)
})
test('A frozen old packet cannot keep moving the bird in the background',()=>{
 let p={goal:output()},v=output()
 for(let i=0;i<=5;i++){p.goal.set(i,1,1);remember(p,1000+i*50,1000+i*50,1000+i*50,1)}
 assert.ok(samplePath(v,p,1340))
 assert.equal(samplePath(v,p,2000),false)
 p.goal.set(19,15,21)
 remember(p,2000,2000,2000,2)
 assert.equal(samplePath(v,p,2000),false)
})
