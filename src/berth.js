export const dockman=[59.37,3.2,34.98]
export const shoulder=[59.371,4.695,34.685]
export const freeShoulder='Плечо капитана'
export const satisfied=(p)=>p.zone===1&&(p.flags&32)&&!(p.flags&1)&&Math.hypot(...p.p.map((v,i)=>v-shoulder[i]))<.057
