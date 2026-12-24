import * as T from 'three'
import {homeRoute} from './escapeDoors.js'
import {baseMap,bounds,cityBoard} from './charts'
import {stories,waypoints} from './waypoints'
import {brunoArt} from './bruno'
import {available,sites,hint,zoneNames,clamp,birds,dist} from './shared'
import {I,K,$,safe,btn,toast,prefs,get,set,title,square,sub} from './ui'
import {sfx} from './sound'
import {refresh} from './dialogs'
const {abs,sin,cos,hypot,round,min,max}=Math
let papers=[]
const newspaper=i=>papers[i]??=brunoArt(i).image.toDataURL('image/webp',.879)
const notices=[
 ['Кто видел Бруно?','Мы выросли вместе у старого смотрителя маяка. Бруно учил нас ловить потоки. Три дня назад он пропал.','В газете пишут про грозу, но вчера кто-то передал по рации наш позывной. Лучшее место для приёма сигнала — лоджия за кабинетом.'],
 ['Следы на остановке','Внизу страницы Бруно вырвал корешок со своим именем. Рядом на асфальте рассыпаны чешуйки.','Автобус № 17 проезжает мимо набережной Крюкова канала. За каналом — рыбный рынок.'],
 ['Куда пропал корешок','Лавочница на рынке клянётся, что покупатель с красным кольцом расплатился за корюшку кусочком бумаги.','Кто возьмёт бумагу вместо денег? На прилавке видны мокрые следы кошачьих лап. На полях кто-то подписал адрес маяка.'],
 ['Вторая гора','Знакомый почерк. Бруно рисует горы так, будто они стоят на одной палке. Это схема за рекой.','Средняя вершина обведена дважды. Когда увидите старый сад, ищите проход за водой.']
]
const areaTitle=['Петербургская квартира','Санкт-Петербург','Тропический заповедник']
const areaChips=['На пути','Вокруг','Развлечения']
const legends=['Дом смотрителя','Почтамт и порт','Старый сад']
export function storyFacts(g){
 const s=g.s,arcs=[]
 arcs.push(['Сорванная грозой','После грозы три дня назад пропал наш друг Бруно. Он сине-жёлтый, с красным кольцом на лапе. На кольце номер 17.'])
 if(s.open)arcs.push(['Знакомый сигнал','Всю ночь что-то мигало за каналом. Три коротких вспышки и одна длинная. С этой высоты видно плохо. Загляните в трубу на лоджии.'])
 if(s.escape?.decoded)arcs.push(['Механизм','В лучах спрятан маршрут. Он заканчивается в спальне, где старый будильник вечно отстаёт на минуту.'])
 if(s.escape?.ready)arcs.push(['Записка Бруно','Бруно услышал разговор хозяев. Нас отдают в разные семьи. Он улетел первым и что-то оставил для нас на почтамте.'])
 g.town?.facts?.(arcs);g.forest?.facts?.(arcs)
 return arcs
}
function article(g,i){
 let n=notices[i]
 return ['<div class="article"><img alt="Объявление о пропаже Бруно" src="'+newspaper(i)+'"><section>'+sub(i?'map-pin':'newspaper',['Вечерняя Нева  ·  19 июля','Остановка № 17','Рыбный рынок','Галерея маяка'][i])+'<h2>'+n[0]+'</h2><p>'+n[1]+'</p><p>'+n[2]+'</p>'+btn('atlas','map','На карту')+btn('journal','book-open','К записям','gold')+'</section></div>','gazette']
}
export function archives(g){
 let papers=g.s.papers||[]
 return '<div class="clippings">'+[0,1,2,3].map(i=>{
  let ok=i===0||papers.includes(i)
  return '<button data-do="notice'+i+'" '+(ok?'':'disabled')+'>'+(ok?'<img alt="" src="'+newspaper(i)+'">':I('lock-keyhole',27))+'<b>'+['Газета','Почтамт','Рынок','Маяк'][i]+'</b></button>'
 }).join('')+'</div><div class="arcs">'+storyFacts(g).reverse().map(([n,desc],i)=>'<div><i>'+I(i===0?'feather':'check',21)+'</i><div><b>'+n+'</b><p>'+desc+'</p></div></div>').join('')+'</div>'
}
const code=n=>['Квартира','Над городом','Тропический лес'][n]
export function atlas(g){
 let w=null,map=null,zoom=1,center=[0,0],selection=null,pinned=null,filter=-1,over=null,longList=[],drag=null,cache=null,ctr=0,raw=[],deadline=0,pointer='',introBusy=false
 let icon=document.createElement('button')
 icon.dataset.do='atlas';icon.className='square atlasBtn';icon.title='Карта и ориентиры · M';icon.setAttribute('aria-label',icon.title)
 icon.innerHTML=I('map',22)
 const target=$('.gameTools .square')
 if(target)target.before(icon)
 const teaser=document.createElement('button')
 teaser.className='introStrip';teaser.dataset.do='notice0';teaser.hidden=true;g.overlay.root.append(teaser)
 function reset(){
  zoom=1;center=[0,0];filter=-1;selection=null
 }
 function load(world){
  w=world
  if(w.zone===1)map=cityBoard(w)
  reset()
 }
 function clear(){w=null;map=null;selection=pinned=drag=cache=null;longList=[];teaser.hidden=true;deadline=0;ctr=0}
 function hints(){
  if(g.cargo?.hint?.())return g.cargo.hint()
  if(!w.zone&&g.escape?.hint?.())return g.escape.hint()
  return g.hook('objective')||hint(g.s)
 }
 function landmarks(){
   const st=w.zone,where=g.flight.p.toArray(),s=g.s
   let [action,help,goals]=hints()
   const list=[],ids=new Set()
   const point=(id,pos,name,icon,tab,info='')=>{
    if(!pos||ids.has(id))return
    const [x,y,z]=pos
    ids.add(id)
    list.push({id,pos,x,y,z,name,icon,tab,info,d:dist(where,pos)})
   }
   for(let key of goals||[])if(available(key,s)){
    const site=sites[key]
    point(key,s.freight?.[key]?.pos||site.pos,site.title,site.icon,-1,action)
   }
   if(g.track)for(let key of g.track)if(available(key,s)&&!g.hook('hide',key)){
    point(key,s.freight?.[key]?.pos||sites[key].pos,sites[key].title,sites[key].icon,-1,g.trackName)
   }
   for(const [id,x,y,z,name,icon,tab]of waypoints[st]){
    if(list.some(q=>dist(q.pos,[x,y,z])<(st?1.2:.26)))continue
    point(id,[x,y,z],name,icon,tab)
   }
   for(let [id,mark] of g.marks)if(mark.until>g.t)point('team'+id,mark.pos,'Метка · '+safe(mark.name),'flag',-1,'Метка стаи')
   g.hook('places',point)
   return list
 }
 function mapContent(){
  const landmarks0=landmarks()
  longList=landmarks0.filter(p=>filter===-1||filter===p.tab||filter===0&&p.tab<0)
  if(!selection){
   const initial=pinned?longList.find(h=>h.id===pinned.id)||pinned:longList[0]
   selection=initial
  }
  return '<div class="atlasHeader">'+title('map',areaTitle[w.zone],'Карта  ·  M')+(g.s.reached?'<button data-do="journey" class="travelMapButton">'+I('route',17)+' Перелёты · U</button>':'')+'<div class="mapFilters">'+['Всё',...areaChips].map((n,i)=>'<button class="'+(filter===i-1?'sel':'')+'" data-do="mapGroup'+i+'">'+n+'</button>').join('')+'</div></div>'+
  '<div class="atlasWrap"><div class="mapPane"><canvas id="chartArea"></canvas><div class="mapControl">'+square('mapMinus','minus','Уменьшить')+square('mapCenter','locate-fixed','К своей птице')+square('mapPlus','plus','Приблизить')+'</div><div class="rose"><span>С</span>↑</div><div class="where">'+I('navigation',14)+' Ваша птица</div></div>'+
  '<div class="destinations">'+longList.map((entry,i)=>'<button data-do="point'+i+'" class="mapItem" style="--pt:'+['#ffc94b','#a4dfc7','#f2a878'][max(entry.tab,0)]+'">'+I(entry.icon,18)+'<span>'+entry.name+'<small>'+((entry.info||areaChips[entry.tab]||'')+' · '+format(entry.d))+'</small></span></button>').join('')+'</div></div>'+
  '<div class="plot"><div></div>'+btn('pinMap','map-pin','Проложить курс','gold')+square('shareMap','send','Показать стае')+square('resetMap','map-pin-off','Снять метку')+'</div>'
 }
 const format=d=>(d<8?d.toFixed(1).replace('.',','):round(d))+' м'
 function select(entry,scroll=true,centerOn=false){
  selection=entry
  const el=$('.plot>div')
  if(!el)return
  document.querySelectorAll('.mapItem').forEach((o,i)=>{
   o.classList.toggle('selected',longList[i]?.id===entry?.id)
   if(scroll&&o.classList.contains('selected'))o.scrollIntoView({block:'nearest'})
  })
  el.innerHTML=entry?'<b>'+entry.name+'</b><small>'+format(dist(g.flight.p.toArray(),entry.pos))+' от вас'+(entry.y===null?'':'  ·  Высота '+format(entry.y))+'</small>':'<b>Выберите место</b>'
  if(centerOn&&zoom>1.02)goTo(entry.pos)
  ctr=0
 }
 function metrics(){
   const [x0,z0,x1,z1]=bounds[w.zone]
   let el=cache,b=el.getBoundingClientRect(),W=b.width,H=b.height
   let u=min(W/(x1-x0),H/(z1-z0))*.983*zoom
   let ox=(x0+x1)/2,oz=(z0+z1)/2
   const a=ox+center[0],c=oz+center[1]
   return {W,H,ox,oz,u,a,c,b,to:(x,z)=>[W*.5+(x-a)*u,H*.5+(z-c)*u],at:(x,z)=>[a+(x-W*.5)/u,c+(z-H*.5)/u]}
 }
 function draw(){
   const ctx=cache.getContext('2d')
   const {W,H,u,to}=metrics()
   const res=max(1.42,min(window.devicePixelRatio*1.437,2.12))
   if(cache.width!==round(res*W)||cache.height!==round(res*H)){cache.width=round(res*W);cache.height=round(res*H)}
   ctx.setTransform(res,0,0,res,0,0)
   ctx.fillStyle='#132d2b';ctx.fillRect(0,0,W,H)
   const [x0,z0,x1,z1]=bounds[w.zone],[l,t]=to(x0,z0)
   ctx.drawImage(map,l,t,(x1-x0)*u,(z1-z0)*u)
   const [x,z]=to(g.flight.p.x,g.flight.p.z)
   if(selection){
    let [a,b]=to(selection.x,selection.z)
    const home=w.zone===0&&g.s.open
    ctx.save();ctx.beginPath();ctx.moveTo(x,z)
    if(home){
     for(const p of homeRoute(g.flight.p.toArray(),selection.pos))ctx.lineTo(...to(p[0],p[2]))
     ctx.lineJoin='round';ctx.lineCap='round'
    }
    ctx.lineTo(a,b)
    if(home){ctx.lineWidth=5;ctx.strokeStyle='#fff4caad';ctx.stroke()}
    ctx.lineWidth=2.65;ctx.strokeStyle='#14312f';ctx.setLineDash(home?[2.8,7.5]:[4,6]);ctx.stroke();ctx.restore()
   }
   raw=[]
   let spots=[...longList]
   if(selection)spots=spots.filter(e=>e.id!==selection.id).concat(selection)
   let old=[]
   for(let p of spots){
    let [a,b]=to(p.x,p.z),pick=p===selection
    if(a< -20||b< -20||a>W+20||b>H+20)continue
    const r=pick?12:8.51
    raw.push({x:a,y:b,p})
    ctx.fillStyle=pick?'#0d3537':p.tab<1?'#925019':p.tab===2?'#813f30':'#397365'
    ctx.strokeStyle=pick?'#ffdf69':'#fffae5';ctx.lineWidth=pick?2.85:1.83
    ctx.beginPath();ctx.arc(a,b,r,0,2*Math.PI);ctx.fill();ctx.stroke()
    ctx.fillStyle=ctx.strokeStyle;ctx.beginPath();ctx.arc(a,b,pick?4:2.88,0,2*Math.PI);ctx.fill()
    if(pick||p.tab<0||over===p.id||zoom>=2.96){
     let text=p.name
     ctx.font='750 12px Manrope'
     const width=ctx.measureText(text).width+17
     let bx=clamp(a-width/2,3,W-width-3),by=b>44?b-41:b+17
     if(!pick&&over!==p.id&&old.some(([i,j,d])=>abs(by-j)<24&&bx<i+d&&bx+width>i))continue
     old.push([bx,by,width])
     ctx.fillStyle=pick?'#102d2e':'#102d2edb'
     ctx.beginPath();ctx.roundRect(bx,by,width,24,7);ctx.fill()
     ctx.textAlign='left';ctx.fillStyle=pick?'#ffd866':'#fffdeb';ctx.fillText(text,bx+8,by+16)
    }
   }
   for(let p of g.players.values()){
     const me=p.id===g.id
     const [u,v]=me?[x,z]:to(p.goal.x,p.goal.z)
     ctx.save();ctx.translate(u,v);ctx.rotate(-(me?g.flight.yaw:p.turn))
     ctx.fillStyle=me?'#4ce0ef':birds[p.bird].color;ctx.strokeStyle='#082b33';ctx.lineWidth=2.08
     ctx.beginPath();ctx.moveTo(0,-13);ctx.lineTo(9,9);ctx.lineTo(0,5);ctx.lineTo(-9,9);ctx.closePath();ctx.fill();ctx.stroke()
     ctx.restore()
     if(!me){
      ctx.fillStyle='#103435';ctx.textAlign='center';ctx.font='900 13px Manrope'
      ctx.lineWidth=2.4;ctx.strokeStyle='#ffeabe'
      ctx.strokeText(p.name,u,v+25);ctx.fillText(p.name,u,v+25)
     }
   }
 }
 function constrain(){
   const [x0,z0,x1,z1]=bounds[w.zone]
   center[0]=clamp(center[0],(x0-x1)*.5,(x1-x0)*.5)
   center[1]=clamp(center[1],(z0-z1)*.5,(z1-z0)*.5)
 }
 function goTo(pos){
   if(!cache)return
   const m=metrics()
   center=[pos[0]-m.ox,pos[2]-m.oz];constrain()
 }
 function resize(sign,x,y){
   let old=metrics()
   if(x==null){x=old.W/2;y=old.H/2}
   let [a,b]=old.at(x,y)
   zoom=clamp(zoom*(sign>0?1.323:1/1.323),1,7.76)
   let [c,d]=metrics().at(x,y)
   center=zoom===1?[0,0]:[center[0]+a-c,center[1]+b-d]
   constrain();ctr=0
 }
 function bind(c){
  const coord=e=>{const b=c.getBoundingClientRect();return [e.clientX-b.left,e.clientY-b.top]}
  c.onwheel=e=>{e.preventDefault();resize(-e.deltaY,...coord(e))}
  c.onpointerdown=e=>{
   let [x,y]=coord(e)
   c.setPointerCapture(e.pointerId)
   drag={x,y,center:center.slice(),moved:false}
  }
  const near=(x,y)=>[...raw].reverse().filter(o=>hypot(o.x-x,o.y-y)<18).sort((a,b)=>hypot(a.x-x,a.y-y)-hypot(b.x-x,b.y-y))[0]?.p
  c.onpointermove=e=>{
   const [x,y]=coord(e)
   if(!drag){over=near(x,y)?.id;c.style.cursor=over?'pointer':'grab';ctr=0;return}
   if(hypot(x-drag.x,y-drag.y)>3)drag.moved=true
   if(!drag.moved)return
   c.style.cursor='grabbing'
   const {u}=metrics()
   center=[drag.center[0]-(x-drag.x)/u,drag.center[1]-(y-drag.y)/u];constrain();ctr=0
  }
  c.onpointercancel=()=>drag=null
  c.onpointerup=e=>{
   if(!drag)return
   if(!drag.moved){
    const [x,y]=coord(e)
    let p=near(x,y)
    if(!p){
     const [a,b]=metrics().at(x,y),l=w.limits
     if(a>l[0]&&b>l[2]&&a<l[3]&&b<l[5]){
      let h=w.terrain?.(a,b)||0
      for(let box of w.boxes)if(a>box[0]&&a<box[3]&&b>box[2]&&b<box[5]&&box[4]<(w.zone?l[4]:2.93))h=max(h,box[4])
      p={id:'custom',pos:[a,h+.11,b],x:a,y:h+.11,z:b,name:'Своя метка',icon:'map-pin',tab:0}
     }
    }
    if(p)select(p)
   }
   drag=null;ctr=0;c.style.cursor='grab'
  }
 }
 function frame(){
  if(!w||!g.flight)return
  if(g.dialog==='atlas'){
   let scene=$('#chartArea')
   if(!scene)return
   if(!map)map=baseMap(w)
   if(scene!==cache){cache=scene;bind(scene);select(selection);ctr=0}
   if(g.t>ctr){ctr=g.t+.08;draw()}
  }
  if(pinned){
   const d=g.flight.p.distanceTo({x:pinned.x,y:pinned.y,z:pinned.z})
   if(d<(w.zone?1.48:.561)){
    toast('На месте  ·  '+pinned.name,'flag');pinned=null
   }
  }
  if(w.zone===0&&g.s.open&&!g.s.escape?.ready&&!get('articleSeen',false)&&!g.flight.caged&&!g.dialog&&!g.story&&!g.pitch?.busy?.()&&!g.party?.busy?.()&&g.t>2.1&&!g.darkroom?.active?.()){
    if(!deadline){
      deadline=g.t+11.8
      teaser.innerHTML='<img src="'+newspaper(0)+'" alt=""><div>'+sub('newspaper','Вечерняя Нева')+'<b>Пропал Бруно!</b><span>Три дня назад ваш друг вылетел в грозу. Он успел оставить знак. Ищите его на лоджии.</span><small>'+K('J')+' Дневник стаи</small></div>'
      sfx('page',0,.67)
    }
    teaser.hidden=g.t>deadline
    if(teaser.hidden)set('articleSeen',true)
  }else teaser.hidden=true
 }
 function scan(o,sense){
   if(pinned&&!o.anchors.get('esDoor')?.live&&!g.pitch?.busy?.()&&!g.party?.busy?.())o.pin('myMark',pinned.pos,'map-pin',pinned.name+' · '+format(g.flight.p.distanceTo({x:pinned.x,y:pinned.y,z:pinned.z})),'marked',true)
 }
 function panel(id){
   if(id==='atlas')return [mapContent(),'atlas']
   if(/^notice[0-3]$/.test(id))return article(g,+id.slice(-1))
 }
 function click(id){
   if(id==='atlas'){reset();g.show('atlas');return true}
   if(/^notice[0-3]$/.test(id)){g.show(id);return true}
   if(g.dialog!=='atlas')return
   if(/^point\d+$/.test(id)){select(longList[+id.slice(5)],false,true);return true}
   if(id.startsWith('mapGroup')){filter=+id.slice(-1)-1;selection=null;refresh(g);return true}
   if(id==='mapCenter'){zoom=2.547;goTo(g.flight.p.toArray());ctr=0;return true}
   if(id==='mapPlus'||id==='mapMinus'){resize(id==='mapPlus'?1:-1);return true}
   if(id==='resetMap'){pinned=null;g.dismiss();return true}
   if(id==='pinMap'||id==='shareMap'){
     if(!selection)return true
     pinned=selection
     if(id==='shareMap')g.send({t:'action',a:'mark',pos:selection.pos})
     toast('Метка  ·  '+pinned.name,'map-pin')
     g.dismiss();return true
   }
 }
 function key(e,down){
   if(!down||e.repeat||e.code!=='KeyM'||g.story||g.pitch?.busy?.()||g.party?.busy?.())return
   if(g.dialog==='atlas')g.dismiss()
   else if(!g.dialog||['journal','pause'].includes(g.dialog)){reset();g.show('atlas')}
   else return
   e.preventDefault();return true
 }
 return {key,clear,load,frame,scan,click,panel,
  verb(id){if(stories.includes(id))return 'Прочесть · '+sites[id].title;if(id==='chart')return 'Изучить карту'},
  dismiss(id){if(id.startsWith('notice'))set('articleSeen',true);cache=null},
  waypoint(pos,name){pinned={x:pos[0],y:pos[1],z:pos[2],pos,id:'custom',tab:-1,name}},
  target(){return pinned?.pos},
  clearPin(){pinned=null}}
}
