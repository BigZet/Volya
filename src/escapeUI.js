import {I,K,safe,$,toast} from './ui'
import {stationName,posts} from './escapeRules.js'
export {I,K,safe,$,toast}
export const icon=(id,n=17)=>id?I(id,n):''
export const label=(iconName,name)=>`<span class="esLabel">${icon(iconName)}${name}</span>`
export const meter=(id,val)=>`<i class="esProgress"><b id="${id}" style="width:${val}%"></b></i>`
export const action=(key,txt,ico='',css='',locked=false)=>`<button type="button" data-do="escape.${key}" class="esBtn ${css}"${locked?' disabled':''}>${icon(ico,18)}<span>${txt}</span></button>`
export const small=(key,ico,txt,css='',locked=false)=>`<button class="esSmall ${css}" type="button" title="${txt}" aria-label="${txt}" data-do="escape.${key}"${locked?' disabled':''}>${I(ico,18)}</button>`
export const subhead=(txt)=>`<div class="esSub">${txt}</div>`
export const row=(...html)=>`<div class="esRow">${html.join('')}</div>`
export const plate=(body,extra='')=>`<section class="esPlate ${extra}">${body}</section>`
export const pair=(left,right,extra='')=>`<div class="esPair ${extra}"><div class="esBoard">${left}</div><div class="esAside">${right}</div></div>`
export const tag=(text,iconName,css='')=>`<span class="esTag ${css}">${icon(iconName,14)}${text}</span>`
export const text=(s)=>`<p class="esBody">${s}</p>`
export const step=(name,description,iconName,active=false)=>`<div class="esStep ${active?'on':''}"><i>${I(iconName,21)}</i><div><b>${name}</b><small>${description}</small></div></div>`
export const status=(text,iconName='info',css='')=>`<div class="esStatus ${css}">${I(iconName,17)}<span>${text}</span></div>`
export const tab=(id,name,ico,on=false)=>`<button data-do="escape.${id}" class="esTab ${on?'on':''}" type="button">${icon(ico,17)}${name}</button>`
export const tabs=(...inner)=>`<div class="esTabs">${inner.join('')}</div>`
export const data=(selector,s,html=false)=>{
 const el=$(selector)
 if(!el)return
 const attr=html?'innerHTML':'textContent'
 if(el[attr]!==String(s))el[attr]=s
}
export function messages(ctx){
 const c=ctx.notes.slice(-32)
 return c.length?c.map(({name,msg})=>`<div><b>${safe(name)}</b> ${safe(msg)}</div>`).join(''):'<div>Здесь видно сообщения стаи. Отправьте другу замеры или обсудите следующий ход.</div>'
}
export function chat(ctx){
 if(ctx.n<2)return ''
 return `<section class="esChat"><div id="esMessages">${messages(ctx)}</div>
 <div class="esText">${I('messages-square',18)}<input id="esType" autocomplete="off" maxlength="120" placeholder="Написать стае" aria-label="Чат стаи">${small('type','send-horizontal','Отправить в чат')}</div></section>`
}
export function postNames(ctx,id){
 return [...ctx.g.players.values()].filter(p=>ctx.x.stations?.[p.id]===id).map(p=>p.id===ctx.g.id?'Вы':safe(p.name)).join(', ')
}
export function postList(ctx,stations=posts){
 return stations.map(id=>{
  const people=postNames(ctx,id)
  return `<span class="esPost ${people?'on':''}"><i></i>${stationName[id]}${people?' · '+people:''}</span>`
 }).join('')
}
export const helpLevel=(ctx,key)=>ctx.local.tips[key]||0
export function assistance(ctx,key,hints){
 if(!hints?.length)return ''
 const level=helpLevel(ctx,key),hint=level?hints[Math.min(level,hints.length)-1]:''
 const open=level>0&&ctx.local.tips.open===key
 return `<div class="esHelp ${open?'isOpen':''}">
  <button type="button" data-do="escape.hints.${key}">${I('lightbulb',15)}${open?'Спрятать подсказку':level?'Показать подсказку':'Нужна подсказка?'}
   ${I(open?'chevron-up':'chevron-down',15)}</button>
  ${open?`<div class="esHelpBox"><p>${hint}</p>
   <div><span>${level} / ${hints.length}</span>${small('backhint.'+key,'chevron-left','Предыдущая подсказка','',level<=1)}
    ${action('morehint.'+key,level===hints.length-1?'Показать ответ':'Ещё подсказка','chevron-right','tight',level>=hints.length)}</div></div>`:''}</div>`
}
export function shell(ctx,{ico,title,kicker,top='',body,stations=posts,hints,key='intro',theme='',footer=''}){
 const together=ctx.n>1&&stations?.length
 return `<div class="esDialog ${theme}">
 <div class="esTitle"><div><div class="esBrow">${I(ico,19)}${kicker}</div><h2>${title}</h2></div>${top}</div>
 ${body}
 <footer class="esFooter"><div class="esPostList">${together?postList(ctx,stations):footer||tag('Личная запись','book-open')}</div>${assistance(ctx,key,hints)}</footer>
 ${chat(ctx)}
 </div>`
}
export const stationHint=(ctx,id,label,tip)=>{
 const name=postNames(ctx,id)
 return status((name?name+' · ':'')+(name?label:tip),name?'radio':'map-pin',name?'ready':'')
}
export const track=(name,ids,ico='map-pin')=>action('track.'+ids.join(','),name,ico,'primary')
