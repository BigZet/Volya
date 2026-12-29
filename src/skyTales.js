// The directions of a constellation change from flock to flock. The stars
// of one figure are always at most 18% of the diameter of the chart apart.
const blueprints=[
 ['Чайка с питерской пропиской','У этой птицы даже звёзды в клюве похожи на пышки.',[[-7,-1],[-4,-3],[0,1],[4,-3],[7,-2],[3,0],[0,4],[-3,0]]],
 ['Сонный кот','Говорят, если погладить его по пути, он заурчит громче Невы.',[[-4,3],[-5,0],[-5,-5],[-2,-3],[1,-3],[4,-5],[4,2],[0,5]]],
 ['Ночная переправа','Два крыла держат небо. Последний трамвай уже прошёл.',[[-7,3],[-4,3],[-1,-3],[-4,0],[4,0],[1,-3],[4,3],[7,3]]],
 ['Усатая рыбина','Одно движение хвоста — и половина звёзд меняется местами.',[[5,0],[1,3],[-3,1],[-6,-3],[-6,3],[-3,-1],[1,-3]]],
 ['Хрустальная туфелька','Кто оставил один конёк на парапете? Принесите второй!',[[1,-5],[-3,-5],[-2,1],[-6,2],[-5,4],[5,4],[5,1],[2,1]]],
 ['Почта планет','Сюда прилетают письма, не успевшие за последним паромом.',[[-5,3],[5,3],[5,-3],[-5,-3],[0,1],[5,-3]]],
 ['Парусник','У корабля за бортом молоко. Вся команда облизнулась.',[[-6,2],[6,2],[4,5],[-3,5],[-5,3],[0,-6],[5,0],[-3,0]]],
 ['Бриллиант Невы','Дежурный в музее утверждает, что сияет ровно в полночь.',[[0,6],[-6,-1],[-3,-4],[3,-4],[6,-1],[0,6],[3,-4],[-3,-4]]],
 ['Созвездие Газового ары','Очевидцы сообщают о характерном звоне со стороны Луны.',[[-4,6],[1,-1],[0,-4],[3,-6],[2,-3],[4,-2],[6,-4],[5,0],[2,1],[-2,6]]]
]
export const skyNames=blueprints.map(v=>v[0])
export const skyAll=(1<<blueprints.length)-1
let cacheKey=-1,data
export function constellation(id){
 if(data&&cacheKey===id)return data
 const stars=[],figures=[]
 let h=id|0
 const rand=()=>((h=(Math.imul(h,1664525)+1013904223)|0)>>>0)/4294967296
 const slots=blueprints.map((_,i)=>({i,s:rand()})).sort((a,b)=>a.s-b.s).map(q=>q.i)
 for(let i=0;i<blueprints.length;i++){
  const [name,about,shape]=blueprints[i]
  const angle=i===0?0:Math.floor(rand()*8)*Math.PI/4
  const x=(slots[i]%3-1)*252+rand()*22-11,y=(Math.floor(slots[i]/3)-1)*229+rand()*22-11
  const r=12.13+(rand()-.5)*.49,c=Math.cos(angle)*r,s=Math.sin(angle)*r
  const trace=[],seen=new Map()
  for(let j=0;j<shape.length;j++){
   const [u,v]=shape[j],k=u+','+v
   if(seen.has(k)){trace.push(seen.get(k));continue}
   const idx=stars.length
   stars.push({x:x+c*u-s*v,y:y+s*u+c*v,first:j===0,kind:j===0?3:Math.floor(rand()*3),idx})
   trace.push(idx);seen.set(k,idx)
  }
  figures.push({name,about,shape,trace,x,y})
 }
 for(let i=0;i<27;i++){
  const x=rand()*750-375,y=rand()*706-353
  if(stars.some(m=>(x-m.x)**2+(y-m.y)**2<32**2))continue
  stars.push({x,y,kind:i%3,idx:stars.length,first:false})
 }
 data={stars,figures};cacheKey=id
 return data
}
export function findStars(s,idx,trace){
 if(!Number.isInteger(idx)||idx<0||idx>=blueprints.length||s.ink&(1<<idx))return false
 const expected=constellation(s.sky).figures[idx].trace
 return Array.isArray(trace)&&trace.length===expected.length&&trace.every((n,i)=>n===expected[i])
}
