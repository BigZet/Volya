// The local X axis points into the channel, positive Z to the right when
// looking over the tip of the rod. Opposite shores use the same simulation.
export const banks=[
 null,
 {id:'fishRod',deck:[51.939,2.269,33.427],sign:-1,water:.3,caption:'Крюков канал',initial:0},
 {id:'reefRod',deck:[-21.866,1.109,61.031],sign:1,water:.23,caption:'Бирюзовая лагуна',initial:6}
]
export const fish=[
 // display, typical mass (g), fighting spirit, length, back, flank, belly, fins, shape, markings
 ['Корюшка',79,.08,.232,0x244646,0xa9b9a4,0xe1dcca,0x75898a,0,'silver'],
 ['Краснопёрка',242,.26,.284,0x343f24,0xb3a56a,0xe3d1a5,0xbe5226,1,'gold'],
 ['Речной окунь',447,.42,.342,0x203425,0x8b8c52,0xe3d694,0xe45c27,1,'perch'],
 ['Судак',1261,.59,.494,0x23372e,0x959661,0xefdca8,0x9e9780,0,'perch'],
 ['Лещ',1582,.69,.473,0x3c3024,0xad8d5f,0xe4c592,0x69533a,2,'gold'],
 ['Ладожская щука',3136,.917,.69,0x253d30,0x59734f,0xd7c28e,0x9c6d3c,3,'pike'],
 ['Сардина',114,.146,.241,0x04415e,0x729db5,0xe9efe1,0x5e899b,0,'silver'],
 ['Рыба-бабочка',287,.36,.278,0xd86b14,0xf7cf45,0xffefad,0xf69c21,2,'butterfly'],
 ['Луциан',628,.51,.349,0x6c2735,0xe47441,0xf6cca2,0xb53532,1,'snapper'],
 ['Рыба-попугай',1145,.61,.462,0x163544,0x159987,0x9adac2,0xd94345,1,'parrot'],
 ['Баракуда',1560,.73,.673,0x203a47,0x769ca2,0xdce5e3,0x435463,3,'perch'],
 ['Золотой каранкс',3280,.96,.614,0x6e5518,0xe3a623,0xf5d685,0xedd55b,1,'trevally']
]
export const recipes=[
 ['Блесна','infinity','Можно забрасывать без наживки'],
 ['Опарыш','worm','Дольше клюёт, нет пустых поклёвок'],
 ['Сухарь','croissant','Рыба тяжелее и реже срывается'],
 ['Фольга','sparkles','Блестящая приманка для хищников']
]
export const supplies=['','bait','bread','foil']
export const crewLabels=['Удочка','Сачок','Подкормка','Подкормка','Подкормка','Подкормка']
export const rodPoint=(z,i=0)=>{
 const {deck:[x,y,b],sign}=banks[z]
 return [x+sign*(i<3?.026:-.555),y,b+sign*([-.218,.448,-.811,.187,.866,-.62][i]||0)]
}
const {PI,min,max,sin,cos,hypot,abs,floor,round}=Math
const clip=(v,a,b)=>min(b,max(a,v))
export function school(seed,z,now){
 const t=(now%86400000)*.001
 return [
   [3.154+.316*sin(t*.869+seed),-.094+.423*sin(t*.783+seed*.738),1.021],
   [5.117+.42*sin(t*.691+seed*.141),1.562+.531*sin(t*.619+seed*.491),.886],
   [6.94+.33*sin(t*.713+seed*.443),-1.52+.844*sin(t*.69+seed*.7),.727]
 ]
}
export function lakePoint(zone,x,z,y=0){
  const {deck,water,sign}=banks[zone]
  const lag=zone===2
  // Bend the far side of the lane along the shoreline of the lagoon.
  const right=lag?Math.min(2.891,x*.432)+z*.766:.146+z
  return [deck[0]+sign*x,water+y,deck[2]+sign*right]
}
export function range(u){return 2.267+5.436*u}
export function aimPoint(a,amount){
 const l=range(amount)
 const x=l*cos(a),z=l*sin(a)
 return [x,z]
}
export function powerAt(t){
 const phase=Math.max(0,t)/1464%2
 return phase>1?2-phase:phase
}
export function strike(s,now){
 const [x,z]=aimPoint(s.aim,powerAt(now-s.charge))
 let best=5,shoal=-1
 school(s.seed,s.zone,now).forEach(([tx,tz,r],j)=>{
   let d=hypot(tx-x,tz-z)/r
   if(d<best){best=d;shoal=j}
 })
 return {x,z,shoal:best<=1?shoal:-1,dist:best,perfect:best<=.338}
}
export function quarry(s,dice){
 const {shoal,perfect}=s.cast
 const lure=s.lure
 const n=clip(shoal+1,0,3)
 let j=0
 if(n===0)j=dice<.862?0:1
 if(n===1)j=dice<.41?0:dice<.893?1:2
 if(n===2)j=dice<.23?1:dice<.699?2:dice<.931?3:4
 if(n===3)j=dice<.153?2:dice<.523?3:dice<.899?4:5
 if(perfect&&n&&dice>.603)j++
 if(lure===3&&n)j=clip([2,2,3,5][n]-(dice<.338?1:0),0,5)
 if(lure===2&&n&&dice<.391)j=n===3?4:1
 return banks[s.zone].initial+clip(j,0,5)
}
export function tug(s,now){
 const k=fish[s.catch][2],t=max(0,now-s.set)*.001,base=s.seed
 const wave=t*(.853+.514*k)+.451*base,rush=sin(t*2.71+base+sin(1.9*t))*.5+.5
 const side=clip(.676*sin(wave)+(.15+.181*k)*sin(2.05*wave+2.01)+.13*cos(3.113*wave+base),-1,1)
 return {side,rush:rush**3,k}
}
export function reelStep(s,now,dt){
 const {side,rush,k}=tug(s,now)
 const help=(s.help||0)>now
 const reel=s.wind?1:0
 const grade=clip(1-abs(s.aim-side)*1.049,0,1)
 const clutch=help?.5:1
 const resistance=(.104+.135*k)*(1-grade)+rush*(.106+.17*k)
 const change=(reel*(.52+.191*k)-.342-.061*k+clutch*resistance)*dt
 s.strain=clip(s.strain+change,-.007,1.069)
 let high=s.strain>.86,low=s.strain<.124
 let rough=high||low
 const severity=(high||low?1:0)+(s.strain>1||s.strain<.01?.355:0)
 s.risk=clip(s.risk+dt*(rough?severity:-(help?1.96:1.27)),0,1.21)
 const stable=clip(1-abs(s.strain-.478)*1.77,.08,1)
 const pull=(.057+.196*grade)*(.539+.461*stable)*(1-.28*k)*(help?1.5:1)
 s.line=clip(s.line+dt*(reel?pull:-.023-.045*k*rush),0,1)
 s.work+=dt*(help?1:0)
 s.smooth=Math.max(s.smooth,s.risk)
 if(s.risk>=(s.lure===2?1.19:.913))return high?'snap':'slack'
 if(s.line>=1)return 'net'
 if(now-s.set>56000)return 'tired'
}
export const schoolName=['Мелководье','Ближняя бровка','Глубокая яма']
export const netCenter=(s,now)=>.796*sin((now-s.netTime)*.001*(1.212+.717*fish[s.catch][2])+s.seed)
export const okNet=(s,now)=>abs(netCenter(s,now)-s.hoop)<.313+((s.help||0)>now?.216:0)
export const formatFish=g=>g<1000?g+' г':(g*.001).toFixed(2).replace('.',',')+' кг'
export function dropPoint(s,now){
 if(!s.cast)return [2.26,0]
 if(s.phase==='fight'||s.phase==='net'){
   const u=s.line,v=s.phase==='net'?netCenter(s,now):tug(s,now).side
   const x=1.827+(.173+max(0,s.cast.x-2))*Math.pow(1-u,.861)
   const factor=clip((now-s.set)*.001,0,1)
   return [x,s.cast.z*(1-u)*(1-factor)+v*(1.56+.716*(1-u))*factor]
 }
 return [s.cast.x,s.cast.z]
}
export const resultTitles={early:'Крючок вернулся пустым',late:'Ушла с наживкой',snap:'Леска лопнула',slack:'Рыба сорвалась',tired:'Перехитрила вас',miss:'Мимо сачка',caught:'Есть улов!',trash:'Сюрприз со дна'}
export const resultHints={
 early:'Лёгкие тычки обманчивы. Подсекайте, когда поплавок скроется под водой.',
 late:'Реагируйте на красный всплеск. Наживка даёт больше времени.',
 snap:'Когда рыба рвётся, отпустите E. Держите натяжение в зелёной полосе.',
 slack:'Леска провисла. Быстрее наматывайте её клавишей E.',
 tired:'Чтобы тянуть быстрее, держите указатель прямо под рыбой.',
 miss:'Поймайте рыбу в кольцо и нажмите E. Если ловите вдвоём, сачок у напарника.',
 caught:'Улов можно обменять на рынке или отнести Маркизе.',trash:'Канал стал чуточку чище.'
}
