const {inStudio,filmStock,dryPlate,strips,alignment}=require('./escapeFilmRules.js')

module.exports=function(api,{stage,award,error}){
 function stop(r){
  const x=r.s.escape
  if(!x?.film?.lit)return
  x.film=dryPlate(x.film)
  r.esCabin=0
  return true
 }
 function interact(r,p,{id}){
  if(id!=='escapeFilm')return
  const now=Date.now()
  if(now<(p.esProjector||0))return true
  p.esProjector=now+720
  const x=r.s.escape,f=x.film??=filmStock()
  if(f.lit)stop(r)
  else{
   f.lit=true;f.started=now
   r.esCabin=now
   api.note(r,'Диафильм Бруно. В кабинете ловят тени на три жёрдочки.','film')
  }
  api.act(r,p,'use',id)
  api.update(r);return true
 }
 function packet(r,p,m){
  if(m.t!=='action'||m.a!=='call')return
  const f=r.s.escape.film
  if(!f?.lit||f.next||!(p.flags&32)||api.party?.busy?.(r,p))return
  const now=Date.now()
  if(now<(p.esPicture||0))return
  const me=alignment(f,now,...p.p)
  if(!me)return
  p.esPicture=now+330
  const poses=new Map()
  for(const who of r.list.values()){
   if(!(who.flags&32)||api.party?.busy?.(r,who))continue
   const b=alignment(f,now,...who.p)
   if(!b?.target||b.target.print)continue
   if(!poses.has(b.target.i)||b.ok)poses.set(b.target.i,{b,who})
  }
  const ready=[...poses.values()].filter(p=>p.b.ok)
  if(!ready.length)return
  if(f.index>1&&ready.length<poses.size){
   if(now>(p.esLag||0)){api.say(p,'Почти. Ждём, когда все тени встанут на свои места.','film');p.esLag=now+1800}
   return
  }
  for(const {who,b}of ready)f.printed[b.target.i]={u:b.u,bird:who.bird,hat:who.hat||0,skin:who.skin||0}
  const taken=ready.length
  f.flash=now
  if(taken>1){
   f.pairs++
   stage(r,p,'doubleShadow','Двойная экспозиция. Сразу две тени на одном снимке!',32,4,'film')
  }
  if(f.printed.filter(Boolean).length===strips[f.index].roles.length){
   f.album[f.index]=f.printed.slice()
   f.next=now+(f.index===3?9700:3280)
   f.done=Math.max(f.done,f.index+1)
   if(f.index===3){
    stage(r,p,'allShadows','Четыре кадра на плёнке! В примерочной вас ждёт шапка «Квакуша».',95,15,'film')
    award(r,'esShadow')
   }
  }
  api.update(r)
 }
 function tick(r,now){
  const f=r.s.escape?.film
  if(!f?.lit)return
  if([...r.list.values()].some(p=>inStudio(...p.p)))r.esCabin=now
  if(now-(r.esCabin||0)>54000)return stop(r)
  if(f.next&&now>=f.next){
   if(f.index===3)return stop(r)
   f.index++;f.next=0;f.started=now;f.printed=[]
   return true
  }
 }
 function save(r,s){
  if(s.escape?.film)s.escape.film=dryPlate(s.escape.film)
 }
 return {interact,packet,tick,save,clear:stop}
}
