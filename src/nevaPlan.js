// World units are metres, +Z south. The same survey is used for the outdoor
// level and the shorter sight lines through the apartment windows.
export const WALK=3.2,ROAD=3.06,RIVER=.3
export const CITY_BOUNDS=[-118,RIVER,-164,132,88,155]
export const canals=[
 [-285,-103,285,-68],             // main river
 [42,-68,58,268],                 // east canal
 [58,-68,91,-41],[58,-41,75,-27],// basin by the signal tower
 [58,-19,260,-8],
 [-104,-68,-92,51.7],[-265,44.85,-49,51.7],
 [-265,101,265,116]
]
// A road is [west x, north z, east x, south z]. The four bent corners
// leave enough space for a full-length bus to swing its rear axle round.
export const roads=[
 [-14,-39.75,-7,100],[29,-167,36,155],
 [-45.8,-39.75,73,-32.75],[-114,51.75,132,58.75],
 [-7.1,-33,-4.88,-30.718],[26.87,-33.1,29.22,-30.718],
 [-7.1,49.61,-4.88,52.01],[26.87,49.61,29.22,52.01],
 [-48.461,-167,-45.66,44.3],[-88.65,-68,-82.55,102.06],
 [-118,9.877,-82.17,13.31],[-49,11.448,-13.4,14.64],
 [-86.76,-65.771,38.813,-60.993],
 [94.3,-164,101,156],[88.235,-39.74,133,-32.75],
 [61.21,-25.194,133,-21.337],[59.8,9.13,134,13.928],[73.43,13.928,77.811,41.942],
 [-118,91.386,42.101,97.415],[58,91.379,134,97.415],
 [-118,119.315,131,124.685],
 [-118,-114.28,136,-108.668],[-118,-151.061,132,-144.19]
]
// Bridges use a distinct deck. The water underneath them remains navigable.
export const bridges=[
 [27.88,-105.47,37.12,-66.313,'draw','z'],
 [-49.83,-105.47,-44.253,-66.313,'arch','z'],
 [93.417,-105.47,101.883,-65.58,'girder','z'],
 [40.84,-40.776,76.13,-31.674,'girder','x'],
 [40.84,50.692,59.34,59.813,'arch','x'],
 [40.94,6.861,59.26,11.325,'pedestrian','x'],
 [40.94,75.404,59.26,79.636,'pedestrian','x'],
 [93.446,-20.531,101.854,-6.648,'girder','z'],
 [66.15,-20.642,70.85,-6.67,'pedestrian','z'],
 [-105.2,9.229,-90.84,13.974,'arch','x'],
 [-105.2,-36.727,-90.84,-33.119,'pedestrian','x'],
 [-89.22,43.612,-81.97,52.275,'girder','z'],
 [-68.372,43.612,-64.228,52.275,'pedestrian','z'],
 [-14.611,99.978,-6.389,117.701,'girder','z'],
 [28.443,99.978,36.557,117.701,'arch','z'],
 [93.531,99.978,101.769,117.701,'girder','z']
]
export const contains=(rect,x,z)=>x>=rect[0]&&z>=rect[1]&&x<=rect[2]&&z<=rect[3]
export function inList(rects,x,z){
 for(let q of rects)if(contains(q,x,z))return true
 return false
}
export const wet=(x,z)=>inList(canals,x,z)
// Tangent to the flat at the bottom, tightening towards the steel coping.
// The render mesh, wheels and flight floor all use this exact profile.
export const rampLift=u=>1.64*u*u*(.49+.51*u*u*u)
export const rampSlope=(x,z)=>{
 if(z>22.1&&z<36.9||z<16.9||z>42.1)return 0
 const u=Math.min(1,Math.max(0,(Math.abs(x+31)-10.2)*.25))
 return Math.sign(x+31)*.41*(.98*u+2.55*u**4)
}
export function skate(x,z){
 if(x< -45.2||x> -16.8||z<16.9||z>42.1)return 0
 if(z>22.1&&z<36.9)return WALK
 return WALK+rampLift(Math.max(0,(Math.abs(x+31)-10.2)/4))
}
export function heightAt(x,z){
 if(wet(x,z))return RIVER
 if(x<= -16.8&&x>= -45.2&&z>=16.9&&z<=42.1)return skate(x,z)
 return inList(roads,x,z)?ROAD:WALK
}
export function floorAt(x,z){
 if(wet(x,z)&&inList(bridges,x,z))return ROAD
 return heightAt(x,z)
}
// Envelope = [min X, min Z, max X, max Z, eave or terrace, theme, use, roof].
// Arches cut through the entire footprint so the internal yards remain open.
export const buildings=[
 [-4.45,14.55,12.681,27.512,11.74,1,'grocer','flat'],
 [12.681,14.08,26.431,27.512,22.38,3,'attic','mansard'],
 [-4.45,27.512,1.27,45.918,15.92,4,'dogArch','hip'],
 [20.152,27.512,26.431,45.918,16.747,7,'homes','hip'],
 [-4.45,45.918,26.431,50.294,12.53,8,'southArch','hip'],
 [-4.509,-31.108,8.05,-17.58,17.01,4,'tailor','hip'],
 [8.05,-31.868,26.543,-14.014,20,2,'hotel','flat'],
 [-4.509,-17.58,8.05,-8.264,13.44,7,'bakery','mansard'],
 [18.66,-14.014,26.543,-8.36,11.82,1,'bookshop','hip'],
 [-33.73,-12.346,-14.779,4.607,16,0,'post','flat'],
 [-44.117,-12.346,-33.73,4.607,13.491,5,'depot','hip'],
 [-44.117,-30.586,-30.855,-12.346,19.17,6,'fire','mansard'],
 [-30.855,-30.586,-15.592,-26.132,15.673,3,'tailor','flat'],
 [-44.117,4.607,-30.612,9.476,11.731,5,'garage','hip'],
 [-80.21,-13.84,-72.648,31.327,18.334,2,'homes','hip'],
 [-72.648,-13.84,-57.844,-4.316,15.974,1,'homes','mansard'],
 [-57.844,-13.84,-49,31.327,17.293,8,'catArch','hip'],
 [-72.648,21.612,-57.844,31.327,14.974,6,'courtyard','hip'],
 [-80.22,31.327,-68.753,42.018,11.712,5,'homes','hip'],
 [-68.753,31.327,-51.533,42.018,16.828,4,'tailor','mansard'],
 [-35.668,-58.761,-18.726,-41.217,14.443,3,'school','hip'],
 [-18.726,-58.761,2.363,-41.217,25,8,'observatory','flat'],
 [2.363,-58.761,16.44,-41.217,17.23,1,'school','mansard'],
 [16.44,-58.761,26.122,-41.217,20.162,4,'homes','hip'],
 [-44.18,-59.836,-35.668,-41.217,11.849,7,'pier','hip'],
 // East bank and port
 [60.72,-7.127,72.94,7.346,12.861,5,'factory','flat'],
 [73.055,-7.127,91.77,7.346,18.621,9,'warehouse','hip'],
 [79.922,15.512,91.141,33.99,14.669,4,'marketHall','hip'],
 [103.45,-29.17,118.527,-20.99,18.231,2,'warehouse','hip'],
 [102.632,16.752,122.532,33.409,13.671,6,'works','flat'],
 [103.227,33.648,131.732,49.617,16.66,9,'factory','hip'],
 [106.215,-6.382,125.68,7.44,14.249,1,'market','mansard'],
 [102.997,-59.973,116.231,-41.332,17.339,6,'factory','hip'],
 [116.231,-58.154,131.742,-41.332,12.307,9,'works','flat'],
 // South bank
 [-81.01,60.992,-72.134,81.276,13.441,5,'factory','hip'],
 [-28.717,60.934,-15.71,80.71,21.819,7,'club','hip'],
 [-4.619,60.955,7.219,74.379,15.967,0,'homes','mansard'],
 [7.219,60.955,26.136,74.379,20.723,4,'homes','hip'],
 [-5.179,74.379,3.302,88.85,15.64,9,'works','flat'],
 [16.143,74.379,26.136,88.85,15.967,2,'homes','flat'],
 [60.384,61.112,72.259,80.617,17.257,1,'homes','hip'],
 [72.259,61.112,91.43,70.694,21.661,2,'homes','mansard'],
 [80.793,70.694,91.43,88.239,15.754,9,'warehouse','hip'],
 [103.461,61.104,121.713,80.146,17.66,7,'factory','flat'],
 [121.713,61.104,133.033,80.146,14.32,8,'warehouse','hip'],
 // Opposite shore of the Neva.
 [-109.471,-141.873,-92.663,-116.998,21.362,5,'homes','hip'],
 [-92.663,-141.873,-78.427,-116.998,18.991,2,'homes','mansard'],
 [-78.427,-141.873,-62.28,-116.998,22.66,7,'palace','flat'],
 [-62.28,-141.873,-51.581,-116.998,20.233,1,'homes','hip'],
 [-41.235,-132.432,-26.192,-116.497,13.431,2,'homes','hip'],
 [-26.192,-132.432,-11.113,-116.497,14.624,1,'palace','mansard'],
 [43.061,-138.891,57.719,-116.344,20.713,2,'palace','flat'],
 [57.719,-138.891,73.214,-116.344,23.111,8,'palace','mansard'],
 [73.214,-138.891,90.79,-116.344,20.713,2,'palace','flat'],
 [102.536,-139.022,117.391,-116.736,17.371,6,'factory','hip'],
 [117.391,-139.022,132.538,-116.736,21.381,9,'works','hip']
]
for(let i=0;i<10;i++){
 const x=-115.5+i*25.86
 if(x<42&&x+22.683>42||x>42&&x<58||x<101&&x+22.683>94)continue
 buildings.push([x,126.76,x+22.683,144.382,14.511+3.99*((i*7)%3),i%10,'homes',i%2?'hip':'mansard'])
}
export const shapeOf=tuple=>{
 const [l,b,r,f,h,theme,kind,roof]=tuple
 return {l,b,r,f,h,theme,kind,roof,cx:(l+r)/2,cz:(b+f)/2,width:r-l,depth:f-b}
}
export const inBuilding=(x,z,padding=0)=>buildings.some(([a,b,c,d])=>x>a-padding&&x<c+padding&&z>b-padding&&z<d+padding)
export const busLane=(x,z,margin=1.5)=>(x>=-8.75-margin&&x<=30.75+margin&&Math.min(Math.abs(z-53.5),Math.abs(z+34.5))<=margin)||(z>=-34.5-margin&&z<=53.5+margin&&Math.min(Math.abs(x+8.75),Math.abs(x-30.75))<=margin)
