import * as T from 'three'
import {V} from './geo'
import {items,capacity} from './progression'
import {hats} from './collection'
import {I,btn,safe,K,sub,title,toast} from './ui'
import {sfx} from './sound'
import {refresh} from './dialogs'
import {countPlate,contract,checkPlate,dealOptions,priceList,shops,titleBoard,goods,stock,ingredientLabel,shelf,payouts} from './bazaarRules'
import {fish,formatFish} from './quayRules'
import {bazaarArt} from './bazaarArt'

const {max,min}=Math
const money=(v,px=17)=>I('shell',px)+' '+v
const slotIcon=(id,n=18)=>I(items[id]?.[1]||'box',n)
const badge=(id,n)=>'<small>'+slotIcon(id,14)+' '+(n||0)+'</small>'
const owner=(g,id)=>safe(g.players.get(id)?.name||'Напарник')
const choice=(id,icon,label,sel)=>'<button data-do="'+id+'" class="'+(sel?'sel':'')+'">'+I(icon,16)+label+'</button>'
const dialogType=id=>shops.includes(id)
const needs=(a,k)=>Math.max(0,a.plan.filter(x=>x===k).length-a.coffer.filter(x=>x.k===k).length)
function notebook(g){
 const u=g.stats,a=g.s.alley
 const four=j=>{
   const q=fish[j],best=u.best['fish'+j],top=a.book[j]
   let rank=best&&best>=top
   return '<div class="fishLine '+(best?'hasFish':'')+'"><div class="scaleFish" style="--shape:#'+q[5].toString(16).padStart(6,'0')+'">'+I(best?'fish-symbol':'fish',27)+'</div><article><b>'+q[0]+'</b><small>'+(rank?'Лучший в стае':'Личный рекорд')+'</small></article><section><b>'+(best?formatFish(best):'—')+'</b><small>'+(top?formatFish(top):'—')+'</small></section></div>'
 }
 const num=fish.reduce((n,q,j)=>n+Number(!!u.best['fish'+j]),0)
 const totals='<div class="routeCounter"><span>'+I('fish',19)+' Выловлено · '+u.catches+'</span><span>'+I('book-open',19)+' Виды · '+num+'/12</span><span>'+I('users',19)+' Виды стаи · '+a.fishList.length+'/12</span></div>'
 const head=title('fish','Альбом рыболова','Личные рекорды и рекорды стаи')
 const columns=[0,1].map(k=>'<section><header>'+I(k?'tree-palm':'building-2',19)+(k?'Бирюзовая лагуна':'Крюков канал')+'</header>'+Array.from({length:6},(_,i)=>four(6*k+i)).join('')+'</section>').join('')
 return [head+totals+'<div class="fishPages">'+columns+'</div><p class="caption">Крупно — ваш лучший улов. Под ним — рекорд всей стаи. Золотые виды чаще клюют у дальних кругов.</p><div class="row">'+btn('profile','feather','К запасам')+btn('atlas','map','На карту','gold')+'</div>','wide fishAlbum']
}
function trade(g,id,mode){
 const bag=g.stats.bag
 const top=mode==='buy'
 return '<div class="stockList">'+priceList[id].map(([k,n,price,desc],i)=>{
   if(top!==(n>0))return ''
   let have=bag[k]||0
   const blocked=n<0?have< -n:g.stats.shells<price||have+n>(k==='nuts'?capacity(g.stats):99)
   return '<button class="goodsRow" data-do="till-deal-'+i+'" '+(blocked?'disabled':'')+'><i>'+slotIcon(k,23)+'</i><span><strong>'+ingredientLabel(k)+(Math.abs(n)!==1?' × '+Math.abs(n):'')+'</strong><small>'+desc+'</small></span>'+badge(k,have)+'<b>'+money((top?'−':'+')+price)+'</b></button>'
 }).join('')+'</div>'
}
function garments(g){
 const item=([i,v])=>{
  const have=g.hats.includes(+i)
  const m='<i style="background-position:'+i%6*20+'% '+Math.floor(i/6)*50+'%"></i>'
  return '<button data-do="till-hat-'+i+'" '+(have||g.stats.shells<v?'disabled':'')+'>'+m+'<span><strong>'+hats[i][0]+'</strong><small>'+(have?'Уже в гардеробе':'Купить за ракушки')+'</small></span><b>'+(have?I('circle-check',21):money(v))+'</b></button>'
 }
 return '<div class="shopHats">'+Object.entries(shelf).map(item).join('')+'</div><p class="shopLine">Шапочки сохраняются в личном гардеробе. После покупки откройте его клавишей B.</p>'
}
function gifts(g,to){
 const choices=[...g.players.values()].filter(p=>p.id!==g.id)
 if(!choices.length)return '<div class="shopAlone">'+I('gift',31)+'<strong>Ждём друзей</strong>Прилетайте вдвоём. Здесь можно поделиться наживкой, семечками и найденными сокровищами.</div>'
 let p=choices.find(p=>p.id===to)||choices[0]
 const list=choices.map(q=>{
   const d=g.flight.p.distanceTo(q.actor?.obj?.position||q.goal)
   return '<button class="'+(p===q?'sel':'')+'" data-do="till-to-'+q.id+'">'+owner(g,q.id)+' · '+(d<=4?'рядом':Math.ceil(d)+' м')+'</button>'
 }).join('')
 return '<div class="tillTo">'+list+'</div><p class="shopLine">Клик по предмету дарит одну штуку. Друг должен сидеть не дальше четырёх метров.</p><div class="shopChoices">'+goods.map(k=>'<button data-do="till-gift-'+k+'-'+p.id+'" '+(!g.stats.bag[k]?'disabled':'')+'>'+slotIcon(k)+'<span>'+ingredientLabel(k)+'</span>'+badge(k,g.stats.bag[k])+'</button>').join('')+'</div>'
}
function price(k,n){
 const v=stock[k]
 return '<span>'+slotIcon(k,19)+ingredientLabel(k)+'</span><b>'+I('scale',13)+v[0]+'</b><b>'+I('gem',13)+v[1]+'</b>'+badge(k,n)
}
function bargain(g,tip){
 const a=g.s.alley,c=contract(a),q=countPlate(a.plan),bag=g.stats.bag
 const meter=(what,b,n,key)=>'<div class="'+(b===n?'balanced':'')+'">'+I(key,16)+' <span>'+what+'</span> <b>'+b+' / '+n+'</b></div>'
 const tray=Array.from({length:5},(_,i)=>{
    let k=a.plan[i]
    return '<button class="plateItem '+(k?'placed':'')+'" '+(k?'data-do="till-take-'+i+'-'+k+'" title="'+ingredientLabel(k)+' · снять с весов"':'disabled')+'>'+(k?slotIcon(k,27):I('plus',17))+'</button>'
 }).join('')
 let correct=checkPlate(a,a.plan),full=correct&&goods.every(k=>!needs(a,k))
 const funds=a.coffer.map(({k,owner:id})=>'<span title="'+owner(g,id)+'">'+slotIcon(k,16)+'</span>').join('')
 const pick=correct?'<div class="tillDue">'+(full?'Всё на месте!':goods.map(k=>needs(a,k)?'<span>'+slotIcon(k,16)+ingredientLabel(k)+' × '+needs(a,k)+'</span>':'').join(''))+'</div>':''
 const back=a.coffer.some(v=>v.owner===g.id)
 const tipKey=dealOptions(a)[0]
 const help=tip?'<p class="tipLine">'+(tip===1?'Сначала положите рыбу и '+ingredientLabel(tipKey[1]).toLowerCase()+'. Учитывайте, сколько разных видов должно быть на чаше.':tip===2?'Начните с этих трёх товаров — '+tipKey.slice(0,3).map(k=>ingredientLabel(k)).join(', ')+'.':tipKey.map(k=>ingredientLabel(k)).join(' + '))+'</p>':''
 return '<div class="catOffer"><p class="shopLine">Нужны <strong>пять вещей, хотя бы одна рыба</strong>. Совместите вес и ценность с заказом. Один вид товара может повторяться. На пробных весах общие муляжи.</p>'+
  '<div class="catMeters">'+meter('Вес',q.heft,c.heft,'scale')+meter('Цена',q.value,c.value,'gem')+meter('Виды',q.unique,c.unique,'shapes')+'</div>'+
  '<div class="plates">'+tray+'<button data-do="till-clear" class="clearPlate" title="Очистить весы">'+I('rotate-ccw',18)+'</button></div>'+
  '<div class="priceRows">'+goods.map(k=>'<button data-do="till-add-'+k+'" '+(q.n>=5?'disabled':'')+'>'+price(k,bag[k])+'</button>').join('')+'</div>'+
  (a.coffer.length?'<div class="tillCoffer">Уже сдали '+funds+(back?'<button data-do="till-withdraw">Забрать своё</button>':'')+'</div>':'')+
  (correct?'<div class="tillGood">'+I('circle-check',17)+(full?'Товары собраны':'Весы сошлись. Принесите настоящие товары')+'</div>'+pick:'')+
  '<div class="smallDeal">'+(correct?'':btn('till-tip','lightbulb',tip?'Ещё намёк':'Намёк'))+
    btn(correct?full?'till-seal':'till-put':'till-check',full?'key-round':correct?'inbox':'scale',full?'Получить ключ':correct?'Внести из рюкзака':'Проверить','gold')+'</div>'+help+
  '<small class="tillFoot">Справа указаны запасы в вашем рюкзаке. Нажмите на товар, чтобы добавить его на весы, или на муляж, чтобы убрать его. До передачи ключа свой вклад можно вернуть.</small></div>'
}
function deals(g){
 let a=g.s.alley
 return '<div class="stockList">'+payouts.map(([n,ic,text],j)=>{
   let ok=j===0||j===1&&a.rooks
   return '<button class="goodsRow" data-do="till-contract-'+j+'" '+(ok?'disabled':'')+'><i>'+I(ic,25)+'</i><span><strong>'+n+'</strong><small>'+text+'</small></span><b>'+(ok?I('check',23):'Обмен')+'</b></button>'
 }).join('')+'</div>'
}
function menuTypes(id,a){
 const gift=['give','gift','Подарить'],buy=['buy','shopping-basket','Купить'],sell=['sell','hand-coins','Продать']
 if(id==='boss')return a.truce?[['deals','handshake','Сделки'],sell,gift]:[['offer','scale','Паритет'],gift]
 if(id==='monger')return [sell,buy,gift,['fish','book-open','Улов']]
 return [buy,sell,['caps','crown','Шапки'],gift]
}
export function bazaar(g){
 let art,mode='',screen='',to='',last='',message='',kind='',tip=0,tick=0,renew=0
 const visible=()=>!!art&&dialogType(g.dialog)
 const clear=()=>{
   if(g.overlay?.root)g.overlay.root.classList.remove('atTill')
   mode=screen=message=to=last=kind='';art=null;tip=0
 }
 function load(w){if(w.zone===1)art=bazaarArt(w)}
 function panel(id){
    if(id==='fishBook')return notebook(g)
    if(!art||!dialogType(id))return
    let a=g.s.alley,u=g.stats
    const tabs=menuTypes(id,a)
    if(id!==screen){screen=id;mode=tabs[0][0];message='';tip=0;to=''}
    if(!tabs.some(k=>k[0]===mode))mode=tabs[0][0]
    const [name,hero,base,icon]=titleBoard[id]
    let line=base
    if(id==='boss'){
      if(a.truce)line='Теперь мы свои. Колечко Бруно ищите в чемодане на старом чердаке. Только Карла не дразните.'
      else line='Рыбу на весы, ключ от чемодана — вам. Пока вы платите, мои коты не охотятся. Уговор дороже рыбы.'
    }
    if(id==='monger')line='Шпрот потащил корюшку в арку на западе. А за ним ваш ара в красном колечке. Они там все на Маркизу работают.'
    const head='<header class="tillTop"><span>'+sub(icon,'Петербург')+'<h2>'+name+'</h2></span><b>'+money(u.shells,20)+'</b></header>'
    const speech='<div class="tillWords '+(message?kind:'')+'"><b>'+hero+'</b> '+safe(message||line)+'</div>'
    const links='<div class="tillTabs">'+tabs.map(([k,i,n])=>choice('till-tab-'+k,i,n,mode===k)).join('')+'</div>'
    const content=mode==='offer'?bargain(g,tip):mode==='deals'?deals(g):mode==='caps'?garments(g):mode==='give'?gifts(g,to):trade(g,id,mode)
    return [head+speech+links+content,'counterPane '+(mode==='offer'?'contractPane':'')]
 }
 function click(op){
    if(op==='fishBook'){g.show(op);return true}
    if(!visible()||!op.startsWith('till-'))return
    const [,k,v,t]=op.split('-')
    const send=(a,d={})=>g.send({t:'till',shop:g.dialog,a,...d})
    message=''
    if(k==='tab'){
      if(v==='fish'){g.show('fishBook');return true}
      mode=v;refresh(g)
    }else if(k==='tip'){tip=tip===3?0:tip+1;refresh(g)}
    else if(k==='to'){to=v;refresh(g)}
    else if(k==='deal')send('exchange',{row:+v})
    else if(k==='gift')send('present',{k:v,to:t})
    else if(k==='contract'||k==='hat')send(k,{i:+v})
    else if(k==='add')send(k,{k:v})
    else if(k==='take')send(k,{k:t,i:+v})
    else send(k)
    return true
 }
 function receive(m){
    if(m.t!=='atTill')return
    if(visible()){
      message=m.text;kind=m.kind
      sfx(kind==='no'?'fail':'catch',0,.66)
      renew=g.t+4.339;refresh(g)
    }
    return true
 }
 function state(prev){
    if(!visible())return
    if(g.s.alley.truce!==prev.alley?.truce){
     mode=g.dialog==='boss'?'deals':mode
     tip=0
    }
    refresh(g)
 }
 function camera(){
    if(!visible())return
    const p=g.dialog==='boss'?[[-63.232,3.573,9.123],[-63.975,3.536,9.018],41]:
      g.dialog==='seller'?[[5.814,4.544,21.184],[6,4.545,23.24],44]:
      [[63.372,5.783,29.772],[63,5.844,27.14],42]
    const cam=g.cam
    cam.fov=p[2]
    cam.position.fromArray(p[0])
    const subject=V(...p[1])
    cam.lookAt(subject)
    const left=V(-1,0,0).applyQuaternion(cam.quaternion)
    const amount=Math.min(.62,cam.aspect*.243)
    subject.addScaledVector(left,amount*2*cam.position.distanceTo(subject)*Math.tan(cam.fov*Math.PI/360))
    cam.lookAt(subject)
    cam.updateProjectionMatrix();cam.updateMatrixWorld()
    g.flight.subject=false
 }
 function frame(dt){
    if(!art)return
    const show=visible()
    g.overlay.root.classList.toggle('atTill',show)
    if(show){
     if(g.bill)g.bill.visible=false
     for(let player of g.players.values())if(player.actor&&player.actor.obj.position.distanceTo(g.cam.position)<1.145)player.actor.obj.visible=false
     if(g.t>renew&&message){message='';refresh(g)}
     if(g.t>tick&&mode==='give'){tick=g.t+.81;refresh(g)}
    }
    art(dt,g.t,g.s.alley,show?g.cam.position:g.flight.p)
 }
 function verb(id){
    if(!art)return
    if(id==='seller')return 'Зайти в лавку'
    if(id==='monger')return 'Торговать рыбой'
    if(id==='boss')return 'Говорить с Маркизой'
    if(id==='fountain')return 'Освежиться'
 }
 function dismiss(id){if(dialogType(id)){mode=screen=message='';tip=0}}
 return {panel,click,camera,load,clear,frame,verb,receive,state,dismiss,destroy:clear}
}
