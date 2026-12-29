// Brass tracks in the pigeon bank. 0=N, 1=E, 2=S, 3=W. Each bit in the
// wall mask describes the side of a cell the nut cannot roll through.
export const vaultDirections=['вверх','вправо','вниз','влево','откат']
export const vaultArrows=['↑','→','↓','←','↶']
export const vaultIcon=['arrow-up','arrow-right','arrow-down','arrow-left','rotate-ccw']
export const vaultColors=['#fbc86b','#7ee5d5','#ff9da7']
export const vaultMetal=[0xf2ba34,0x269889,0xb64c5b]
export const vaultLoot=[
 ['Хлебное дело','Бублик с маком'],
 ['Мелочь на проезд','Жетон метро'],
 ['Красная икра','Помидор черри'],
 ['Залог за гнездо','Золотое перо'],
 ['Семейные ценности','Серёжка сороки'],
 ['Капитал голубей','Последний сухарь']
]
export const vaultIndex=(cell,size)=>[cell%size,Math.floor(cell/size)]
export const vaultDistance=(a,b,w)=>Math.abs(a%w-b%w)+Math.abs(Math.floor(a/w)-Math.floor(b/w))
export function vaultRoll(walls,cell,dir,w){
 if(dir<0||dir>3||!walls)return cell
 const offset=dir===0?-w:dir===1?1:dir===2?w:-1
 for(let k=1;k<w;k++){
  if(walls[cell]&(1<<dir))break
  cell+=offset
 }
 return cell
}
export const vaultLeader=(members,skip=-1)=>{
 let most=0,choice=-1,first=Infinity
 for(let i=0;i<5;i++){
  let n=0,since=Infinity
  for(const u of members)if(!u.offline&&!u.left&&u.vote===i&&u.place!==skip){
   n++
   since=Math.min(since,u.chose)
  }
  if(n>most||n===most&&n&&since<first){choice=i;most=n;first=since}
 }
 return choice
}
