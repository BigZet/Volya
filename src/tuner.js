import {I,K,sub,btn,safe,title,square} from './ui'
import {sealColors} from './templeRules'
import {carrier,dialOwn,dialLabels,dialDiff,dialMax,bands,signal} from './rescueRules'
import {refresh} from './dialogs'
import {sfx} from './sound'

const readout=(k,x)=>k%3===0?(x+1)+' Гц':k%3===1?(x+1)+' В':(x*30)+'°'
const callSign=k=>['I','II','III'][k]
const tone=i=>sealColors[i]||'#d6ede8'
const label=(g,d,k)=>safe(g.players.get(d.crew[k])?.name||'Гость')
function trace(values,solo){
 let coords=[]
 const scale=solo===-1?17.9/Math.sqrt(values.length/3):22
 for(let j=0;j<=384;j++){
   const k=j/384,v=signal(values,k,solo)
   coords.push((k*840).toFixed(2)+','+Math.max(4,Math.min(236,120-scale*v)).toFixed(1))
 }
 return coords.join(' ')
}
const monitor='<svg class="wave17" viewBox="0 0 840 240" preserveAspectRatio="none">'+
 '<path d="M0 120H840 M420 0V240" stroke="#e7fff9" stroke-dasharray="2 5" stroke-width="1.5" opacity=".53"></path>'+
 '<g fill="none" stroke-linejoin="round"><polyline class="tuningTrace" stroke="#55f6d2" stroke-width="4"/><polyline class="inputTrace" stroke="#ffd26d" stroke-width="3" stroke-dasharray="7 3"/></g></svg>'
function choose(g,d,i){
  if(i<0)return 'Вместе'
  const owner=dialOwn(i*3,d.crew.length,d.stage+1)
  return 'Канал '+callSign(i)
}
function value(v){return String(v+1).padStart(2,'0')}
function knob(g,d,i,person){
  const match=person===g.id,k=i%3,own=dialOwn(i,d.crew.length,d.stage+1),val=d.knobs[i],who=match?'Вы':label(g,d,own)
  return '<div data-knob="'+i+'" class="radioKnob '+(match?'local':'remote')+'" style="--owner:'+tone(own)+'">'+
    '<span class="tuneKey">'+dialLabels[k]+'</span><div class="rotor">'+
    (match?square('tuneL'+i,'chevron-left','Уменьшить'):'')+
    '<div class="knobFace"><div></div></div>'+
    (match?square('tuneR'+i,'chevron-right','Увеличить'):'')+
    '</div><strong>'+readout(i,val)+'</strong>'+
    (d.crew.length>1?'<small>'+who+'</small>':'')+'</div>'
}
function rack(g,d){
 let body=''
 for(let j=0;j<=d.stage;j++){
  const first=j*3
  body+='<section data-receiver="'+j+'"><button class="rackTitle" data-do="tuneBand'+j+'"><span>'+callSign(j)+'</span>'+I('circle-check',19)+'</button>'
  for(let k=0;k<3;k++){
    let i=first+k
    body+=knob(g,d,i,d.crew[dialOwn(i,d.crew.length,d.stage+1)])
  }
  body+='</section>'
 }
 return '<div data-count="'+(d.stage+1)+'" class="stationRack">'+body+'</div>'
}
const donePage=o=>[title('radio-tower','На высоте тридцати трёх метров','Маяк-17 · в эфире Бруно')+
 '<p>«Алло? Кеша, перестань жевать антенну. Хоть кто-нибудь, приём! Мы с Плюшей прямо над вами, в снегу. Её мама спустилась за кормом, а пока вернулась — всё замело. Плюша боится лететь вниз».</p>'+
 '<p>«Облетите скалу снаружи. Гнездо у красного флажка на самой вершине. Я буду махать крыльями».</p>'+
 '<p class="caption">'+(o.sling?'В сумке тепло. Пора подняться к гнезду.':'Нужна тёплая сумка с дежурного поста на каменной арке у моря.')+'</p>'+
 '<div class="row">'+btn('journal','book-open','В дневник')+btn('close','wind',o.sling?'На перевал':'К морю','gold')+'</div>','medium']
export function tuner(g){
  let solo=-1,tip=null,nextClear=0
  const state=()=>g.s.reserve.receiver
  const active=()=>g.dialog==='tuner'
  function html(){
    const d=state()
    if(g.s.reserve.transmit)return donePage(g.s.reserve)
    if(solo>d.stage)solo=-1
    const n=d.stage+1,tabs=[]
    for(let k=-1;k<n;k++)tabs.push('<button data-tap="'+k+'" data-do="tuneBand'+(k<0?'All':k)+'" class="'+(k===solo?'on':'')+'">'+choose(g,d,k)+'</button>')
    if(!d.stage)tabs.splice(1,1)
    const text='<p class="tuneBlurb">Подведите <b>пунктир</b> к <i>бирюзовой линии</i>. Частота задаёт число волн, усиление — высоту, фаза сдвигает волну вбок.'+(d.stage?' Выберите один канал, чтобы разглядеть его отдельно.':'')+'</p>'
    queueMicrotask(()=>{if(active())patch()})
    return ['<header class="tuneHead">'+title('radio-tower','Есть кто в эфире?','Станция «Маяк-17» · '+bands[d.stage]+'  '+n+'/3')+
      '<span class="tuneSignal">'+I('activity',23)+' <strong>—</strong></span></header>'+
      '<div class="instrument17"><div class="rail17">'+tabs.join('')+'<b>АРС  17 &nbsp; / &nbsp; ПРИЁМ</b></div>'+
      '<div class="glass17">'+monitor+'<span>В</span><small>1 с</small></div>'+
      rack(g,d)+'</div><div class="tuneGuide">'+text+'<p class="tipRadio" hidden></p>'+
      btn('tuneHelp','lightbulb','Подсказка')+'</div>','tunePanel']
  }
  function patch(){
    const rack=document.querySelector('.instrument17')
    if(!rack||!active()||g.s.reserve.transmit)return
    const d=state(),q=carrier(g.s.reserve.seed,d.stage)
    const info=dialDiff(q,d.knobs,solo)
    const shot=document.querySelector('.tuneSignal')
    shot.classList.toggle('allSet',info.done);shot.querySelector('strong').textContent=info.done?'Связь установлена':info.score+'%'
    rack.querySelector('.tuningTrace').setAttribute('points',trace(q.lock,solo))
    rack.querySelector('.inputTrace').setAttribute('points',trace(d.knobs,solo))
    rack.querySelectorAll('[data-tap]').forEach(b=>b.classList.toggle('on',+b.dataset.tap===solo))
    rack.querySelectorAll('[data-receiver]').forEach((a,j)=>{
      a.classList.toggle('ok',info.ids[j]);a.classList.toggle('chosen',solo===j)
    })
    rack.querySelectorAll('.radioKnob').forEach((a,i)=>{
      a.querySelector('strong').textContent=readout(i,d.knobs[i])
      a.style.setProperty('--tilt',(-150+300*d.knobs[i]/(dialMax[i%3]-1))+'deg')
      a.classList.toggle('flagged',!!(tip&&tip.index===i))
    })
    const hint=document.querySelector('.tipRadio')
    hint.hidden=!tip&&!d.lock
    document.querySelector('.tuneBlurb').hidden=!hint.hidden
    if(d.lock)hint.textContent=['«Пост семнадцать! Слышу вас… ещё чуть-чуть»','«…Мы наверху! Здесь очень холодно…»','«Точно! Нашли нас!»'][d.stage]
    else if(tip){
       const i=tip.index,j=Math.floor(i/3),row=dialOwn(i,d.crew.length,q.channels)
       const who=d.crew[row]===g.id?'Поверните ручку':label(g,d,row)+', поверни ручку'
       hint.innerHTML='Канал '+callSign(j)+' · '+who+' «'+dialLabels[i%3]+'» на одно деление '+(tip.dir<0?'влево.':'вправо.')
    }
  }
  function panel(id){
    if(id==='tuner')return html()
    if(id==='voice17')return donePage(g.s.reserve)
  }
  function click(id){
    if(!active())return
    const d=state()
    if(id.startsWith('tuneBand')){
      let v=id.slice(8)
      solo=v==='All'||+v===solo?-1:+v
      tip=null;patch();return true
    }
    const m=id.match(/^tune([LR])(\d+)$/)
    if(m){g.send({t:'tune17',a:'turn',stage:d.stage,step:m[1]==='L'?-1:1,i:+m[2]});return true}
    if(id==='tuneHelp'){
       const q=carrier(g.s.reserve.seed,d.stage)
       if(solo>=0&&dialDiff(q,d.knobs,solo).ids[solo])solo=-1
       g.send({t:'tune17',a:'hint',stage:d.stage,band:solo})
       patch();return true
    }
  }
  function receive(m){
    if(!active()||m.t!=='dialTip')return
    tip=m;solo=Math.floor(tip.index/3);nextClear=g.t+8;patch();return true
  }
  function sync(prev){
    if(!active())return
    if(g.s.reserve.transmit){tip=null;solo=-1;g.show('voice17');sfx('power');return}
    const d=state(),old=prev.reserve.receiver
    if(!d.crew.includes(g.id)){g.dismiss();return}
    if(old.stage!==d.stage||d.crew.join()!==old.crew.join()){
       tip=null;solo=-1;refresh(g);return
    }
    if(old.revision!==d.revision){
       if(tip&&old.knobs[tip.index]!==d.knobs[tip.index])tip=null
       sfx(d.lock?'catch':'peck',0,d.lock?.73:.31)
       patch()
    }
  }
  return {panel,click,receive,state:sync,
    frame(){if(tip&&g.t>nextClear){tip=null;patch()}},
    dismiss(id){if(id==='tuner'){g.send({t:'tune17',a:'bye'});solo=-1;tip=null}}}
}
