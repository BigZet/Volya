// Free landmarks can be pinned in addition to interactable game objects.
export const waypoints=[
 [
 ['v-door',-.12,1.55,2.45,'Клетка','key-round',0],
 ['v-kitchen',3.02,1.4,-2.6,'Кухня','cooking-pot',1],
 ['v-bedroom',8.48,1.55,-1.1,'Спальня','bed-double',1],
 ['v-office',10.45,1.28,2.46,'Кабинет','monitor',1],
 ['v-scope',14.74,1.15,-1.22,'Лоджия','telescope',1],
 ['v-fish',-9.8,1.34,1.23,'Аквариум','fish',1],
 ['v-wash',-8.45,1.37,-2.59,'Прачечная','washing-machine',1],
 ['v-lab',-4.63,1.01,2.19,'Мастерская','wrench',1],
 ['v-wine',-4.86,1.37,3.68,'Газета «Вечерняя Нева»','newspaper',0],
 ['v-latch',-2.1,1.13,-3.76,'Жёрдочка для двоих','heart',2],
 ['v-ball',-1.25,.14,-1.25,'Кубок дивана','circle-dot',2],
 ],
 [
 ['v-start',0,13,22,'Дом и лавка','store',1],
 ['v-post',-15,17,-3,'Почтамт','mail',0],
 ['v-attic',18.4,18.67,14.08,'Старый чердак','key',0],
 ['v-cats',-64,3.51,9,'Кошачий двор','cat',0],
 ['v-sun',84,40,-35,'Маяк','lamp',0],
 ['v-park',15.95,4,3.25,'Площадка с качелями','footprints',2],
 ['v-skate',-31,3.5,25,'Скейт-парк','bike',2],
 ['v-stop',-4.31,4.49,8.62,'Остановка № 17','bus',2],
 ['v-market',63,4.5,28,'Рыбный рынок','store',1],
 ['v-pier',51.8,2.46,33.37,'Пирс','fish',2],
 ['v-port',79,21,50,'Портовый кран','construction',1],
 ['v-arena',-51,16,78,'Стадион','flag',2],
 ['v-dog',9,3.2,41,'Собачья площадка','dog',2],
 ['v-observe',-7,26,-47,'Обсерватория','telescope',0],
 ['v-hotel',15,21,-24,'Отель','hotel',0],
 ['v-gull',2.5,3.57,3,'Голубиная площадь','bird',2],
 ['v-wave',-4,28,-95,'Речной простор','wind',1],
 ],
 [
 ['v-branch',0,4.15,12,'Первая ветка','tree-deciduous',1],
 ['v-tree',0,6.65,-10,'Гнездо на капоке','birdhouse',0],
 ['v-cave',-7,3.3,-23,'Грот за водопадом','droplets',0],
 ['v-ruins',43,9.3,-48,'Руины храма','landmark',0],
 ['v-lagoon',-36,3.5,61,'Лагуна','waves',2],
 ['v-house',29,15,28,'Дом на дереве','house',0],
 ['v-orchid',5,3.1,4,'Орхидеи','flower-2',1],
 ['v-water',-5,1,6,'Горный ручей','droplet',1],
 ]
]
export function directory(place){
 place('news',[-4.78,1.37,3.94],'Вечерняя Нева','newspaper',1)
 place('chart',[1.83,14.12,20.83],'Карта города','map',2.45,1)
 place('notice',[-4.31,4.49,8.62],'Объявление у почты','newspaper',1.68,1)
 place('marketWall',[63,5.75,25.31],'Объявление на рынке','newspaper',1.94,1)
 place('beaconWall',[84,40.28,-37.44],'Надпись на маяке','newspaper',2.19,1)
}
export const stories=['news','notice','marketWall','beaconWall']
