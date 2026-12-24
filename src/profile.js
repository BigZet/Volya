import {birds,clamp} from './shared'
import {items,skills,points,levelOf,maxLevel,rankName,threshold,capacity} from './progression'
import {$,I,face,mmss,btn,sub,safe,toast} from './ui'
import {sfx} from './sound'
export function profilePage(g){
 const s=g.stats,level=levelOf(s.xp),rank=rankName(level),free=points(s)
 const total=threshold(level+1)-threshold(level)
 const part=s.xp-threshold(level)
 const pct=level===maxLevel?100:100*part/total
 const option=([id,name,text,icon])=>{
  let n=s.skills[id]||0
  const earned=n===3
  return '<div class="skillRow"><i>'+I(icon,23)+'</i><div><div class="skillTop"><strong>'+name+'</strong><span>'+[0,1,2].map(i=>'<em class="'+(i<n?'lit':'')+'"></em>').join('')+'</span></div><p>'+text+'</p></div><button title="Улучшить '+name+'" data-do="improve-'+id+'" '+(earned||!free?'disabled':'')+'>'+I(earned?'check':'plus',19)+'</button></div>'
 }
 const life=(name,x)=>'<span>'+name+'<strong>'+x+'</strong></span>'
 const pack=Object.entries(items).filter(([key])=>s.bag[key]>0).map(([id,[name,icon]])=>'<span>'+I(icon,18)+name+' × '+s.bag[id]+'</span>').join('')
 const food=s.bag.nuts||0
 return '<div class="playerCard">'+face(g.b,'',g.skin)+'<div>'+sub('feather',rank+' • Уровень '+level)+'<h2>'+safe(g.players.get(g.id)?.name||birds[g.b].name)+'</h2><div class="progressLine"><div><i style="width:'+pct+'%"></i></div><span>'+(level===maxLevel?'Высший уровень':part+' / '+total)+' опыта</span></div></div></div>'+
 '<div class="totals">'+life('Сытость',Math.ceil(s.food)+'%')+life('Ракушки',s.shells)+life('Пролетели',s.flown>999?(s.flown/1000).toFixed(1).replace('.',',')+' км':s.flown+' м')+life('Посадок',s.perches)+life('В игре',Math.floor(s.played/60)+' мин')+'</div>'+
 '<div class="cardTitle">Навыки<span>'+I('sparkles',16)+' '+(free?'Очков для улучшения · '+free:'Новый уровень даёт очко')+'</span></div>'+
 '<div class="profileSkills">'+skills.map(option).join('')+'</div>'+
 '<div class="cardTitle">Запасы<span>'+food+' / '+capacity(s)+' порций</span></div>'+
 '<div class="bagList">'+pack+'</div>'+
 '<div class="row"><button data-do="snack" class="btn gold solo" '+(!food?'disabled':'')+'>'+I('wheat',18)+' Перекусить</button>'+btn('saveNow','save','Сохранить','solo')+btn('fishBook','fish','Улов','solo')+'</div>'+
 (s.log.length?'<details class="prevRewards"><summary>Недавние награды</summary>'+s.log.map(([title,xp,n])=>'<div><span>'+safe(title)+'</span><span>+'+xp+' опыта'+(n?' · '+n+' '+I('shell',13):'')+'</span></div>').join('')+'</details>':'')
}

export function statsMessage(g,m){
 const before=g.stats?.food??100
 g.stats=m.data
 if(g.stats.food<21&&before>=21)toast('Голод ослабляет взмах. Перекусите на I или поищите еду.','wheat',5200)
 if(m.gain){
   const {xp,title,shells,level}=m.gain
   if(level){
    toast('Новый уровень '+level+'  ·  Откройте навыки на I','sparkles',5500)
    sfx('catch')
   }
   if(xp||shells){
    let el=$('.gainInfo')
    if(el){
     el.innerHTML='<span>'+safe(title||'Награда')+'</span><strong>'+(xp?'+'+xp+' опыта':'')+(shells?' '+I('shell',14)+(shells>0?' +':' ')+shells:'')+'</strong>'
     el.getAnimations().forEach(a=>a.cancel())
     el.animate([{opacity:0,transform:'translateY(8px)'},{opacity:1,transform:'none',offset:.13},{opacity:1,transform:'none',offset:.8},{opacity:0,transform:'translateY(-12px)'}],{duration:2870})
    }
   }
 }
 updateMeters(g)
}
export function updateMeters(g){
 const el=$('#profileQuick'),s=g.stats
 if(!el||!s)return
 const level=levelOf(s.xp),free=points(s),pct=Math.ceil(s.food),key=level+'/'+free+'/'+pct
 if(key===g.lastStats)return
 g.lastStats=key
 el.innerHTML='<i>'+I('feather',16)+' '+level+(free?'<b>+'+free+'</b>':'')+'</i><span class="'+(pct<23?'low':'')+'">'+I('wheat',15)+pct+'%</span>'
}
