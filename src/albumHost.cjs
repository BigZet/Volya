const {shots,fromCamera}=require('./safari.js')
const {carried}=require('./courier.js')
const {dist}=require('./shared')
module.exports=function(api){
 const {progress}=api
 function packet(r,p,m){
   if(m.t!=='photo')return
   const now=Date.now()
   if((p.photoAt||0)>now||api.party?.busy?.(r,p))return true
   p.photoAt=now+438
   const shot=shots.find(o=>o[0]===m.id)
   const s=r.s
   if(!shot)return true
   const [key,n,title,,,where,limit]=shot
   if(n!==3&&n!==s.zone)return true
   let pos=where
   if(n===3){
    if(key==='portrait'){
     if(!p.hat)return true
     pos=p.p
    }else{
     const q=r.list.get(m.subject)
     if(!q||p===q||!fromCamera(key,s,q,carried(s,q.id)))return true
     pos=q.p
    }
   }
   if(key==='bus')pos=api.rides?.busAt?.(now)
   if(key==='bruno')pos=api.forest?.brunoAt?.(r,now)
   if(!pos||dist(p.p,pos)>limit+1.226)return true
   if(key==='love'&&!s.pairs.includes(2))return true
   if(progress.give(p,17,title,3,'photo:'+key)){
    const count=p.stats.seen.filter(t=>t.startsWith('photo:')).length
    p.stats.best.photos=count
    if(count===6||count===18||count===shots.length){
     progress.give(p,76,'Фотокорреспондент',17)
     api.send(p.ws,{t:'medal',id:'camera'+count})
    }else progress.sync(p)
   }
   return true
 }
 return {packet}
}
