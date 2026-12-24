const {partIds,sites,dist,available,clamp}=require('./shared')
const {carried,track,itemAt,lifts}=require('./courier.js')
module.exports=function(api){
 const {note,say,send,all,act,update,progress}=api
 const canCarry=(r,p)=>!!p&&!carried(r.s,p.id)&&!api.party?.busy?.(r,p)
 const scale=s=>s.zone?2.4:1
 function take(r,p,key,other='',air=false){
  const s=r.s
  s.freight[key]={who:p.id}
  act(r,p,'carry',key,other)
  if(other&&p.id!==other){
   const prior=r.list.get(other)
   note(r,(prior?.name||'Друг')+' → '+p.name+'  ·  '+sites[key].title,'send')
   for(let q of [prior,p])if(q){
    progress.give(q,air?32:13,air?'На лету':'Из клюва в клюв',air?4:1,'pass:'+(air?'air:':'')+key)
    if(air)send(q.ws,{t:'medal',id:'beakPass'})
   }
  }
  update(r)
 }
 function deliver(r,p,key,at){
  const s=r.s
  let text=''
  if(key==='handle'){
   s.handle=true;text='Ручка на месте!'
  }else if(key.startsWith('twig')){
   if(!s.twigs.includes(key))s.twigs.push(key)
   text='Основа гнезда  ·  '+s.twigs.length+'/3'
  }else if(partIds.includes(key)){
   if(!s.parts.includes(key))s.parts.push(key)
   text='На верстаке  ·  '+s.parts.length+'/3'
  }else if(['daisy','ribbon'].includes(key)){
   s.flowers??=[]
   if(!s.flowers.includes(key))s.flowers.push(key)
   if(s.flowers.length===2){
    progress.flag(r,'both',30,'Два сюрприза',6)
    all(r,{t:'medal',id:'bothGifts'})
   }
   text=key==='daisy'?'Ромашка в вазе. Кто-то точно обрадуется!':'Лучший бантик в этом доме.'
   for(const q of r.list.values())if(q.bird===2&&q!==p)send(q.ws,{t:'msg',text:p.name+' оставляет подарок у цветущего окна.',icon:'heart'})
  }else if(api.city?.deliver?.(r,p,key,at)||api.forest?.deliver?.(r,p,key,at)){
   text=''
  }else return false
  delete s.freight[key]
  progress.give(p,14,sites[key].title,2,'delivered:'+key)
  if(text)note(r,text,sites[at].icon)
  act(r,p,'delivered',at,key)
  update(r)
  return true
 }
 function release(r,p,id,free=false){
  if(!id||!r.s.freight[id])return
  delete r.s.freight[id]
  if(!free){say(p,'Предмет вернулся на прежнее место.','rotate-ccw');update(r)}
 }
 function interact(r,p,m){
  const {s}=r,id=m.id,now=Date.now(),key=carried(s,p.id)
  if(key&&lifts[key].to===id&&m.v===undefined){
   if(deliver(r,p,key,id))return true
  }
  if(!Object.hasOwn(lifts,id))return
  if(now<(p.grabAt||0))return true
  p.grabAt=now+280
  let q=s.freight[id]
  if(q?.who||q?.path)return true
  if(key){
   say(p,'В клюве уже есть предмет. Отнесите его на место или бросьте на T.','package')
   return true
  }
  if(!canCarry(r,p))return true
  if(!q&&id==='handle'&&s.distracted<=now){
   act(r,p,'cat',id)
   say(p,'Кот на страже! Отвлеките его пультом у дивана.','cat')
   return true
  }
  if(!q&&s.zone===0&&api.escape?.hold?.(r,p,id))return true
  if(!q&&s.zone===1&&api.city?.hold?.(r,p,id))return true
  if(!q&&s.zone===2&&api.forest?.hold?.(r,p,id))return true
  take(r,p,id)
  return true
 }
 function packet(r,p,m){
  if(m.t!=='toss')return
  let s=r.s,now=Date.now(),key=carried(s,p.id)
  if(!key||now<(p.tossAt||0)||api.party?.busy?.(r,p))return true
  p.tossAt=now+355
  if(m.back){release(r,p,key);return true}
  // The thrower resolves the room's detailed collision boxes. Bound every
  // segment and recover an unattended object even if the thrower disconnects.
  const path=m.path,k=scale(s)
  if(!Array.isArray(path)||path.length<2||path.length>29)return true
  let lastPos=p.p,t=0
  for(let i=0;i<path.length;i++){
    const pt=path[i]
    if(!Array.isArray(pt)||pt.length!==4||!pt.every(Number.isFinite))return true
    const [ms,...pos]=pt
    if(i===0&&ms!==0||i>0&&(ms-t<5||ms-t>215)||ms>3200)return true
    if(dist(lastPos,pos)>(i?(.03+(ms-t)*.0185*k):.6))return true
    if(pos[1]<-.11||pos[1]>101||!s.zone&&(pos[0]<-12||pos[0]>17||pos[1]>3.5||pos[2]<-6.3||pos[2]>4.8))return true
    t=ms;lastPos=pos
  }
  if(!s.zone&&lastPos[2]<-5.6)return true
  const target=r.list.get(m.target)
  const who=target&&target!==p&&canCarry(r,target)&&dist(lastPos,target.p)<.67*k&&dist(p.p,target.p)<5.39*k?target.id:''
  s.freight[key]={pos:lastPos,path,from:p.id,sent:now,end:now+t,until:now+83000,taker:who}
  act(r,p,'throw',key)
  update(r);return true
 }
 function tick(r,now){
  const s=r.s
  for(let [id,q]of Object.entries(s.freight)){
   if(q.who)continue
   if(now>q.until){
     delete s.freight[id];update(r);continue
   }
   if(q.path){
    if(now>q.sent+82){
     const target=r.list.get(q.taker),point=track(q,now)
     for(let p of r.list.values()){
      if(q.from===p.id||!canCarry(r,p))continue
      const reach=s.zone?.653:.333
      const d=dist(point,[p.p[0],p.p[1]+.181,p.p[2]])
      if(d<reach||(target===p&&d<reach*2.83&&q.end-now<128)){
       take(r,p,id,q.from,!!(p.flags&1))
       break
      }
     }
    }
    if(q===s.freight[id]&&now>=q.end){
     delete q.path;delete q.taker
     act(r,r.list.values().next().value,'bounce',id);update(r)
    }
   }
  }
 }
 function leave(r,p){release(r,p,carried(r.s,p.id),true)}
 function zone(r){r.s.freight={}}
 function save(r,state){state.freight={}}
 function updateState(r){
  const s=r.s
  for(const id in s.freight)if(!available(id,s))delete s.freight[id]
 }
 return {interact,packet,leave,zone,tick,save,update:updateState,take,release,deliver,canCarry}
}
