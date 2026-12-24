const {sightings,fieldProgress,altars}=require('./reserveRules')
const {travel}=require('./homingRules')
const {equipped}=require('./rescueRules')
module.exports=function reserveHost(api){
 const {send,say,note,update,progress}=api
 function show(p,id){send(p.ws,{t:'modal',id})}
 function interact(r,p,m){
   if(r.s.zone!==2||api.party.busy(r,p))return
   const s=r.s,o=s.reserve
   switch(m.id){
     case 'tree':
       if(s.finished){show(p,'win');return true}
       if(!o.nest){
         o.nest=true;progress.flag(r,'torn17',26,'Тёплое гнездо',3)
         update(r)
       }
       show(p,'nestCard')
       return true
     case 'rune':
       if(!o.nest){say(p,'По краю камня тянутся следы от гнезда на капоке.','birdhouse');return true}
       if(!o.shrine){
         o.shrine=true
         progress.flag(r,'rune',43,'След под водой',5)
         note(r,'Три полевые камеры появились на карте.','aperture')
         update(r)
       }
       show(p,'sunFace')
       return true
   }
 }
 function busy(r,p){return api.field?.busy(r,p)||false}
 return {interact,busy,brunoAt(r,now){if(r.s.zone===2&&equipped(r.s.reserve))return travel(r.s.reserve,now,true).p}}
}
