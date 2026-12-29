import {I,safe,K,toast} from './ui'
import {refresh} from './dialogs'
import {roomNames} from './roostRules'
import {constellation,findStars,skyAll} from './skyTales'
import {sfx} from './sound'
import {rng,TAU} from './geo'
const light=['#97ebff','#f4e3ff','#f29687','#ffd678']
function dot(c,x,y,r,tint){
 c.fillStyle=tint;c.beginPath();c.arc(x,y,r,0,TAU);c.fill()
}
let dust=null
function field(){
 if(dust)return dust
 const cv=document.createElement('canvas'),rnd=rng(308)
 cv.width=1600;cv.height=1480
 const c=cv.getContext('2d')
 c.scale(2,2)
 let sky=c.createRadialGradient(174,392,25,382,343,557)
 sky.addColorStop(0,'#1c344b');sky.addColorStop(.35,'#0e2039');sky.addColorStop(1,'#051223')
 c.fillStyle=sky;c.fillRect(0,0,800,740)
 c.globalCompositeOperation='lighter'
 for(let i=0;i<293;i++){
  const x=rnd()*1100-115,y=280+.31*x+(rnd()-.55)*261
  const halo=c.createRadialGradient(x,y,0,x,y,27+76*rnd())
  halo.addColorStop(0,['#356aa10e','#6b36460c','#245d680f'][i%3]);halo.addColorStop(1,'#10213300')
  c.fillStyle=halo;c.fillRect(x-108,y-108,216,216)
 }
 for(let i=0;i<6118;i++){
  const x=rnd()*800,y=rnd()*740
  dot(c,x,y,.169+.92*rnd()**5,['#ffdbb47c','#d6dfff72','#a9fef177','#cbcfff48'][i%4])
 }
 c.globalCompositeOperation='source-over'
 c.lineWidth=.768;c.strokeStyle='#7fa8c220'
 for(let i=-1;i<=1;i++){
  c.beginPath();c.moveTo(0,370+i*229);c.lineTo(800,370+i*229);c.stroke()
  c.beginPath();c.moveTo(400+i*252,0);c.lineTo(400+i*252,740);c.stroke()
 }
 dust=cv
 return cv
}
function line(c,picks,pts,tone,width,nums){
 c.strokeStyle=tone;c.lineWidth=width;c.lineCap='round';c.lineJoin='round'
 c.beginPath()
 for(const n of picks){const p=pts[n];c.lineTo(p.x,p.y)}
 c.stroke()
 if(nums)for(let k=0;k<picks.length;k++){
  const n=picks[k],p=pts[n],n0=picks.indexOf(n)===k
  c.font='800 16px Manrope,Arial';c.fillStyle=tone
  c.fillText(k+1,p.x+10,p.y+(n0?-8:19))
 }
}
function sky(panel,s,selected,path,t,hint,wrong,hover){
 const m=constellation(s.sky),fig=m.figures[selected],stars=m.stars
 const c=panel.getContext('2d')
 c.save();c.scale(2,2);c.drawImage(field(),0,0,800,740);c.translate(400,370)
 const found=new Set()
 for(const [j,g] of m.figures.entries())if(s.ink&(1<<j)){
  line(c,g.trace,stars,j===selected?'#99ffee':'#65c5ae96',2.5,j===selected)
  for(const n of g.trace)found.add(n)
 }
 const glow=(x,y,r,tint)=>{
  const grad=c.createRadialGradient(x,y,0,x,y,r)
  grad.addColorStop(0,tint+'ae');grad.addColorStop(.26,tint+'39');grad.addColorStop(1,tint+'00')
  c.fillStyle=grad;c.fillRect(x-r,y-r,r*2,r*2)
 }
 for(const p of stars){
  const done=found.has(p.idx),k=path.includes(p.idx),bright=hover===p.idx||k
  const col=done?'#5adbb8':light[p.kind],v=p.first?8.5:5.991
  const radius=v+(bright?1.683:.583)*Math.sin(3*t+p.idx)
  glow(p.x,p.y,radius*3.471,col)
  if(p.first){
   c.fillStyle=col;c.beginPath()
   for(let j=0;j<8;j++){
    const a=TAU*j/8,q=j%2?7:14+(bright?4:0)
    c.lineTo(p.x+q*Math.cos(a),p.y+q*Math.sin(a))
   }
   c.fill()
  }else dot(c,p.x,p.y,radius,col)
  dot(c,p.x,p.y,radius*.491,'#fff7e4')
  if(bright||hint&&fig.trace[0]===p.idx){
   c.strokeStyle=wrong?'#ff8b67':'#ffdc82';c.lineWidth=1.73
   c.beginPath();c.arc(p.x,p.y,v+5.88,0,TAU);c.stroke()
  }
 }
 if(path.length)line(c,path,stars,wrong?'#ff9b85':'#ffe19b',2.354,true)
 c.restore()
}
const card=(m,done)=>{
 const pts=m.shape.map(([x,y])=>[x*9,y*9])
 const trace=m.trace
 return '<svg class="skyKey" viewBox="-96 -68 192 136" fill="none"><polyline points="'+pts.map(v=>v.join(',')).join(' ')+'" stroke="'+(done?'#71dfbe':'#ffce87')+'" stroke-width="1.47"/>'+pts.map(([x,y],j)=>{
  const n=trace[j]
  return '<circle cx="'+x+'" cy="'+y+'" r="'+(j?3.77:5.4)+'" fill="'+(j?'#e7f2ef':'#ffc264')+'"/><text x="'+(x+6)+'" y="'+(y+(j===trace.indexOf(n)?-4:12))+'" fill="#fff1d2" font-size="9" font-weight="800">'+(j+1)+'</text>'
 }).join('')+'</svg>'
}
export function stargazer(g,send){
 let telescope=null,selected=0,path=[],hint=false,error=false,hover=-1,msg='',page=0,last=0
 const coords=()=>constellation(g.s.roost.sky)
 const done=i=>!!(g.s.roost.ink&(1<<i))
 function open(q){
  telescope=q.id;path=[];error=false;hint=false;hover=-1;msg=''
  if(done(selected))selected=Math.max(0,coords().figures.findIndex((f,i)=>!done(i)))
  g.show('stargazer')
 }
 function focus(e){
  const panel=document.getElementById('starlens')
  if(!panel||g.dialog!=='stargazer')return -1
  const rect=panel.getBoundingClientRect()
  const x=(e.clientX-rect.left)/rect.width*800-400,y=(e.clientY-rect.top)/rect.height*740-370
  let nearest=13.12,pick=-1
  for(const p of coords().stars){
   const d=Math.hypot(p.x-x,p.y-y)
   if(d<nearest){nearest=d;pick=p.idx}
  }
  return pick
 }
 function move(e){if(g.dialog==='stargazer')hover=focus(e)}
 document.addEventListener('pointermove',move,{signal:g.signal.signal})
 function paint(){if(g.dialog==='stargazer')refresh(g);last=0}
 function click(id,e){
  if(g.dialog==='newsroom'&&id==='pressTurn'){page=(page+1)%3;refresh(g);return true}
  if(g.dialog!=='stargazer')return
  const s=g.s.roost,m=coords(),f=m.figures[selected]
  if(id.startsWith('skyIndex')){
   selected=+id.at(-1);path=[];msg='';hint=error=false;hover=-1
  }else if(id==='skyUndo'){
   path.pop();msg='';error=false
  }else if(id==='skyHint'){
   hint=!hint
  }else if(id==='skyClear'){path=[];msg='';error=false}
  else if(id==='skyPoint'){
   const n=focus(e),p=m.stars[n]
   if(!p||done(selected))return true
   if(path.length===f.trace.length||path.at(-1)===n){path=[];error=false}
   if(!path.length&&!p.first){msg='Начните с золотой звезды.';paint();return true}
   path.push(n);msg=''
   if(path.length===f.trace.length){
    if(findStars(s,selected,path)){
     send('stars',{id:telescope,i:selected,trace:path})
     msg='Узор совпал!';sfx('bell',1,.67)
    }else{
     msg='Узор отличается. Отмените шаг или начните заново.'
     sfx('fail',0,.39);error=true
    }
   }else sfx('tick',1,.523)
  }else return
  paint();return true
 }
 function frame(){
  if(g.dialog!=='stargazer'||g.t-last<.0431)return
  const panel=document.getElementById('starlens')
  if(panel)sky(panel,g.s.roost,selected,path,g.t,hint,error,hover)
  last=g.t
 }
 function state(prev){
  if(g.dialog!=='stargazer')return
  const s=g.s.roost
  if(!s.items.some(q=>q.id===telescope)){g.dismiss();return}
  if(s.ink!==prev?.roost?.ink){
   if(done(selected)){msg='';error=false;path=[];hint=false}
   paint()
  }
 }
 function panel(k){
  if(k==='newsroom')return paper(g,page)
  if(k!=='stargazer')return
  const s=g.s.roost,m=coords(),f=m.figures[selected],won=done(selected)
  return ['<div class="starDesk"><button class="skyGlass" data-do="skyPoint" aria-label="Небо над Невой"><canvas id="starlens" width="1600" height="1480"></canvas></button><div class="starSide">'+
   '<header class="loftHead"><div>'+I('star',17)+' Атлас   /   '+m.figures.filter((_,i)=>done(i)).length+' из 9</div></header>'+
   '<h3>'+f.name+'</h3>'+card(f,won)+
   '<div class="artelActs chartsList">'+m.figures.map((a,i)=>'<button data-do="skyIndex'+i+'" title="'+a.name+'" class="'+(i===selected?'is':'')+(done(i)?' starFound':'')+'">'+(i+1)+'</button>').join('')+'</div>'+
   (won?'<p>'+f.about+'</p><p>'+(s.ink===skyAll?'Ваше небо собрано!':'Выберите следующую карту.')+'</p>':
    '<p>Найдите такую же группу звёзд. Начните с золотой и соедините по порядку. На небе фигура может быть повёрнута.</p><div class="skyMessage">'+path.length+' / '+f.trace.length+'  ·  '+(msg||'Награда  +3 пряжи')+'</div>'+
    '<div class="artelActs"><button data-do="skyUndo">Назад</button><button data-do="skyClear">Сначала</button><button data-do="skyHint">Подсветить № 1</button></div>')+
   '</div></div>','wide']
 }
 return {panel,open,frame,state,click}
}
function paper(g,num){
 const s=g.s,r=s.roost,birds=Array.from(g.players.values()).map(p=>safe(p.name))
 const page=[
  ['Вечерняя Нева','Издание для тех, кто выше проводов','В мансарде снова горит свет','art/skyline.webp',
   'Жители южного канала увидели на крыше странные разноцветные нити. За эту неделю в доме «'+roomNames[r.name]+'» уже соткано узоров — '+r.round+'. По словам соседей, дом обустраивает бригада «'+birds.join(', ')+'».',
   'Колонка кота','Вчера кто-то выставил за дверь старую коробку из-под обуви. Я же ясно сказал — недвижимость не продаётся! Прошу свидетелей сообщить, куда меня переселили.',
   'Спорт','Рекорд сезона на Неве — водные лыжи. Разгонитесь над водой и зажмите W и X. Если вместе скользить по реке в одном направлении, выдадут знак «Парный след».'],
  ['Губернскія вѣдомости','Выходит по мере завода механизма',s.museum.complete?'Заговорила золотая кукушка':'Птичья пропажа во дворце','art/party-lens1.webp',
   s.museum.complete?'Такой давки у главных часов не видели со дня запуска трамвая. У очевидцев выросли ключи на головах. За некоторыми летает крошечная кукушка.':'Смотритель восточного дворца не слышит кукушку уже третьи сутки. Старые совы в левом крыле подозрительно молчат. В правом потерялись лучи сразу трёх цветов.',
   'Из записной книжки','Дорогая Мира, я нашёл кнопку на рулевом колесе, нажал клювом и оказался на другом берегу. Если будешь возвращать такси, привези кильки.',
   'За кулисами','Свист отвлекает механических сов. Если несёте камень и не успеваете уйти в тень, передайте его другу одним движением клюва.'],
  ['Шёпот джунглей','Вестник пропавших экспедиций','В прошлую полночь море светилось','art/moonwatch.webp',
   'С островов сообщают, что на рифе видели десятки движущихся точек. Сначала их приняли за упавшие звёзды. При ближайшем рассмотрении у каждой оказались крошечные ласты.',
   'Розыск','Бюро находок разыскивает одну красную пару железных перьев. При обнаружении не кормить. Попробуйте собрать инструмент на верстаке, пока хозяин не вернулся.',
   'Прогноз погоды','К вечеру ждём тёплых потоков. Кто отправится к звёздам, принесите ниток. Говорят, по три катушки прячутся в каждом созвездии.']
 ][num]
 const [brand,sub,title,img,main,c1,p1,c2,p2]=page
 return ['<div class="pressSheet"><header><span>№ '+(num+1)+' · '+safe(g.code)+'</span>'+sub+'</header><h2>'+brand+'</h2><h3>'+title+'</h3><section><div><img src="'+img+'" alt=""><p>'+main+'</p></div><div><h4>'+c1+'</h4><p>'+p1+'</p><h4>'+c2+'</h4><p>'+p2+'</p></div></section><footer>Прочитал — отдай на дно клетки <button data-do="pressTurn">Следующий выпуск  →</button></footer></div>','medium']
}
