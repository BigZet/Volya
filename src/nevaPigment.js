// World coordinates used for both player collisions and the server's nib.
// The server accepts a colour or a tool, never pixels from a client.
export const sheet={x:-19.34,y:3.966,z:-105.27,w:4.096,h:2.432,ux:1024,uy:608}
export const troughX=-21.697
export const pigments=[
 ['Киноварь','#d8382f'],['Крон жёлтый','#ec9e13'],['Изумруд','#00825f'],['Ультрамарин','#2651b2'],
 ['Фиолетовый','#84449c'],['Маджента','#df4380'],['Сажа','#1f2936'],['Белила','#fff8e6']
]
export const potZ=i=>sheet.z+(i-3.5)*.303
export const paintTool=['Кисть','Лапки','Перо','Клякса']
export function sheetHit(x,y,z){
 if(Math.abs(y-sheet.y)>.074||Math.abs(z-sheet.z)>1.329||x<troughX-.194||x>sheet.x+2.142)return
 if(Math.abs(x-troughX)<.153){
  const i=Math.round((z-sheet.z)/.303+3.5)||0
  if(i>=0&&i<pigments.length&&Math.hypot(x-troughX,z-potZ(i))<.142)return {pot:i}
 }
 if(Math.abs(x-sheet.x)>sheet.w/2||Math.abs(z-sheet.z)>sheet.h/2)return {}
 return {u:Math.min(sheet.ux-1,Math.round((x-sheet.x)*250+512)),v:Math.min(sheet.uy-1,Math.round((z-sheet.z)*250+304))}
}
// Signed in memory, little endian on disk. A point has a pen-up bit so
// independent, interleaved hands can always be replayed and undone.
export const dab=(x,y,n,c,brush,start)=>x|y<<10|n<<20|c<<26|brush<<29|(start?0x80000000:0)
export const handOf=k=>k>>>20&63
export const stainOf=k=>k>>>26&7
export const getDab=k=>({u:k&1023,v:k>>>10&1023,n:handOf(k),c:stainOf(k),brush:k>>>29&3,start:k<0})
