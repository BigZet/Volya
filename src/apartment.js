import {interiorLight} from './interiorLight'
import {roomVisibility} from './roomVisibility'
import {eastHall} from './eastHall'
import {contactField} from './indoorDetails'
import {wingShell} from './wingShell'
import {bedroom} from './bedroom'
import {studio} from './studio'
import {sunroom} from './sunroom'
import {laundry} from './laundry'
import {pets} from './petRoom'
import {workshop} from './workshop'
import {lounge} from './lounge'
import {kitchen,dining} from './kitchen'
import {aviary} from './cageWorld'
import {ambientField} from './dapple'
import {botany} from './botany'
import {finishes} from './details'
import {shell,windows,fixtures,entry,brassHandle} from './architecture'

export function apartment(w,s){
 const m=w.deco=finishes(),b=botany()
 roomVisibility(w)
 contactField(w)
 shell(w,m)
 windows(w,m,b,s)
 fixtures(w,m)
 entry(w,m,s)
 w.room('main',()=>{
  aviary(w,s,m)
  brassHandle(w,m)
  kitchen(w,m,b)
  dining(w,m,b)
  lounge(w,m,b)
  workshop(w,m,b)
  interiorLight(w,m)
 })
 // The yarn ball can roll out of the living room.
 w.live.add(w.ball,w.ballShadow)
 wingShell(w,m)
 w.room('hall',()=>eastHall(w,m,b))
 w.room('bed',()=>bedroom(w,m,b))
 w.room('study',()=>studio(w,m,b))
 w.room('porch',()=>sunroom(w,m,b))
 w.room('bath',()=>laundry(w,m,b))
 w.room('pets',()=>pets(w,m,b))
 w.bake=()=>{w.finishContacts();ambientField(w)}
}
