import {terrain} from './partyTopo.js'
import {distanceText} from './partyRules.js'
import {tracks} from './partyTracks.js'
import {I} from './ui'

const fix=v=>+v.toFixed(2)
// A plan view keeps north facing up. Ground, water and roof polygons come
// from the same terrain samples used to check the racing line.
function diagram(track){
 const {spine,zone}=track
 const [ox,oz,step,w,h,water,low,high]=terrain[zone]
 const xs=spine.map(p=>p[0]),zs=spine.map(p=>p[2])
 const x0=Math.min(...xs),x1=Math.max(...xs),z0=Math.min(...zs),z1=Math.max(...zs)
 const scale=Math.min(286/(x1-x0),149/(z1-z0))
 const left=168-(x0+x1)*scale/2,top=96-(z0+z1)*scale/2
 const path=spine.map(([x,y,z])=>[fix(left+x*scale),fix(top+z*scale)])
 const [sx,sy]=path[0],[ex,ey]=path[path.length-1]
 const d='M'+path.map(p=>p.join(',')).join(' ')
 const grid=Array.from({length:7},(_,i)=>'M'+(24+i*48)+' 0v192M0 '+(24+i*48)+'h336').join('')
 return '<svg class="pPlan" viewBox="0 0 336 192" preserveAspectRatio="xMidYMid meet" aria-hidden="true">'+
 '<g transform="translate('+fix(left+scale*ox)+' '+fix(top+scale*oz)+') scale('+scale*step+')">'+
 '<rect width="'+w+'" height="'+h+'" fill="#294a40"/><path fill="#123440" d="'+water+'"/><path fill="#426252" d="'+low+'"/><path fill="#527064" d="'+high+'"/></g>'+
 '<path d="'+grid+'" fill="none" stroke="white" opacity=".08"/>'+
 '<path d="'+d+'" fill="none" stroke="#102b2b" stroke-width="5" stroke-linejoin="round"/>'+
 '<path d="'+d+'" fill="none" stroke="currentColor" opacity=".86" stroke-width="2.25" stroke-linejoin="round"/>'+
 '<path d="'+d+'" pathLength="100" class="pAirTrace" stroke="white" fill="none" stroke-linecap="round" stroke-width="3.25" stroke-dasharray="6 94"/>'+
 '<circle cx="'+sx+'" cy="'+sy+'" r="5" fill="#97fccc" stroke="#163a2d" stroke-width="2"/>'+
 '<path d="M'+ex+' '+ey+' v-14" stroke="white" stroke-width="2"/><path d="M'+ex+' '+(ey-14)+' h11l-3.5 4 3.5 4h-11z" fill="#ff996d" stroke="#241709" stroke-width=".8"/>'+
 '</svg>'
}
function profile(track){
 let highs=track.spine.map(p=>p[1]),peak=Math.max(...highs),floor=Math.min(...highs)
 let pts=track.spine.map((p,i)=>[fix((i?track.gates[i-1].meters:0)*220/track.meters),fix((peak-p[1])*29/(peak-floor||1)+3)])
 let line='M'+pts.map(p=>p.join(',')).join(' ')
 return '<div class="pSurveyGraph"><svg viewBox="0 0 220 35" preserveAspectRatio="none" aria-hidden="true">'+
 '<path fill="currentColor" opacity=".14" d="'+line+'V35H0Z"/><path d="'+line+'" fill="none" stroke="currentColor" stroke-width="1.7"/></svg>'+
 '<span>'+I('move-up',13)+distanceText(peak)+'</span><span>'+I('move-up',13)+distanceText(floor)+'</span></div>'
}
export function survey(track,number,open){
 if(!track)return ''
 let size=tracks[track.zone].length,txt='Трасса '+(number+1)+' / '+size
 if(!open)return '<button class="pSurveyTab" title="Посмотреть схему трассы" aria-expanded="false" data-do="party-plan">'+I('map',16)+txt+'</button>'
 return '<button class="pSurveyPlan" title="Закрыть схему" aria-expanded="true" data-do="party-plan">'+
 diagram(track)+'<div><b>'+txt+I('x',17)+'</b><span>'+track.hint+'</span>'+profile(track)+'</div></button>'
}
