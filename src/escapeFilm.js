import {V} from './geo'
import {K,I,toast} from './ui'
import {rails,approachFree} from './landing'
import {sfx} from './sound'
import {screen,rows,strips,alignment,inStudio,project,targets,foot} from './escapeFilmRules.js'
import {projector,sheet} from './escapeProjector'
import {animation} from './escapeFilmArt'

const stripNear=(g)=>g.s.escape?.film?.lit&&g.flight&&inStudio(g.flight.p.x,g.flight.p.y,g.flight.p.z)
const active=(g)=>stripNear(g)&&!g.dialog&&!g.story&&!g.pitch?.busy?.()&&!g.party?.busy?.()&&!g.darkroom?.active?.()
const cap=(v,min,max)=>Math.min(max,Math.max(min,v))

// Final keepsake. Render the lithographs in the foreground thread one at a
// time while the projector still runs. No extra 3D view or frame buffer.
async function contactPrint(g,f){
 if(!g.darkroom?.saveParty||f.album?.filter(Boolean).length!==4)return
 const album=document.createElement('canvas'),stage=document.createElement('canvas')
 const art=animation()
 stage.width=art.W;stage.height=art.H;album.width=1920;album.height=1340
 const c=album.getContext('2d')
 c.fillStyle='#241e1a';c.fillRect(0,0,1920,1340)
 c.fillStyle='#ffe9c4';c.font='600 25px Manrope,Arial';c.textAlign='left';c.fillText('САНКТ-ПЕТЕРБУРГ    /    ДИАФИЛЬМ БРУНО',32,48)
 c.font='italic 27px Georgia';c.textAlign='right';c.fillText('В ролях — все, кто усидел на жёрдочке',1883,48)
 for(let i=0;i<4;i++){
  await new Promise(done=>setTimeout(done,130))
  if(!g.active||g.dead||g.s.zone||g.s.escape?.film?.flash!==f.flash)return
  art.draw(stage.getContext('2d'),{...f,index:i,printed:f.album[i],flash:0},g.now(),[])
  c.drawImage(stage,24+(i%2)*944,70+Math.floor(i*.5)*627,928,619)
 }
 const blob=await new Promise(done=>album.toBlob(done,'image/jpeg',.94))
 if(blob&&g.active&&!g.dead&&!g.s.zone&&await g.darkroom.saveParty(blob,'Диафильм Бруно · Санкт-Петербург')){
  toast('Четыре кадра попали в альбом на N.','book-image',4100)
 }
}
function shadowActors(g,f,now){
 const silhouettes=[]
 for(const p of g.players.values()){
  const me=p.id===g.id,pos=me?g.flight.p:p.goal
  if(!pos)continue
  const flags=me?g.flight.flags:p.flags
  const q=project(pos.x,pos.y,pos.z)
  if(!q)continue
  const marker=q.row>=0&&flags&32?alignment(f,now,pos.x,pos.y,pos.z):null
  silhouettes.push({...q,b:p.bird,hat:!!p.hat,ok:!!marker?.ok,live:marker?.target&&!marker.target.print,
   me,sign:Math.sin(me?g.flight.heading:p.turn)>.01?-1:1,
   wing:flags&1?Math.sin(me?g.flight.drive.phase:p.motion?.phase||g.t*23):0})
 }
 return silhouettes
}
function empty(g,game){
 game.badge.hidden=true
 game.ready=false
}
function panel(g,game,f,now,poses,visitors){
 if(!active(g)){empty(g,game);return}
 const row=game.sheet.entries.indexOf(g.flight.seat?.line?.data)
 const scene=strips[f.index],moving=scene.roles[0].length>2
 const at=poses.find(e=>e.row===row),first=poses.find(e=>!e.print)
 const meter=game.gauge,back=Math.cos(g.flight.yaw)<0
 let text='',cue='',hue='#ffe8ae',live=false
 const need=visitors.filter(a=>a.live).filter((a,i,list)=>list.findIndex(v=>v.row===a.row)===i)
 const complete=need.filter(a=>visitors.some(v=>v.row===a.row&&v.ok))
 const ready=complete.length>0&&(!moving||complete.length===need.length)
 if(f.next){
  const end=f.index===3
  text=end?'На плёнке вся стая':'Проявляем кадр…'
  cue=scene.line
 }else if(!first){
  text='Переводим плёнку'
 }else if(!game.ready){
  text='Экран опускается';cue='Посмотрите над диваном'
 }else if(row<0||!at||at.print){
  if(row>=0&&at?.print)text='Тень на плёнке'
  else if(row>=0)text='Нужна другая жёрдочка'
  else text=back?'Повернитесь к экрану':'Выберите жёрдочку'
  const d=V(...foot(first.row,first.u)).distanceTo(g.flight.p)
  cue=d>3.31?'Подлетите ближе к цветным жёрдочкам':K('Z')+' Сесть по прицелу или выберите номер'
 }else{
  const fp=g.flight.p
  const b=alignment(f,now,fp.x,fp.y,fp.z)
  if(b?.target){
   live=true
   const delta=b.error*(back?-1:1)
   const p=cap(50+(b.error*(back?-1:1))*40,0,100)
   meter.style.setProperty('--fPos',p+'%')
   meter.style.setProperty('--fWidth',at.moving?'12.8%':'9.6%')
   const needed=need.length>1&&moving
   text=!b.ok?(delta>0?'Шаг вправо':'Шаг влево'):ready?'Совпало!':'Ждите остальных'
   hue=b.ok?'#b6f8cb':rows[row].color
   cue=ready?K('F')+' Крикните для снимка'+(complete.length>1?' · '+complete.length+' вместе':''):
    b.ok&&needed?'Держите тень в центре · '+complete.length+' из '+need.length:
    K('A')+K('D')+' Шаги · '+K('F')+' Снять в центре'
  }
 }
 let badge=poses.map(p=>{
  const taken=!!p.print,match=visitors.some(a=>a.row===p.row&&a.ok)
  return `<button class="${taken?'printed':match?'good':p.row===row?'on':''}" data-do="filmRail${p.row}" style="--rail:${rows[p.row].color}" title="${rows[p.row].name} жёрдочка · ${p.row+1}">${taken?I('check',14):p.row+1}</button>`
 }).join('')
 const info=I('film',18)+'<b>'+String(f.index+1)+' / 4</b><i></i>'+badge
 const html='<strong style="color:'+hue+'">'+text+'</strong><small>'+cue+'</small>'
 if(game.last!==html){game.last=html;game.copy.innerHTML=html}
 if(game.plate!==info){game.plate=info;game.tabs.innerHTML=info}
 meter.hidden=!live
 game.badge.hidden=false
 game.badge.classList.toggle('live',live)
 game.badge.classList.toggle('next',!!f.next)
 game.badge.classList.toggle('set',ready)
}
function mount(w,g,local){
 const lamp=projector(w),cloth=sheet(w)
 const badge=document.createElement('div');badge.id='esPicture';badge.hidden=true
 badge.innerHTML='<aside></aside><header></header><div class="esGauge"><i></i><u></u></div><button data-do="filmCall">'+I('camera',21)+'</button>'
 g.overlay.root.append(badge)
 const game=local.theatre={badge,sheet:cloth,copy:badge.querySelector('header'),tabs:badge.querySelector('aside'),gauge:badge.querySelector('.esGauge'),last:'',ready:false}
 let value=0,previous=false,flash=0,next=-1,render,roll
 w.tick((t,dt,s,pos,now)=>{
  const f=s.escape?.film,lit=!!f?.lit
  const turn=game.turn,flight=g.flight
  if(turn){
   if(!lit||!flight||flight.dock!==turn.dock&&!flight.seat||Math.abs(turn.current-flight.pitch)>.0035)game.turn=null
   else{
    const t=cap(turn.dock.time/turn.dock.duration,0,1)
    flight.pitch=turn.current=turn.from+(turn.to-turn.from)*t*t*(3-2*t)
    if(t>=1)game.turn=null
   }
  }
  const activation=previous!==lit
  if(activation){
   previous=lit
   if(lit){next=-1;if(g.track?.includes('escapeFilm'))g.track=null}
   if(inStudio(pos.x,pos.y,pos.z))sfx('switchboard',0,.71)
  }
  if(!value&&!lit&&!activation&&game.off)return
  value=cap(value+(lit?1:-1)*dt/1.24,0,1);game.off=!value
  lamp(t,dt,value)
  const poses=lit?targets(f,now):null
  cloth.set(value,g.flight,lit,poses)
  if(!lit){empty(g,game);return}
  const near=pos.x>6.4&&pos.x<14.3&&pos.z>-.86
  if(!near){empty(g,game);return}
  game.ready=w.perches.includes(cloth.entries[0])
  if(f.flash!==flash){
   flash=f.flash
   if(flash&&now-flash<930)sfx('shutter',0,.78)
  }
  const bodies=shadowActors(g,f,now)
  panel(g,game,f,now,poses,bodies)
  if(t<next)return
  next=t+(stripNear(g)?.055:.185)
  render??=animation()
  render.draw(cloth.canvas(render),f,now,bodies)
  if(f.next&&f.index===3&&f.flash&&f.flash!==roll&&stripNear(g)){
   roll=f.flash
   contactPrint(g,f).catch(()=>{})
  }
 })
}
function choose(g,game,i){
 if(!active(g)||!game?.ready||!rows[i]||g.s.depart)return
 const f=g.flight
 if(f.dock||f.seat?.line?.data===game.sheet.entries[i])return
 if(!f.rails||f.rawLength!==g.world.perches.length)rails(f)
 const line=f.rails.find(e=>e.data===game.sheet.entries[i])
 if(!line)return
 const t=cap((f.p.x-line.start.x)/line.width,.077,.923)
 const q=line.start.clone().addScaledVector(line.delta,t),distance=q.distanceTo(f.p)
 if(distance>3.34||!approachFree(f,q)||!f.settle(q.toArray(),0,{line,q,t,label:line.label,distance})){
  g.overlay.label('Подлетите ближе к жёрдочке '+(i+1)+'.',2.4)
 }else if(f.dock){
  const y=screen[1]+rows[i].v+.144/rows[i].depth
  const pitch=Math.atan2(y-q.y-f.height*.8,q.z-screen[2])
  game.turn={from:f.pitch,current:f.pitch,to:pitch,dock:f.dock}
 }
}
export const film={
 load:mount,
 clear(g,local){local.theatre?.badge.remove();delete local.theatre},
 hint({g,x,local}){
  if(!active(g)||!local.theatre?.ready)return
  const f=x.film
  const prompt=f.next?(f.index===3?'Шапка «Квакуша» в примерочной на B.':'Плёнка запоминает тени. Можно снимать по одной.'):
   f.index>1?'Крикните на F, когда все, кто сел, поймают движущиеся метки.':'Нажимайте 1, 2, 3 для посадки. Сравните свою тень с контуром и крикните на F.'
  return [strips[f.index].name,prompt,[]]
 },
 verb(ctx,id){if(id==='escapeFilm')return ctx.x.film?.lit?'Свернуть экран':ctx.x.film?.done===4?'Повторить диафильм':'Включить диафильм Бруно'},
 scan({g,x,local},ov){
  const f=x?.film
  if(!f?.lit||f.next||!active(g)||!local.theatre?.ready)return
  const seat=local.theatre.sheet.entries.indexOf(g.flight.seat?.line?.data)
  const goals=targets(f,g.now()).filter(e=>!e.print)
  if(goals.some(e=>e.row===seat))return
  for(let [i,p]of goals.entries()){
   const q=foot(p.row,p.center);q[1]+=.102
   ov.pin('esReel'+p.row,q,'arrow-down',String(p.row+1)+' · '+rows[p.row].name,'landing',i===0)
  }
 },
 freeKey({g,local},e,down){
  if(!down||!active(g)||!/^Digit[123]$/.test(e.code)||e.metaKey||e.ctrlKey||e.altKey)return
  e.preventDefault()
  if(!e.repeat)choose(g,local.theatre,+e.code.at(-1)-1)
  return true
 },
 freeClick({g,local},id){
  if(!active(g))return
  if(id==='filmCall'){g.act('call');return true}
  if(/^filmRail[012]$/.test(id)){choose(g,local.theatre,+id.at(-1));return true}
 }
}
