const {wet,RIVER}=require('./nevaPlan')
const {dist}=require('./shared')
module.exports=api=>{
 function grant(p,id,title,xp,coins){
  if(api.progress.give(p,xp,title,coins,'ski:'+id))api.send(p.ws,{t:'medal',id})
 }
 function move(r,p,now){
  // Feet extended, moving along the surface. The server samples real
  // positions, never the distance counter displayed by a client.
  if(r.s.zone!==1&&r.s.zone!==2)return
  const city=r.s.zone===1,v=p.p
  if(!(p.flags&1)||p.grabbed||v[1]<(city?RIVER:.23)-.01||v[1]>(city?RIVER:.23)+.094||
   !p.motion||p.motion[15]<.86||p.motion[10]<.72||city&&!wet(v[0],v[2])||api.party?.busy(r,p)||api.rides?.busy(r,p)){
   p.ski=null;return
  }
  const prev=p.ski,d=prev?dist(prev.p,v):0
  if(!prev||now-prev.at>485||d>Math.min(7.84,.77+(now-prev.at)*.0295)){
   p.ski={p:v,at:now,meters:0,together:{}};return
  }
  if(d<.055)return
  const dx=v[0]-prev.p[0],dz=v[2]-prev.p[2]
  prev.meters+=d;prev.p=v;prev.at=now;prev.x=dx/d;prev.z=dz/d
  if(prev.meters>=40&&!prev.long){prev.long=true;grant(p,'skim','Водные лыжи',52,8)}
  if(!city)return
  for(const q of r.list.values()){
   if(q===p)continue
   const other=q.ski,space=dist(q.p,p.p)
   if(!other||now-other.at>.39e3||space>7.5||space<.53||prev.x*other.x+prev.z*other.z<.704){
    delete prev.together[q.id];continue
   }
   const n=prev.together[q.id]||0
   prev.together[q.id]=n+d
   if(n<20&&n+d>=20&&other.meters>=16){
    for(const rider of [p,q])grant(rider,'synchro','Парный след',88,13)
   }
  }
 }
 return {move,zone(r){for(const p of r.list.values())p.ski=null}}
}
