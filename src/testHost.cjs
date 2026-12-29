'use strict'
const {skipTask,listTasks}=require('./testSkip.cjs')
const {findPlace,coords,parseCommand,normalizeCommand}=require('./commandNames.js')
const {zoneNames}=require('./shared.js')
// Double gate. A publicly bound game or reverse-proxied request cannot
// acquire the local test console simply by changing a client setting.
function localCommands(host,req,enabled=process.env.VOLYA_COMMANDS!=='0'){
 if(!enabled||!['127.0.0.1','localhost','::1'].includes(host))return false
 if(!['127.0.0.1','::1','::ffff:127.0.0.1'].includes(req.socket.remoteAddress))return false
 const h=req.headers
 if(!/^(?:localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/i.test(h.host))return false
 if(Object.keys(h).some(k=>/^(forwarded|x-forwarded-.+|x-real-ip|via)$/i.test(k)))return false
 if(h.origin){
  try{
   const origin=new URL(h.origin)
   if(origin.host!==h.host||!['http:','https:'].includes(origin.protocol))return false
  }catch{return false}
 }
 return true
}
const bounds=[[-11.8,0,-6.2,16.5,3.45,4.5],[-118,.3,-164,132,88,155],[-86,.23,-147,86,55,106]]
const mark=(zone,q,title)=>({zone,pos:q.p.slice(),rot:q.rot.slice(),title})
function destination(r,p,arg){
 const place=findPlace(arg)
 if(place)return place
 const pos=coords(arg)
 if(pos){
  const b=bounds[r.s.zone]
  if(pos.some((n,i)=>n<b[i]+(i===1?0:.062)||n>b[i+3]-(i===1?.32:.062)))return {error:'Координаты за границей локации. Посмотрите /where.'}
  return {zone:r.s.zone,pos,rot:p.rot.slice(),title:pos.join('  ')}
 }
 const who=normalizeCommand(arg.replace(/^@/,''))
 const peers=[...r.list.values()].filter(q=>q!==p&&(normalizeCommand(q.name)===who||q.id===who))
 if(peers.length===1)return mark(r.s.zone,peers[0],peers[0].name)
 if(peers.length>1)return {error:'В стае несколько птиц с этим именем. Выберите птицу из списка /tp.'}
 return {error:'Нет такой точки или птицы. Откройте /places или укажите /tp X Y Z.'}
}
const inside=([x,y,z])=>Math.abs(x)<=.866&&y>=.94&&y<=2.45&&z>=2.435&&z<=3.866
function runCommand(r,p,line,api){
 const {s}=r,ws=p.ws
 const reply=(ok,text,extra)=>api.send(ws,{t:'testReply',ok,text,...extra})
 if(!ws.testing)return reply(false,'Команды доступны только в локальной игре.')
 if(typeof line!=='string'||line.length>128||!line.startsWith('/'))return reply(false,'Неизвестная команда.')
 const {name,arg}=parseCommand(line)
 if(name==='tasks'||name==='help'||name==='places')return reply(true,'',{tasks:listTasks(r,true),back:!!p.testBack})
 if(name==='where')return reply(true,zoneNames[s.zone]+' · '+p.p.map(n=>n.toFixed(2)).join('  '))
 if(!['skip','tp','back'].includes(name))return reply(false,'Неизвестная команда. Список команд — /help.')
 if(name==='back'&&arg)return reply(false,'Для возврата введите /back без параметров.')
 const target=name==='tp'?destination(r,p,arg):name==='back'?p.testBack:null
 if(name==='back'&&!target)return reply(false,'Вы ещё не телепортировались в этой игре.')
 if(target?.error)return reply(false,target.error)
 const otherZone=target&&target.zone!==s.zone
 const shared=name==='skip'||otherZone
 const busy=q=>api.rides?.busy?.(r,q)||api.pitch?.busy?.(r,q)||api.party?.busy?.(r,q)||api.town?.busy?.(r,q)
 if(s.trip||s.depart)return reply(false,'Сначала завершите или отмените перелёт стаи.')
 if(target&&api.rides?.busy?.(r,p))api.rides.alight?.(r,p,'Взлёт к новой точке')
 if(busy(p)||(shared&&[...r.list.values()].some(busy)))return reply(false,'Сначала завершите активный матч или занятие.')
 const prev=mark(s.zone,p,'Предыдущее место')
 if(name==='skip'){
  const result=skipTask(r,p,arg,api)
  if(!result.ok)return reply(false,result.text)
  if(result.zone!=null){
   p.testBack=prev
   api.changeZone(r,result.zone)
  }else{
   api.update(r)
   api.saves.save(r)
  }
  if(r.list.size>1)api.note(r,p.name+' · '+result.text,'skip-forward')
  return reply(true,result.text)
 }
 const {zone,pos,rot,title}=target
 let changed=false
 // A closed cage confines the player on every physics tick. Only unlock
 // that gate when leaving it; entering a later chapter does not solve its puzzles.
 if(zone===0){
   if(!s.open&&!inside(pos)){
    s.open=true;s.held=0;s.by='';changed=true
   }
   if(target.id==='балкон'&&!s.window){
     s.window=true;s.escape.bal.stages=3;changed=true
   }
 }
 p.testBack=prev
 api.wings?.leave?.(r,p)
 if(otherZone){
   api.changeZone(r,zone,{id:p.id,pos,rot})
   if(r.list.size>1)api.note(r,p.name+' · Перелёт в локацию «'+zoneNames[zone]+'»','map-pin')
 }else{
   if(changed)api.update(r)
   p.p=pos.slice();p.rot=rot.slice();p.motion=null;p.flags=0;p.stepAt=0
   p.sampleAt=Date.now()
   api.saves.save(r)
 }
 reply(true,title,{pos,rot,zone,transfer:!!otherZone})
}
module.exports={localCommands,runCommand}
