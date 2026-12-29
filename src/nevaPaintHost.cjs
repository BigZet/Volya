const {sheet,sheetHit,handOf,stainOf,getDab,dab}=require('./nevaPigment')
const maxInk=5500
function compress(points){
 const bytes=Buffer.allocUnsafe(points.length*4)
 for(let i=0;i<points.length;i++)bytes.writeInt32LE(points[i],i*4)
 return bytes.toString('base64')
}
function restore(raw){
 const buf=Buffer.from(typeof raw==='string'?raw.slice(0,4*Math.ceil(maxInk*4/3)):'','base64'),out=[]
 for(let i=0;i+3<buf.length&&out.length<maxInk;i+=4)out.push(buf.readInt32LE(i))
 return out
}
function blank(){
 return {ink:[],hands:[],show:null,done:false,colors:new Set(),paper:new Set(),votes:new Map()}
}
function account(a,k){
 const {u,v,c}=getDab(k)
 if(c===7)return
 a.colors.add(c)
 a.paper.add((u>>6)*10+(v>>6))
}
function snapshot(a){
 return {ink:compress(a.ink),names:a.hands.map(h=>h.name),done:a.done}
}
function address(p){
 if(!p.p||p.flags&1)return
 return sheetHit(...p.p)
}
function distance(p){
 return (p.p[0]-sheet.x)**2+(p.p[1]-sheet.y)**2+(p.p[2]-sheet.z)**2
}
module.exports=api=>{
 const tell=(p,a,args={})=>api.send(p.ws,{t:'pigment',a,...args})
 const event=(r,a,d)=>{for(const p of r.list.values())if(p.nib)tell(p,a,d)}
 function join(r,p){
  delete p.nib
  // Only the save hook writes this compact field. It must not be sent
  // repeatedly in the ordinary state broadcasts for the whole city.
  const stored=r.s.inkbook
  if(!stored)return
  delete r.s.inkbook
  if(r.paint)return
  const a=r.paint=blank()
  a.ink=restore(stored.ink)
  a.hands=Array.isArray(stored.hands)?stored.hands.slice(0,64):[]
  a.show=stored.show||null
  a.done=!!stored.done
  for(const k of a.ink)account(a,k)
 }
 function save(r,s){
  if(!r.paint)return
  const a=r.paint
  if(!a.show&&!a.ink.length)return
  s.inkbook={ink:compress(a.ink),hands:a.hands,show:a.show,done:a.done}
 }
 function leave(r,p){delete p.nib;r.paint?.votes.delete(p.id)}
 function zone(r){for(const p of r.list.values())leave(r,p)}
 function palette(p){
  const {color,brush,down}=p.nib
  tell(p,'palette',{color,brush,down})
 }
 function sendBook(r,p){
  const a=r.paint??=blank()
  p.nib.opened=Date.now()
  tell(p,'book',{...snapshot(a),show:a.show})
  palette(p)
 }
 function progress(r,a){
  if(a.done||a.colors.size<3||a.paper.size<16)return
  a.done=true
  const artists=new Set(a.ink.map(k=>a.hands[handOf(k)]?.id))
  for(const id of artists){
   const p=r.list.get(id)
   if(!p)continue
   api.progress.give(p,53,'Живые краски',7,'ride:pigment')
   api.send(p.ws,{t:'medal',id:'pigment'})
   api.grantHat?.(p,25)
  }
  event(r,'bloom',{at:Date.now()})
 }
 function mark(r,p,q,now,blot=false){
  const a=r.paint,k=p.nib
  if(!a||!k||q?.u===undefined||!blot&&!k.down||now-k.last<34&&!blot)return
  const b=k.pt,x=q.u,y=q.v,d=b?Math.hypot(x-b[0],y-b[1]):0
  if(!blot&&b&&d<4.7)return
  const start=blot||!b||now-k.last>501||d>138
  if(a.ink.length>=maxInk){
   if(!k.full){tell(p,'full');k.full=true}
   return
  }
  let n=a.hands.findIndex(h=>h.id===p.id)
  if(n<0){
   if(a.hands.length>=64){tell(p,'full');k.down=false;palette(p);return}
   n=a.hands.length;a.hands.push({id:p.id,name:p.name})
   event(r,'name',{n,name:p.name})
  }
  const i=dab(x,y,n,k.color,blot?3:k.brush,start)
  a.ink.push(i);account(a,i)
  k.pt=blot?null:[x,y];k.last=now
  event(r,'ink',{i})
  progress(r,a)
 }
 function move(r,p,now){
  if(r.s.zone!==1)return
  const d=distance(p)
  if(d>42**2){if(p.nib)leave(r,p);return}
  if(!p.nib){
   if(d>31**2)return
   p.nib={color:0,brush:0,down:false,last:0,pt:null}
   sendBook(r,p)
  }
  const k=p.nib,q=address(p)
  if(q?.pot!==undefined&&q.pot!==k.pot){
   k.color=q.pot;k.down=true;k.pt=null;palette(p)
  }
  k.pot=q?.pot
  if(q?.u===undefined){k.pt=null;return}
  if(!k.down||!k.pt&&!(p.flags&2))return
  mark(r,p,q,now)
 }
 function undo(r,p,a){
  const n=a.hands.findIndex(h=>h.id===p.id)
  let i=a.ink.length
  while(--i>=0&&(a.ink[i]>=0||handOf(a.ink[i])!==n)){}
  if(i<0){tell(p,'empty');return}
  a.ink=a.ink.filter((k,j)=>j<i||handOf(k)!==n)
  a.paper.clear();a.colors.clear()
  for(const k of a.ink)account(a,k)
  p.nib.pt=null;p.nib.full=false
  event(r,'undo',{i,n})
 }
 function vote(r,p,a,now){
  if(!a.ink.length)return
  const ids=new Set(a.ink.map(k=>a.hands[handOf(k)]?.id))
  const need=[...r.list.values()].filter(q=>ids.has(q.id)&&q.nib&&distance(q)<36)
  a.votes.set(p.id,now+12000)
  const waiting=need.filter(q=>!(a.votes.get(q.id)>now))
  if(waiting.length){
   event(r,'vote',{by:p.name,need:waiting.map(q=>q.id)})
   return
  }
  const b=r.paint=blank()
  b.show=snapshot(a)
  for(const q of r.list.values()){
   if(!q.nib)continue
   q.nib.pt=null;q.nib.full=false;q.nib.down=false;palette(q)
  }
  event(r,'turn')
 }
 function packet(r,p,m){
  if(m.t!=='pigment')return
  const k=p.nib,now=Date.now()
  if(r.s.zone!==1||!k||!r.paint)return true
  if(m.a==='open'){
   if(now-k.opened>1900)sendBook(r,p)
   return true
  }
  const q=address(p)
  if(!q||now<(k.ready||0))return true
  k.ready=now+36
  if(m.a==='undo'){
   if(!(k.undo>now)){k.undo=now+180;undo(r,p,r.paint)}
  }else if(m.a==='turn'){
   if(!(k.turn>now)){k.turn=now+980;vote(r,p,r.paint,now)}
  }else if(m.a==='dab'){
   if(!(k.blot>now)&&q.u!==undefined){
    k.blot=now+237;mark(r,p,q,now,true)
   }
  }else if(m.a==='lift'||m.a==='color'||m.a==='brush'){
   if(m.a==='color'&&Number.isInteger(m.i)&&m.i>=0&&m.i<=7){
    k.color=m.i;k.down=true
   }else if(m.a==='lift')k.down=!k.down
   else if(m.a==='brush'){k.brush=(k.brush+1)%3;k.down=true}
   k.pt=null;palette(p)
  }
  return true
 }
 return {join,save,move,leave,zone,packet}
}
