// A carried object has a single owner in a room. A throw briefly replaces
// ownership with a time-parametrised world-space path visible to the flock.
export const lifts={
 handle:{to:'window',weight:.9,verb:'Установить ручку'},
 twig0:{to:'nest',weight:.15,verb:'Вплести веточку'},
 twig1:{to:'nest',weight:.08,verb:'Вплести соломинку'},
 twig2:{to:'nest',weight:.19,verb:'Вплести прутик'},
 handlePart:{to:'bench',weight:1.21,verb:'Уложить рукоять'},
 gearPart:{to:'bench',weight:.63,verb:'Положить шестерню'},
 jawPart:{to:'bench',weight:1.27,verb:'Поставить губку ключа'},
 daisy:{to:'date',weight:.08,verb:'Поставить ромашку в вазу'},
 ribbon:{to:'date',weight:.12,verb:'Завязать бантик'},
}
export function carried(s,pid){
 if(pid)for(let key in s.freight)if(s.freight[key]?.who===pid)return key
 return ''
}
export function track(q,now){
 if(!q?.path)return q?.pos
 const ms=Math.max(0,now-q.sent)
 for(let i=1;i<q.path.length;i++){
  const [n,x,y,z]=q.path[i],a=q.path[i-1]
  if(ms<=n){
   const t=(ms-a[0])/(n-a[0])
   return [a[1]+(x-a[1])*t,a[2]+(y-a[2])*t,a[3]+(z-a[3])*t]
  }
 }
 return q.pos
}
export const itemAt=(s,id,sites)=>s.freight?.[id]?.pos||sites[id]?.pos
export function cargoSites(place){
 place('daisy',[15.69,.797,-1.26],'Белая ромашка','flower-2',.84)
 place('ribbon',[-9.226,.697,2.479],'Алая ленточка','ribbon',.85)
}
