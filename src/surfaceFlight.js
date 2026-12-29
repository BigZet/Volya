import {localTo} from './airspace'
import {halfSpan} from './wingClearance'

const {min,max,sin,cos,abs,exp}=Math
function ramp(q){
 q=min(1,max(0,q))
 return q*q*(3-2*q)
}
// Effective height is measured from the carrying surface of the wing.
// This is a dimensionless game curve, scaled by the actual open span.
// Above one span it vanishes. No acceleration is added to the velocity.
function interference(gap,span){
 const h=max(.035,gap/span)
 return (1-ramp((h-.58)/.42))/(1+12.6*h*h)
}

// Approximate the footprint of each section by a square. A wing just
// reaching a roof is only partly supported. A rail or the corner of a
// chimney must not produce the same cushion as a solid horizontal slab.
function plane(f,w,boxes,x,y,z,r,span){
 const ground=max(f.limits[1],f.world.terrain?.(x,z)??-100)
 let value=interference(y-ground,span)
 w.floor=max(ground,w.floor)
 for(const box of boxes){
   const top=box[4]
   if(top<=ground||top>f.p.y+.031||top<=y-span||f.rods?.has(box))continue
   const width=min(x+r,box[3])-max(x-r,box[0])
   if(width<=0)continue
   const length=min(z+r,box[5])-max(z-r,box[2])
   if(length<=0)continue
   const cover=ramp(width*length/(4*r*r))
   if(cover>.27)w.floor=max(w.floor,top)
   value=max(value,interference(y-top,span)*cover)
 }
 return value
}
function section(f,boxes,w,cs,sn,c,b,span,arm){
 const reach=(w.sign<0?f.drive.leftRoom:f.drive.rightRoom)*arm
 const station=w.sign*reach
 const x=station*c*cs,z=-station*c*sn
 const y=f.p.y+.563*f.height
 const r=.229*arm
 w.floor=f.limits[1]
 const inside=plane(f,w,boxes,f.p.x+x*.39,y+b*station*.39,f.p.z+z*.39,r,span)
 const outside=plane(f,w,boxes,f.p.x+x*.845,y+b*station*.845,f.p.z+z*.845,r,span)
 // Anticipate one short closing stroke. Allow some bending at the
 // wrist. The rest of the correction has to come from easing the bank.
 const descent=max(-.27*arm,min(0,f.v.y*.069))
 const space=(y-w.floor+descent-.037*arm)/max(.01,reach)
 w.safeBank=Math.asin(min(.84,max(.264,space)))
 return (.43*inside+.57*outside)*reach/arm
}

// The left and right sides lose downwash independently, even without
// a steering command. A lower wing carries more load in a bank. The
// reduction of induced drag uses their mean; the difference rolls the
// airframe through the same differential-lift solver used for gusts.
export function surfaceFlight(f,dt,speed,climb,braking){
 const {port:l,starboard:r}=f.wings
 const vx=f.v.x-f.wind.x,vz=f.v.z-f.wind.z
 const relative=(f.wind.x||f.wind.z)?Math.hypot(vx,vz)/max(.4,f.cruise):speed
 const gain=f.zone&&!braking&&!f.dock&&!f.surf?
   ramp((relative-.47)/.48)*(1-ramp((abs(f.v.y-f.wind.y)/climb-.34)/.53))*
   (1-ramp((f.separation-.12)/.65)):0
 let left=0,right=0
 l.safeBank=r.safeBank=1
 if(gain>0&&f.drive.span>.012){
   const cs=cos(f.heading),sn=sin(f.heading)
   const b=-sin(f.lean),c=cos(f.lean)
   const arm=halfSpan[f.b]*f.drive.span,span=arm*(f.drive.leftRoom+f.drive.rightRoom)
   const boxes=localTo(f.boxes,f.p,1.12*arm)
   left=gain*section(f,boxes,l,cs,sn,c,b,span,arm)
   right=gain*section(f,boxes,r,cs,sn,c,b,span,arm)
 }
 const blend=1-exp(-dt*29)
 l.bankLimit+=(1-gain*(1-l.safeBank)-l.bankLimit)*blend
 r.bankLimit+=(1-gain*(1-r.safeBank)-r.bankLimit)*blend
 const k=1-exp(-dt*(braking?24:16))
 l.skirt+=k*(left-l.skirt);r.skirt+=k*(right-r.skirt)
 if(l.skirt<1e-5)l.skirt=0
 if(r.skirt<1e-5)r.skirt=0
 f.skim=.5*(l.skirt+r.skirt)
}
