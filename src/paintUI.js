import {I,K,btn,$,toast} from './ui'
import {livery,natural} from './collection'
import {paintBird,patterns,swatches,glasses,inkZones,looks} from './pigment'

function option(i,active,name,prefix,content=name){
 return '<button data-do="'+prefix+i+'" class="'+(active?'picked':'')+'" aria-pressed="'+active+'" aria-label="'+name+'" title="'+name+'">'+content+'</button>'
}
export function palette(g){
 const {artPick:a,dyeZone:k}=g
 const strip=looks.map(([name,...row],i)=>{
  let d=row.slice(0,5),p=row.at(-1)
  let html='<b style="background:linear-gradient(113deg,#'+d[0]+' 33%,#'+d[1]+' 33%,#'+d[1]+' 66%,#'+d[2]+' 66%)"></b>'+name
  return option(i,d.join()===a.d.join()&&p===a.p,name,'scheme',html)
 }).join('')
 const zones=inkZones.map((n,i)=>option(i,k===i,n,'region','<i style="background:'+(a.d[i]?'#'+a.d[i]:'transparent')+'"></i>'+n)).join('')
 const paints=swatches.map((c,i)=>option(i,a.d[k]===c,'#'+c,'ink','<i style="background:#'+c+'"></i>')).join('')
 return '<section class="dyeBoard"><div class="wearTitle"><b>Оперение</b><button data-do="removeInk">'+I('rotate-ccw',15)+' Сбросить</button></div>'+
 '<div class="schemes">'+strip+'</div>'+
 '<div class="inkZone">'+zones+'</div>'+
 '<div class="inkChoice">'+paints+'</div>'+
 '<div class="realPigment"><button data-do="unpaint">'+I('circle-slash',16)+' Вернуть родной цвет</button><label>Свой оттенок <input type="color" id="customInk" value="#'+(a.d[k]||'f7cc42')+'" aria-label="Свой цвет"></label></div>'+
 '<div class="wearTitle"><b>Узор</b></div>'+
 '<div class="patternRow">'+patterns.map((n,i)=>option(i,a.p===i,n,'pattern')).join('')+'</div>'+
 '<p class="caption">Для пряток выберите цвета укрытия. «Листва» даёт зелёные пятна, «Кирпич» добавляет полосы кладки.</p></section>'
}
export function eyewear(g){
 return '<div class="shadePick">'+glasses.map((n,i)=>option(i,i===g.artPick.g,n,'specs')).join('')+'</div>'
}
export function paintChoice(g,id,refresh){
 const index=parseInt(id.replace(/^\D+/,''),10)
 const a=g.artPick
 if(id==='garb'||id==='dye')g.styleTab=Number(id==='dye')
 else if(id.startsWith('specs'))a.g=index
 else if(id.startsWith('region'))g.dyeZone=index
 else if(id.startsWith('pattern')){
  a.p=index
  if(index&&!a.d[4])a.d[4]='ede3c8'
  if(index&&!a.d.slice(0,4).some(Boolean))a.d=looks[1].slice(1,5).concat(a.d[4])
  if(index)g.dyeZone=4
 }else if(id.startsWith('scheme')){
  const scheme=looks[index];a.d=scheme.slice(1,6);a.p=scheme[6]
 }else if(id==='removeInk'){const prev=a.g;g.artPick=natural();g.artPick.g=prev}
 else if(id==='unpaint')a.d[g.dyeZone]=''
 else if(id.startsWith('ink')){
  a.d[g.dyeZone]=swatches[index]
  if(g.dyeZone===4&&!a.p)a.p=1
 }else return false
 refresh(g);return true
}
export function customPaint(g){
 const paint=$('#customInk')
 if(!paint||paint.inited)return
 paint.inited=true
 paint.addEventListener('input',()=>{
  g.artPick.d[g.dyeZone]=paint.value.slice(1)
  const picked=$('.inkZone .picked i')
  if(picked)picked.style.background=paint.value
  if(g.dyeZone===4&&!g.artPick.p)g.artPick.p=1
 })
}
