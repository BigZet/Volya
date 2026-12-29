import {Quaternion,Vector3} from 'three'
import {clamp} from './shared'
const {abs,atan,cos,sin,tan,min,max,PI}=Math
const pitch=new Quaternion(),right=new Vector3(1,0,0)

// The bridge collider is a row of short horizontal strips. The feet
// and their shadows need one continuous support, even when the lifting
// span is nearly vertical. Let the ankles flex first, then lean the
// whole bird as the slope exceeds its range.
export function bindLeaf(w,strips,x,half,axle,y,direction,reach,rotation){
 const leaf={x,half,axle,y,direction,reach,rotation,
  plane(d,p,heading){
   const tilt=clamp(rotation.x,-.334,.334),g=tan(tilt)
   d.groundRoll=atan(g*sin(heading))
   d.groundPitch=atan(g*cos(heading))
   const lip=reach-direction*(p.z-axle)/cos(rotation.x)
   if(lip<.35&&abs(rotation.x)>.113){
    d.lip=max(0,lip)
    d.lipYaw=(direction<0?0:PI)-heading
   }
  }
 }
 for(const hit of strips)hit.leaf=leaf
 ;(w.leafSupports??=[]).push(leaf)
}

export function followLeaves(g,pass,mine,restores){
 const spans=g.world.leafSupports
 if(!spans)return
 for(const s of spans){
  const angle=s.rotation.x
  if(abs(angle)<.00001)continue
  const c=cos(angle),u=sin(angle)
  for(const p of g.players.values()){
   const me=p.id===g.id,a=p.actor
   if(!a||a.inAir||a.tricks?.ceiling>.03||(me?mine:pass[p.id]))continue
   const obj=a.obj,d=me?g.flight.drive:p.onScreen||p.motion
   if(d?.perch||d?.climb||d?.platform||d?.rooftop)continue
   const point=me?g.flight.p:obj.position
   if(abs(point.x-s.x)>s.half-.019)continue
   const z=point.z-s.axle,y=point.y-s.y
   const gap=y*c+z*u,along=s.direction*(z*c-y*u)
   if(along<.029||along>s.reach+.117||abs(gap)>(me?.181:.424))continue
   const yaw=obj.rotation.y
   const flex=a.sway?atan(a.sway.gradeX*sin(yaw)-a.sway.gradeZ*cos(yaw)):0
   const body=angle-clamp(flex,-.334,.334)
   const pos=s.direction*min(s.reach-.005,me?s.direction*z/c:along)
   restores.push([obj,obj.rotation.order,obj.rotation.x,obj.rotation.z,obj.position.clone(),yaw])
   obj.position.set(point.x,s.y-u*pos,s.axle+c*pos)
   obj.rotation.set(body,yaw,0,'XYZ')
   p.shade?.place(obj.position,yaw,0)
   if(p.shade?.visible)p.shade.quaternion.premultiply(pitch.setFromAxisAngle(right,body))
  }
 }
}
