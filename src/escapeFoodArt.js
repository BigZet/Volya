import {groceries} from './escapeOrderRules.js'
import {series} from './escapeRules.js'

let next=0
export function snack(i){
 const [name,,,item,ink]=groceries[i]
 const id='nf'+(++next),tone=t=>'url(#'+id+t+')'
 const grad=(k,a,b,c)=>`<linearGradient id="${id+k}" x1="0%" y1="3%" x2="96%" y2="84%"><stop stop-color="${a}"/><stop offset=".45" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></linearGradient>`
 let art=''
 if(item==='donut'||item==='ring'){
  const donut=item==='donut'
  const locations=donut?[[-1,14,-9],[1,4,6],[0,-5,2]]:[[0,12,13],[0,6,21],[0,1,4],[0,-4,15],[0,-9,1]]
  art=locations.map(([x,y,angle],k)=>{
   const dust=donut||!(k%2)
   return `<g transform="translate(${32+x} ${28+y}) rotate(${angle})">
   <ellipse rx="23" ry="12" cy="3" fill="#8b401c"/>
   <ellipse rx="23" ry="12" cy="0" fill="${tone('d')}"/>
   <ellipse rx="${donut?6:10}" ry="${donut?3.8:6}" cy="-1.2" fill="#793b1b"/>
   <ellipse rx="${donut?5:9}" ry="${donut?2:4}" cy=".2" fill="#9f5b2a"/>
   ${series(27).map(j=>`<circle cx="${(13+5*Math.sin(j*2.9))*Math.cos(j*4.2)}" cy="${(7.4+2*Math.sin(j*4.1))*Math.sin(j*4.2)-2}" r="${dust?.83:.57}" fill="${donut?'#fff4d9':'#7d3a15'}"/>`).join('')}
   </g>`
  }).join('')
 }else if(item==='bread'){
  art=`<g transform="rotate(-32 32 32)">
   <rect x="3" y="18" width="58" height="32" rx="16" fill="#934716"/>
   <rect x="3" y="15" width="58" height="32" rx="16" fill="${tone('d')}"/>
   ${[13,23,33,43].map(k=>`<path d="M${k} 18q-1 6 10 16q-1 -12 -10 -16" fill="#ffe3a1"/><path d="M${k} 18q3 7 10 16" stroke="#8b5124" fill="none" stroke-width="1.4"/>`).join('')}
  </g>`
 }else if(item==='pear'||item==='apple'){
  const pear=item==='pear'
  art=[[17,32,-17,.79],[43,28,16,.87],[33,37,7,.95]].map(([x,y,a,b])=>`<g transform="translate(${x} ${y}) rotate(${a}) scale(${b})">
   <path d="M0 -6Q2 -18 -3 -25" stroke="#523d1f" stroke-width="2" fill="none"/>
   <path d="M0 -18Q1 -24 13 -22Q11 -15 0 -18" fill="#496325"/>
   <path d="${pear?'M-6 -14Q0 -19 6 -14Q7 -4 13 1C26 26 -24 27 -14 2Q-8 -6 -6 -14':'M0 -12C23 -19 17 17 6 17Q0 14 -6 17C-20 18 -22 -21 0 -12'}" fill="${tone(pear?'g':'a')}" stroke="#623313" stroke-opacity=".55" stroke-width=".8"/>
   <ellipse cx="-7" cy="-2" rx="2.41" ry="5.5" fill="#fff9d879" transform="rotate(21 -7 -2)"/>
  </g>`).join('')
 }else if(item==='banana'){
  art=`<path d="M19 22L14 9L19 7L29 24Z" fill="#766f24"/><path d="M13 10L14 5L20 5L21 8Z" fill="#594421"/>`+
  [[-28,0],[0,0],[25,3]].map(([a,x])=>`<g transform="translate(${x} 0) rotate(${a} 25 19)">
   <path d="M19 16C9 38 25 62 51 53Q56 51 54 47Q29 43 24 16Z" fill="${tone('b')}" stroke="#bd7921" stroke-width="1.2"/>
   <path d="M53 49L56 50" stroke="#594421" stroke-width="3"/>
   <path d="M22 23Q22 47 48 51" stroke="#fff69a" stroke-width="2" fill="none"/>
  </g>`).join('')
 }else if(item==='sprat'||item==='peas'||item==='fish'){
  const green=item==='peas'
  const pattern=green?[[-11,32],[0,28],[10,32],[-6,37],[4,37]].map(([x,y])=>`<circle cx="${32+x}" cy="${y}" r="5" stroke="#2c5822" stroke-width="1.4" fill="${tone('g')}"/>`).join(''):
   '<path d="M16 31L23 26V30Q34 22 45 31Q34 40 23 33V37Z" fill="#d9e6d6" stroke="#173c3b" stroke-width=".6"/><circle cx="40" cy="30" r="1.1" fill="#16322b"/>'
  const note=green?'ГОРОШЕК':item==='sprat'?'ШПРОТЫ':'КОРЮШКА'
  art=`<g transform="rotate(${green?4:-11} 32 31)">
   <path d="M9 15V48C10 56 54 56 55 48V15Z" fill="${ink}"/>
   <path d="M9 15V48C10 56 54 56 55 48V15Z" fill="${tone('h')}" opacity=".5"/>
   <path d="M9 46C12 54 52 54 55 46V50C50 58 12 58 9 50Z" fill="${tone('m')}"/>
   <ellipse cx="32" cy="15" rx="23" ry="7.4" fill="${tone('m')}" stroke="#616760" stroke-width="1.3"/>
   <ellipse cx="32" cy="15" rx="19" ry="5.5" stroke="#6a6a57" stroke-width="1" fill="none"/>
   <ellipse cx="24" cy="15" rx="6" ry="2.7" fill="none" stroke="#8b8a76" stroke-width="1.1"/>
   ${pattern}<text x="32" y="46" font-size="6.2" font-weight="950" text-anchor="middle" fill="#fff2bd">${note}</text>
   <path d="M13 20V49" stroke="#fff" opacity=".23" stroke-width="3"/>
  </g>`
 }else if(item==='tissue'){
  art=`<path d="M6 28L21 15H60L45 28Z" fill="#bf8cc1"/><path d="M45 28L60 15V41L45 53Z" fill="#64426f"/><path d="M6 28H45V53H6Z" fill="${ink}"/>
   <ellipse cx="33" cy="21" rx="10" ry="2" fill="#6d4074"/>
   <path d="M26 22Q28 18 23 9Q32 10 35 4Q46 12 37 21Z" fill="#fff9eb" stroke="#d8d2ca"/>
   <path d="M8 36Q17 25 26 38Q33 52 43 40" stroke="#f0cfe9" stroke-width="2" fill="none"/>
   <text x="26" y="47" fill="#fff8f1" font-size="6.8" text-anchor="middle" font-weight="900">НЕЖНО</text>`
 }else if(item==='twine'){
  art=`<circle cx="32" cy="31" r="23" fill="${tone('d')}"/>
   ${series(19).map(i=>`<ellipse cx="32" cy="31" rx="23" ry="${6+i%5*4}" stroke="${i%2?'#70442b':'#f3c884'}" fill="none" stroke-width="1.19" transform="rotate(${i*37} 32 31)"/>`).join('')}
   <path d="M16 20C5 41 52 65 60 49Q59 41 55 44" fill="none" stroke="#8c5f44" stroke-width="2"/>`
 }else{
  art=`<g transform="rotate(-16 32 32)">
   <rect x="5" y="15" width="54" height="40" rx="10" fill="#5e9993"/>
   <rect x="5" y="11" width="54" height="39" rx="10" fill="#c7e7d4"/>
   <rect x="10" y="16" width="44" height="28" rx="7" fill="none" stroke="#9ac7bc" stroke-width="1.6"/>
   <text x="32" y="32" fill="#489188" font-size="8" text-anchor="middle" font-weight="950">МЫЛО</text>
   <path d="M19 35Q32 41 44 35" stroke="#fbfff7" stroke-width="1.5" fill="none"/>
  </g>`
 }
 return `<svg class="esSnack" viewBox="0 0 64 64" role="img" aria-label="${name}">
 <defs>
  ${grad('d','#ffe099','#dc8c3d','#a04a1e')}
  ${grad('a','#ffca5b','#e54c27','#941f18')}
  ${grad('g','#ecee8f','#9eb943','#617320')}
  ${grad('b','#fcee73','#ffdb46','#d49424')}
  ${grad('m','#727673','#faf5db','#8e9287')}
  ${grad('h','#e0fbfa','#375855','#132121')}
 </defs>
 <ellipse cx="32" cy="54" rx="21" ry="4" fill="#2e150e" opacity=".22"/>
 ${art}</svg>`
}
