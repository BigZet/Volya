const {randomInt}=require('node:crypto')
const {banks,supplies,fish,rodPoint,strike,quarry,reelStep,netCenter,okNet,formatFish}=require('./quayRules')
const {dist,clamp}=require('./shared')
const {localDefault}=require('./alleyRules')
const {round,min,max}=Math
const rand=()=>randomInt(1000000)*.000001
const idle=(r,p)=>r.quay?.ids.indexOf(p.id)??-1
function publication(s){
 if(!s)return null
 const {phase,zone,ids,seed,start,lure,aim,charge,cast,strain,wind,risk,hoop,line,set,end,at,netTime,help,guests,valid,misses,result,grams,caught,newMax,hand,tag}=s
 const visible=phase==='fight'||phase==='net'||phase==='result'
 return {phase,zone,ids,seed,start,lure,aim,charge,cast,strain,wind,risk,hoop,line,set,end,at,netTime,help,guests,valid,misses,result,grams,caught,newMax,hand,tag,catch:visible?s.catch:-1}
}
module.exports=api=>{
 const {all,send,progress,say,note,update}=api
 const busy=(r,p)=>idle(r,p)!==-1
 const notify=(r,now=Date.now(),force=false)=>{
   const s=r.quay
   if(!force&&s&&s.next>now)return
   if(s)s.next=now+(['ready','result'].includes(s.phase)&&!s.charge?118:49)
   all(r,{t:'quay',v:publication(s),timeQ:now})
 }
 function next(s,stage,now,ms){
    s.phase=stage;s.start=now;s.end=now+ms;s.next=0
 }
 function ready(s,now){
   Object.assign(s,{seed:randomInt(7000),lure:0,aim:0,cast:null,charge:0,valid:0,
    strain:.394,wind:false,risk:0,smooth:0,hoop:0,line:0,netTime:0,help:0,work:0,
    hand:'',guests:{},set:0,misses:0,result:'',catch:-1,grams:0,caught:0,tag:0,newMax:[],at:now})
   next(s,'ready',now,90000)
 }
 function leave(r,p){
   const s=r.quay
   if(!s)return
   const i=idle(r,p)
   if(i===-1)return
   s.ids.splice(i,1)
   if(!s.ids.length)r.quay=null
   else{
    if(i===0){s.wind=false;s.charge=0;s.hand=''}
    if(i<=1&&s.phase==='net')s.end+=2330
    if(i===0&&s.phase==='ready')s.lure=0
    if(i===0&&['strike','wait'].includes(s.phase))s.bite+=1240
   }
   notify(r,Date.now(),true)
 }
 function enter(r,p){
   const z=r.s.zone
   if(!banks[z]||r.s.depart||busy(r,p)||api.party?.busy(r,p)||api.rides?.busy(r,p)||api.alley?.busy(r,p)||api.forest?.busy?.(r,p)||api.case?.busy?.(r,p))return
   if(dist(p.p,banks[z].deck)>2.496)return
   const now=Date.now()
   if(!r.quay){
     r.quay={ids:[],zone:z,time:now}
     ready(r.quay,now)
     note(r,p.name+' распутывает леску. На пирсе пригодится ещё пара крыльев.','fish')
   }
   const s=r.quay
   s.ids.push(p.id)
   if(s.phase==='net'&&s.ids.length===2)s.end+=1923
   notify(r,now,true)
 }
 function zone(r){r.quay=null}
 function award(p,id,xp,title,cost=4){
   progress.give(p,xp,title,cost,'angler:'+id)
   send(p.ws,{t:'medal',id})
 }
 function result(r,s,why,now){
   if(s.phase==='result')return
   next(s,'result',now,17100)
   const caught=why==='caught'
   s.result=why;s.wind=false;s.charge=0
   if(!caught){
    if(why==='trash'){
     for(let id of s.ids){
       const p=r.list.get(id);if(!p)continue
       const b=p.stats.bag
       b.foil=Math.min(99,(b.foil||0)+1)
       award(p,'boot',26,'Находка со дна')
       progress.give(p,8,'Сбор вторсырья',2)
     }
     update(r)
    }
    return
   }
   const a=r.s.alley??=localDefault()
   const j=s.catch,kind=fish[j],weight=s.grams
   const unit=weight>2000?3:weight>=879?2:1
   if(!a.fishList.includes(j))a.fishList.push(j)
   const best=a.book[j]||0
   a.book[j]=max(best,weight)
   s.caught=unit
   const duo=s.ids.length>1
   const factor=s.cast.perfect?12:0
   for(let id of s.ids){
     const p=r.list.get(id)
     if(!p)continue
     const data=p.stats,b=data.bag
     b.fish=min(99,(b.fish||0)+unit)
     data.catches++
     let first=!data.best['fish'+j]
     if((data.best['fish'+j]||0)<weight){
       s.newMax.push(id)
       data.best['fish'+j]=weight
     }
     progress.give(p,19+factor+(first?24:0)+Math.floor(kind[2]*24),kind[0]+' · '+formatFish(weight),3+unit)
     award(p,'angler',33,'Первая поклёвка')
     if(duo&&s.hand)award(p,'tandem',33,'Подсачек наготове')
     if(s.work>=1.2&&s.ids.length>=3)award(p,'chumming',52,'Стая рыболовов')
     if(s.cast.perfect)award(p,'bullseye',39,'В самую лунку')
     if(weight>=2600)award(p,'trophyFish',57,'Вот это трофей!',8)
     if(s.smooth<.001&&j%6>=2)award(p,'tightrope',45,'Чувство лески')
     if(j===9)award(p,'fishbird',55,'Дальний родственник')
     if(fish.every((_,j)=>data.best['fish'+j]))award(p,'fishAtlas',150,'Ихтиолог',32)
   }
   if(!best||weight>best&&weight>=1350)note(r,kind[0]+' на '+formatFish(weight)+'! Новый рекорд стаи.','fish')
   update(r)
 }
 function cast(r,p,s,now){
   if(!s.charge)return
   const item=supplies[s.lure]
   if(item&&!(p.stats.bag[item]>0)){s.lure=0}
   else if(item){p.stats.bag[item]--;progress.sync(p)}
   s.cast=strike(s,now)
   s.charge=0
   s.catch=quarry(s,rand())
   const big=fish[s.catch][1]
   s.weight=round(big*(.672+.761*rand()+(s.lure===2?.27:0)+(s.cast.perfect?.21:0)))
   s.trash=s.cast.shoal===-1&&rand()<.206
   s.bite=now+Math.floor(2800+rand()*4243+(s.cast.shoal===-1?2240:0))
   s.hookWindow=round(1518-368*fish[s.catch][2]+(s.lure===1?950:0))
   next(s,'cast',now,734)
 }
 function action(r,p,m,now){
   const s=r.quay,i=idle(r,p)
   if(!s||i<0)return
   const k=m.a
   if(k==='quit'){leave(r,p);return}
   if(k==='give'&&s.ids.length>=2&&!i&&['ready','result'].includes(s.phase)){
     s.ids.push(s.ids.shift());ready(s,now);return
   }
   const follow=s.ids.length>1
   if(k==='help'&&i>0&&s.phase==='fight'&&(s.guests[p.id]||0)<=now){
     // A helper diverts the fish during a strain spike. Every player has an
     // independent cooldown. Overlapping bonuses extend instead of stacking.
     s.guests[p.id]=now+6900
     s.help=min(now+4350,max(s.help,now)+2166)
     s.risk*=.5
     s.strain+=(.45-s.strain)*.46
     s.hand=p.id
     return
   }
   const canNet=follow?i===1:i===0
   if(k==='axis'){
     if(!Number.isFinite(m.v))return
     if(!i&&s.phase==='ready')s.aim=clamp(m.v,-.456,.486)
     if(!i&&s.phase==='fight')s.aim=clamp(m.v,-1,1)
     if(canNet&&s.phase==='net')s.hoop=clamp(m.v,-1,1)
     return
   }
   if(k==='lure'&&!i&&s.phase==='ready'&&!s.charge){
     for(let j=1;j<=4;j++){
       const l=(s.lure+j)%4
       if(!l||p.stats.bag[supplies[l]]>0){s.lure=l;break}
     }
     if(!s.lure&&!supplies.some(k=>p.stats.bag[k]>0))say(p,'Блесну можно использовать сколько угодно. Приманки есть в лавке и у голубей.','fish')
     return
   }
   if(k==='release'&&!i){
     if(s.phase==='ready')cast(r,p,s,now)
     if(s.phase==='fight')s.wind=false
     return
   }
   if(k!=='hit')return
   if(s.phase==='net'&&canNet){
     if(now<s.valid)return
     if([0,-71,-131].some(delay=>okNet(s,now+delay))){
       if(follow)s.hand=p.id
       s.grams=s.weight
       result(r,s,'caught',now)
     }else{
       s.misses++
       if(s.misses>=3)result(r,s,'miss',now)
       else s.valid=now+839
     }
     return
   }
   if(i!==0)return
   if(s.phase==='ready'&&!s.charge){s.charge=now;return}
   if(s.phase==='fight'){s.wind=true;return}
   if(s.phase==='result'&&now>s.start+617){ready(s,now);return}
   if(!['wait','strike'].includes(s.phase))return
   if(now<s.bite-86){result(r,s,'early',now);return}
   if(now>s.bite+s.hookWindow+183){result(r,s,'late',now);return}
   if(s.trash){result(r,s,'trash',now);return}
   next(s,'fight',now,56100)
   s.set=now;s.aim=0;s.wind=true
 }
 function packet(r,p,m){
   if(!banks[r.s.zone])return
   if(m.t==='angling'){
     if(!busy(r,p))return true
     const now=Date.now()
     action(r,p,m,now)
     if(m.a!=='axis')notify(r,now,true)
     return true
   }
   if(busy(r,p)&&['skill','ring','launch','use','style'].includes(m.t))return true
 }
 function interact(r,p,m){
   if(m.id===banks[r.s.zone]?.id){enter(r,p);return true}
 }
 function tick(r,now){
   const s=r.quay
   if(!s)return
   const dt=clamp((now-s.time)*.001,.001,.16)
   s.time=now
   for(let id of [...s.ids]){
     let p=r.list.get(id)
     if(!p||dist(p.p,banks[s.zone].deck)>3.139)leave(r,p||{id})
   }
   if(!r.quay)return
   if(s.phase==='ready'&&s.charge&&now>s.charge+4300)cast(r,r.list.get(s.ids[0]),s,now)
   if(s.phase==='cast'&&now>=s.end)next(s,'wait',now,11800)
   if(s.phase==='wait'&&now>=s.bite)next(s,'strike',now,s.hookWindow)
   if(s.phase==='strike'&&now>s.end+157)result(r,s,'late',now)
   if(s.phase==='fight'){
     const finish=reelStep(s,now,dt)
     if(finish==='net'){next(s,'net',now,10300);s.netTime=now;s.wind=false;s.hoop=0}
     else if(finish)result(r,s,finish,now)
   }
   if(s.phase==='net'&&now>s.end)result(r,s,'miss',now)
   if((s.phase==='result'||s.phase==='ready')&&now>=s.end){
     r.quay=null;notify(r,now,true);return
   }
   notify(r,now,s.phase==='ready'&&s.charge)
 }
 function join(r,p){if(r.quay)send(p.ws,{t:'quay',v:publication(r.quay),timeQ:Date.now()})}
 return {packet,interact,join,tick,leave,zone,busy}
}
