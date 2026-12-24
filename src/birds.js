import {cameraBird} from './cockpit'
import {Rig} from './rig'
import {LivingBird} from './anatomy'
import {PipeBird,toolBill} from './pipeBird'

export class Bird {
 constructor(g,b=0,skin=0){
  if(b===0)return new Rig(g,0,skin===1?0:1)
  if(b===5)return new PipeBird(g,skin)
  return new LivingBird(g,b,skin)
 }
}
export function firstPerson(g,b,skin){
 return b===5?toolBill(g,skin):cameraBird(g,b,skin)
}
