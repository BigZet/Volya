// A pinhole lamp illuminates three collapsible perches in the study.
// Distances are real room metres. Client and server use the same optical axis.
export const lamp=[9.428,2.616,3.793],screen=[9.48,1.86,.697],extent=[2.692,1.794]
export const rows=[
 {name:'Нижняя',color:'#fbd17a',z:1.292,v:-.61},
 {name:'Средняя',color:'#75e6f7',z:1.914,v:-.273},
 {name:'Верхняя',color:'#fca5a6',z:2.437,v:.061}
]
for(let row of rows)row.depth=(lamp[2]-row.z)/(lamp[2]-screen[2])
export function foot(i,u){
 const {depth:d,z,v}=rows[i]
 return [lamp[0]+d*(screen[0]+u-lamp[0]),lamp[1]+d*(screen[1]+v-lamp[1]),z]
}
export function project(x,y,z){
 const d=(lamp[2]-z)/(lamp[2]-screen[2])
 if(d<.12||d>1.012)return
 const u=lamp[0]+(x-lamp[0])/d-screen[0],v=lamp[1]+(y-lamp[1])/d-screen[1]
 if(Math.abs(u)>1.68||v>1.1||v< -1.36)return
 const row=rows.findIndex(r=>Math.abs(r.z-z)<.047&&Math.abs(v-r.v)<.066)
 return {u,v,d,row}
}
export const strips=[
 {name:'Утро на Неве',line:'Первый полёт я проспал. На плече у смотрителя.',roles:[[2,.066]]},
 {name:'На разных берегах',line:'Мосты разводят каждую ночь. А утром сводят обратно.',roles:[[1,-.633],[0,.631]]},
 {name:'Штормовое предупреждение',line:'Смотритель зажёг свет, чтобы мы вернулись все.',roles:[[2,.514,.284,1.25],[0,-.428,.393,.94]]},
 {name:'Белая ночь',line:'Вместе светлее. Даже когда уже совсем светло.',roles:[[0,-.669,.197,1.25],[2,-.175,.285,1.47],[1,.693,.212,1.71]]}
]
export function targets(f,now){
 const elapsed=(now-f.started)/1000
 return strips[f.index].roles.map(([row,u,a=0,w=1],i)=>{
  const print=f.printed[i],step=a*Math.sin(elapsed*w+i*1.087)
  return {i,row,u:print?.u??u+step,center:u,v:rows[row].v,d:rows[row].depth,print,moving:!!a}
 })
}
export const inStudio=(x,y,z)=>x>7.72&&x<11.126&&z>.26&&z<4.495&&y<3.48
export function alignment(f,now,x,y,z){
 const spot=project(x,y,z)
 if(!spot||spot.row<0)return
 const target=targets(f,now).find(e=>e.row===spot.row)
 if(!target)return {...spot}
 const error=target.u-spot.u
 return {...spot,target,error,ok:!target.print&&Math.abs(error)<(target.moving?.161:.121)}
}
export function filmStock(){
 return {lit:false,done:0,index:0,started:0,printed:[],album:[],flash:0,next:0,pairs:0}
}
export function dryPlate(f){
 const index=f.index+(f.next?1:0)
 return {...filmStock(),done:f.done,index:index%4,pairs:f.pairs,album:index<4?f.album.slice():[],printed:f.next?[]:f.printed.slice()}
}
