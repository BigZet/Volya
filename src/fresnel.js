import {lampDesk} from './fresnelArt'
import {I,K,btn,square,safe,title,sub,toast} from './ui'
import {lamp,inspect,edge,cellName,labelPort,granted,deskFor,spectrum,colorNames} from './fresnelRules'
import {refresh} from './dialogs'
import {sfx} from './sound'

const position=(x,z)=>[(x+1.5)*60,(z+1.5)*60]
const num=i=>['I','II','III'][i]
const shape=i=>['◆','●','▲','■'][i]
const plate=i=>['Исаакий','Стрелка','Адмиралтейство'][i]
const shapeDef=(j,x=0,y=0,col='#0d2429')=>{
  let form=j===0?'<path d="M0 -10 10 0 0 10 -10 0Z"/>':j===1?'<circle r="8.5"/>':j===2?'<path d="M0 -10 10 8 -10 8Z"/>':'<rect x="-8" y="-8" width="16" height="16" rx="2"/>'
  return '<g transform="translate('+x+' '+y+')" fill="'+col+'">'+form+'</g>'
}
const brass='<linearGradient id="p-brass" x1="0" x2=".92" y1="0" y2=".91"><stop stop-color="#feddae"/><stop offset=".28" stop-color="#936538"/><stop offset=".58" stop-color="#f7c875"/><stop offset="1" stop-color="#6e3d20"/></linearGradient>'
const dark='<linearGradient id="p-black" x1="0" x2=".43" y1="0" y2="1"><stop stop-color="#264448"/><stop offset=".42" stop-color="#183034"/><stop offset="1" stop-color="#0f1f22"/></linearGradient>'
const silica='<linearGradient id="p-glass" x1="0" x2="0" y1="0" y2="1"><stop stop-color="#e6fffb"/><stop offset=".37" stop-color="#90b6bb"/><stop offset=".56" stop-color="#3d7584"/><stop offset=".88" stop-color="#548397"/><stop offset="1" stop-color="#183540"/></linearGradient>'
const gauge='<pattern id="p-grid" x="0" y="0" width="60" height="60" patternUnits="userSpaceOnUse"><path d="M0 0 H60 V60 H0 Z" fill="none" stroke="#79a595" stroke-opacity=".29" stroke-width="1.4"/><circle cx="30" cy="30" r="1.44" fill="#59837d"/><path d="M5 12 V5 H12 M48 55 H55 V48" stroke="#94a5955c" fill="none" stroke-width="1.24"/></pattern>'
const defs='<defs>'+brass+dark+silica+gauge+'</defs>'
const end=(q,u)=>{const {x,z}=edge(q.n,u);return position(x,z)}
const at=(q,p)=>position(p%q.n,Math.floor(p/q.n))
function port(q,u,j,hit,source){
  const a=[180,270,0,90][Math.floor(u/q.n)],col=spectrum[j]
  return '<g transform="translate('+end(q,u)+')">'+
   '<g transform="rotate('+a+')"><path d="M -15 -15 L -10 -26 H 10 L 15 -15Z" stroke="url(#p-brass)" stroke-width="2" fill="#74706a"/>'+
   '<circle r="20" cy="1.62" fill="#091216"/><circle r="20" fill="url(#p-brass)"/><circle r="17" fill="#101f21"/>'+
   '<circle r="13" fill="'+(source||hit?col:'#152329')+'" stroke="'+col+'" stroke-width="2"/>'+
   (source?'<path d="M-8 -22 L0 -32 8 -22Z" fill="'+col+'"/>':'')+'</g>'+
   shapeDef(j,0,0,source||hit?'#0d2021':col)+'</g>'
}
function field(g,d,q,paths){
 let n=q.n,full=60*(n+2),inside=n*60
 let values='<svg class="fresnelDrawing" viewBox="0 0 '+full+' '+full+'" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Лучи и призмы маяка">'+defs+
  '<rect x="0" y="0" width="'+full+'" height="'+full+'" fill="url(#p-black)" rx="17"/>'+
  '<rect x="59" y="59" width="'+(inside+2)+'" height="'+(inside+2)+'" rx="6" fill="#0a1d20" stroke="url(#p-brass)" stroke-width="4"/>'+
  '<rect x="60" y="60" width="'+inside+'" height="'+inside+'" rx="5" fill="url(#p-grid)"/>'
 for(let x of [21,full-21])for(let y of [21,full-21])values+='<g transform="translate('+x+' '+y+') rotate(40)"><circle r="7" fill="url(#p-brass)"/><path d="M-6 0 H6" stroke="#442b18" stroke-width="2"/></g>'
 for(let k=0;k<n;k++)for(let j=0;j<4;j++){
   let u=j*n+k
   if(q.sources.includes(u)||q.receivers.includes(u))continue
   let [x,z]=end(q,u)
   values+='<text x="'+x+'" y="'+(z+5)+'" text-anchor="middle" fill="#78968b" font-family="Manrope" font-size="14" font-weight="700">'+labelPort(n,u)+'</text>'
 }
 // Draw the actual light paths before the collars, so each opening reads
 // naturally even when one prism deflects two rays.
 for(let {u,to,line,ok,i}of paths){
   const points=[end(q,u),...line.map(p=>at(q,p)),end(q,to)]
   let v='M'+points.join(' L'),c=spectrum[i]
   values+='<g fill="none" stroke="'+c+'" stroke-linecap="round" stroke-linejoin="round" class="optRay">'+
      '<path d="'+v+'" stroke-width="14" opacity=".087"/><path d="'+v+'" stroke-width="7" opacity=".31"/><path d="'+v+'" stroke-width="3.8"/>'+
      '<path d="'+v+'" stroke="white" stroke-width="1.4" stroke-dasharray="5 19" opacity=".78" class="optGlint"/></g>'
   if(!q.sources.includes(to)&&!q.receivers.includes(to)){
     values+='<circle cx="'+end(q,to)[0]+'" cy="'+end(q,to)[1]+'" r="9" fill="'+c+'" opacity=".34"/>'
   }
 }
 for(let {i,ok} of paths)values+=port(q,q.sources[i],i,true,true)+port(q,q.receivers[i],i,ok,false)
 let controls=''
 let bridges=q.gears.flat()
 for(let i=0;i<q.cells.length;i++){
   let cell=q.cells[i],label=cellName(cell,n),[x,z]=at(q,cell)
   const angle=(d.mask>>i)&1?45:-45,available=granted(d,q,g.id,i),desk=deskFor(q,i,d.crew.length)
   const highlight=d.tip===i||d.focus===i&&d.erase>g.now()
   const worn=available?'url(#p-brass)':'#68838a'
   const linked=bridges.indexOf(i),pair=linked>=0?Math.floor(linked/2):-1
   const arrow=pair>=0?'ЛМФЖБТ'[pair]+(linked%2===0?'›':''):''
   const neighbour=q.gears2[i],text=label+(neighbour!=null?' → '+cellName(q.cells[neighbour],n):'')
   values+='<g transform="translate('+x+' '+z+')">'+
     (highlight?'<circle r="28" class="prismHint" fill="none" stroke="#ffeb7d" stroke-width="3"/>':'')+
     '<circle r="22" cy="2" fill="#061113" opacity=".61"/><circle r="22" stroke="'+worn+'" stroke-width="2" fill="url(#p-black)" fill-opacity=".65"/>'+
     '<g transform="rotate('+angle+')"><rect x="-24" y="-6" width="48" height="12" fill="url(#p-glass)" stroke="#b9e6ed" stroke-width=".7" rx="3" />'+
     '<path d="M-21 -4H21" stroke="#f2fffc" stroke-width="1.8"/><path d="M-17 5 L-12 -5 M-12 5 L-8 -5" stroke="#e0fcff" stroke-width="1.53" opacity=".6"/>'+
     '<circle cx="-22" r="4.16" fill="'+worn+'"/><circle cx="22" r="4.16" fill="'+worn+'"/></g>'+
     '<circle r="4.55" fill="url(#p-brass)" stroke="#3a271a" stroke-width=".9"/>'+
     (pair>=0?'<rect x="-27" y="-27" width="22" height="17" fill="'+(linked%2===0?'#e9ce93':'#30474a')+'" rx="4" stroke="#a68a5c" stroke-width="1"/><text x="-16" y="-14" font-weight="bold" font-size="14" text-anchor="middle" fill="'+(linked%2===0?'#182527':'#ffe0ac')+'">'+arrow+'</text>':'')+
     (d.crew.length>1?'<rect x="7" y="11" width="20" height="16" fill="'+(available?'#9cedca':'#071619')+'" rx="4"/><text x="17" y="24" font-weight="bold" text-anchor="middle" font-size="14" fill="'+(available?'#06201c':'#d4d9cb')+'">'+num(desk)+'</text>':'')+'</g>'
   controls+='<button data-do="lens-pick-'+i+'" title="'+text+' · '+(available?'Повернуть':'Передать сигнал посту '+num(desk))+'" aria-label="'+text+'" style="left:'+100*(x-28)/full+'%;top:'+100*(z-28)/full+'%;width:'+5600/full+'%;height:'+5600/full+'%"></button>'
 }
 return '<div class="lensShell"><div class="lensBoard">'+values+'</svg>'+controls+'</div></div>'
}
function panelHtml(g,d,tutorial,message){
 const q=lamp(d.seed,d.stage),paths=inspect(q,d.mask),ok=paths.filter(p=>p.ok).length
 const mine=d.crew.indexOf(g.id)
 const tip=d.tip>=0?'Поверните линзу '+cellName(q.cells[d.tip],q.n)+'. Пульсирующее кольцо подскажет, где она.':''
 const mark=d.focus>=0&&d.erase>g.now()?safe(g.players.get(d.byWho)?.name)+' просит повернуть '+cellName(q.cells[d.focus],q.n):''
 const linked=q.gears.length?'Линза с буквой и стрелкой поворачивает ещё и вторую с такой же буквой. Поворот второй на первую не влияет.':''
 const list='<div class="optStatus">'+paths.map(({i,ok})=>'<div style="--beam:'+spectrum[i]+'"><b>'+shape(i)+'</b><span>'+colorNames[i]+'</span><small>'+labelPort(q.n,q.sources[i])+' → '+labelPort(q.n,q.receivers[i])+'</small>'+I(ok?'circle-check':'circle-dashed',18)+'</div>').join('')+'</div>'
 const crew=d.crew.length>1?'<div class="lensSeats">'+d.crew.map((id,j)=>'<span class="'+(id===g.id?'isMe':'')+'">'+num(j%3)+' · '+safe(g.players.get(id)?.name)+'</span>').join('')+'</div>':''
 const lower=d.win?'Все лучи на местах. Стекло прогревается.':message||mark||tip||linked||'Луч идёт от закрашенной лампы. Направьте его в гнездо с таким же значком.'
 const help='<div class="optManual"><b>Старый фонарь</b><p>Внутри фонаря три оптические решётки. Включите по очереди все три.</p><p>Стрелка у края показывает, откуда приходит свет. Призмы в поле преломляют его под прямым углом. Нажмите на любую из них, чтобы повернуть на четверть оборота.</p><p>Нужны все цвета сразу. Лучи могут пересекаться. Верх обозначен С, справа В, снизу Ю, слева З. Например, С2 — второе место сверху, считая слева.</p><p>'+linked+'</p><p>Вместе каждая птица управляет своим набором линз. Чтобы попросить о помощи, нажмите на линзу другой птицы.</p></div>'
 return field(g,d,q,paths)+'<aside><header>'+sub('lamp','Маяк  ·  стекло '+(d.stage+1)+' из 3')+'<h2>'+plate(d.stage)+'</h2></header>'+
  (tutorial?help:'<p>Поворачивайте линзы, пока свет каждой лампы не попадёт в гнездо того же цвета.</p>'+crew+list+
    '<div class="lensLine '+(mark||tip?'lit':'')+'">'+I(tip?'lightbulb':'zap',19)+'<span>'+lower+'</span></div>')+
  '<div class="lensInfo"><span>Ходы · '+d.moves+'</span><span>Лучи · '+ok+'/'+paths.length+'</span></div><div class="lensTools">'+square('lens-how',tutorial?'arrow-left':'book-open',tutorial?'Закрыть инструкцию':'Как играть')+square('lens-undo','undo-2','Отменить ход')+square('lens-reset','rotate-ccw','Начать стекло заново')+btn('lens-help','lightbulb','Подсказка','small')+'</div></aside>'
}
export function fresnel(g){
 let device,tutorial=false,message='',expires=0,confirm=0,marker=0
 const show=()=>g.dialog==='prism'
 function load(w){if(w.zone===1)device=lampDesk(w)}
 function panel(id){
   if(id==='prism'&&g.s.lamp.stage<3)return [panelHtml(g,g.s.lamp,tutorial,message),'lensTable']
   if(id==='lighthouse')return [title('lamp','Свет через Неву','Фонарь маяка')+
     '<p>Город вздрогнул от гудка. Где-то на северном берегу отозвался Бруно. На стекле проступили очертания старого сада и горы с двойной вершиной.</p>'+
     '<p>Луч указывает на первое кольцо. Летите над водой по порядку. Вся стая делит один маршрут, можно сменять друг друга.</p>'+
     '<div class="row">'+btn('notice3','newspaper','Рисунок Бруно')+btn('close','wind','К кольцам','gold')+'</div>','medium']
 }
 function redraw(){
   let q=document.activeElement?.dataset?.do
   refresh(g)
   if(q&&/^lens-pick-\d+$/.test(q)&&document.querySelector(':focus-visible'))document.querySelector('[data-do="'+q+'"]')?.focus({preventScroll:true})
 }
 function warn(text){
   message=text;expires=g.t+2.312
   redraw()
 }
 function click(id){
   if(!show()||!id.startsWith('lens-'))return
   let [,act,idx]=id.split('-'),d=g.s.lamp
   if(d.win)return true
   if(act==='how'){tutorial=!tutorial;redraw();return true}
   if(act==='reset'&&g.t>confirm){
     confirm=g.t+3.6;warn('Повторите нажатие для сброса этой решётки.');return true
   }
   if(act==='undo'&&!d.history.length){warn('Вы на первом ходу.');return true}
   const a=act==='pick'?'flip':act==='help'?'hint':act
   g.send({t:'prism',a,i:+idx,stage:d.stage,mask:d.mask});return true
 }
 function state(prev){
   const d=g.s.lamp,p=prev.lamp
   if(!show())return
   if(g.s.beacon){g.show('lighthouse');sfx('catch');return}
   if(!d.crew.includes(g.id)){g.dismiss();return}
   if(d.n!==p.n){message='';sfx(d.win?'catch':p.stage!==d.stage?'power':'peck',0,.68)}
   if(d.stage!==p.stage)tutorial=false
   if(d.erase!==p.erase)marker=d.erase
   redraw()
 }
 function frame(){
   if(!device)return
   device(g.s,g.flight,g.t)
   if(!show())return
   if(message&&g.t>expires||marker&&g.now()>marker){marker=0;message='';redraw()}
 }
 return {load,panel,click,state,frame,clear(){device=null},dismiss(id){
   if(id==='prism'){g.send({t:'prism',a:'bye'});tutorial=false;message='';marker=0}
 },verb(id){if(id==='optics')return g.s.beacon?'Осмотреть маяк':'Настроить фонарь'}}
}
