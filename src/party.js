import {partyPanel,updateRoster} from './partyPanels'
import {MatchHUD} from './partyHud'
import {catalog,gameName,inPlay,cleanChoice,cageLocked,stageGame,partyCategory,partyNext} from './partyRules.js'
import {HushView} from './partyHushView'
import {CakeView} from './partyCakeView'
import {VaultView} from './partyVaultView'
import {SpoonsView} from './partySpoonsView'
import {refresh} from './dialogs'
import {safe,toast,prefs,I,$} from './ui'
import {sfx} from './sound'
import {V,dispose,group} from './geo'
import {TrackView} from './partyTrackView'
import {HideView} from './partyHideView'
import {BattleView} from './partyBattleView'
import {NutView} from './partyNutView'
import {PeakView} from './partyPeakView'
import {EchoView} from './partyEchoView'
import {WiresView} from './partyWiresView'
import {LensView} from './partyLensView'
const games={spoons:SpoonsView,vault:VaultView,cake:CakeView,paw:HushView,lens:LensView,wires:WiresView,echo:EchoView,peak:PeakView,nut:NutView,battle:BattleView,swarm:BattleView,hide:HideView,race:TrackView,relay:TrackView,radar:TrackView}
const noWorldKeys=new Set(['KeyE','KeyQ','KeyF','KeyR','KeyG','KeyM','KeyT','KeyY','KeyJ','KeyI','KeyC','KeyB','Tab'])
const ownMenus=new Set(['party','pause'])
class Party{
 constructor(g){
  this.g=g;this.a=null;this.me=null;this.game=null
  this.options={};this.selected='race';this.showResults=false
  this.stamps=[];this.filter='all';this.bag=[];this.wasCaged=false
  this.hud=new MatchHUD(this)
  this.pendingWarp=null;this.queued=false
 }
 occupied(){const g=this.g;return !!(g.mount||g.pitch?.busy?.()||g.rides?.busy?.()||g.town?.busy?.())}
 available(id){return Object.hasOwn(games,id)}
 busy(){return !!(inPlay(this.a)&&this.me&&!this.me.left&&!this.me.offline)}
 hidden(id){
  return this.busy()||this.a?.mode==='hide'&&inPlay(this.a)&&this.a.members.some(u=>u.id===id&&!u.left)
 }
 hide(){return this.busy()}
 load(){}
 ready(){
  this.hud.showLink()
  if(this.pendingWarp)this.warp(this.pendingWarp)
  if(this.busy())this.start()
  this.hud.invitation()
 }
 state(){this.hud.showLink()}
 clearCover(){
  if(this.cover?.url)URL.revokeObjectURL(this.cover.url)
  this.cover=null
  this.raceResult=null
 }
 clear(){
  this.stop();this.clearCover();this.a=null;this.me=null;this.pendingWarp=null;this.queued=false;this.showResults=false;this.hud.invitation()
 }
 destroy(){this.hud.destroy()}
 send(op,data={}){
  this.g.send({t:'party',op,sid:this.a?.sid,...data})
 }
 input(action,data={}){
  if(!this.busy())return
  this.g.network()
  this.send('input',{action,...data})
 }
 panel(id){
  if(id==='party'||id==='pause'&&this.busy()){
   if(!this.busy()&&cageLocked(this.g.s)&&!this.wasCaged){
    this.selected='echo';this.filter='all';this.wasCaged=true
   }
   return partyPanel(this)
  }
 }
 refresh(){
  if(this.g.dialog!=='party'&&!(this.g.dialog==='pause'&&this.busy()))return
  const nav=document.querySelector('.pChoose .pNav'),x=nav?.scrollLeft,y=nav?.scrollTop
  refresh(this.g)
  const list=document.querySelector('.pChoose .pNav')
  if(list&&nav){
   list.scrollTop=y;list.scrollLeft=x
   const active=list.querySelector('[aria-pressed=true]')
   if(active){
    const r=active.getBoundingClientRect(),box=list.getBoundingClientRect()
    if(r.bottom>box.bottom)list.scrollTop+=r.bottom-box.bottom
    if(r.top<box.top)list.scrollTop-=box.top-r.top
    if(r.right>box.right)list.scrollLeft+=r.right-box.right
    if(r.left<box.left)list.scrollLeft-=box.left-r.left
   }
  }
 }
 pick(id){
  if(!this.available(id))return
  if(!partyCategory(id,this.filter))this.filter='all'
  this.selected=id;this.plan=false
  if(this.showResults){this.showResults=false;this.g.show('party')}
  else this.refresh()
 }
 shuffle(){
  const possible=catalog.map(x=>x.id).filter(k=>partyCategory(k,this.filter)&&this.available(k)&&k!==this.selected&&(!cageLocked(this.g.s)||k==='echo'))
  if(!possible.length)return
  this.bag=this.bag.filter(k=>possible.includes(k))
  if(!this.bag.length)this.bag=possible
  const index=Math.floor(Math.random()*this.bag.length)
  this.pick(this.bag.splice(index,1)[0])
 }
 dismiss(id){if(id==='party'&&this.a?.phase==='results')this.showResults=false}
 openGame(solo=false){
  const g=this.g
  if(this.occupied()){toast('Сначала закончите текущее занятие.','footprints');return}
  if(cageLocked(g.s)&&this.selected!=='echo'){toast('Сначала откройте дверцу клетки.','lock-keyhole');return}
  g.network()
  this.send('open',{mode:this.selected,opt:cleanChoice(this.selected,this.options[this.selected]),solo})
 }
 click(id,e){
  const g=this.g
  if(id==='party'){
   if(this.g.dialog==='party')this.g.dismiss()
   else this.g.show('party')
   return true
  }
  if(id==='close'&&g.dialog==='party'&&g.originMenu&&!this.busy()&&this.a?.phase!=='results'){g.show('pause');return true}
  if(typeof id==='string'&&id.startsWith('party-')){
   const [_,op,name,v]=id.split('-')
   if(op==='select'&&this.available(name))this.pick(name)
   else if(op==='filter'&&['all','team','score'].includes(name)){
    this.filter=name;this.bag=[]
    if(!partyCategory(this.selected,name))this.pick(catalog.find(x=>partyCategory(x.id,name)&&this.available(x.id))?.id)
    else this.refresh()
   }
   else if(op==='random')this.shuffle()
   else if(op==='spoons'){
    const next=partyNext(this)
    if(next)this.pick(next)
    else g.show('wardrobe')
   }
   else if(op==='plan'){this.plan=!this.plan;this.refresh()}
   else if(op==='opt'){
    const opts=this.options[this.selected]??={}
    opts[name]=+v;this.refresh()
   }
   else if(op==='open'||op==='solo')this.openGame(op==='solo')
   else if(op==='again'&&this.a){this.selected=this.a.mode;this.options[this.selected]={...this.a.opt};this.openGame(this.a.members.filter(q=>!q.bot).length===1)}
   else if(op==='menu'){this.showResults=false;g.show('party')}
   else if(op==='resume'){this.showResults=false;g.dismiss()}
   else if(op==='in'&&this.occupied())toast('Сначала закончите текущее занятие.','footprints')
   else if(['in','out','begin','cancel'].includes(op)){g.network();this.send(op);if(op==='out'&&this.busy())g.dismiss()}
   else if(op==='input'){this.game?.button?.(name,v)}
   return true
  }
  if(!this.busy())return
  if(['use','ability','unstick','sense'].includes(id))return true
 }
 key(e,down){
  const g=this.g,code=e.code
  if(!down){this.game?.release?.(code);return}
  if(e.altKey||e.metaKey||e.ctrlKey&&!code.startsWith('Control'))return
  if(g.dialog){
   if(ownMenus.has(g.dialog)&&code==='KeyL'){
    e.preventDefault();if(!e.repeat)g.dismiss();return true
   }
   return
  }
  if(g.story)return
  if(!this.busy())return
  if(code==='KeyL'||code==='Escape'){
   if(!e.repeat)g.show('party')
   e.preventDefault();return true
  }
  if(this.game?.key?.(code,e.repeat,e)){
   e.preventDefault();return true
  }
  if(noWorldKeys.has(code)){
   if(!e.repeat&&code==='KeyB')this.hud.toast('Менять оперение можно перед игрой','swatch-book')
   e.preventDefault();return true
  }
 }
 peck(){
  if(!this.busy())return
  this.game?.peck?.()
  return true
 }
 warp(m){
  const g=this.g
  if(g.s.zone!==m.zone)return
  this.pendingWarp=null
  if(!g.active||!g.flight){this.pendingWarp=m;return}
  g.story?.end()
  const f=g.flight
  f.reset(m.q)
  f.heading=f.yaw=m.rot[0];f.pitch=m.rot[1]
  f.camera(g.cam,.039,prefs)
  g.rail=null;g.keys.clear();g.network()
 }
 receive(m){
  if(m.t!=='party')return
  const g=this.g
  if(m.op==='warp'){this.warp(m);return true}
  if(m.op==='stamps'){this.stamps=m.won;return true}
  if(m.op==='state'){
   const prev=this.a,prevMe=this.me
   this.a=m.data;this.me=m.data.members.find(x=>x.id===g.id)
   const fresh=prev?.sid!==this.a.sid
   const changed=fresh||prev.phase!==this.a.phase||prev?.round!==this.a.round
   const already=!fresh&&this.game
   if(fresh){this.showResults=false;this.clearCover()}
   if(this.busy()){
    if(!already){this.stop();if(g.active)this.start()}
    this.game?.state?.(prev)
   }else if(this.game)this.stop()
   this.hud.invitation()
   if(this.a.phase==='results'&&this.me&&!this.me.left&&changed&&g.active&&!fresh){
    this.selected=this.a.mode;this.options[this.a.mode]=this.a.opt;this.showResults=true
    if(!partyCategory(this.selected,this.filter))this.filter='all'
    sfx(this.a.result.winners.includes(g.id)?'power':'page',0,.82)
    if(g.dialog!=='chat')g.show('party')
   }else if(this.a.phase==='lobby'){
    if(fresh&&this.a.host!==g.id)sfx('page',0,.68)
    if(prev?.phase==='results'&&g.dialog==='party')g.show('party')
    else this.refresh()
   }else if(changed||!!prevMe!==!!this.me)this.refresh()
   return true
  }
  if(m.sid&&m.sid!==this.a?.sid)return true
  if(m.op==='clear'){
   const interested=this.busy()||this.a?.phase==='lobby'
   if(interested&&m.reason)toast(m.reason,'gamepad-2')
   this.clear()
   if(g.dialog==='party')g.show('party')
  }
  if(m.op==='left'){
   this.stop()
   if(this.me)this.me.left=true
   toast('Вы вернулись в мир.','wind')
  }
  if(m.op==='event')this.game?.event?.(m)
  if(m.op==='pose')this.game?.pose?.(m)
  return true
 }
 start(){
  if(this.game||!this.busy())return
  const g=this.g,Screen=games[this.a.mode]
  if(!Screen||!g.world)return
  this.saved={energy:g.flight.energy}
  if(g.dialog)g.dismiss(!stageGame(this.a.mode))
  if(g.story)g.story.end()
  this.group=group(g.world.scene)
  this.hud.start()
  this.game=new Screen(this)
  this.game.start?.()
  g.keys.clear();g.rail=null;g.focus='';g.senseEnd=0
 }
 stop(){
  this.game?.destroy?.();this.game=null
  if(this.group){dispose(this.group);this.group=null}
  this.hud.stop()
  this.g.overlay.prevItem='x'
 }
 view(){return this.game?.view?.()}
 wheel(e){return this.game?.wheel?.(e)}
 camera(dt){return this.game?.camera?.(dt)}
 after(dt){return this.game?.after?.(dt)}
 before(dt,input){
  if(!this.busy()||!this.game)return
  const f=this.g.flight
  f.precise=false
  const decide=this.game.before?.(dt,input)
  if(decide!=null)return decide
  if(this.a.phase!=='live'){
   f.energy=1;f.v.set(0,0,0);f.command=f.flaps=0;f.stroke=-1
   return true
  }
 }
 frame(dt){
  if(inPlay(this.a)&&ownMenus.has(this.g.dialog)){
   const now=this.g.now()
   if(!this.rosterAt||now>=this.rosterAt){this.rosterAt=now+225;updateRoster(this,now)}
  }
  if(!this.busy()||!this.game)return
  const now=this.g.now()
  this.game.frame?.(now,dt)
  this.hud.update(now)
 }
 scan(overlay,sense){
  if(this.busy())this.game?.scan?.(overlay,sense)
 }
}
export function party(g){return new Party(g)}
