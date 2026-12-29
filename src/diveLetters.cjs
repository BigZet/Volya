const {randomInt}=require('node:crypto')
const {matches,agrees,fieldCount,sheetCount}=require('./diveRules.js')

// Each witness guesses three things. The brass number on the right is
// the number of CORRECT columns, never a count of misplaced symbols.
// These bases are complete, irredundant by envelope and have one answer.
// Relabel the fish, caches, bells and columns independently each time.
const bases=[[
 '012 120 130 011 010 210','302 011 002 102 013 022','310 103 302 330 300 203',
 '120 020 013 320 033 022','011 022 120 020 220 031','320 101 102 100 220 130',
 '302 003 301 033 023 103','203 011 033 012 103 003','230 102 103 330 100 120',
 '003 201 013 202 023 303','203 220 130 202 200 330','103 033 021 203 003 022'
],[
 '033 302 443 031 032 124 130 034','210 034 141 031 012 032 320 111',
 '203 414 201 441 024 033 120 420','043 304 122 202 422 041 042 013',
 '014 230 032 323 421 210 101 103','034 340 214 230 101 310 210 442',
 '302 301 033 242 304 102 203 124','402 104 330 421 413 202 430 130',
 '213 340 044 341 440 220 240 230','042 313 420 410 014 110 330 412',
 '310 440 224 340 240 303 031 424','202 302 130 140 324 022 240 223'
]]
function perm(n){
 const out=Array.from({length:n},(_,i)=>i)
 for(let i=n-1;i>0;i--){
  const j=randomInt(i+1),t=out[i]
  out[i]=out[j];out[j]=t
 }
 return out
}
function testimony(hard,index){
 const bank=bases[+hard],n=fieldCount(hard)
 const basis=bank[index??randomInt(bank.length)].split(' ')
 const col=perm(3),maps=col.map(()=>perm(n)),target=maps.map(v=>v[0])
 const pages=perm(sheetCount(hard)).flatMap(i=>perm(2).map(j=>basis[2*i+j]))
 const rows=pages.map((s,i)=>{
  const guess=col.map((k,j)=>maps[j][+s[k]])
  return {i,guess,n:matches(guess,target)}
 })
 return {rows,target}
}
function rowsByPilot(rows,crew){
 const list=crew.filter(u=>!u.offline)
 const split=rows.length<list.length*2
 const hands=new Map(list.map(u=>[u.id,[]]))
 if(list.length)for(const row of rows){
  const k=split?row.i:Math.floor(row.i/2)
  hands.get(list[k%list.length].id).push(row)
 }
 return hands
}
function validate(sheet,selected){
 return selected.length===3&&selected.every(v=>Number.isSafeInteger(v)&&v>=0)&&sheet.every(row=>agrees(selected,row))
}
module.exports={bases,testimony,rowsByPilot,validate}
