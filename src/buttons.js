// Two sets of six buttons. Exposing a line for your opponent loses,
// including when the same move would also complete your own line.
export const lines=[[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]]
export const teaStart=first=>({
 cells:Array.from({length:9},()=>[]),box:[[2,2,2],[2,2,2]],turn:first,win:-1,line:[],step:0,last:null
})
export const who=b=>b>0?0:b<0?1:-1
export const top=c=>c[c.length-1]||0
// Negative sources pick buttons of size 1..3 from the box.
export function buttonAt(game,from){
 if(!Number.isInteger(from)||from>=9||from< -3)return 0
 if(from>=0)return top(game.cells[from])
 return game.box[game.turn][-from-1]?(game.turn?from:-from):0
}
export function fitsTea(game,from,to){
 const b=buttonAt(game,from)
 return game.win===-1&&who(b)===game.turn&&Number.isInteger(to)&&to>=0&&to<9&&
        from!==to&&Math.abs(top(game.cells[to]))<Math.abs(b)
}
export function placeTea(game,from,to){
 if(!fitsTea(game,from,to))return null
 const b=buttonAt(game,from),turn=1-game.turn,step=game.step+1,box=game.box.slice(),cells=game.cells.slice()
 if(from<0){box[game.turn]=box[game.turn].slice();box[game.turn][-from-1]--}
 else cells[from]=cells[from].slice(0,-1)
 cells[to]=cells[to].concat(b)
 const surface=cells.map(c=>who(top(c)))
 let line=[],win=-1
 for(const player of [turn,1-turn]){
  const made=lines.find(seq=>seq.every(i=>surface[i]===player))
  if(made){line=made;win=player;break}
 }
 if(win===-1&&step>=54)win=2
 const next={cells,box,turn,win,line,step,last:[from,to]}
 if(win===-1&&!teaMoves(next).length)next.win=2
 return next
}
export function teaMoves(game){
 const moves=[]
 for(let from=-3;from<9;from++){
  if(who(buttonAt(game,from))!==game.turn)continue
  for(let to=0;to<9;to++)if(fitsTea(game,from,to))moves.push([from,to])
 }
 return moves
}
function outlook(g){
 const you=g.turn,s=g.cells.map(top)
 let score=0
 for(const seq of lines){
  let x=0,y=0,d=0
  for(const i of seq){
   const b=s[i]
   if(!b)continue
   const mine=who(b)===you
   d+=(mine?1:-1)*Math.abs(b)
   if(mine)x++;else y++
  }
  score+=d+(x===2&&y===0?15:0)-(y===2&&x===0?13:0)
 }
 return score+g.box[you][2]*3-g.box[1-you][2]*3
}
function negamax(g,depth,lo,hi){
 if(g.win!==-1)return g.win===2?0:(g.win===g.turn?1:-1)*(1100+depth)
 if(!depth)return outlook(g)
 let best=-Infinity
 for(const [a,b] of teaMoves(g)){
  const s=-negamax(placeTea(g,a,b),depth-1,-hi,-lo)
  if(s>best)best=s
  lo=Math.max(lo,best)
  if(lo>=hi)break
 }
 return best
}
export function teaReply(game){
 if(game.win!==-1)return null
 let best=-Infinity,pick=null
 for(const m of teaMoves(game)){
  const score=-negamax(placeTea(game,...m),2,-Infinity,-best)
  if(score>best){best=score;pick=m}
 }
 return pick
}
