import {$,I,face,title,showBox} from './ui'
import {birds} from './shared'
const halls=[
 ['Павильон','Взлетайте с жёрдочки и возвращайтесь на неё. Рассмотрите, как складывается крыло.'],
 ['Лётный зал','Разгоняйтесь, закладывайте виражи и переходите в пике. Разметка показывает расстояние.'],
 ['Аэротруба','Меняйте силу и направление ветра. Сравните планирование в штиль и против потока.']
]
let pilot=0,tone=0
const portrait=()=>birds.map(({name},i)=>'<button data-do="pilot'+i+'" title="'+name+'" aria-label="'+name+'" aria-pressed="'+(pilot===i)+'">'+face(i,'',i===pilot?tone:0)+'</button>').join('')
function choose(i){
 if(pilot!==i)tone=0
 pilot=i
 $('.flightTeam').innerHTML=portrait()
 const variant=pilot===0||pilot===5
 const text=pilot===0&&tone?'Сине-жёлтый ара':pilot===0?'Красный ара':birds[pilot].name
 $('.flightName').innerHTML=text+(variant?'<button data-do="repaint" title="Сменить окраску" aria-label="Сменить окраску">'+I('palette',17)+'</button>':'')
}
export function hangars(b,skin){
 pilot=b;tone=skin
 const cards=halls.map(([name,description],i)=>
  '<button class="flightGate" data-do="runway'+(i+1)+'"><span class="hangarView hview'+i+'"><i>0'+(i+1)+'</i></span>'+
  '<span class="flightGateName">'+name+I('arrow-right',19)+'</span><span class="flightNote">'+description+'</span></button>').join('')
 showBox(title('wind','Тестовые комнаты','Свободный полёт · Для одного')+
  '<section class="flightGates">'+cards+'</section>'+
  '<div class="selectPilot"><div class="flightTeam"></div><span class="flightName"></span>'+
  '<button data-do="runway0" class="flightAnalysis">'+I('clapperboard',18)+'Разбор движения'+I('chevron-right',17)+'</button></div>','flightHalls')
 choose(pilot)
}
export function tryHall(id,launch){
 if(id==='repaint'){tone=+!tone;choose(pilot)}
 else if(/^pilot[0-5]$/.test(id)){choose(+id.at(-1));$('[data-do="'+id+'"]').focus({preventScroll:true})}
 else if(/^runway[0-3]$/.test(id)){
  const room=+id.at(-1)
  const url='?birds='+pilot+'&lab=1&skin='+(tone?1:0)+(room?'&room='+room:'')
  history.replaceState({},'',url)
  launch(pilot)
 }else return false
 return true
}