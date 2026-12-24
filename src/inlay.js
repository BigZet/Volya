import {mat,cyl,oval,group,ring,rod,pipe,pack,glow,PI,TAU} from './geo'
import {altarsWhere} from './reserveRules'
const {cos,sin}=Math
// Gold filaments in the grooves of the original stone. The three small
// coloured cabochons belong to the three photographed leg bands.
export function inlay(w){
  const pieces=[]
  const bronze=mat(0x975621,.46,.61),edge=mat(0xe1a65f,.27,.74),fill=mat(0x372119,.56,.372)
  const colors=[0xffa621,0x1fc3c3,0xf63f34]
  for(let i=0;i<3;i++){
    const [x,y,z]=altarsWhere[i]
    const far=i===2
    const hub=group(w.live,x,far?9.017:10.086,z)
    const disk=group(hub)
    disk.scale.setScalar(far?1:.286)
    const touch=group(disk)
    const paths=[]
    for(let j=0;j<3;j++){
      const a=TAU*j/3-PI/2,dx=.282*cos(a),dz=.282*sin(a)
      const brass=mat(colors[j],.321,.57,{emissive:colors[j],emissiveIntensity:.08})
      const small=group(touch,dx,0,dz)
      cyl(small,0,.002,0,.086,.013,fill,18)
      cyl(small,0,.011,0,.073,.013,bronze,16,.066)
      ring(small,0,.019,0,.064,.006,edge,24).rotation.x=-PI*.5
      const ruby=oval(small,0,.018,0,.059,.021,.059,brass,14)
      const halo=glow(small,0,.056,0,.774,colors[j],.214)
      const shine=mat(0xf1b447,.481,.64,{emissive:0xf5be52,emissiveIntensity:.14})
      const lane=group(disk)
      const out=[1.46*cos(a),.008,1.46*sin(a)]
      rod(lane,[0,.003,0],[dx,.003,dz],.0068,shine,6)
      for(let side of [-1,1]){
        const b=a+.293*side,c=a+.978*side
        const u=[.529*cos(b),.007,.529*sin(b)],v=[.538*cos(c),.007,.538*sin(c)]
        const arc=[]
        for(let k=0;k<=7;k++)arc.push([.528*cos(b+(c-b)*k/7),.003,.528*sin(b+(c-b)*k/7)])
        pipe(lane,[[dx,.006,dz],...arc],.0086,shine,14,6)
        cyl(lane,v[0],.007,v[2],.0217,.013,shine,10)
      }
      const dots=[.82,1,1.233,1.365,1.61]
      for(const f of dots){
        const rad=f===1.61?.038:.0164
        cyl(lane,f*cos(a),.005,f*sin(a),rad,.011,shine,9)
      }
      pack(lane)
      paths.push({brass,halo,lane,shine})
    }
    ring(touch,0,.002,0,.087,.014,bronze,22).rotation.x=PI/2
    cyl(touch,0,.005,0,.081,.018,edge,16,.066)
    pack(touch)
    pieces.push({hub,paths})
  }
  return (g,t)=>{
    for(const {hub,paths} of pieces){
      hub.visible=g.flight.p.distanceToSquared(hub.position)<27*27
      if(!hub.visible)continue
      const o=g.s.reserve
      for(let j=0;j<3;j++){
        const {brass,halo,lane,shine}=paths[j],set=o.observed[j]===3,activated=o.island.stage>j
        brass.emissiveIntensity=set?1.1+.27*sin(t*2.4+j):.012
        halo.material.opacity=set?(activated?.67:.31)+.154*sin(t*3+j):.01
        lane.visible=set
        shine.emissiveIntensity=activated?.936+.319*sin(t*1.831+j):.038
      }
    }
  }
}
