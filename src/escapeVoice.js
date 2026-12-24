import {I,K,safe,$,action,small,plate,row,pair,tag,text,subhead,status,track,shell,data,postNames} from './escapeUI'
import {operator,speech,speechOwners,speechGoal,hitWord} from './escapeOrderRules.js'
import {orderPosts} from './escapeStamp'
import {sfx} from './sound'

function wave(segment,i,start,end){
 const points=[]
 const mid=.5*(start+end)
 for(let j=0;j<=27;j++){
  const x=start+(end-start)*j/27
  const h=(.4+.6*Math.sin(Math.PI*j/27))*(5+7*Math.cos(j*13+i*3)**2+4*Math.sin(j*4+i)**2)
  points.push('M'+x.toFixed(1)+',-'+h.toFixed(1)+'v'+(2*h).toFixed(1))
 }
 return `<g class="esSpeechStripe">
  <rect x="${start}" y="-26" width="${end-start}" height="52" rx="9" fill="currentColor" opacity=".14"/>
  <path d="${points.join(' ')}" fill="none" stroke="currentColor" stroke-width="1.54" stroke-linecap="round"/>
  <text x="${mid}" y="-32" font-size="12" text-anchor="middle" font-weight="870" fill="currentColor">${segment.word}</text>
 </g>`
}
function wordTrack(ctx,who,scenario,order){
 const {x,n,g}=ctx,o=x.shop,c=ctx.local
 const mine=who===order,words=who===0?scenario.speech:scenario.noise
 const target=who===0?'Голос жако':'Шумы у двери'
 const report=o.report?.[who]
 const score=report!=null?report+'%':'—'
 const html=words.map((w,i)=>wave(w,i,20+w.start*480/scenario.total,20+w.end*480/scenario.total)).join('')
 return `<div class="esMicTrack ${who?'noise':''} ${mine?'mine':''}" id="esMic${who}">
  <div class="esMicHeader">${I(who?'mic-off':'mic',16)}<b>${target}</b>
   <span>${mine?'Вы':safe(g.players.get(speechOwners(x,n)[who])?.name||'Друг')}</span><em id="esLinePct${who}">${score}</em>
  </div>
  <svg viewBox="0 0 520 91" class="esVoiceTrack">
   <g transform="translate(0 52)">
    <line x1="20" y1="0" x2="500" y2="0" stroke="currentColor" opacity=".3"/>
    ${html}
    <path id="esMicTrace${who}" class="esMicTrail" d="" stroke-width="6" stroke-linecap="round" stroke="currentColor"/>
    <line id="esMicCursor${who}" x1="0" y1="-48" x2="0" y2="33" stroke="#fff1ca" stroke-width="2.7" stroke-linecap="round"/>
   </g>
  </svg>
 </div>`
}
export function talkPanel(ctx){
 const {x,g,id,n}=ctx,o=x.shop
 const scenario=speech(x.seed,o.call,o.slow)
 const owners=speechOwners(x,n),me=owners.indexOf(g.id),solo=n===1,ready=operator(x,n)
 const pending=!!(o.voiceReady>>me&1),busy=!!o.speaking
 const mine=me===0?'Говорить':'Перекрыть шум'
 const lines=`<div class="esIntercom">
  <div class="esDraftTitle"><span>ДОМОФОН · ${ctx.s.address.join('')}</span><span>ЛИНИЯ ${o.call+1}/2</span></div>
  <div id="esIntercomSignal">${busy?'Установлена связь':o.report?'«Плохо слышно. Ещё раз?»':'«Здравствуйте! Вы человек?»'}</div>
  ${wordTrack(ctx,0,scenario,me)}
  ${solo?'':wordTrack(ctx,1,scenario,me)}
  <div class="esDraftLegend"><span>Порог связи · ${speechGoal(x)}%</span><span>${o.slow?'Медленный режим':'Обычный темп'}</span></div>
 </div>`
 const guide=me===0?text('Зажимайте <b>пробел</b>, когда белая черта проходит по зелёным словам. Между словами отпускайте.'):
 me===1?text('Кот перебивает жако. Держите <b>пробел</b> только на оранжевых отрезках, чтобы заглушить мяуканье.'):
 status('На этом конце линии уже есть собеседник. Попросите друга передать пост.','users-round')
 const check=busy?`<div class="esHold ${me===1?'noise':''}" id="esTalkPad" role="button" aria-label="${mine}">${I(me===0?'mic':'mic-off',19)} ${mine} ${K('Пробел')}</div>`:
 action('call',pending&&!solo?'Ждём напарника':solo?'Начать разговор':'Готов к разговору','phone-call','primary',!ready||me<0||pending&&!solo)+
 action('slow',o.slow?'Вернуть обычный темп':'Замедлить речь','gauge','tight')
 const missing=!ready?status(me===0?'Нужна птица у открытки рядом с домофоном.':'Жако должен быть у телефона.','users-round'):''
 return shell(ctx,{
  kicker:id==='phone'?'Телефон · режим подражания':'Домофон · защита от котов',ico:'mic',title:'Вполне человеческий голос',
  top:tag((o.call+1)+'/2','phone-call','gold'),body:pair(lines,guide+
   text('Лишние звуки снижают точность. Для связи '+(solo?'нужно':'каждому нужно')+' набрать <b>'+speechGoal(x)+'%</b>. Микрофон не нужен.')+
   missing+(me<0?'':check)),stations:orderPosts,key:'human',footer:'Вместо микрофона работает пробел',
  hints:[
   'Смотрите на свою строку. Зажимайте пробел ровно на ширину подсвеченного слова.',
   'Оставляйте паузы. Если держать пробел всю фразу подряд, автоответчик распознает птичью трель.',
   'Перед началом разговора нажмите «Замедлить речь». Слова станут длиннее, а порог составит 55%.'
  ]
 })
}
function attach(ctx,btn){
 const c=ctx.local
 btn.dataset.ready='1'
 btn.addEventListener('pointerdown',e=>{
  e.preventDefault();btn.setPointerCapture(e.pointerId);c.voiceHeld=true
 })
 const stop=()=>{c.voiceHeld=false}
 for(const key of ['pointerup','pointercancel','lostpointercapture'])btn.addEventListener(key,stop)
}
export function talkFrame(ctx){
 const {x,g,local:c,held,n}=ctx,o=x.shop
 if(!o.speaking)return
 const owners=speechOwners(x,n),me=owners.indexOf(g.id)
 const plan=speech(x.seed,o.call,o.slow)
 const age=g.now()-o.speaking
 const px=20+480*Math.max(0,Math.min(1,age/plan.total))
 const pad=$('#esTalkPad')
 if(pad&&!pad.dataset.ready)attach(ctx,pad)
 const down=Number(c.voiceHeld||held.has('Space'))
 if(me>=0){
  if(down!==c.spokenDown||g.t-(c.spokenAt||0)>.19){
   c.spokenAt=g.t;c.spokenDown=down
   ctx.send('speak',down)
  }
  pad?.classList.toggle('down',!!down)
 }
 const frame=c.liveTalk
 const line=me===1?plan.noise:plan.speech
 const word=line.find(q=>age>=q.start&&age<=q.end)
 data('#esIntercomSignal',age<0?'На линии через '+Math.ceil(-age*.001):word?word.word:'Пауза')
 const state=$('#esIntercomSignal')
 if(state){state.classList.toggle('active',!!word);state.classList.toggle('orange',me===1)}
 if(c.traceId!==o.speaking){c.traceId=o.speaking;c.lines=[[],[]];c.wasDown=[false,false]}
 for(let i=0;i<owners.length;i++){
  const cursor=$('#esMicCursor'+i),trace=$('#esMicTrace'+i)
  if(!cursor)continue
  const active=i===me?down:frame?.[i]?.down
  cursor.setAttribute('x1',px);cursor.setAttribute('x2',px)
  if(frame?.[i])data('#esLinePct'+i,frame[i].score+'%')
  const seq=c.lines[i]
  if(age>=0&&active){
   if(seq.length&&c.wasDown[i])seq.at(-1)[1]=px
   else seq.push([px,px+.48])
  }
  c.wasDown[i]=!!active
  if(trace)trace.setAttribute('d',seq.map(([a,b])=>'M'+a.toFixed(1)+' 31H'+b.toFixed(1)).join(''))
 }
}
export function talkKey(ctx,key,down){
 if(key!=='Space')return
 if(down&&!ctx.x.shop.speaking)ctx.send('call')
 return true
}
