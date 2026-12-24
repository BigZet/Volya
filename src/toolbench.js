import {box,mat,grid,group,cyl,rod,ring,mesh,plane,rng,PI} from './geo'
import {tile,disk,bolt} from './details'
import {scenery} from './worldProps'

// Tool coordinates are expressed in the worktop's frame, looking west.
// The GLBs are laid flat in their source files. An upright tool maps its
// +X vector to world +Y, so the ring at the right end hangs on the brass pin.
export function toolbench(w,g,m){
 function upright(x,y,s){
  return {x:-5.309,y,z:2.718-x,ry:PI,rz:PI*.5,sx:s}
 }
 function pin(x,y,len=.068,r=.006){
  disk(g,x,y,-.398,.011,.013,m.gun,11)
  rod(g,[x,y,-.403],[x,y,-.403+len],r,m.brass,9)
  rod(g,[x,y,-.405+len],[x,y+.012,-.395+len],r,m.brass,9)
 }
 const tools=[]
 const etching=tile('storage/tools',(c,W,H)=>{
  c.fillStyle='#3a403e';c.fillRect(0,0,W,H)
  c.textAlign='center'
  for(let i=0;i<5;i++){
   c.fillStyle='#eee2bd';c.font='bold 35px Georgia'
   c.fillText([21,18,16,14,12][i]+' мм',W*.5,i*64+43)
   c.fillStyle='#887d59';c.fillRect(6,i*64+7,W-12,2);c.fillRect(6,i*64+54,W-12,2)
  }
 },159,320)
 const plate=mat(0xffffff,.626,.07,{map:etching})
 for(let i=0;i<5;i++){
  const x=-.571+i*.122,h=1.862,scale=2.024-i*.193
  pin(x,h,.057,.0047)
  tools.push(upright(x,h-.099*scale,scale))
  mesh(g,grid(1,1,(u,v)=>({p:[x+(u-.5)*.079,1.948+(v-.5)*.036,-.398],uv:[u,1-(1+i-v)*.2]})),plate)
 }
 scenery(w,'Chrome',tools)
 scenery(w,'Pliers',[upright(.097,1.648,1.571)])
 for(let x of [.072,.122])pin(x,1.715,.058,.0049)
 scenery(w,'Hammer',[upright(.322,1.604,1.479)])
 for(let x of [.261,.372])pin(x,1.769,.076,.009)
 // Two drivers lie on the work surface, clear of the blueprint.
 scenery(w,'Screw',[[-4.805,.925,2.128,.059,1.334]])
 scenery(w,'FlatTip',[[-4.791,.925,2.037,-.076,1.216]])
 for(let z of [2.128,2.037])w.contact(-4.844,.924,z,.421,.099,.54)
 scenery(w,'Drill',[[-5.159,.925,2.971,1.514,1.229,0xf6eac8]])
 w.contact(-5.154,.924,2.958,.214,.271,.72)
 w.contact(-5.127,.924,2.929,.431,.621,.32)
 w.contact(-5.151,.924,2.181,.253,.286,.76)
 // Spare nuts and washers are a useful visual reference for the small scale.
 let next=rng(431)
 const fasteners=group(g,.345,.928,-.251)
 for(let i=0;i<5;i++){
  const x=.0335*(i%3),z=.034*Math.floor(i/3)+next()*.007
  let nut=ring(fasteners,x,.001,z,.0117,.0036,i%2?m.antique:m.chrome,6)
  nut.rotation.x=PI*.5;nut.rotation.y=.924*next()
 }
 const note=tile('storage/peg-note',(c,W,H)=>{
  c.fillStyle='#f1d790';c.fillRect(0,0,W,H)
  c.strokeStyle='#c4ae72';c.lineWidth=1.74
  for(let y=51;y<H;y+=33){
   c.beginPath();c.moveTo(0,y);c.lineTo(W,y);c.stroke()
  }
  c.font='italic bold 25px Segoe Print, Georgia'
  c.fillStyle='#3c423b';c.fillText('Купить:',16,47)
  c.font='italic 24px Segoe Print, Georgia'
  c.fillText('болты М8',16,80)
  c.fillText('тонкую леску',16,113,W-31)
  c.fillText('семечки!',16,146)
  c.lineWidth=4;c.strokeStyle='#96391f';c.beginPath();c.moveTo(19,153);c.lineTo(139,149);c.stroke()
 },188,176)
 const mNote=mat(0xffffff,.85,0,{map:note})
 const page=group(g,-.436,1.247,-.382)
 page.rotation.z=.147
 mesh(page,grid(5,3,(u,v)=>[(u-.5)*.137,(v-.5)*.127,.017*(1-v)**2*(1-u)**2]),mNote)
 disk(page,.021,.051,.009,.009,.014,0xb4341b,11)
}

