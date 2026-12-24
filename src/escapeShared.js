import {store} from './escapeOrderRules.js'
import {initialShaft} from './escapeShaftRules.js'
import {freshBalcony} from './escapeWindowRules.js'
import {activeAt,clockOf,posts,stationName} from './escapeRules.js'

export function escapeSites(place){
 place('escapeFilm',[9.428,2.588,3.988],'Кинопроектор','film',.997)
 place('escapeScope',[15.71,1.42,-2.4],'Подзорная труба','telescope',1.05)
 place('escapePC',[11.6,1.12,3.92],'Компьютер','monitor',1.16)
 place('escapeClock',[11.6,.85,-3.58],'Будильник','alarm-clock',.83)
 place('escapeFridge',[4.498,1.28,.109],'Список покупок','refrigerator',.83)
 place('escapeWash',[-10.71,.91,-2.39],'Стиральная машина','washing-machine',1.16)
 place('escapeTower',[-9.86,2.23,2.8],'Кошачья башня','cat',.93)
}
export function escapeInitial(){
 const seed=Math.floor(Math.random()*2147483646)+1
 return {
  seed,stations:{},signals:[false,false,false],count:0,marks:[-1,-1,-1],errors:0,
  decoded:false,hands:clockOf(seed).start,wound:[],wind:0,ready:false,
  branch:'',openedAt:0,bal:freshBalcony(),duct:initialShaft(),shop:store()
 }
}
export function escapeAvailable(id,s){
 if(s.zone!==0||!s.open)return
 if(id==='escapeFridge')return !!s.escape?.ready
 if(posts.includes(id))return true
}
export function escapeHint(s,bird=-1,people=1,me=''){
 if(s.zone||!s.escape)return
 const x=s.escape
 if(!s.open){
  if(!s.solved&&!s.seen)return ['Осмотрите подвеску','Четыре бусины слева от дверцы подскажут порядок звуков.',['toy']]
  if(!s.solved&&people>1)return ['Сыграйте вместе','Или разделитесь. Один поднимает кольцо справа, второй тянет засов под замком.',['lock','weight','latch']]
  return
 }
 if(!x.ready){
  const useScope=activeAt(x,'escapeScope'),pc=activeAt(x,'escapePC')
  if(!x.decoded){
   if(x.count<3&&(!useScope||people===1))return ['Три огонька  ·  '+x.count+'/3','Путь Бруно начинается на лоджии. Летите через кабинет к подзорной трубе.',['escapeScope']]
   if(people>1&&pc&&!useScope)return ['Второй конец связи','У экрана ждут данные. Передайте замеры через подзорную трубу на лоджии.',['escapeScope']]
   if(people>2&&useScope&&pc)return ['Вторая половина маршрута','Отыщите будильник у кровати. В крышке проявятся расстояния между знаками.',['escapeClock']]
   if(x.count<3&&useScope)return ['Нужен картограф','За трубой уже наблюдают. Помогите другу с картой на компьютере.',['escapePC']]
   return ['Маршрут № 17','Все три сигнала есть. Восстановите путь по карте на компьютере в кабинете.',['escapePC']]
  }
  if(people>1&&activeAt(x,'escapeClock')&&!pc)return ['Второй заводной вал','Одни часы, две ручки. Подключитесь с компьютера в кабинете.',['escapePC']]
  if(people>2&&activeAt(x,'escapeClock')&&pc&&!useScope)return ['Третья стрелка','Подхватите сигнал у подзорной трубы. Третий вал станет вашим.',['escapeScope']]
  return ['Тайник в будильнике',people>1?'В спальне нужны лапки на заводной головке. На ПК ждёт второй вал.':'Переведите стрелки на будильнике у кровати. Механизм связан с компьютером.',['escapeClock']]
 }
}
export function escapeJournal(){}
