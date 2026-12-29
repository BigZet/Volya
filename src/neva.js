import * as T from 'three'
import {whiteNights} from './whiteNights'
import {C,imageTex,V} from './geo'
import {cityFlight} from './cityFlight'
import {CITY_BOUNDS} from './nevaPlan'
import {nevaMaterials} from './nevaMesh'
import {houses,style} from './nevaHouses'
import {rainSurvey} from './nevaPuddles'
import {roadworks} from './nevaRoadwork'
import {tradespeople} from './nevaTrades'
import {infrastructure} from './nevaInfrastructure'
import {roofs} from './nevaRoofs'
import {rooftopProps,roofGear} from './nevaRoofGear'
import {roofLandmarks} from './nevaRoofLandmarks'
import {publicSquare} from './nevaPlay'
import {port} from './nevaHarbor'
import {shop,loft} from './nevaShop'
import {monuments} from './nevaMonuments'
import {skyline} from './nevaSky'
import {stadium} from './nevaStadium'
import {avenuesTrees} from './nevaTrees'
import {streets} from './nevaStreets'
import {ground} from './nevaGround'
import {boats} from './nevaFerries'
import {regattaShip} from './nevaBrig'
import {tramAvenue} from './nevaTramStops'
import {cameraStand} from './nevaPhoto'
import {easel} from './nevaEasel'
import {sealPier} from './nevaTaxiWharf'
import {canalDecor} from './nevaCanalDecor'
import {lockHouse} from './nevaSluice'
import {gullStage} from './nevaGullStage'
import {garage} from './nevaGarage'
import {yards} from './nevaYards'
import {islandVisibility} from './isleVisibility'
import {streetLighting} from './nevaOcclusion'
import {gardens} from './nevaGardens'
import {fountain} from './nevaFountain'

function blueHour(w){
 const scene=w.scene
 const sky=imageTex('art/kloppenheim_06_puresky.webp')
 sky.mapping=T.EquirectangularReflectionMapping
 scene.background=scene.environment=sky
 scene.environmentRotation.y=scene.backgroundRotation.y=-.193
 scene.backgroundIntensity=1.155
 scene.environmentIntensity=.854
 scene.fog=new T.FogExp2(0xa6bacd,.00456)
 const day=scene.children.find(o=>o.isHemisphereLight)
 day.color.setHex(0xb8cff0)
 day.groundColor.setHex(0xe4c6b5)
 day.intensity=1.162
 const fill=scene.children.find(o=>o.isDirectionalLight&&o!==w.sun)
 fill.color.setHex(0xc1d5f2)
 fill.intensity=.33
 fill.position.set(-6,5,-2)
 const sun=w.sun
 sun.intensity=4.279
 sun.color.setHex(0xffddaf)
 sun.shadow.bias=-.000153
 sun.shadow.normalBias=.0174
 const camera=sun.shadow.camera
 Object.assign(camera,{left:-61,right:61,top:58,bottom:-58,near:.149,far:291})
 camera.updateProjectionMatrix()
 // Snap the focus to blocks instead of following every shake of the head.
 const dir=V(79,77,83)
 const focus=V(0,10,0)
 sun.target.position.copy(focus)
 sun.position.copy(dir).add(focus)
 w.tick((t,dt,s,p)=>{
  if(p.distanceToSquared(focus)<14*14)return
  focus.set(Math.round(p.x/8)*8,Math.max(10,Math.round(p.y/8)*8),Math.round(p.z/8)*8)
  sun.target.position.copy(focus)
  sun.position.copy(dir).add(focus)
 })
}
export function city(w,s){
 w.limits=CITY_BOUNDS.slice()
 blueHour(w)
 const m=nevaMaterials()
 islandVisibility(w)
 streetLighting(w,m)
 rainSurvey(w,m,style)
 ground(w,m)
 houses(w,m)
 roofs(w,m)
 const kit=rooftopProps(w,m)
 roofGear(w,m,kit)
 roofLandmarks(w,m,kit)
 publicSquare(w,m,kit)
 port(w,m)
 shop(w,m)
 loft(w,m)
 monuments(w,m)
 skyline(w)
 stadium(w,m)
 gardens(w,m)
 fountain(w,m)
 avenuesTrees(w,m)
 streets(w,m)
 boats(w,m)
 regattaShip(w,m)
 tramAvenue(w,m)
 w.studio=cameraStand(w,m)
 w.paint=easel(w,m)
 w.taxi=sealPier(w,m)
 canalDecor(w,m)
 lockHouse(w,m)
 w.gulls=gullStage(w,m)
 garage(w,m)
 yards(w,m)
 roadworks(w,m)
 infrastructure(w,m)
 tradespeople(w,m)
 kit.done()
 cityFlight(w,m)
 w.finishStreets()
 whiteNights(w,m)
}
