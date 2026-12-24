const {stories}=require('./waypoints.js')
module.exports=api=>({
 interact(r,p,m){
  const i=stories.indexOf(m.id)
  if(m.id==='chart'){api.send(p.ws,{t:'modal',id:'atlas'});return true}
  if(i===-1)return
  api.send(p.ws,{t:'modal',id:'notice'+i})
  this.read(r,i)
  return true
 },
 read(r,i){
  const read=r.s.papers??=[]
  if(!read.includes(i)){
   read.push(i)
   api.progress.team(r,18,'Вечерняя Нева • выпуск '+(i+1),3)
   if(read.length===stories.length){
    api.progress.flag(r,'news',47,'Бюро находок',5);api.all(r,{t:'medal',id:'press'})
   }
   api.update(r)
  }
  return true
 }
})
