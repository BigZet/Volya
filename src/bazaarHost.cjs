const {shops,shelf,stock,goods,priceList,checkPlate,contract,payouts,tributes,ingredientLabel}=require('./bazaarRules')
const {localDefault,patios}=require('./alleyRules')
const {capacity}=require('./progression')
const {dist}=require('./shared')
const {min,max}=Math
const has=(o,k)=>typeof k==='string'&&Object.hasOwn(o,k)
const count=(ids,k)=>ids.reduce((sum,id)=>sum+Number(id===k),0)
module.exports=api=>{
 const {all,send,say,note,update,progress}=api
 const ensure=r=>{
  const a=r.s.alley??=localDefault()
  a.plan??=[];a.coffer??=[];a.turns??=0;a.paper??=0
  return a
 }
 const label=(p,kind,text)=>send(p.ws,{t:'atTill',kind,text})
 const medal=(p,id)=>send(p.ws,{t:'medal',id})
 function interact(r,p,m){
   if(r.s.zone!==1||!shops.includes(m.id))return
   if(api.town.busy(r,p)||api.rides.busy(r,p)||api.party.busy(r,p))return true
   let a=ensure(r)
   if(m.id==='monger'&&!a.market){
     a.market=true
     progress.flag(r,'firstNet',18,'Чешуйки на полях',3)
     update(r)
   }
   send(p.ws,{t:'modal',id:m.id})
   return true
 }
 function exchange(r,p,m,a){
   const id=m.shop,i=m.row
   if(!Number.isInteger(i)||i<0||i>=priceList[id].length||id==='boss'&&!a.truce)return
   const [key,count,cost]=priceList[id][i],u=p.stats,gain=count>0?-cost:cost
   const qty=u.bag[key]||0,maxStock=key==='nuts'?capacity(u):99
   if(u.shells+gain<0)return label(p,'no','Не хватает ракушек. Продайте что-нибудь или поиграйте во дворе.')
   if(qty+count<0)return label(p,'no','В рюкзаке меньше, чем нужно для обмена.')
   if(qty+count>maxStock)return label(p,'no','Больше в рюкзак не поместится.')
   u.shells+=gain;u.bag[key]=qty+count
   a.cash+=Math.max(gain,0);a.purchases++
   if(gain>0)u.best.earned=(u.best.earned||0)+gain
   if(u.best.earned>=100){progress.give(p,41,'Деловая хватка',4,'trades');medal(p,'sales')}
   if(!progress.give(p,12,'Первая сделка',0,'firstTrade'))progress.sync(p)
   label(p,'deal',(gain>0?'Продано':'Куплено')+' · '+ingredientLabel(key)+' × '+Math.abs(count))
   update(r)
 }
 function present(r,p,m,a){
    if(!has(stock,m.k)||typeof m.to!=='string')return
    const q=r.list.get(m.to)
    if(q===p||!q||!q.ws||dist(p.p,q.p)>4.08||api.town.busy(r,q))return label(p,'no','Друг должен быть рядом, в пределах четырёх метров.')
    let k=m.k,b=q.stats.bag
    if(!(p.stats.bag[k]>=1))return label(p,'no','Такого предмета пока нет.')
    if((b[k]||0)>=(k==='nuts'?capacity(q.stats):99))return label(p,'no','У друга нет места для подарка.')
    p.stats.bag[k]--;b[k]=(b[k]||0)+1
    p.stats.helped++
    label(p,'deal','Подарок получен • '+q.name)
    say(q,p.name+' дарит вам предмет «'+ingredientLabel(k)+'»!','gift')
    if(!progress.give(p,19,'Своим не жалко',0,'bazaarGift'))progress.sync(p)
    progress.sync(q);medal(p,'present')
    update(r)
 }
 // Clear the escrow on disconnect or travel. Passing a preview around costs
 // nothing. Only the owner can withdraw their own ingredients.
 function release(r,p){
   const a=r.s.alley
   if(!a?.coffer?.length)return
   let back=a.coffer.filter(x=>x.owner===p.id)
   if(!back.length)return
   for(let x of back){
      const b=p.stats.bag
      b[x.k]=(b[x.k]||0)+1
   }
   a.coffer=a.coffer.filter(x=>x.owner!==p.id)
   if(p.ws)progress.sync(p)
 }
 function bid(r,p,m,a){
    if(a.truce)return
    const keys=a.coffer.map(x=>x.k)
    if(m.a==='add'){
       if(!has(stock,m.k))return
       if(a.plan.length>=5)return label(p,'no','На весах пять мест. Снимите лишнее.')
       a.plan.push(m.k)
    }else if(m.a==='take'){
       if(!Number.isInteger(m.i)||m.i<0||m.i>=a.plan.length||a.plan[m.i]!==m.k)return
       a.plan.splice(m.i,1)
    }else if(m.a==='clear'){
       a.plan=[]
    }else if(m.a==='withdraw'){
       release(r,p)
    }else if(m.a==='check'){
       a.turns++
       if(!checkPlate(a,a.plan)){
          update(r)
          return label(p,'no','Маркиза качает усами. Сравните обе шкалы и число разных товаров.')
       }
       label(p,'deal','Маркиза согласна! Соберите товары и нажмите «Внести» у весов.')
    }else if(m.a==='put'||m.a==='seal'){
       if(!checkPlate(a,a.plan))return label(p,'no','Сначала уравновесьте весы.')
       if(m.a==='put'){
         let u=p.stats.bag,n=0
         for(let k of a.plan){
           if(count(keys,k)>=count(a.plan,k)||!u[k])continue
           u[k]--;a.coffer.push({owner:p.id,k});keys.push(k);n++
         }
         if(n){progress.sync(p);label(p,'deal','Вклад принят. Ещё можно забрать свои товары.')}
         else return label(p,'no','В рюкзаке нет недостающих товаров.')
       }else{
         const used=keys.slice(),set=[]
         for(let k of a.plan){
            const i=used.indexOf(k)
            if(i<0)return label(p,'no','Нужно принести все товары, указанные в предложении.')
            used[i]='';set.push(a.coffer[i])
         }
         const contributors=new Set(set.map(x=>x.owner))
         a.coffer=a.coffer.filter(x=>!set.includes(x))
         for(let q of r.list.values())release(r,q)
         a.truce=true;a.loftKey=true;a.trust++;a.deals.push('ringKey')
         progress.flag(r,'mafia',135,'Глаз алмаз',19)
         label(p,'deal','Сделка заключена. Ключ от чемодана у стаи.')
         note(r,'Маркиза вручает ключ. Коты перестают охотиться на вас.','key-round')
         for(let q of r.list.values()){
           medal(q,'syndicate')
           if(contributors.size>=2&&contributors.has(q.id))medal(q,'pooled')
         }
       }
    }else return
    update(r)
 }
 function extra(r,p,m,a){
   if(!a.truce||![1,2].includes(m.i)||m.i===1&&a.rooks)return
   const pay=tributes[m.i],b=p.stats.bag
   for(let k of pay)if((b[k]||0)<count(pay,k))return label(p,'no','Маловато будет. Сверьтесь со списком.')
   for(let k of pay)b[k]--
   if(m.i===1){
      a.rooks=true;a.trust++
      progress.team(r,45,payouts[1][0],5,'rooks')
      all(r,{t:'medal',id:'peace'})
      note(r,'Клара принимает перемирие. Гнездо и чердак снова открыты.','bird')
   }else{
      a.trust++;progress.give(p,13,payouts[2][0],38)
   }
   progress.sync(p);label(p,'deal','Остались довольны обе стороны.')
   update(r)
 }
 function packet(r,p,m){
   if(m.t!=='till')return
   if(r.s.zone!==1||!shops.includes(m.shop)||api.town.busy(r,p)||api.rides.busy(r,p)||api.party.busy(r,p)||!api.closeTo(p,m.shop,.39))return true
   if(Date.now()<(p.cashNext||0))return true
   p.cashNext=Date.now()+67
   const a=ensure(r)
   if(m.a==='hat'&&m.shop==='seller'&&Number.isInteger(m.i)&&Object.hasOwn(shelf,m.i)){
     if(p.stats.shells<shelf[m.i])label(p,'no','Недостаточно ракушек. Выйдите на промысел у канала.')
     else if(api.grantHat(p,m.i)){
       p.stats.shells-=shelf[m.i]
       progress.sync(p);a.purchases++;medal(p,'milliner')
       label(p,'deal','Шапка уже в гардеробе. Примерьте её на B!');update(r)
     }
   }else if(m.a==='exchange')exchange(r,p,m,a)
   else if(m.a==='present')present(r,p,m,a)
   else if(m.shop==='boss'){
     if(m.a==='contract')extra(r,p,m,a)
     else bid(r,p,m,a)
   }
   return true
 }
 function join(r){ensure(r)}
 function zone(r){for(let p of r.list.values())release(r,p)}
 return {join,zone,interact,packet,leave:release}
}
