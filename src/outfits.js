import * as T from 'three'
import {livery,hats} from './collection'
import {safe,I,face,toast,get,set} from './ui'
import {birds} from './shared'
import {glasses} from './pigment'

const limit=6
const wordmark='НА ВОЛЮ!'
const artKey=a=>[a.g,a.p,...a.d].join('_')
const allowed=(g,b)=>b!==5||g.s.secret||g.prize
const portrait=b=>/^data:image\/webp;base64,[A-Za-z0-9+/=]+$/.test(b)
const styles=()=>{
 let slots=get('closet',[])
 return Array.isArray(slots)?slots.filter(v=>v&&birds[v.bird]&&hats[v.hat]&&portrait(v.pic)).slice(0,limit):[]
}
const selected=(g,s)=>g.pick===s.bird&&g.skinPick===s.skin&&g.hatPick===s.hat&&artKey(g.artPick)===artKey(livery(s.art))
const label=s=>hats[s.hat][0]
function storeStyle(g,slot,pic){
 const slots=styles()
 const data={bird:g.pick,skin:g.skinPick||0,hat:g.hatPick,art:livery(g.artPick),pic}
 slot=Math.min(slots.length,slot)
 slots[slot]=data
 set('closet',slots)
 return styles()[slot]?.pic===pic
}
export function outfitList(g){
 const list=styles(),others=[...g.players.values()].filter(p=>p.id!==g.id&&!g.party?.hidden?.(p.id))
 const selectable=allowed(g,g.pick)&&(g.hats||[0,1,2,3]).includes(g.hatPick)
 const selectedSlot=list.findIndex(v=>selected(g,v)),confirm=g.fitting?.confirmSlot
 const action=!selectable?'Сначала откройте награду':selectedSlot!==-1?'Образ сохранён':list.length>=limit?'Выберите образ для замены':'Сохранить этот образ'
 let top='<div class="wearTitle"><b>Мои образы</b><span>'+list.length+' / '+limit+'</span></div>'
 let tiles='<div class="kitGrid">'
 for(let i=0;i<limit;i++){
  const row=list[i],isMarked=selectedSlot===i
  const prompt=confirm?.index===i
  if(row){
   tiles+='<div class="kitCard '+(isMarked?'using':'')+'"><button data-do="kit-pick-'+i+'" aria-pressed="'+isMarked+'"><img alt="" src="'+row.pic+'"><span>'+label(row)+'</span><small>'+birds[row.bird].name+'</small></button>'+
   (isMarked?'<i>'+I('check',16)+'</i>':'')+
   '<button data-do="kit-ask-'+i+'" class="slotX" aria-label="Заменить или удалить образ '+(i+1)+'">'+'<span>•••</span>'+'</button>'+
   (prompt?'<div class="kitActions"><button data-do="kit-save-'+i+'" '+(!selectable||selectedSlot!==-1?'disabled':'')+'>'+I('save',14)+' Заменить</button><button data-do="kit-delete-'+i+'">'+I('x',15)+' Удалить</button><button data-do="kit-cancel">Отмена</button></div>':'')+'</div>'
  }else{
   tiles+='<button class="kitSlot" data-do="kit-save-'+i+'" '+(!selectable||selectedSlot!==-1?'disabled':'')+'>'+I('plus',23)+'<span>Образ '+(i+1)+'</span></button>'
  }
 }
 tiles+='</div>'
 const friends=others.length?'<div class="wearTitle"><b>Примерить у друзей</b></div><div class="otherOutfit">'+others.map(p=>'<button data-do="kit-copy-'+safe(p.id)+'">'+face(p.bird,'',p.skin)+'<span><b>'+safe(p.name)+'</b><small>'+label(p)+' · '+glasses[livery(p.art).g]+'</small></span>'+I('chevron-right',17)+'</button>').join('')+'</div>':''
 return '<section class="kits">'+top+tiles+
  '<button class="saveOutfit" data-do="kit-save-'+list.length+'" '+(!selectable||selectedSlot!==-1||list.length>=limit?'disabled':'')+'>'+I(selectedSlot!==-1?'check':'save',17)+action+'</button>'+
  '<p>Здесь хранятся вид птицы, шляпка, очки и цвета. Образы остаются в этом браузере для следующих вылетов.</p>'+friends+'</section>'
}
function tryOn(g,row){
 if(!row)return
 if(!allowed(g,row.bird)){
  toast('Газовый ара ждёт на верстаке. Откройте вид, чтобы примерить этот образ.','wrench');return
 }
 g.pick=row.bird
 g.skinPick=row.skin||0
 g.hatPick=row.hat||0
 g.artPick=livery(row.art)
 if(!g.hats?.includes(g.hatPick)){
  g.hatPick=0
  toast('Цвета и очки готовы. Для шляпы нужно выполнить задание.','lock-keyhole')
 }
}
export function outfitControl(g,id,refresh){
 const f=g.fitting
 if(!f)return false
 if(id.startsWith('pose-')){
  const act=id.slice(5)
  if(['wave','dance','flap','preen','heart'].includes(act)){
   f.actor?.move(act,g.t)
   if(act==='flap'||act==='dance')f.zoom=Math.min(f.zoom,.87)
  }
  return true
 }
 if(id==='outfits'){f.confirmSlot=null;g.styleTab=2;refresh(g);return true}
 if(id==='portrait'){
  if(!allowed(g,g.pick)){toast('Сначала откройте птицу на верстаке.','wrench');return true}
  f.print={picture:true}
  return true
 }
 if(!id.startsWith('kit-'))return false
 const [_,cmd,...key]=id.split('-'),raw=key.join('-'),index=Number(raw),slots=styles()
 if(cmd==='ask'){f.confirmSlot={index};refresh(g);return true}
 if(cmd==='delete'&&f.confirmSlot?.index===index){slots.splice(index,1);set('closet',slots)}
 if(cmd==='save'&&allowed(g,g.pick)&&g.hats?.includes(g.hatPick))f.print={slot:index,refresh}
 if(cmd==='pick')tryOn(g,slots[index])
 if(cmd==='copy')tryOn(g,g.players.get(raw))
 f.confirmSlot=null
 refresh(g)
 return true
}

// The separate portrait render is requested once by the shutter. A single
// WebGL context is used and its original buffer and camera are restored.
export function printOutfit(fit){
 const op=fit.print
 if(!op||!fit.actor)return
 fit.print=null
 const g=fit.g,r=g.renderer,sheet=document.createElement('canvas'),c=sheet.getContext('2d')
 const width=op.picture?1440:294,height=op.picture?1800:302
 const clip=fit.cam.clone(),size=r.getSize(new T.Vector2()),ratio=r.getPixelRatio()
 const holder=g.players.get(g.id),bird=birds[g.pick]
 try{
  clip.clearViewOffset()
  clip.aspect=width/height
  clip.updateProjectionMatrix()
  r.setDrawingBufferSize(width,height,1)
  r.render(fit.scene,clip)
  sheet.width=width;sheet.height=height
  c.drawImage(r.domElement,0,0,width,height)
 }finally{
  r.setDrawingBufferSize(size.x,size.y,ratio)
 }
 if(!op.picture){
  const success=storeStyle(g,op.slot,sheet.toDataURL('image/webp',.83))
  op.refresh(g)
  toast(success?'Образ в гардеробе':'Не хватило места в браузере',success?'check':'info')
  return
 }
 const grad=c.createLinearGradient(0,0,0,height)
 grad.addColorStop(0,'#000f1194');grad.addColorStop(.21,'#001c1a00');grad.addColorStop(.67,'#001c1a00');grad.addColorStop(1,'#001917e3')
 c.fillStyle=grad;c.fillRect(0,0,width,height)
 c.strokeStyle='#ffedbfad';c.lineWidth=3
 c.beginPath();c.roundRect(42,42,width-84,height-84,22);c.stroke()
 c.fillStyle='#ffdb81';c.font='800 44px Unbounded,Arial';c.fillText(wordmark,108,157)
 c.fillStyle='#fff5d9';c.font='650 113px Unbounded,Arial'
 c.fillText(holder?.name||bird.name,98,height-204,width-196)
 c.fillStyle='#ffdf86';c.font='750 40px Manrope,Arial'
 c.fillText(bird.name+'    /    '+(g.pick===0&&g.skinPick?'Ara ararauna':bird.latin),108,height-115,width-216)
 sheet.toBlob(blob=>{
  if(!blob){toast('Не удалось подготовить портрет','info');return}
  const link=document.createElement('a')
  link.download='На волю — '+bird.name+'.png';link.href=URL.createObjectURL(blob)
  link.click()
  setTimeout(()=>URL.revokeObjectURL(link.href),10000)
 },'image/png')
}
