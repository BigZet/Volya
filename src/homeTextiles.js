import {scenery} from './worldProps'

// The scanned cushion pivot is at the bottom of the model. Offsets below
// include the center shift after tilting, so the lower seams meet the cloth.
const groups={
 sofa:[
  [-1.5299,.6412,-.5481,-1.774,1.071,-.082,1.084,1.5269,1.062,0xe9b87d],
  [-1.7667,.6231,-.2593,-1.296,1.226,-.105,.858,1.1198,.824,0xc25632],
  [-1.6502,.6567,1.0134,-1.467,1.013,.106,1.012,1.5689,1.062,0x357b70]
 ],
 studio:[
  [9.8062,.5895,.7504,.118,1.101,-.134,.876,1.3952,.782,0xead69a],
  [11.506,.6187,.7075,-.098,1.142,.159,.914,1.3593,.892,0x4a7968]
 ],
 bed:[
  [9.3088,.7317,-3.9116,-.046,.503,-.024,1.914,1.4551,1.438,0xfff7eb],
  [9.3229,.7921,-3.6075,.067,.877,-.014,1.678,1.2994,1.092,0x5f998a],
  [10.2512,.7301,-3.9116,.046,.503,.024,1.914,1.4551,1.438,0xfff7eb],
  [10.2371,.7917,-3.6077,-.067,.877,.014,1.678,1.2994,1.092,0x5f998a]
 ]
}
export function cushions(w,id){
 const pillows=groups[id].map(([x,y,z,ry,rx,rz,sx,sy,sz,color])=>({x,y,z,ry,rx,rz,sx,sy,sz,color}))
 scenery(w,'Boucle',pillows,{distance:27,tag:'Льняные подушки'})
}


// The crease beneath each pillow follows its lowest stitched edge, including
// the shift on a tilted cushion. Coordinates match the local seat frame.
function stamp(x,z,cx,cz,sx,sz){
 const u=(x-cx)/sx,v=(z-cz)/sz
 return Math.exp(-Math.pow(u,4)-v*v)
}
export function sofaAO(x,z){
 return Math.min(.91,.82*stamp(x,z,-.714,.142,.271,.144)+.84*stamp(x,z,-.427,.284,.242,.136)+.77*stamp(x,z,.743,.183,.273,.174)+.41*stamp(x,z,0,-.148,1.047,.122)+.25*stamp(x,z,.619,.175,.27,.42))
}
export function loungeAO(x,z){
 return Math.min(.82,.77*stamp(Math.abs(x),z,.813,.043,.243,.134)+.38*stamp(x,z,0,-.216,1.12,.13))
}
export function duvetAO(x,z){
 return Math.min(.93,.64*stamp(Math.abs(x-9.78),z,.451,-3.489,.447,.191)+.837*stamp(x,z,9.812,-3.291,.325,.139)+.29*stamp(x,z,9.78,-2.431,1.17,.122))
}
