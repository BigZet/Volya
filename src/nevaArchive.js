// Old paper in the attic. One print from the family bird theatre, shipping
// labels and pigeon tags; all are static and share their atlas materials.
import * as T from 'three'
import {flat,mat,mix,PI,TAU,rng} from './geo'
import {tile} from './details'
import {centred,scuff} from './nevaSigns'
import {coords} from './nevaMesh'

export function showMap(){
 return tile('neva/loft/poster',(c,W,H)=>{
  const parchment='#f1ddae',ink='#233944',sea='#365965',scarlet='#ae4531'
  const next=rng(9841)
  c.fillStyle=parchment;c.fillRect(0,0,W,H)
  c.lineWidth=9;c.strokeStyle=scarlet;c.strokeRect(17,18,W-34,H-36)
  c.fillStyle=ink;c.fillRect(34,35,W-68,209)
  centred(c,'ЛЮБИТЕЛЬСКАЯ СЦЕНА',W*.5,78,W*.774,43,parchment,'Georgia','bold',true)
  centred(c,'ПТИЧИЙ ТЕАТР',W*.5,174,W*.845,103,parchment,'Georgia','bold',true)
  c.save()
  c.beginPath();c.rect(36,257,W-72,755);c.clip()
  c.fillStyle=sea;c.fillRect(34,255,W-68,788)
  function shape(path,tint){
   c.fillStyle=tint;c.fill(new Path2D(path))
  }
  function disc(x,y,r,tint){
   c.fillStyle=tint;c.beginPath();c.arc(x,y,r,0,TAU);c.fill()
  }
  disc(597,546,242,parchment)
  disc(602,542,229,'#e8bf78')
  for(let i=0;i<76;i++){
   let x=37+next()*935,y=261+next()*649
   if(Math.hypot(x-598,y-544)>245)disc(x,y,next()**2*3.73+.87,parchment)
  }
  // Silhouette of the roofs seen from the family workshop.
  c.fillStyle=ink
  for(let i=0;i<19;i++){
   let x=i*63,y=814+next()*98
   c.fillStyle=ink;c.fillRect(x,y,65,196)
   c.beginPath();c.moveTo(x-1,y);c.lineTo(x+32,y-21);c.lineTo(x+66,y);c.fill()
   c.fillRect(x+9,y-24,10,24)
   for(let j=0;j<3;j++){
    for(let k=0;k<3;k++)if(next()>.541){
     c.fillStyle=parchment;c.fillRect(x+11+16*k,y+11+j*26,7,14)
    }
   }
  }
  shape('M185 897V708H198V661L205 653L219 456L232 653L239 661V708H254V903Z',ink)
  disc(219,655,13,parchment)
  disc(219,439,8,parchment)
  shape('M660 878V798H677C678 718 717 699 747 694V665H758V694C798 700 827 744 829 798H845V881Z',ink)
  // A yellow breast, cobalt flight feathers and a bare cheek, in four inks.
  shape('M157 371C312 294 416 337 519 479C565 441 643 427 689 471C760 474 796 548 766 587C756 558 738 544 701 547C667 616 566 641 475 626L241 794L259 755L153 806L357 628C296 569 240 460 157 371Z',ink)
  shape('M207 369C353 335 415 386 493 484C374 450 365 460 285 413L310 452Z',scarlet)
  shape('M601 487C651 449 700 480 703 515C696 545 667 558 627 543L592 514Z',parchment)
  disc(650,499,14,ink);disc(654,496,3.9,parchment)
  shape('M474 567C550 547 574 531 617 550L652 569C609 600 553 613 465 595Z','#e8be60')
  shape('M595 527C452 505 294 493 111 449C144 488 182 508 203 514L129 501L238 541L180 540L276 576L230 579C341 618 512 601 595 527Z','#366b83')
  shape('M143 476L287 507L302 517ZM184 518L311 542L323 549ZM260 566L383 567L403 576Z',parchment)
  shape('M434 605L211 755L362 628L269 687L319 624Z',scarlet)
  c.restore()
  centred(c,'БЕЛЫЕ НОЧИ',W*.5,1116,W*.856,127,scarlet,'Georgia','bold',true)
  centred(c,'СПЕКТАКЛЬ ТЕНЕЙ',W*.5,1226,W*.824,54,ink,'Georgia','bold',true)
  c.fillStyle=ink;c.fillRect(75,1284,W-150,4)
  centred(c,'17 ИЮНЯ   •   НАЧАЛО В 21 ЧАС',W*.5,1344,W*.854,44,ink,'Georgia','bold',true)
  for(let j=1;j<=3;j++){
   const y=j*H/4
   c.fillStyle='rgba(95,64,31,.211)';c.fillRect(0,y,W,3.8)
   c.fillStyle='rgba(250,235,189,.183)';c.fillRect(0,y+5,W,4.9)
  }
  for(let j=0;j<153;j++){
   const x=next()*W,y=next()*H,r=next()**4*251+11
   const grad=c.createRadialGradient(x,y,0,x,y,r)
   grad.addColorStop(0,'rgba(85,44,8,.223)');grad.addColorStop(1,'rgba(145,77,28,0)')
   c.fillStyle=grad;c.fillRect(x-r,y-r,r*2,r*2)
  }
  scuff(c,W,H,840,.288)
  c.globalCompositeOperation='destination-out';c.fillStyle='#ffffff'
  for(let j=0;j<39;j++){
   const x=next()*W,y=next()<.5?0:H
   c.beginPath();c.moveTo(x,y)
   c.lineTo(x+next()*35,y+(y===0?1:-1)*next()**3*37)
   c.lineTo(x+next()*21,y);c.fill()
  }
 },1024,1424)
}
function shippingAtlas(){
 return tile('neva/loft/labels',(c,W,H)=>{
  const tags=['17  •  СЦЕНА','ПЛЁНКИ','1959–1964','ЭСКИЗЫ','ОПТИКА','РЕКВИЗИТ','ПИСЬМА','ФОТОАРХИВ']
  const next=rng(15132)
  for(let j=0;j<8;j++){
   const x=j%2*512,y=(j>>1)*256
   c.fillStyle=['#d5b778','#bca477','#e5c999'][j%3];c.fillRect(x,y,512,256)
   c.strokeStyle='#35291f';c.lineWidth=4;c.strokeRect(x+9,y+10,494,234)
   centred(c,tags[j],x+256,y+75,438,62,'#47362a','Georgia','bold',true)
   centred(c,'ЛЕНИНГРАД  •  ПОЧТАМТ',x+256,y+155,447,32,'#4f3b29','Arial','bold',true)
   centred(c,'№ '+(7114+j*3)+' / '+(26+j),x+133,y+214,201,29,'#6c2921')
   c.save();c.translate(x+389,y+195);c.rotate(-.493+next()*.415)
   c.strokeStyle='#923f2a';c.strokeRect(-89,-22,178,47)
   centred(c,'ПРИНЯТО',0,4,156,26,'#873321');c.restore()
  }
  scuff(c,W,H,552,.519)
 },1024,1024)
}
export function manifest(){
 const notes=mat(0xffffff,.913,.02,{map:shippingAtlas(),vertexColors:true})
 let i=0
 return (p,y,j,level)=>{
  const n=(i++*5+3)%8
  if(level===0&&j===0)return
  const dir=(i+j)%2===0?1:-1
  p.cloneAt(0,0,dir<0?PI:0).plane(.064-.027*(n%3),y+.064*(n%3-1),dir<0?.516:.474,.328,.159,notes,0xf3e8d7,coords(n%2*.5+.003,(3-(n>>1))*.25+.003,.494,.244))

 }
}
export function wallStory(p,m){
 const paper=mat(0xfff4dc,.769,.039,{map:showMap(),alphaTest:.521,vertexColors:true})
 const q=p.cloneAt(26.042,22.972,-PI*.5)
 q.box(0,19.786,-.011,1.453,2.027,.029,m.wood,0x795439)
 q.plane(0,19.786,.011,1.398,1.949,paper,0xffffff,coords())
 for(let side of [-1,1])for(let sign of [-1,1]){
  const y=19.782+.927*side
  q.pole([sign*.658,y,0],[sign*.658,y,.031],.019,m.cast,0x665134,7,.014,true)
 }
 // Darken seams around the floor and the dovecote, with vertical grain on
 // the posts and a sill that catches the light outside the loft doors.
 for(let side of [-1,1]){
  p.box(19.556+side*6.249,17.414,20.767,.113,.053,12.851,m.cast,0x584235)
  p.box(19.556+side*6.412,17.368,20.767,.246,.063,12.851,m.sheet,0x785139)
 }
}
