import * as T from 'three'
import {group,pack,rng,V} from './geo'
import {botany} from './botany'
import {woods} from './canopy'
import {banks} from './basin'
import {greatTrees} from './jungleWood'
import {clearings} from './orchids'
import {understory} from './understory'
import {cascade} from './cascade'
import {treePassage} from './flyway'
import {forestLight} from './forestLight'
import {trail} from './snowTracks'
import {forestLife} from './forestLife'
import {hiddenShrine} from './shrine'
import {RANGE,reserved,archipelago} from './isleLand'
import {atmosphere,lagoonWater} from './isleSurface'
import {station} from './keeperStation'
import {north} from './northPines'
import {archGate,islandGroves} from './isleGarden'
import {camp} from './lagoon'
import {coastPalms} from './coastPalms'
import {post} from './canopyPost'
import {ruins} from './sunRuins'
import {islandVisibility} from './isleVisibility'
import {district} from './isleZones'

function grove(w,b,f){
 banks(w,f)
 greatTrees(w,b,f)
 clearings(w,b,f)
 understory(w,b,f)
 cascade(w,b,f)
 hiddenShrine(w,b,f)
 forestLife(w)
}
export function rainforest(w,s){
 islandVisibility(w)
 treePassage(w)
 const b=botany(),f=woods(w)
 f.bark.side=T.DoubleSide
 w.limits=RANGE.slice()
 w.reserved=reserved
 atmosphere(w)
 archipelago(w)
 w.tracks=trail(w)
 lagoonWater(w)
 district(w,'Сердце долины',0,0,33,()=>grove(w,b,f),{range:72})
 const m=district(w,'Маяк-17',-21,-118,11,()=>station(w),{range:101,filtered:true,activeTicks:true})
 district(w,'Северный перевал',0,-101,48,()=>north(w,m),{range:90,filtered:true})
 district(w,'Древний храм',43,-48,13,()=>ruins(w,b,f),{range:103,filtered:true})
 district(w,'Пост наблюдателя',36,29,17,()=>post(w,b,f),{range:89,filtered:true})
 district(w,'Песчаный мыс',-32,62,23,()=>camp(w),{range:69,filtered:true})
 district(w,'Кокосовые рощи',0,71,88,()=>coastPalms(w),{range:75,filtered:true})
 district(w,'Арка приливов',-11,83,13,()=>archGate(w,b,f),{range:118,filtered:true})
 district(w,'Побережье и предгорья',0,14,113,()=>islandGroves(w,b,f),{range:65,filtered:true})
 w.darken(-35.871,59.776,4.81,6.314,.831)
 w.darken(-37.68,65.748,1.882,1.796,.689)
 w.darken(-32.601,61.035,3.139,1.982,.631)
 w.darken(-21.223,-118.718,7.483,7.437,.474)
 w.darken(43.183,-48.13,15.487,13.641,.647)
 w.darken(29.148,30.427,8.573,8.196,.537)
 w.darken(47.418,27.741,5.391,5.414,.483)
 const lantern=w.shelterLight
 w.tick((t,dt,s,p)=>{
  let alter=1+.021*Math.sin(t*7.744)+.012*Math.cos(t*13.781)
  if(p.z< -76){
   lantern.position.set(-20.188,12.88,-117.452)
   lantern.color.setHex(0xffa351);lantern.distance=8.791
  }else if(p.z< -32&&p.x>19){
   lantern.position.set(43.021,11.61,-53.438)
   lantern.color.setHex(0xffb24e);lantern.distance=7.13;lantern.intensity=11.846*alter
  }else if(p.z>13&&p.x>11){
   lantern.position.set(28.993,17.113,32.239)
   lantern.color.setHex(0xffc679);lantern.distance=5.84;lantern.intensity=8.93*alter
  }else if(p.z>42&&p.x< -14){
   lantern.position.set(-37.689,2.946,65.745)
   lantern.color.setHex(0xff903c);lantern.distance=5.155;lantern.intensity=6.48*alter
  }
 })
 w.bake=()=>forestLight(w,b,f)
}
