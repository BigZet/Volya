import {MathUtils} from 'three'
import {clamp} from './shared'
import {featherLoad} from './upstroke'
import {bend} from './hinges'
const {abs,PI,max,min,sin,cos}=Math
const {lerp:mix,smoothstep:ease}=MathUtils
const circle=2*PI

// One periodic wingbeat. Each row gives phase, upper arm, forearm and
// hand elevation, elbow retraction, pronation and distal bend in radians.
// The carpus gets above the back while the primary tips are still below
// it during recovery. The loaded downstroke coincides with air.integrate.
const beat=[
 [0,    1.019, 1.186, .049,.721, .424,-.326],
 [.101, 1.195, 1.263, .686,.347, .206,-.224],
 [.183, 1.129, 1.242,1.097,.089, .023,-.038],
 [.271,  .784,  .934,1.034,.009,-.092, .112],
 [.394,  .063,  .129, .343,.000,-.029, .247],
 [.529, -.516, -.571,-.277,.000, .085, .212],
 [.631, -.722, -.883,-.852,.026, .199, .107],
 [.692, -.645, -.772,-1.099,.203,.391, .001],
 [.763, -.177, -.143,-1.051,.649,.617,-.162],
 [.862,  .452,  .756, -.737,.997,.771,-.347],
 [.942,  .816, 1.047, -.340,.908,.622,-.371],
 [1,    1.019, 1.186, .049,.721, .424,-.326]
]
const touchdown=[
 // Before contact the toes lead; the balancing stroke passes the
 // shoulders and lingers behind the bird as its weight comes forward.
 [-.297,.14, .041,-.084,.11,.08,-.08],
 [-.197,.34, .529, .122,.62,.32,-.13],
 [-.112,1.07,1.17, .812,.37,.11,-.16],
 [-.071,1.19,1.29,1.191,.08,.08,-.02],
 [-.026,.627,.645, .784,.00,.04, .129],
 [.017, .073,.015, .116,.05,.14, .187],
 [.064,-.042,-.094,-.163,.28,.21, .061],
 [.108, .122,.184,-.117,.521,.31,-.083],
 [.167, .326,.411, .069,.47,.21,-.143],
 [.233, .15, .113,-.026,.38,.16,-.147],
 [.347, .08, .027,-.085,.17,.19,-.072]
]
// Monotone cubic interpolation through the measured poses. Opposing
// slopes imply a reversal; zero the tangent there to avoid overshoot.
function slopes(table,periodic){
 const n=table.length-1
 return table.map((v,i)=>{
   const p=i>0?table[i-1]:periodic?table[n-1]:table[0]
   const q=i<n?table[i+1]:periodic?table[1]:table[n]
   const a=v[0]-p[0]+(i===0?1:0),b=q[0]-v[0]+(i===n?1:0)
   return v.map((x,j)=>{
    const l=(x-p[j])/a,r=(q[j]-x)/b
    return l*r>0?2*l*r/(l+r):0
   })
 })
}
const velocity=slopes(beat,true),brakeSpeed=slopes(touchdown,false)
function read(out,t,table,slope){
 let i=0
 while(i<table.length-2&&t>table[i+1][0])i++
 const a=table[i],b=table[i+1],h=b[0]-a[0]
 const u=clamp((t-a[0])/h,0,1),v=1-u,w=u*u*(3-2*u)
 for(let j=1;j<=6;j++)out[j]=mix(a[j],b[j],w)+h*v*u*(v*slope[i][j]-u*slope[i+1][j])
}
const raw=[],finish=[]

// Shared output for the living wings, the spanner linkage and the
// peripheral view. No clock is advanced here: every joint and every
// observer sample exactly the same stroke from the flight controller.
export function stroke(out,phase,open,air,glide,flare,bank,k,w={}){
 const {speed=.8,brake=0,launch=0,salute=0,flick=0,stretch=0,fan=0,flutter=0,windup=0,release=0,
   turn=0,barrel=0,candle=0,settle=0,sweep=2,arrive=0,near=0,vy=0,surf=0,bound=0,swing=0,loft=0,speedUp=0}=w
 phase+=w.lag||0
 const time=phase/circle,cycle=time-Math.floor(time)
 const wind=max(ease(windup,.142,1),release)
 const pull=ease(speed,.28,1.492)
 const brakeFan=max(flare,brake*.762,arrive,settle*.61)
 const f=w.flow
 const powered=max(air*(1-glide)+(1-air)*wind,fan,wind,w.follow||0)*(1-.861*abs(barrel))
 const force=f?.active?clamp(f.power*.637+.363*f.hold,0,1.3):1
 const power=powered*(1-.218*air*(1-force))
 const balance=clamp(max(arrive,settle),0,1)*(1-wind)
 const insideRoll=max(0,-k*barrel),outsideRoll=max(0,k*barrel)
 const outside=clamp(k*(bank*.809-turn*.199+barrel*.431),-1,1)*air
 const inside=max(0,-outside)
 const strong=ease(abs(outside),.103,.781)
 const angle=.012*flutter*air
 const load=(w.weight||0)*air*(1-balance)*(1-glide)
 const strength=1-.108*pull+.026*vy-.182*inside+.082*load+.126*(force-1)*air
 const wave=cycle
 read(raw,wave,beat,velocity)
 read(finish,sweep,touchdown,brakeSpeed)
 const reach=sweep<0?mix(1,w.brakeArc??1,ease(-sweep,.0,.061)):1-ease(sweep,.023,.12)*(.411-.363*(w.shock??1))
 for(let j=1;j<=3;j++)finish[j]*=reach
 const twist=mix(mix(.023,raw[5],power),finish[5],balance)
 const brakePose=ease(balance,0,1)
 const twistLift=.067+.19*brakeFan+.108*inside+.034*surf
 const recovery=mix(raw[4]*power,finish[4],brakePose)
 const rounding=.116*wind+.062*launch+.049*flare+.023*vy+.172*candle
 const compensating=-outside*(.043+.083*strong)
 const updraft=w.updraft||0,cross=w.cross||0,drag=w.drag||0
 const height=rounding+angle+compensating+.061*updraft+.042*cross+.124*settle*(1-air)
 // Restore clearance on the low side of a bank, without shortening
 // the shafts or disturbing the opposite hand. The elbow leads the
 // wrist as it does on recovery, so the primaries can still trail.
 const low=max(0,-k*bank),guard=(w.plane||0)*ease(low,.029,.182)
 const avoid=max(near*(1-.737*arrive),.91*fan,.875*surf,.897*guard)
 // At contact the braking wing is still pitched nose-up. Lift its
 // inner secondaries with the elbow until the breast catches up.
 const brace=(w.plane||0)*max(arrive,w.touch||0)
 // A loaded outer fan still bends past its wrist on a steep, low
 // turn. Give that side a few degrees of margin before the toes touch.
 const floorRoll=low*guard*(1+.147*brace*ease(low,.198,.473))
 let upper=mix(mix(.179,raw[1]*strength,power),finish[1],brakePose)+height
 let ulna=mix(mix(.004,raw[2]*strength,power),finish[2],brakePose)+height
 let hand=mix(mix(-.144,raw[3]*strength,power),finish[3],brakePose)+height
 // Keep wing tips off the launch platform, the water and the ground.
 if(avoid>.001){
   upper+=avoid*max(0,.15+.097*brace+.941*floorRoll-upper)*(.84+.114*guard)
   ulna+=avoid*max(0,.02+.046*brace+.963*floorRoll-ulna)*(.796+.161*guard)
   hand+=avoid*max(0,-.214+.033*brace+1.131*floorRoll-hand)*(.877+.071*guard)
 }
 const lift=mix(mix(-.044,raw[6]*(1+.291*load),power),finish[6],brakePose)
 const show=1-air
 const up=min(1,1.36*salute)*show,outward=min(1,1.48*stretch)*show
 const hop=bound*show*(1-wind)
 const beatLift=.232+.467*speedUp
 const bob=sin(circle*swing+.514)
 const trim=.085+.043*pull
 let upperYaw=.132+.592*recovery+.218*inside+.168*balance
 let ulnaYaw=-.164-.489*recovery+.041*inside+.134*balance
 let handYaw=.017+.049*drag+.062*cross-.097*load+.576*recovery-.078*brakeFan+.141*pull+.229*inside+.244*max(0,vy-.38)
 if(hop>.001){
   upper=mix(upper,.349+.357*bob,hop)
   ulna=mix(ulna,.337+.687*beatLift*bob,hop)
   hand=mix(hand,.298+.822*beatLift*sin(circle*swing-.031),hop)
   handYaw+=hop*(.342-.216*loft)
 }
 if(show>.001){
   upper=mix(mix(upper,.948+.096*flick,up),-.297+.031*flutter,outward)
   ulna=mix(mix(ulna,1.174+.157*flick,up),-.451+.014*flutter,outward)
   hand=mix(mix(hand,1.226+.263*flick,up),-.352+.066*flutter,outward)
   upperYaw=mix(upperYaw,.724,outward)
   ulnaYaw=mix(ulnaYaw,.572,outward)
   handYaw=mix(mix(handYaw,.013,up),.863,outward)
 }
 if(w.skate>.002){
   const deck=ease(w.skate,.02,.57),tip=w.bankDeck
   upper=mix(upper,.347+.363*tip+.073*flutter,deck)
   ulna=mix(ulna,.197+.446*tip+.043*flutter,deck)
   hand=mix(hand,.121+.517*tip-.083*flutter,deck)
   upperYaw=mix(upperYaw,.189+.073*tip,deck)
   ulnaYaw=mix(ulnaYaw,-.197+.132*tip,deck)
   handYaw=mix(handYaw,.347-.226*tip,deck)
 }
 // During a bath the hands sweep out behind the lowered head. They
 // roll the water towards the flanks, then lift away to flick it off.
 if(w.wash>.001){
   const rinse=w.wash,paddle=sin(phase+k*.871)
   upper=mix(upper,.115+.338*paddle,rinse)
   ulna=mix(ulna,-.091+.453*paddle,rinse)
   hand=mix(hand,-.361+.528*sin(phase+k*.871-.764),rinse)
   upperYaw=mix(upperYaw,.441+.141*paddle,rinse)
   ulnaYaw=mix(ulnaYaw,.349,rinse)
   handYaw=mix(handYaw,.497+.194*paddle,rinse)
 }
 // Elbow tucks at low span; the hand turns toward the tail. Changing
 // angle rather than bone scale preserves the length of every primary.
 const extended=air*ease(open,.194,.572)
 const tuck=clamp((1-ease(open,.483,1))*extended+.471*insideRoll-.38*outsideRoll,0,1)
 upperYaw+=tuck*.574
 ulnaYaw-=tuck*.329
 handYaw+=tuck*.798
 const folded=clamp(1-ease(open,.039,.726)+.412*insideRoll-.343*outsideRoll,0,.998)
 const deployment=max(up,outward,.158*wind,bound*.61)
 // A narrow passage still has priority over the takeoff lift, a
 // greeting or a roll. The nearer wrist comes back under the coverts.
 const limited=w.limit??1
 const fold=max(folded*(1-deployment),1-ease(limited,.048,.719))
 out.upper=mix(clamp(upper,-1.113,1.376),-.449,fold)
 out.ulna=mix(clamp(ulna,-1.296,1.407),.417,fold)
 out.hand=mix(clamp(hand,-1.337,1.459),-.511,fold)
 out.armYaw=mix(upperYaw,1.469,fold)
 out.foreYaw=mix(ulnaYaw,-1.478,fold)
 out.handYaw=mix(handYaw,1.456,fold)
 out.pitch=twistLift+twist+.042*load+.066*updraft+.037*cross
 out.trim=trim
 out.twist=twist
 out.flex=lift-.075*inside+.062*flick+.036*up+.073*updraft-.048*cross
 out.fan=.029+.071*brakeFan+.077*launch+.062*up-.043*tuck+.068*candle
 out.thumb=max(.966*brakeFan,.731*launch,.54*(1-pull)*air,.243*up,.83*candle)*(1-.861*fold)
 out.fold=fold;out.tuck=tuck;out.recovery=recovery;out.drive=power
 out.swing=sin(phase);out.wheel=outside;out.flutter=flutter
 out.speed=pull;out.gust=angle;out.charge=balance;out.wave=wave
 featherLoad(out,w,air,k,power,recovery)
 bend(out,w,air,k)
 return out
}
