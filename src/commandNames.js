import {testPlaces} from './testPlaces.js'
export const normalizeCommand=s=>s.trim().toLowerCase().replace(/ё/g,'е').replace(/\s+/g,' ')
export const commands=[
 ['tp','Телепорт к месту, игроку или по координатам','map-pin','тп телепорт goto ез'],
 ['skip','Пропустить следующий этап','skip-forward','скип пропуск пропустить ылшз'],
 ['tasks','Задания этой главы','book-open','задания задачи этапы ефылы'],
 ['places','Все места для телепорта','map','места локации точки здфсуы'],
 ['back','Вернуться к предыдущей позиции','undo-2','назад обратно return ифсл'],
 ['where','Показать координаты птицы','crosshair','где позиция coords цруку'],
 ['help','Справка по командам','circle-help','помощь ? рудз']
]
export function parseCommand(line){
 const match=line.match(/^\/([^\s]*)\s*(.*)$/u)
 if(!match)return {name:'',arg:''}
 const key=normalizeCommand(match[1])
 const found=commands.find(([id,,,aliases])=>id===key||aliases.split(' ').includes(key))
 return {name:found?.[0]||'',arg:match[2].trim(),key}
}
export function findPlace(arg){
 const match=normalizeCommand(arg)
 return testPlaces.find(p=>normalizeCommand(p.id)===match||p.aliases.some(a=>normalizeCommand(a)===match))
}
export function coords(arg){
 const values=arg.trim().split(/\s+/)
 if(values.length!==3||!values.every(t=>/^[+-]?(?:\d+(?:[.,]\d*)?|[.,]\d+)$/.test(t)))return null
 const result=values.map(t=>Number(t.replace(',','.')))
 return result.every(Number.isFinite)?result:null
}
