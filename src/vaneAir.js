import {MathUtils,Vector3} from 'three'
const {abs,min,max,sqrt,sin,cos,exp}=Math
const {smoothstep:ease,clamp}=MathUtils
const dir=new Vector3(),normal=new Vector3(),across=new Vector3()

// The envelope supplied by stroke describes the muscular part of the
// motion. Residual bending comes from the moving socket, flow over the
// local web and the tension exerted by the two neighbouring webs.
// Coefficients are tuned for these rigs, not feather failure loads.
export function section(q,i){
 const length=q.root.distanceTo(q.end)
 const hand=1-ease(i,3,13)
 // Natural frequency of a cantilever scales with sqrt(EI / m') / L².
 // Use the rest shaft length, a taper towards the inner secondaries,
 // and a small fixed variation between adjacent shafts.
 const taper=.673+.327*hand
 const ratio=.423/length
 const rate=sqrt(taper)*ratio*ratio*(1+.029*cos(i*4.183))
 q.stiffness=clamp(rate,.872,1.492)
 q.sail=clamp(length/(.444*sqrt(taper)),.55,1.18)
 q.echo=new Vector3()
 q.curve=q.rate=q.bridge=q.eddy=q.bend=q.twist=q.drift=0
 q.scatter=sin(i*2.997+.613)
 q.span=clamp(abs(q.end.x)/.915,0,1)
}

// The pressure fluctuation is convected along the wing. A broad gust
// reaches several vanes as one front. The higher-frequency components
// are progressively less correlated at the free tips. No random calls
// or renderer time are involved. A parked timeline stops the pressure.
export function slipstream(state,data,c,w,k){
 const f=w.flow,dt=f?.dt||0,free=1-c.wrap
 const reset=!dt||free<.008||state.open==null||abs(free-state.open)>.4
 state.open=free
 const q=f?.pressure??1
 const cross=k*(f?.drift||0),rise=f?.upflow||0,head=f?.headWind||0
 const speed=clamp(sqrt(max(0,q))+.115*head+.083*cross,.19,1.64)
 const travel=(f?.speed||1)*(.337+.663*speed)
 const rough=min(1.34,.773*abs(rise)+.667*abs(cross)+.35*abs(head)+.64*c.buffet+
                    .263*abs(c.strain)+.229*abs(c.wristRate))
 const flow=(f?.active||0)*c.underLoad
 const wash=dt?free*(flow*(.692+.308*speed)+.287*c.drive+.239*c.charge):0
 const energy=wash*(.683+1.073*rough)
 const gust=.016*cross-.031*rise+.008*head
 state.t=(state.t||0)+dt*travel
 const clock=state.t
 const a=clock*17.163+.914*sin(clock*3.59)+k*.38
 const b=clock*26.748+.538*sin(clock*6.86)+k*1.339
 const small=clock*42.46+.776*sin(clock*7.144)+k*1.02
 const slip=5.1-1.339*cross
 const opening=c.vent+.36*c.recovery
 const gradient=w.gradient||0
 // Memory of the actual shaft direction. The linear-input factor
 // removes the frame-rate dependence of the lag at a steady slew.
 const gain=dt*(f?.omega||60)*.874
 const release=1-exp(-gain)
 const integral=gain>.00001?release/gain:1
 let prev
 for(let i=0;i<data.length;i++){
   const h=data[i],r=h.radius
   const span=h.span
   const offset=span*slip+.299*h.scatter
   const pulse=sin(a-offset)
   const train=sin(b-10.43*span+.149*i)
   const ripple=sin(small*(1+.044*h.scatter)+i*2.132-.159*span)
   dir.copy(h.tangent).applyQuaternion(h.base.quaternion)
   normal.set(0,1,0).applyQuaternion(h.base.quaternion)
   across.crossVectors(dir,normal).normalize()
   normal.crossVectors(across,dir)
   if(reset)h.echo.copy(dir)
   const inertia=clamp(integral*h.echo.dot(normal),-.47,.47)
   const lag=clamp(integral*k*h.echo.dot(across),-.39,.39)
   h.echo.lerp(dir,release)
   const differential=gradient*(span-.447)
   const drift=energy*(.353+.706*span+.398*abs(differential))*h.sail
   const flutter=.0214*pulse+.0179*train+(.004+.008*r)*ripple
   h.eddy=drift*flutter
   h.bend=h.eddy+wash*((.328+.672*r)*gust+.019*c.hingePull+.058*differential)+free*.292*inertia
   h.twist=drift*(.026*train-.047*ripple+.063*pulse)+wash*(.027*cross+.017*rise-.101*differential)-.187*free*lag
   h.drift=drift*(.017*train-.011*pulse)+free*.211*lag
   if(prev){
    // Separation first releases the outer flight feathers, leaving
    // the inboard part of the fan interlocked during the upstroke.
    const spacing=prev.mid.distanceToSquared(h.mid)
    const gap=ease(spacing,.00162,.00857)
    const slot=h.hand*ease(c.slots*(.943+.187*c.strain)+opening,.36,1.017)
    h.bridge=(.878+.511*c.down+2.67*c.wrap)*(1-.863*gap)*(1-.94*slot)+
             (1-r)*.431
   }
   prev=h
 }
 // Implicit nearest-neighbour solve. Minimise the sum of the squares
 // of deviations from free bending, plus the relative bend at each
 // contacting pair. Lifted slots decouple; closed vanes share load.
 const last=data.length-1
 for(let i=0;i<=last;i++){
   const h=data[i],l=h.bridge,r=i===last?0:data[i+1].bridge
   const g=1/(1+l+r-(i?l*data[i-1].mix:0))
   h.mix=r*g
   if(i){
     const n=data[i-1]
     h.bend=(h.bend+l*n.bend)*g
     h.twist=(h.twist+l*n.twist)*g
     h.drift=(h.drift+l*n.drift)*g
   }else{
     h.bend*=g;h.twist*=g;h.drift*=g
   }
 }
 for(let i=last-1;i>=0;i--){
   const h=data[i],n=data[i+1]
   h.bend+=h.mix*n.bend
   h.twist+=h.mix*n.twist
   h.drift+=h.mix*n.drift
 }
 // One pressure field also moves the overlying rows of coverts.
 c.airWake=energy
 c.vaneClock=clock
 c.pulseA=a
 c.pulseB=b
}
