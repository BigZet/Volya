export const poses=[
 ['peck','Поклон','arrow-big-down','#ffca65'],
 ['call','Крик','audio-lines','#63e5de'],
 ['flap','Крылья','feather','#abd5ff'],
 ['heart','Сердце','heart','#ff94ae'],
 ['preen','Пёрышко','sparkles','#b7eb77'],
 ['dance','Поворот','rotate-cw','#dda0fe']
]
export const verseRounds=6
export const beatLength=hard=>hard?650:1020
export const stageLabels={watch:'Запоминайте',copy:'Ваш выход',add:'Импровизация',cheer:'Браво!'}
export const echoWidth=(n)=>n>3?.405:.475
export const echoX=(i,n)=>(i-(n-1)/2)*echoWidth(n)
