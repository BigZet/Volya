const assert=require('node:assert/strict')
const test=require('node:test')
const {buildSync}=require('esbuild')
const js=buildSync({stdin:{resolveDir:__dirname,contents:`
 export {Flight} from '../src/flight'
 export {initial} from '../src/shared'
 export {readFeet} from '../src/locomotion'
`},bundle:true,platform:'node',write:false}).outputFiles[0].text
const box={}
Function('module','exports',js)(box,{})
const {initial,Flight,readFeet}=box.exports
function flight(b=0,zone=1){
 const s=initial();s.open=true;s.zone=zone
 const f=new Flight({terrain:()=>0,limits:[-500,0,-500,500,200,500],boxes:[],perches:[]},
    s,[0,.24,0],b,[0,0],()=>{})
 return f
}
test('An approach at constant descent counts down continuously through the last few centimetres',()=>{
 for(let b=0;b<6;b++)for(const zone of [0,1])for(const sink of [.113,.217,.36,1.22,5.7]){
   const f=flight(b,zone)
   for(const margin of [0,.014]){
     f.floorMargin=margin
     f.v.set(0,-sink,-1.7)
     f.ground=0;f.predicted=2;f.nextPredict=0
     for(let i=32;i>=1;i--){
       const eta=i/120
       f.p.set(0,margin+sink*eta,-(32-i)/120*1.7)
       readFeet(f,1/120,0,f.p.y+sink/120,f.p.z+1.7/120,0,true)
       assert.ok(Math.abs(f.drive.landingTime-eta)<.00001,`ETA ${f.drive.landingTime} vs ${eta}, ${sink} m/s`)
     }
   }
 }
})
test('Approaching a higher ledge resolves its front edge between samples',()=>{
 for(const b of [0,2,4]){
   const f=flight(b)
   f.v.set(0,-.8,-4)
   f.p.set(0,.32,0);f.ground=0
   f.below=p=>p.z<-.622?.22:0
   readFeet(f,1/120,0,.32,0,0,true)
   assert.ok(Math.abs(f.drive.landingTime-.1555)<.0017,'ledge '+f.drive.landingTime)
 }
})
