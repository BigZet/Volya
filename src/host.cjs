const http=require('node:http'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),zlib=require('node:zlib')
const {WebSocketServer}=require('ws')
const {sourceFrame}=require('./formationClock')
const {acceptMotion}=require('./motionWire')
const {localCommands,runCommand}=require('./testHost.cjs')
const {birds,initial,sites,available,at,clamp,partIds,dist,turn,current,startPositions,pairIds,pairWin,rings}=require('./shared')
const host=process.env.HOST||'127.0.0.1',port=Number(process.env.PORT||4192),root=path.join(__dirname,'public')
const random=()=>crypto.randomBytes(15).toString('hex')
const dir=process.env.DATA_DIR||path.join(__dirname,'data')
fs.mkdirSync(dir,{recursive:true})
const key=path.join(dir,'key')
if(!fs.existsSync(key))fs.writeFileSync(key,crypto.randomBytes(32),{mode:0o600,flag:'wx'})
const sign=crypto.createHmac('sha256',fs.readFileSync(key)).update('pipe-macaw-v1').digest('hex')
const {hats,starterHats,hatGoals,livery}=require('./collection')
const hatTickets=hats.map((_,i)=>i<starterHats?'':crypto.createHmac('sha256',fs.readFileSync(key)).update('volya.hat.'+i).digest('base64url'))
function closet(p){
 return [...p.collection].filter(i=>i>=starterHats).map(i=>hatTickets[i])
}
function grantHat(p,id){
 if(p.collection.has(id)||!hatTickets[id])return false
 p.collection.add(id)
 send(p.ws,{t:'hats',earned:[id],tickets:closet(p),hats:[...p.collection]})
 return true
}
function rewardHats(r){
 const goals=hatGoals(r.s)
 for(const p of r.list.values()){
  const earned=[]
  for(let i=starterHats;i<hats.length;i++)if(goals[i]&&!p.collection.has(i)){
   earned.push(i);p.collection.add(i)
  }
  if(earned.length)send(p.ws,{t:'hats',earned,tickets:closet(p),hats:[...p.collection]})
 }
}
const types={'.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.html':'text/html; charset=utf-8','.svg':'image/svg+xml','.mp3':'audio/mpeg','.webp':'image/webp','.jpg':'image/jpeg','.png':'image/png','.woff2':'font/woff2','.glb':'model/gltf-binary'}
// The same field guide also works from disk. Its self-contained chapters
// embed fonts and scripts, which the game itself never needs.
const guideHeaders=new Map()
function chapterPolicy(file,etag){
 const saved=guideHeaders.get(file)
 if(saved?.etag===etag)return saved.value
 const page=fs.readFileSync(file,'utf8').replace(/\r\n?/g,'\n')
 const hashes=[...page.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)]
   .filter(m=>!!m[1].trim()).map(m=>"'sha256-"+crypto.createHash('sha256').update(m[1]).digest('base64')+"'")
 const value="default-src 'self'; img-src 'self' data:; script-src 'self' "+hashes.join(' ')+"; font-src 'self' data:; object-src 'none'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'"
 guideHeaders.set(file,{etag,value})
 return value
}
const server=http.createServer((req,res)=>{
 res.setHeader('X-Content-Type-Options','nosniff')
 res.setHeader('Referrer-Policy','no-referrer')
 res.setHeader('Content-Security-Policy',"default-src 'self'; img-src 'self' blob: data:; connect-src 'self' ws: wss: blob:; object-src 'none'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'")
 const uri=req.url.split('?')[0]
 if(!['GET','HEAD'].includes(req.method)){res.writeHead(405).end();return}
 if(uri==='/health'){res.writeHead(200,{'Content-Type':'application/json'}).end('{"ok":true}');return}
 if(uri==='/guide'){res.writeHead(302,{Location:'/guide/'}).end();return}
 const file=uri==='/'?'/index.html':uri==='/guide/'?'/guide/index.html':uri==='/favicon.ico'?'/mark.svg':uri, ext=path.extname(file)
 const reading=file.startsWith('/guide/')
 if(!/^\/[\w./-]+$/.test(file)||file.includes('..')||!Object.hasOwn(types,ext)){res.writeHead(404).end();return}
 const f=path.join(root,file)
 const source=reading?path.join(root,'..',file):f
 fs.stat(source,(err,stats)=>{
  if(err||!stats.isFile()){res.writeHead(404).end();return}
  const etag='"'+stats.mtimeMs.toString(36)+'-'+stats.size+'"'
  if(reading&&ext==='.html'){
   try{res.setHeader('Content-Security-Policy',chapterPolicy(source,etag))}
   catch{res.writeHead(404).end();return}
  }
  res.setHeader('ETag',etag)
  res.setHeader('Cache-Control','no-cache')
  if(req.headers['if-none-match']===etag){res.writeHead(304).end();return}
  res.setHeader('Content-Type',types[ext])
  if(req.method==='HEAD'){res.end();return}
  let gz=!!req.headers['accept-encoding']?.includes('gzip')&&/\.(js|html|css|svg)$/.test(file)
  if(gz){res.setHeader('Content-Encoding','gzip');res.setHeader('Vary','Accept-Encoding')}
  else res.setHeader('Content-Length',stats.size)
  let stream=fs.createReadStream(source);stream.on('error',()=>res.destroy())
  if(gz)stream=stream.pipe(zlib.createGzip({level:5}))
  stream.pipe(res)
 })
})
const wss=new WebSocketServer({noServer:true,maxPayload:3072,perMessageDeflate:false})
server.on('upgrade',(req,socket,head)=>{
 if(req.url!=='/flock'||wss.clients.size>=128)return socket.destroy()
 if(req.headers.origin){
 try{if(new URL(req.headers.origin).host!==req.headers.host)return socket.destroy()}catch{return socket.destroy()}
 }
 wss.handleUpgrade(req,socket,head,ws=>wss.emit('connection',ws,req))
})
const rooms=new Map()
const saves=require('./saves.cjs')(dir,rooms,(r,state)=>hook('save',r,state))
function roomId(){let k='';for(let i=0;i<5;i++)k+='ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[crypto.randomInt(32)];return rooms.has(k)||saves.exists(k)?roomId():k}
const send=(ws,m)=>{if(ws.readyState===1&&ws.bufferedAmount<256000)ws.send(JSON.stringify(m))}
const all=(r,m)=>{for(const p of r.list.values())send(p.ws,m)}
const update=r=>{r.dirty=true;hook('update',r);progress.progress(r);rewardHats(r);all(r,{t:'state',s:r.s,time:Date.now()})}
const note=(r,text,icon='feather')=>all(r,{t:'msg',text,icon})
function info(r){all(r,{t:'info',players:[...r.list.values()].map(({id,name,bird,skin,hat,art,p,cool})=>({id,name,bird,skin,hat,art,p,cool}))})}
const say=(p,text,icon='info')=>send(p.ws,{t:'msg',text,icon})
function act(r,p,a,target='',data){all(r,{t:'act',id:p.id,a,target,data,sync:a==='pair'?Date.now():undefined})}
const valid=(n,min=0,max=5)=>Number.isInteger(n)&&n>=min&&n<=max
const clean=(x,len)=>typeof x==='string'?x.replace(/[\u0000-\u001f\u007f<>\u202a-\u202e\u2066-\u2069]/g,'').trim().slice(0,len):''
const api={actPair,unlock,grantHat,clean,send,say,update,note,info,all,act,spawn,valid,closeTo,depart,changeZone,saves}
const progress=api.progress=require('./profileHost.cjs')(api)
const {summary}=require('./progression')
function unlock(r,p){
 if(r.s.secret)return
 r.s.secret=true;note(r,'Секрет раскрыт! Газовый ара теперь доступен всей стае.','wrench')
 for(const q of r.list.values()){q.secret=true;send(q.ws,{t:'prize',prize:sign})}
}
const {satisfied}=require('./berth.js')
const modules=[
 api.journey=require('./journeyHost.cjs')(api),
 api.wings=require('./wingHost.cjs')(api),
 api.tow=require('./towHost.cjs')(api),
 api.skim=require('./skimHost.cjs')(api),
 api.ballet=require('./balletHost.cjs')(api),
 api.ruby=require('./rubyHost.cjs')(api),
 api.roost=require('./roostHost.cjs')(api),
 api.museum=require('./museumHost.cjs')(api),
 api.party=require('./partyHost.cjs')(api),
 api.raid=require('./raidHost.cjs')(api),
 api.dive=require('./diveHost.cjs')(api),
 api.rookery=require('./rookeryHost.cjs')(api),
 api.toys=require('./toysHost.cjs')(api),
 api.ceiling=require('./ceilingHost.cjs')(api),
 api.trapeze=require('./trapezeHost.cjs')(api),
 api.regatta=require('./regattaHost.cjs')(api),
 api.town={busy:(r,p)=>api.raid?.busy(r,p)||api.dive?.busy(r,p)||api.rookery?.busy(r,p)||api.wx?.busy(r,p)||api.alley?.busy(r,p)||api.quay?.busy(r,p)||api.case?.busy(r,p)||api.forest?.busy(r,p)||false},
 api.temple=require('./templeHost.cjs')(api),
 api.field=require('./fieldHost.cjs')(api),
 api.homing=require('./homingHost.cjs')(api),
 api.rescue=require('./rescueHost.cjs')(api),
 api.forest=require('./reserveHost.cjs')(api),
 api.wx=require('./windHost.cjs')(api),
 api.fresnel=require('./fresnelHost.cjs')(api),
 api.lockwork=require('./lockHost.cjs')(api),
 api.postal=require('./postalHost.cjs')(api),
 api.bazaar=require('./bazaarHost.cjs')(api),
 api.quay=require('./quayHost.cjs')(api),
 api.alley=require('./alleyHost.cjs')(api),
 api.rides=require('./ridesHost.cjs')(api),
 api.news=require('./newsHost.cjs')(api),
 api.album=require('./albumHost.cjs')(api),
 api.pitch=require('./pitchHost.cjs')(api),
 api.cargo=require('./cargoHost.cjs')(api),
 api.escape=require('./escapeHost.cjs')(api),
]
function hook(key,...args){
 for(let mod of modules)if(mod[key]?.(...args)===true&&['ability','interact','packet'].includes(key))return true
}
function spawn(p,zone,index=0){
 let v=zone===0&&p.ws?.room?.s?.open?[0,.011,1.282]:startPositions[zone].slice()
 v[0]+=[0,-.32,.32,-.64,.64,.17][index%6]*(zone?2:1)
 if(index===5&&!zone)v[2]+=.12
 p.p=v;p.rot=[0,0];p.flags=0;p.motion=null;p.zone=zone;p.stepAt=0
}
function join(ws,m){
 if(ws.person)return
 let code=clean(m.code,5).toUpperCase(),r=rooms.get(code)
 if(!r&&code&&rooms.size<180)r=saves.restore(code)
 if(!r){
  if(code)return send(ws,{t:'error',text:'Комната не найдена. Проверьте код или создайте новую.'})
  if(rooms.size>=180)return send(ws,{t:'error',text:'Все комнаты заняты. Попробуйте чуть позже.'})
  code=roomId()
  r={code,s:initial(),list:new Map(),away:new Map(),last:Date.now()}
  rooms.set(code,r)
 }
 // A stale TCP connection can outlive Wi-Fi. A retry from the same live
 // client may take its own place even if the room is full. A second tab
 // opening the notebook must never silently start a fresh profile.
 const live=m.token&&[...r.list.values()].find(q=>q.token===m.token)
 if(live){
  if(!m.link||m.link!==live.ws?.link)return send(ws,{t:'error',text:'Эта птица уже в игре. Для второй птицы выберите «Войти по коду» и укажите '+code+'.'})
  const stale=live.ws
  detach(stale,true)
  stale.close(4001)
 }
 if(r.list.size>=6)return send(ws,{t:'error',text:'В стае уже шесть птиц.'})
 let p=r.away.get(m.token),secret=m.prize===sign
 if(m.token&&!p)return send(ws,{t:'error',text:'Сервер не нашёл эту птицу в архиве. Войти новой птицей можно по коду '+code+'.'})
 if(!p){
  if(!valid(m.bird)||m.bird===5&&!secret&&!r.s.secret)return send(ws,{t:'error',text:'Сначала соберите ключ на верстаке.'})
  p={id:random().slice(0,8),token:random(),name:clean(m.name,16)||'Кеша',bird:m.bird,skin:m.skin===1?1:0,cool:0,secret}
  const tickets=new Set(Array.isArray(m.tickets)?m.tickets.slice(0,48):[])
  const goals=hatGoals(r.s)
  p.collection=new Set(hats.map((_,i)=>i).filter(i=>goals[i]||tickets.has(hatTickets[i])))
  p.hat=p.collection.has(m.hat)?m.hat:0;p.art=livery(m.art)
  spawn(p,r.s.zone,r.list.size)
 }else{
  r.away.delete(p.token)
  if(p.zone!==r.s.zone)spawn(p,r.s.zone,r.list.size)
 }
 if(!r.list.size&&r.paused&&!r.s.finished)r.s.start+=Math.max(0,Date.now()-r.paused)
 r.paused=0
 progress.start(p)
 if(r.s.secret)p.secret=true
 for(const [i,ok]of hatGoals(r.s).entries())if(ok)p.collection.add(i)
 ws.person=p;p.ws=ws;ws.room=r;r.list.set(p.id,p);ws.link=random()
 send(ws,{t:'hello',id:p.id,code,token:p.token,link:ws.link,s:r.s,p:p.p,rot:p.rot,bird:p.bird,skin:p.skin,time:Date.now(),hat:p.hat,art:p.art,hats:[...p.collection],stats:summary(p.stats),tickets:closet(p),prize:p.secret?sign:null,testing:ws.testing})
 hook('join',r,p);info(r);r.dirty=true
 if(!r.saved)saves.save(r)
 if(!live&&r.list.size>1)note(r,p.name+' в стае','users')
}
function depart(r,p,way){
 api.journey.vote(r,p,1,way)
}
function changeZone(r,to=r.s.zone+1,destination=null){
 const s=r.s,from=s.zone
 if(!valid(to,0,2)||to===from)return
 if(to===1&&s.nevaStart==null)s.nevaStart=Math.max(0,Date.now()-s.start)
 s.zone=to;s.reached=Math.max(s.reached||0,to)
 hook('zone',r,from,to);s.depart=0;s.ready={};progress.progress(r);rewardHats(r)
 let i=0
 for(const p of r.list.values()){
  spawn(p,s.zone,i++);p.cool=0;p.ws.posesUntil=0
  const placed=destination?.id===p.id
  if(placed){p.p=destination.pos.slice();p.rot=destination.rot.slice()}
  send(p.ws,{t:'zone',s,p:p.p,rot:placed?p.rot:undefined,testJump:destination?true:undefined,time:Date.now()})
 }
 info(r);saves.save(r)
}
function closeTo(p,id,extra=.28){
 if(!Object.hasOwn(sites,id))return false
 const point=p.ws?.room?.s?.freight?.[id]?.pos??sites[id].pos
 return dist(point,p.p)<sites[id].reach+extra
}
function actPair(r,p,id){
 const s=r.s,b=p.bird,idx=pairIds.indexOf(id)
 if(b!==idx||idx<0||s.zone!==0||s.pairs.includes(b)&&![1,2,5].includes(b))return false
 const pal=[...r.list.values()].find(x=>x!==p&&x.bird===b&&closeTo(x,id,.6))
 if(!pal)return false
 if(b===1&&s.twigs.length<3||b===2&&!s.flowers?.length)return false
 if((p.encounter||0)>Date.now()||(pal.encounter||0)>Date.now())return false
 p.encounter=pal.encounter=Date.now()+5600
 if(!s.pairs.includes(b))s.pairs.push(b)
 if(b===0)s.window=true
 if(b===3)s.music=true
 note(r,'Вместе • '+pairWin[b],'heart')
 act(r,p,'pair',id,pal.id)
 return true
}
function ability(r,p,id){
 const s=r.s,b=p.bird,now=Date.now()
 if(now<p.cool)return say(p,'Способность ещё восстанавливается')
 if(!Object.hasOwn(sites,id)||!closeTo(p,id)||!available(id,s))id=''
 if(hook('ability',r,p,id))return
 p.cool=now+birds[b].cool*1000*(1-.12*progress.skill(p,'voice'))
 const done=(mode,target='')=>{act(r,p,'skill',target,{mode,cool:p.cool});update(r)}
 if(s.zone===0&&!s.open){
  if(b===5&&['lock','latch'].includes(id)){s.open=s.solved=true;note(r,'Замок откручен!','wrench');return done('open')}
  if(b===3&&!s.solved){s.seen=true;return done('repeat','toy')}
  if(b===1){s.held=now+4500;s.by='voice';note(r,'Кольцо качнулось! Быстро к засову.','bell');return done('shout')}
 }
 if(!s.zone&&s.open){
  if(b===0&&id==='window'){
   s.handle=true;s.window=s.power
   note(r,s.power?'Ара распахнул раму!':'Рама сдвинута. Подайте питание у окна.','wind');return done('open')
  }
  if(b===3&&id==='phone'){
   if(!s.addressKnown){p.cool=0;return say(p,'Прочтите адрес на открытке у входной двери.','map-pin')}
   p.cool=0;return send(p.ws,{t:'modal',id:'delivery'})
  }
  if((b===4||b===5)&&id==='vent'){s.vent=true;note(r,'Решётка слетела! Шахта открыта.','fan');return done('open')}
  if(b===5&&(id==='panel'||id==='window')){s.window=true;note(r,'Фиксаторы сняты. Окно открыто!','wrench');return done('open')}
  if(b===5){
   let metal=partIds.filter(x=>!s.parts.includes(x)&&!s.freight[x]&&at(p.p,x)<3.5)
   if(metal.length){s.parts.push(...metal);note(r,'Металл притянулся к ключу.','nut');return done('power')}
  }
 }
 if(b===1){s.distracted=s.hawk=now+20000;note(r,s.zone===1?'Ястреб отступил на 20 секунд':s.zone===2?'Эхо летит над кронами':'Кот отвлёкся на 20 секунд','audio-lines');return done('shout')}
 if(b===2&&(s.zone!==0||s.open)){
  const q=[...r.list.values()].filter(x=>x!==p).sort((a,b)=>dist(p.p,a.p)-dist(p.p,b.p))[0]
  if(q){p.p=q.p.slice();return done('warp',q.id)}
 }
 if(b===3){
  p.cool=now+2500
  if(!s.zone)say(p,s.delivery?'Курьер уже вызван.':'Умный голос сработает рядом с телефоном.','mic')
  return done('scan')
 }
 done(b===2?'restore':b===4?'rise':'dash')
}
function interact(r,p,m){
 const s=r.s,now=Date.now(),id=m.id,v=m.v
 const dialog=name=>send(p.ws,{t:'modal',id:name||id})
 const announce=(x,icon)=>note(r,x,icon||sites[id].icon)
 if(!Object.hasOwn(sites,id)||!available(id,s)||!closeTo(p,id))return
 if(hook('interact',r,p,m))return
 if(v===undefined&&actPair(r,p,id)){update(r);return}
 switch(id){
 case'seed':case'water':case'food':case'bath':case'spring':case'flower':case'fountain':
  progress.eat(r,p,id);return
 case'toy':
  s.seen=true;dialog();break
 case'lock':
  if(!valid(v,0,2)){dialog();return}
  act(r,p,'bell',id,v)
  if(s.seq[s.notes.length]===v)s.notes.push(v)
  else{s.notes=[];act(r,p,'wrong',id);say(p,'Мимо. Начните мелодию сначала.','music')}
  if(s.notes.length===4){s.solved=true;announce('Верная мелодия. Теперь потяните засов.','lock-keyhole-open')}
  break
 case'weight':
  if(s.by===p.id&&s.held>now) return say(p,'Пока кольцо вверху, друг может отодвинуть засов.')
  s.by=p.id;s.held=now+8500;announce('Противовес поднят! Другой игрок может снять засов.');break
 case'latch':
  if(!s.solved&&(s.held<now||s.by===p.id))return say(p,'Сыграйте мелодию или попросите друга поднять противовес.')
  s.open=true;announce('Дверца открыта. Расправляйте крылья!','lock-keyhole-open');break
 case'remote':
  s.distracted=now+32000;announce('Кот смотрит на рыбок. У вас 32 секунды!','tv');break
 case'handle':
  if(s.distracted<=now){act(r,p,'cat',id);return say(p,'Кот проснулся! Найдите пульт у дивана.','cat')}
  s.handle=true;announce('Оконная ручка теперь у стаи.');break
 case'panel':
  if(!valid(v,0,8)){dialog();return}
  s.tiles[v]=turn(s.tiles[v]);act(r,p,'tick',id,v)
  if(current(s.tiles).ok){s.power=true;announce('Питание восстановлено!','zap')}
  break
 case'window':
  if(s.window){depart(r,p,'Балкон');break}
  if(!s.handle||!s.power)return say(p,(!s.handle?'Нужна ручка со стола. ':'')+(!s.power?'Включите питание у окна.':''),'key-round')
  s.window=true;announce('Окно распахнулось. Слетайтесь к балкону!');break
 case'post':
  s.addressKnown=true;dialog();break
 case'phone':
  if(p.bird!==3)return say(p,'Только жако может убедить курьера. Выберите птицу в меню стаи на B.','mic')
  if(!s.addressKnown)return say(p,'Адрес на открытке возле входной двери.','map-pin')
  if(!Array.isArray(v)){dialog('delivery');return}
  if(v.length!==4||v.slice(0,3).join('')!==s.address.join('')||v[3]!==1)return say(p,'Адрес или примечание не подходят. Нужна большая сумка.','shopping-bag')
  s.delivery=now+10000;announce('Заказ принят. Ждите курьера у входа!','shopping-bag');break
 case'bag':
  if(now<s.delivery)return say(p,'До приезда курьера ещё '+Math.ceil((s.delivery-now)/1000)+' с')
  depart(r,p,'Сумка курьера');break
 case'vent':
  if(!s.vent)return say(p,'Какаду или Газовый ара могут снять решётку способностью Q.','fan')
  depart(r,p,'Вентиляция');break
 case'bench':
  if(s.secret)return dialog('unlocked')
  if(s.parts.length<3){dialog('bench');return}
  if(!Array.isArray(v)){dialog('assembly');return}
  if(v.join('-')!=='0-2-1')return say(p,'Детали заклинило. Сначала основа, а регулировка в конце.','wrench')
  unlock(r,p)
  break
 case'nest':
  return say(p,s.pairs.includes(1)?'Уютно! Лучше домика не найти.':s.twigs.length<3?'Веточки '+s.twigs.length+'/3. Загляните к растениям и под стол.':'Для постройки здесь нужны две аратинги.','birdhouse')
 case'date':
  if(!s.flowers?.length)return say(p,'Принесите ромашку с лоджии или ленточку с кошачьей башни.','flower-2')
  return say(p,s.pairs.includes(2)?'Ваш любимый уголок.':'Два неразлучника могут устроить здесь свидание.','heart')
 case'radio':s.music=!s.music;announce(s.music?'Танцует вся квартира!':'Проигрыватель выключен.');break
 case'pot':act(r,p,'drum',id);return
 case'ball':s.ball=now;act(r,p,'ball',id);break
 case'switch':s.lights=!s.lights;break
 default:
  if(partIds.includes(id)){s.parts.push(id);announce(sites[id].title+' • Детали '+s.parts.length+'/3','wrench')}
  else if(id.startsWith('twig')){s.twigs.push(id);announce('Веточки для гнезда • '+s.twigs.length+'/3','leaf')}
  else if(id.startsWith('plume')){s.plumes.push(id);announce('Золотые перья • '+s.plumes.length+'/3','feather')}
  else if(id.startsWith('fruit')){s.fruits.push(id);announce('Маракуйя • '+s.fruits.length+'/3','cherry');progress.eat(r,p,id)}
  else if(id.startsWith('vane')){
   let i=+id.at(-1)
   if(!valid(v,0,3)){dialog();return}
   s.headings[i]=v
   if(v===s.direction[i]){s.vanes[i]=true;announce(s.vanes.every(Boolean)?'Поток найден! Летите сквозь кольца.':'Флюгер настроен. Ветер крепчает.','wind')}
   else say(p,'Флюгер должен смотреть навстречу ветру.','wind')
  }
 }
 act(r,p,'use',id)
 update(r)
}
function handle(r,p,m){
 let now=Date.now(),s=r.s
 if(m.t==='testCmd'||(m.t==='chat'&&typeof m.text==='string'&&m.text.trim().startsWith('/'))){
  runCommand(r,p,m.t==='testCmd'?m.line:m.text.trim(),api)
  return
 }
 if(m.t!=='move'&&hook('packet',r,p,m))return
 if(m.t==='launch'&&s.zone===0&&s.open&&s.window&&p.p[2]<-5.7&&!s.ready[p.id]){
  depart(r,p,'Балкон');update(r);return
 }
 if(m.t==='move'){
  let a=m.a
  if(m.zone!==s.zone||!Array.isArray(a)||a.length!==6||!a.every(Number.isFinite))return
  // Even the slowest active camera (the replay viewer) reports every
  // 350 ms. Allow a short stall, then drop unsent frames until it wakes.
  p.ws.posesUntil=now+2400
  p.sampleAt=sourceFrame(p,m.phaseAt,now,s.zone)
  progress.movement(p,now,a,a[5]|0)
  p.p=[clamp(a[0],-160,160),clamp(a[1],0,110),clamp(a[2],-200,180)]
  p.rot=[a[3]%6.28319,clamp(a[4],-1.55,1.55)]
  p.flags=clamp(a[5]|0,0,63)
  const motion=acceptMotion(m.motion)
  if(motion)p.motion=motion
  if(s.zone===1&&satisfied(p)&&!p.claimedBerth&&!api.party.busy?.(r,p)){
   p.claimedBerth=true
   if(progress.give(p,85,'Свистать всех наверх!',17,'pirate'))note(r,p.name+' принят на борт!','anchor')
   send(p.ws,{t:'medal',id:'pirate'})
  }else if(p.claimedBerth&&!satisfied(p))p.claimedBerth=false
  hook('move',r,p,now)
  return
 }
 if(m.t==='save'){
   if(now-(p.saveAt||0)<1500)return
   p.saveAt=now
   const ok=saves.save(r)
   send(p.ws,{t:'saved',time:now,ok})
   return
 }
 if(progress.packet(r,p,m))return
 if(m.t==='style'){
   if(!valid(m.bird)||m.bird===5&&!p.secret)return say(p,'Сначала завершите особое задание в мастерской.','wrench')
   if(now<(p.changeAt||0))return
   p.changeAt=now+360
   if(m.hat!==undefined&&!p.collection.has(m.hat))return say(p,'Сначала откройте эту шляпу.','lock-keyhole')
   p.bird=m.bird;p.skin=m.skin===1?1:0;p.hat=m.hat??p.hat;if(m.art)p.art=livery(m.art)
   info(r);act(r,p,'change','wardrobe')
   return
 }
 if(m.t==='ping')return send(p.ws,{t:'pong',n:m.n,time:now})
 if(m.t==='chat'&&now-(p.chat||0)>460){
  p.chat=now;const text=clean(m.text,128);if(text)all(r,{t:'chat',id:p.id,name:p.name,text});return
 }
 if(m.t==='action'&&now-(p.action||0)>240){
  p.action=now
  if(['call','dance','peck','preen','wave','heart','flap','juggle'].includes(m.a))act(r,p,m.a)
  if(m.a==='mark'&&Array.isArray(m.pos)&&m.pos.length===3&&m.pos.every(Number.isFinite))act(r,p,'mark','',m.pos)
  if(m.a==='share'||m.a==='hug'){
   let q=r.list.get(m.id)
   if(q&&p!==q&&dist(p.p,q.p)<(s.zone?4:1.45)){
    if(m.a==='share')progress.share(r,p,q)
    else{act(r,p,m.a,q.id);progress.give(p,14,'Близкий друг',1,'hug:'+q.id)}
   }
   else say(p,'Подлетите ближе к другу.','heart')
  }
  return
 }
 if(m.t==='ring'&&s.zone===1&&s.beacon&&s.vanes.every(Boolean)&&m.i===s.rings&&rings[s.rings]&&dist(p.p,rings[s.rings])<4.8){
  s.rings++;act(r,p,'ring','',s.rings)
  if(s.rings===rings.length)api.journey.unlock(r)
  update(r);return
 }
 if(m.t==='skill')return ability(r,p,m.id)
 if(m.t==='use'){
   // Chords may arrive in the same network frame as opening a panel.
   // Limit sustained spam while preserving small bursts in their original order.
   p.credit=Math.min(12,(p.credit??12)+(now-(p.lastUse??now))*.012)
   p.lastUse=now
   if(p.credit>=1){p.credit--;interact(r,p,m)}
 }
}
function detach(ws,returning=false){
 const r=ws.room,p=ws.person
 if(!r||!p||p.ws!==ws)return
 ws.room=null;ws.person=null
 r.last=Date.now();p.left=r.last;p.ws=null;r.away.set(p.token,p);r.list.delete(p.id);delete r.s.ready[p.id]
 hook('leave',r,p)
 if(returning)return
 if(!r.list.size){r.paused=r.last;r.s.depart=0;r.s.ready={};saves.save(r);return}
 note(r,p.name+' покидает стаю','bird');info(r);update(r)
}
wss.on('connection',(ws,req)=>{
 ws.testing=localCommands(host,req)
 ws.alive=true;ws.since=Date.now();ws.count=0
 ws.on('pong',()=>{ws.alive=true})
 ws.on('message',(buf,binary)=>{
  if(ws.readyState!==1)return
  if(binary||++ws.count>170)return ws.close(1008)
  let m
  try{m=JSON.parse(buf.toString())}catch{return}
  if(!m||typeof m!=='object')return
  if(!ws.person){if(m.t==='join')join(ws,m);return}
  handle(ws.room,ws.person,m)
 })
 ws.on('error',()=>ws.terminate())
 ws.on('close',()=>detach(ws))
})
setInterval(()=>{
 let now=Date.now()
 for(const r of rooms.values()){
  if(!r.list.size)continue
  hook('tick',r,now)
  if(r.list.size>1){
   const peers=[...r.list.values()]
   const legacy=peers.some(p=>p.motion&&p.motion.length<63)
   // During a rolling upgrade the previous viewer accepts at most the
   // original 59 fields. Keep its wing pose usable in mixed sessions.
   const people=peers.map(p=>[p.id,...p.p,...p.rot,p.flags,
    legacy&&p.motion?.length>59?p.motion.slice(0,59):p.motion,p.sampleAt||0])
   // The first valid move is sent after the local scene has been drawn.
   // Until then this socket only needs the roster and reliable events.
   // Do not queue 20 Hz wing poses behind a slow shader compilation.
   const frame={t:'frame',at:now,zone:r.s.zone,people}
   for(const p of peers)if(p.ws.posesUntil>now)send(p.ws,frame)
  }
 }
},50)
setInterval(()=>{for(let ws of wss.clients)ws.count=0},1000)
setInterval(()=>{
 let now=Date.now()
 for(let ws of wss.clients){
  if(!ws.alive||!ws.person&&now-ws.since>30000){ws.terminate();continue}
  ws.alive=false;ws.ping()
 }
 for(const [k,r] of rooms){
  if(!r.list.size&&now-r.last>3600000)rooms.delete(k)
  while(r.away.size>30)r.away.delete(r.away.keys().next().value)
 }
},15000)
let url='http://'+host+':'+port+'/'
function openGame(){if(process.argv.includes('--open')&&host==='127.0.0.1')require('node:child_process').spawn('explorer.exe',[url],{windowsHide:true,detached:true,stdio:'ignore'}).unref()}
server.on('error',err=>{
 if(err.code==='EADDRINUSE'&&process.argv.includes('--open'))return fetch(url+'health').then(r=>r.json()).then(d=>{if(d.ok)openGame();process.exit(d.ok?0:1)}).catch(()=>process.exit(1))
 console.error(err.message);process.exit(1)
})
server.listen(port,host,()=>{
 if(port===0)url='http://'+host+':'+server.address().port+'/'
 console.log('Na volyu!  '+url+'    Ctrl+C to stop')
 openGame()
})
