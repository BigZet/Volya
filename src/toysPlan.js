const {cos,sin,PI,hypot,min,max,atan2,sqrt}=Math
export const toyHeight=[.318,.26,.204,.289,.31,.292]
export const tinX=1.365,tinZ=1.915,lineX=2.916,bin=[-10.818,.534,-1.519],binR=.383
export const toyDia={tin:.081,ball:.096,duck:.087,tile:.061,walnut:.048,plane:.072}
export const weights={tin:1,ball:.473,duck:.527,tile:.85,walnut:.23,plane:.28}
export const labels={tin:'Банка горошка',ball:'Прыгучий мяч',duck:'Утёнок',tile:'Костяшка',walnut:'Грецкий орех',plane:'Самолётик'}
export const tasks=[
 {title:'Гора горошка',place:'Кухня',icon:'target',pos:[3.442,.131,1.951],id:'strike',mission:'Бросайте мячи в шесть банок из-за жёлтой линии. Станьте со стороны прихожей. Если сдвинули банку клювом, начните заново.'},
 {title:'Эффект домино',place:'Спальня',icon:'blocks',pos:[11.349,.145,-1.438],id:'domino',mission:'Две костяшки потерялись. Найдите их у кровати и поставьте на пунктирные места. Толкните костяшку со звёздочкой так, чтобы упал весь ряд.'},
 {title:'Утки в стирке',place:'Ванная',icon:'waves',pos:[-7.517,.122,-1.674],id:'laundryDucks',mission:'Забросьте трёх утят в зелёную корзину по воздуху. Отступите хотя бы на метр. Для высокой дуги смотрите выше корзины.'},
 {title:'Ореховая почта',place:'Кабинет',icon:'send',pos:[9.648,.104,2.104],id:'onTheFly',mission:'Передайте любую игрушку по воздуху три раза подряд. Дистанция от метра. Один кидает, другой держит 7, пока предмет не окажется в клюве.'}
]
export const pieces=[]
function add(kind,game,p,a=0,style=0){
 const prop={i:pieces.length,kind,game,p,a,style,r:toyDia[kind]}
 pieces.push(prop);return prop
}
export const cans=[],balls=[],tiles=[],ducks=[]
for(let row=0;row<3;row++)for(let j=0;j<3-row;j++){
 const z=tinZ+(j-(2-row)/2)*.191
 cans.push(add('tin',0,[tinX,.114+row*.207,z],PI*.46+(row-j)*.217,(j+row*2)%3))
}
for(const [x,z] of [[3.46,tinZ],[3.359,tinZ-.353],[3.594,tinZ+.36]]){
 balls.push(add('ball',0,[x,.098,z],.41+balls.length*.44,balls.length))
}
const path=[]
const x0=11.353,z0=-1.426,x1=12.545,r=.409
for(let j=0;j<8;j++)path.push([x0+(x1-x0)*j/8,z0])
for(let j=0;j<5;j++)path.push([x1+r*sin(j*PI/10),z0-r*(1-cos(j*PI/10))])
for(let j=0;j<4;j++)path.push([x1+r,z0-r-.145*j])
for(let j=0;j<5;j++)path.push([x1+r*cos(j*PI/10),z0-r-.58-r*sin(j*PI/10)])
for(let j=0;j<=6;j++)path.push([x1-.149*j,z0-r*2-.58])
export const missing=[5,23]
for(let j=0;j<path.length;j++){
 const p=path[j],next=path[min(path.length-1,j+1)],prev=path[max(0,j-1)]
 const a=atan2(next[0]-prev[0],next[1]-prev[1]),goal=[p[0],.115,p[1]]
 const loose=j===5?[10.174,.626,-1.245]:j===23?[11.659,.115,-2.175]:null
 const tile=add('tile',1,loose||goal,loose?-.53:a,j)
 tile.slot=goal;tile.face=a;tile.missing=!!loose
 tiles.push(tile)
}
for(const [x,y,z] of [[-7.644,.089,-1.518],[-7.949,.089,-1.892],[-7.327,.089,-1.887]]){
 ducks.push(add('duck',2,[x,y,z],.437+ducks.length*1.903,ducks.length))
}
for(const x of [9.629,9.862,10.131])add('walnut',3,[x,.064,1.975+.145*cos(x*9)],x)
for(const [x,y,z] of [[12.552,.875,3.825],[10.49,.136,1.934],[3.099,.943,-.736]])add('plane',3,[x,y,z],x)
export function newPranks(){return {done:0,passes:0,strike:0,ducks:0,domino:0}}
export const apart=(a,b)=>hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])
export const clp=(x,a,b)=>min(b,max(a,x))
export function beak(p,b,yaw,pitch,rad=.045,flying=false){
 const h=toyHeight[b],k=(flying?.78:.654)*h+rad,angle=clp(pitch,-.921,.834)*.67
 return [p[0]-k*sin(yaw)*cos(angle),p[1]+h*(flying?.645:.775)+.112*sin(angle)-rad*.379,p[2]-k*cos(yaw)*cos(angle)]
}
// Both the preview and the authoritative release use metres, seconds and
// the precise launch state. Keep the optional pass assist in the same model.
export function releaseVector({kind},p,b,yaw,pitch,force,fly,mate=null){
 const speed=[1,1.03,.928,.985,1.044,1.095][b]*(1.677+4.581*force)*(1.082-weights[kind]*.196)
 const origin=beak(p,b,yaw,pitch,toyDia[kind],fly)
 let alpha=clp(pitch*.921+(kind==='plane'?.046:.236),-1.177,1.418),a=yaw,aim=false
 if(mate&&kind!=='plane'){
  const dx=mate[0]-origin[0],dz=mate[2]-origin[2],dy=mate[1]-origin[1]
  const wide=hypot(dx,dz),sq=speed*speed,g=9.81
  const disc=sq*sq-g*(g*wide*wide+2*dy*sq)
  const along=-dx*sin(a)-dz*cos(a),side=dx*cos(a)-dz*sin(a)
  if(disc>=0&&wide>.489&&along>.081&&Math.abs(side)<.251+along*.098){
   const beta=atan2(sq-sqrt(disc),g*wide)
   if(Math.abs(beta-alpha)<.352){alpha=beta;a=atan2(-dx,-dz);aim=true}
  }
 }
 return {p:origin,v:[-sin(a)*cos(alpha)*speed,sin(alpha)*speed,-cos(a)*cos(alpha)*speed],yaw:a,aim}
}
export function toyTime(t){return clp(.146+max(0,t-.039)*1.116,0,1)}
export function planeStep(x,y,z){
 // High forward speed carries the nose. Below stall speed the toy dives
 // until it has enough air to flare again near the floor.
 const fast=hypot(x,z),lift=clp(1.151*fast*fast,0,12.631)
 const fwd=clp(-y*1.665,-2.2,2.7)/max(fast,.231)-.211
 return [x*fwd,lift-1.397*y,z*fwd]
}
