import * as T from 'three'
import {V} from './geo'
import {sfx} from './sound'
import {refresh} from './dialogs'
import {den,cellSize,width,depth,edgeX,edgeZ,gridOver,itemPoint,lookup,placement,fixedAt,stuff,footprint} from './roostRules'
import {designPanel} from './roostPanel'

const floor=new T.Plane(V(0,1,0),-den[1])
export function studio(g,send){
 const cam=new T.PerspectiveCamera(42,1,.031,168),center=V(den[0],den[1],den[2]-.93),ray=new T.Raycaster(),uv=new T.Vector2(),hit=V()
 let selected=null,style=0,mode=false,hover=null,at=null,editing=false,waited=0,hint='',home
 function enter(){
  if(!g.world?.roost)return
  home=g.world.roost
  home.design=editing=true
  selected=null;mode=false;hover=null;at=null;hint=''
  g.show('roostDesign')
 }
 function leave(){
  if(!home)return
  home.design=false;home.tile(null)
  for(const a of home.present().values())a.obj.visible=true
  editing=false;home=null;selected=at=hover=null
 }
 function view(){
  if(!editing||g.dialog!=='roostDesign')return
  const side=document.querySelector('.artelSide'),w=innerWidth,h=innerHeight
  const drawer=(side?.getBoundingClientRect().width||327)+39
  const d=Math.max(9.893,10.513*h/Math.max(229,w-drawer))
  cam.aspect=w/h
  cam.position.copy(center);cam.position.y+=d*.927;cam.position.z+=d*.375
  cam.lookAt(center)
  cam.setViewOffset(w,h,drawer*.5,0,w,h)
  cam.updateMatrixWorld(true)
  return {cam}
 }
 function pick(x,y){
  view()
  uv.set(x/innerWidth*2-1,-y/innerHeight*2+1)
  ray.setFromCamera(uv,cam)
  if(!ray.ray.intersectPlane(floor,hit))return null
  let [u,v]=gridOver(hit.toArray())
  if(u<0||u>=width||v<0||v>=depth)return null
  if(!selected)return lookup(g.s.roost.items,u,v)||null
  const f=footprint(selected)
  return {...selected,x:Math.min(u,width-f.w),z:Math.min(v,depth-f.h)}
 }
 function reason(n){
  const q=[]
  for(const p of g.players.values())if(p.actor)q.push(p.id===g.id?g.flight.p.toArray():p.actor.obj.position.toArray())
  return placement(g.s.roost,n,q)
 }
 function update(){
  if(!editing||!home)return
  if(g.dialog!=='roostDesign'){leave();return}
  const tile=at&&!mode?pick(at[0],at[1]):null
  const why=tile&&selected?reason(tile):''
  home.tile(tile,!why,!!selected)
  for(const [id,q] of home.present())q.obj.visible=!selected||selected.id!==id||!tile
  hover=tile
  const text=why||(tile?(selected?stuff[tile.t].title+'  ·  поставить здесь':'Переставить  ·  '+stuff[tile.t].title):mode?'Название, ковёр и свет меняются у всей стаи':selected?'Выберите место на полу':'Предмет можно переставить кликом')
  if(text!==hint){
   hint=text
   const o=document.getElementById('artelHelp')
   if(o){o.textContent=text;o.classList.toggle('bad',!!why)}
  }
 }
 function paint(){
  refresh(g);hint='';update()
 }
 function pointer(e){
  if(g.dialog!=='roostDesign'||!editing)return
  at=e.target.closest?.('.artelHit')?[e.clientX,e.clientY]:null
 }
 function drop(e){
  if(mode||g.t<waited)return
  if(e?.clientX!=null){at=[e.clientX,e.clientY];update()}
  if(!hover)return
  if(selected){
   const why=reason(hover)
   if(why){sfx('fail',0,.26);return}
   waited=g.t+.101
   send('set',{...hover,kind:hover.t})
  }else{
   selected={...hover};style=hover.c;paint()
  }
 }
 function click(k,e){
  if(!editing)return
  const s=g.s.roost
  if(k==='artDrop'){drop(e);return true}
  if(k==='artProps'||k==='artRoom'){selected=null;mode=k==='artRoom'}
  else if(k==='artReset')selected=null
  else if(k.startsWith('artGet')){
   const t=+k.slice(6)
   if(!stuff[t])return true
   selected={id:0,t,x:0,z:0,r:0,c:style}
  }else if(k==='artTurn'&&selected)selected.r=(selected.r+1)%4
  else if(k==='artSell'&&selected?.id){send('sell',{id:selected.id,ver:selected.ver});return true}
  else if(k.startsWith('fabric')&&selected)selected.c=style=+k.slice(6)
  else if(k.startsWith('sign')){send('paint',{k:'name',v:+k.slice(4)});return true}
  else if(k.startsWith('matDye')){send('paint',{k:'rug',v:+k.slice(6)});return true}
  else if(k.startsWith('tone')){send('paint',{k:'light',v:+k.slice(4)});return true}
  else return
  paint();return true
 }
 function key(e){
  if(!editing||e.repeat)return
  if(e.code==='Escape'&&selected){e.preventDefault();selected=null;paint();return true}
  if(e.code==='KeyR'&&selected){e.preventDefault();return click('artTurn')}
  if(['Delete','Backspace'].includes(e.code)&&selected?.id){e.preventDefault();return click('artSell')}
 }
 function state(prev){
  if(!editing)return
  const s=g.s.roost
  if(selected?.id){
   const q=fixedAt(s,selected.id)
   if(!q||q.ver!==selected.ver)selected=null
  }
  if(JSON.stringify(s)!==JSON.stringify(prev?.roost))paint()
 }
 function crafted(){
  if(!editing)return
  selected=null;paint()
 }
 const panel=()=>designPanel(g.s.roost,selected,mode)
 document.addEventListener('pointermove',pointer)
 function destroy(){document.removeEventListener('pointermove',pointer);leave()}
 return {enter,leave,view,update,key,state,crafted,click,panel,destroy,active:()=>editing}
}
