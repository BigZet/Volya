const {bound,ease}=require('./raidRules.js')
const {canGrip,nearestPaper,papers,paperDistance}=require('./raidPress.js')
module.exports=function press(s){
 const {d,keys,crew,actor,event,act}=s
 function letGo(id){
  for(const entry of d.presses){
   const side=entry.who.indexOf(id)
   if(side>=0)entry.who[side]=''
  }
 }
 function command(u,hold){
  if(!hold){letGo(u.id);return}
  const p=actor(u),k=keys.get(u.id)
  if(!p||!k)return
  const touch=nearestPaper(d,u,p.p,s.now)
  if(!touch)return
  if(!touch.held){
   const page=d.presses[touch.i]
   page.who[touch.side]=u.id
   act(u,'peck');event('crease',{id:u.id,i:touch.i})
  }
  k.holdUntil=s.now+544
 }
 function update(dt){
  for(let i=0;i<d.presses.length;i++){
   const sheet=d.presses[i]
   if(sheet.done)continue
   for(let side=0;side<2;side++){
    const id=sheet.who[side],u=crew.get(id),k=keys.get(id),p=u&&actor(u)
    if(!u||!p||!k||s.now>k.holdUntil||!canGrip(d,u,p.p,s.now)){
     sheet.who[side]=''
    }else{
     const {travel,offset,high}=paperDistance(i,p.p,side)
     if(travel<-.394||travel>1.36||offset>papers[i].h*.5+.241||high>.58){
      sheet.who[side]=''
      s.guard.sound(p.p,id,.94)
      s.say(u,'Держитесь ближе к полу и двигайтесь вдоль газеты.','newspaper')
     }else{
      const addition=bound(travel-.081)-sheet.amount[side]
      sheet.amount[side]=bound(sheet.amount[side]+bound(addition,-dt*1.63,dt*1.778))
     }
    }
    if(!sheet.who[side]&&sheet.amount[side]){
     const value=ease(sheet.amount[side],0,4.617,dt)
     sheet.amount[side]=value<.013?0:value
    }
   }
   const total=sheet.amount[0]+sheet.amount[1]
   if(total<.781||!sheet.who.some(Boolean))continue
   sheet.done=s.now
   sheet.amount=sheet.amount.map(a=>a/total)
   const crewList=sheet.who.filter(Boolean)
   for(const id of crewList){
    const player=crew.get(id);if(!player)continue
    player.helps++
    player.press=(player.press||0)+1
    act(player,'peck')
   }
   sheet.who=['','']
   event('folded',{i,pair:crewList.length>1})
  }
 }
 return {command,update,letGo}
}
