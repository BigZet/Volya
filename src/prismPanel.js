import {I,K,title,safe,btn} from './ui'
import {displays,shine,pigments,letters,lensCrew,lensName,pitchNames} from './prismRules'
export const tone=i=>i===-1?'#8a9db0':'#'+pigments[i].toString(16).padStart(6,'0')
const cursorStyle=(x,y,n,pad=0)=>'left:'+(((x+1.5)/n)*100)+'%;top:'+(((y+1.5)/n)*100)+'%;--h:'+(100/n*pad)+'%'
const signs=['I','II','III']
const direction=['▲','▶','▼','◀']
const rows=['А','Б','В']
function protocol(g,crew,my,b){
 const names=crew.map(id=>safe(g.players.get(id)?.name||'Гость'))
 return '<div class="pr-crew">'+names.map((name,i)=>'<div style="--dye:'+tone(i%3)+'" class="'+(my===i?'pr-mine':'')+'"><i>'+rows[i%3]+'</i><span>'+name+'</span>'+(my===i?'<small>вы</small>':'')+'</div>').join('')+'</div>'
}
function rays(b,lights,n){
 const length=n*100
 const beams=lights.segments.map(([x0,y0,x1,y1,k])=>{
  const l=x0===x1?(k-1)*3:0,t=y0===y1?(k-1)*3:0
  return '<path d="M'+(150+100*x0+l)+' '+(150+100*y0+t)+' L'+(150+100*x1+l)+' '+(150+100*y1+t)+'" stroke="'+tone(k)+'"/>'
 }).join('')
 return '<svg class="pr-rays" viewBox="0 0 '+length+' '+length+'" fill="none" stroke-width="5.8" stroke-linecap="round">'+beams+'</svg>'
}
export function prismPanel(g,crew,draft,plan,wave){
 const s=g.s.museum
 if(s.beam===3)return [title('sun','Весь свет собран','Оптический кабинет')+'<p>Через западную дверь видны башенные часы. '+(s.stones===7?'Три рычага под циферблатом уже работают.':'Для запуска ещё нужны рубины из караульного зала.')+'</p>'+btn('close','check','Выйти из кабинета','solo gold')]
 const b=displays[s.beam],n=b.n+2,my=crew.indexOf(g.id),peers=crew.length>1
 const lights=shine(b,s.lenses^draft),ix=lights.count
 const knows=k=>!peers||lensCrew(k,crew.length)===my%3
 const trial=i=>draft&1<<i
 let html='<div class="pr-top">'+title('sun',b.title,'Кабинет призм · '+signs[s.beam]+' / III')+'<b>'+I('scan',19)+ix+' / '+b.ports.length+'</b></div>'
 html+='<div class="pr-body"><div class="pr-outer"><div class="pr-board" style="--step:'+100/n+'%"><div class="pr-grid" style="background-size:'+100/b.n+'% '+100/b.n+'%"></div>'+rays(b,lights,n)
 for(let x=0;x<b.n;x++){
  html+='<small class="pr-col" style="'+cursorStyle(x,-.728,n)+'">'+letters[x]+'</small><small class="pr-col" style="'+cursorStyle(-.726,x,n)+'">'+(x+1)+'</small>'
 }
 for(const [k,[x,y,d]]of b.emit.entries()){
  html+='<span class="pr-source" style="'+cursorStyle(x,y,n,.55)+';--dye:'+tone(k)+'" title="Источник · '+pitchNames[k]+'">'+direction[d]+'</span>'
 }
 for(let [i,[x,y,k]]of b.ports.entries()){
  const yes=lights.touched[i],visible=knows(i)||yes
  html+='<span class="pr-port '+(yes?'pr-on':'')+'" style="'+cursorStyle(x,y,n,.55)+';--dye:'+tone(visible?k:-1)+'" title="'+(visible?pitchNames[k]:'Цвет знает напарник')+'">'+(yes?'✓':visible?['•','••','•••'][k]:'?')+'</span>'
 }
 for(let [i,[x,y]]of b.tiles.entries()){
  let label=lensName(b,i),u=lensCrew(i,crew.length)
  const half=b.split.includes(i),mine=knows(i),links=b.links[i]?.map(j=>lensName(b,j))||[]
  const note=label+(half?' · расщепляет луч':'')+(links.length?' → '+links.join(', '):'')+(peers?' · '+rows[u]:'')
  const classes=['pr-mirror',half?'pr-split':'',links.length?'pr-linked':'',trial(i)?'pr-draft':'',wave?.i===i&&wave.round===s.beam?'pr-ping':'',mine?'':'pr-away']
  html+='<button type="button" class="'+classes.join(' ')+'" aria-label="'+note+'" title="'+note+'" data-do="prism-'+i+'" style="'+cursorStyle(x,y,n,.773)+';--dye:'+tone(peers?u:1)+';--turn:'+(lights.pattern&1<<i?45:-45)+'deg">'+
   '<em></em><small>'+label+'</small>'+(peers?'<b>'+rows[u]+'</b>':'')+(links.length?'<i>⚙</i>':'')+'</button>'
 }
 html+='</div></div><div class="pr-side"><div class="pr-hint">'+(plan?'<b>Черновик</b> Переключайте любые призмы. Видите только вы.':'Направьте каждый луч <b>из треугольника в кольцо</b> того же цвета. Щёлкните по призме, чтобы повернуть её.')+'</div>'
 if(s.beam>0){
  html+='<div class="pr-gear"><div><i></i><strong>Двойная</strong> отражает и пропускает луч.</div><div>'+I('cog',18)+' Шестерня заодно вращает соседей</div><div class="pr-links">'
  for(const [i,v]of Object.entries(b.links))html+='<span>'+lensName(b,i)+' <em>→</em> '+v.map(k=>lensName(b,k)).join(' + ')+'</span>'
  html+='</div></div>'
 }
 if(peers){
  html+='<div class="pr-group">'+protocol(g,crew,my,b)+'<div>Ваши призмы с буквой <b style="color:'+tone(my%3)+'">'+rows[my%3]+'</b>. Щёлкните чужую, чтобы позвать друга. Обсудите цвета со знаком «?».</div></div>'
 }else{
  html+='<div class="pr-empty">'+I('users',19)+'<div>Друг может войти в пульт и получить часть призм или поворачивать их в зале клювом.</div></div>'
 }
 let status=lights.loop?'Луч замкнулся':lights.wins?'Все линзы освещены':lights.miss.length?'Лучи за полем · '+lights.miss.length:'Нужны все линзы'
 html+='<div class="pr-row"><span>'+status+'</span>'+btn('prTrial',plan?'undo-2':'pencil',plan?'К схеме':'Черновик','small solo')+'</div></div></div>'
 return [html,'wide']
}
