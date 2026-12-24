import {WALK} from './nevaPlan'

// What the bird sees looking back at the balcony. A real stone storey
// continues below the parapet, so the pipes have a roof and a street drain.
export function vistaHouse(p,m){
 const chalk=0xffefd6,warm=0xd4a881,stucco=0xcab991,lead=0x625849
 const front=-4.625,center=5.452
 p.box(center,8.011,.002,22.129,9.732,9.225,m.masonry,stucco)
 p.box(center,3.91,front,22.221,1.491,.178,m.limestone,0xb8a997)
 p.box(center,4.649,front-.039,22.314,.151,.191,m.stone,0xbfb8a7)
 // Corbelled parapets and alternating granite piers of the ground floor.
 for(let x=-5.34;x<15.99;x+=2.706){
  for(let i=0;i<6;i++)p.box(x,5.09+i*.472,front-.032,.449,.458,.165,m.stone,0xc0b4a2)
  p.box(x,7.692,front-.085,.621,.118,.242,m.limestone,chalk)
 }
 for(let row of [0,1,2]){
  let y=5.806+row*2.907
  for(let i=0;i<8;i++){
   const x=-3.987+i*2.706
   p.box(x,y,front,1.576,2.217,.061,m.masonry,0x5a5145)
   p.box(x,y,front-.039,1.331,1.976,.022,m.sheet,0x425458)
   for(let dx of [-.694,0,.694])p.box(x+dx,y,front-.061,.058,1.998,.072,m.trim,chalk)
   for(let dy of [-1,.367,1])p.box(x,y+dy,front-.061,1.493,.051,.076,m.trim,chalk)
   p.box(x,y-1.057,front-.092,1.896,.113,.244,m.limestone,chalk)
   p.box(x,y+1.124,front-.079,1.786,.105,.147,m.masonry,chalk)
  }
 }
 for(let y of [7.254,10.157,12.873]){
  p.box(center,y,front,22.284,.121,.294,m.masonry,chalk)
  p.box(center,y-.093,front,22.244,.073,.237,m.masonry,0xe3ceac)
 }
 // The service wing spans a small drive. A shallow arch below it keeps
 // the vehicles and the catenary over this street in view.
 p.box(-10.263,12.273,.068,9.591,1.193,9.095,m.limestone,warm)
 for(let x of [-14.664,-6.302]){
  p.box(x,7.288,.182,.471,8.466,8.715,m.stone,0x75665b)
  for(let i=0;i<5;i++)p.box(x,11.276+i*.162,.061,.562+.244*i,.156,8.896,m.limestone,0xcdc2ad)
 }
 // Window brows, pilasters and grooved banding. Real panes stay untouched.
 for(let [l,r] of [[-3.54,1.61],[2.43,4.27]]){
  for(let x of [l-.062,r+.062]){
   p.box(x,14.976,-4.668,.129,2.479,.109,m.masonry,chalk)
   p.box(x,14.976,-4.724,.024,2.39,.023,m.masonry,warm)
   p.box(x,16.147,-4.675,.173,.136,.132,m.limestone,chalk)
   p.box(x,13.794,-4.672,.184,.207,.118,m.limestone,chalk)
  }
  const x=(l+r)/2
  p.box(x,13.733,-4.688,r-l+.325,.091,.173,m.limestone,chalk)
  p.box(x,13.796,-4.703,r-l+.432,.042,.241,m.sheet,lead)
  p.box(x,16.234,-4.688,r-l+.314,.121,.164,m.masonry,0xe7d3b2)
  p.box(x,16.303,-4.709,r-l+.442,.047,.213,m.masonry,chalk)
 }
 for(let x of [-5.433,5.439]){
  p.box(x,14.779,-4.686,.222,3.338,.133,m.limestone,chalk)
  p.box(x,13.244,-4.694,.261,.431,.202,m.limestone,0xc7b292)
  p.box(x,16.322,-4.69,.309,.213,.165,m.limestone,chalk)
 }
 for(let x of [-5.333,5.327]){
  p.pole([x,3.493,-4.796],[x,13.019,-4.796],.053,m.cast,lead,11)
  p.pole([x,3.493,-4.796],[x,3.277,-5.023],.061,m.cast,lead,11)
  p.pole([x,16.535,-4.796],[x,16.788,-4.961],.076,m.cast,lead,13,.137,true)
  for(let y of [3.821,6.277,9.507,12.562])p.pole([x,y,-4.796],[x,y+.104,-4.796],.061,m.cast,lead,11)
 }
 // Stepped cornice and lead flashing as seen from just above the rail.
 for(let [y,d,h,tint] of [[16.477,.154,.161,warm],[16.589,.232,.076,chalk],[16.656,.337,.086,0xd2b892],[16.729,.429,.069,chalk],[16.822,.514,.112,lead]]){
  p.box(2.348,y,-4.621,28.527,h,d,m.masonry,tint)
 }
 for(let x=-11.614;x<16.43;x+=.364)p.box(x,16.563,-4.781,.113,.176,.098,m.masonry,0xd6bc9d)
 p.box(2.348,16.682,-.041,28.527,.421,9.19,m.limestone,0xccad92)
 for(let z of [-4.619,4.528])p.box(2.348,16.935,z,28.772,.151,.323,m.cast,0x675a52)
 p.pole([-11.874,16.916,-4.951],[16.574,16.916,-4.951],.087,m.cast,lead,14)
 for(let x of [-6.61,2.417,13.227]){
  p.box(x,18.016,.96,.677,2.366,.927,m.red,0xbe8662)
  p.box(x,19.241,.96,.791,.122,1.019,m.stone,0x928576)
  p.box(x,19.36,.96,.67,.122,.927,m.stone,0x7b7367)
 }
}

