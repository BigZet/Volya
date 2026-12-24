const {initialMail,inOffice,roles,canSet,postBoard,sendCapsule,chosenMail,capsuleTime,pulse}=require('./escapePostRules.js')
const {shaftPosts,captain}=require('./escapeShaftRules.js')
const {activeAt}=require('./escapeRules.js')

module.exports=function(api,{stage,award,error}){
 const {valid,say,note,act,update}=api
 const blank=m=>{m.go=0;m.ready=0;m.open=false}
 function play(r,p,id,a,v,now){
  const x=r.s.escape,d=x.duct,m=d.mail??=initialMail()
  const {role,together}=roles(x,r.list.size,p.id,r.s.vent)
  if(a==='mailOpen'){
   if(m.open||d.caught<2)return true
   if(!r.s.vent&&(!d.flying||!inOffice(x)||role===1))return true
   m.open=true
   if(m.count===3)m.reading=true
   update(r);return true
  }
  if(!m.open)return
  if(a==='mailClose'){
   if(m.go)return true
   blank(m);update(r);return true
  }
  if(a==='mailNext'&&m.reading){
   if(m.count===3)blank(m)
   else m.reading=false
   update(r);return true
  }
  if(m.reading||m.count===3)return true
  const board=postBoard(x.seed,m.count)
  if(a==='mailSwitch'&&valid(v,0,7)){
   if(!canSet(role,v))return error(p,'Затворы другого цвета у напарника.','users-round')
   if(m.go&&now>=m.go+v*pulse)return true
   m.chosen=chosenMail(board,m)^(1<<v)
   m.fail=-1
   if(!m.go)m.ready=0
   act(r,p,'tick',id)
   update(r);return true
  }
  if(a==='mailReady'&&!m.go){
   if(!together)return error(p,r.s.vent?'Для запуска нужна вторая птица у машины.':'Штурман подключается со стороны стиральной машины.','users-round')
   m.ready=(m.ready||0)|(role===2?3:1<<role)
   if(m.ready===3){
    m.go=now+720;m.fail=-1
    act(r,p,'switch',id)
   }
   update(r);return true
  }
  return true
 }
 function tick(r,now){
  const s=r.s,x=s.escape,m=x.duct?.mail
  if(!m?.go)return false
  const board=postBoard(x.seed,m.count)
  const outcome=sendCapsule(board,chosenMail(board,m))
  if(capsuleTime(m,now)<outcome.stop+.45)return false
  const p=[...r.list.values()].find(q=>shaftPosts.includes(x.stations[q.id]))
  m.go=0;m.ready=0
  if(!p){blank(m);return true}
  if(outcome.ok){
   m.count++;m.chosen=null;m.reading=true;m.fail=-1
   stage(r,p,'mail'+m.count,'Пневмописьмо '+m.count+'/3 · печати на месте',24,4,'mail-open')
   if(m.count===3)award(r,'esMail')
  }else{
   m.fail=outcome.stop
   act(r,p,'wrong',x.stations[p.id])
  }
  return true
 }
 function unseat(r,p,id){
  const x=r.s.escape,d=x.duct,m=d?.mail
  if(!m?.open||!shaftPosts.includes(id))return
  m.ready=0
  if(!r.s.vent&&!captain(x)||r.s.vent&&!activeAt(x,'escapeWash'))blank(m)
 }
 function save(r,s){
  const d=s.escape.duct
  if(d?.mail)d.mail={...d.mail,open:false,go:0,ready:0}
 }
 return {play,tick,unseat,save,clear(r){const m=r.s.escape?.duct?.mail;if(m)blank(m)}}
}
