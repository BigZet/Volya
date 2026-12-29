// Exports are made only after pressing the film button. Capture exactly this
// WebGL canvas. No display, webcam, microphone or other tab is requested.
const preferences=[
 ['video/webm;codecs=vp9','webm'],['video/webm;codecs=vp8','webm'],
 ['video/mp4','mp4'],['video/webm','webm']
]
export function clipType(canvas){
 if(typeof MediaRecorder==='undefined'||!canvas.captureStream)return null
 return preferences.find(([mimeType])=>MediaRecorder.isTypeSupported(mimeType))||null
}
export function recorder(canvas,onResult){
 const [mimeType,suffix]=clipType(canvas)
 const stream=canvas.captureStream(30)
 const frames=[]
 let movie,aborted=false
 const cleanup=()=>stream.getTracks().forEach(t=>t.stop())
 try{
  movie=new MediaRecorder(stream,{mimeType,videoBitsPerSecond:Math.max(3900000,Math.min(18000000,canvas.width*canvas.height*7))})
  movie.ondataavailable=e=>{if(e.data.size)frames.push(e.data)}
  movie.onstop=()=>{
   cleanup()
   if(aborted)return
   if(frames.length===0){onResult(false);return}
   const file=new Blob(frames,{type:mimeType})
   const href=URL.createObjectURL(file)
   const a=document.createElement('a')
   a.href=href
   a.download='На волю — полёт '+new Date().toISOString().slice(0,19).replaceAll(':','-')+'.'+suffix
   document.body.append(a);a.click();a.remove()
   setTimeout(()=>URL.revokeObjectURL(href),30000)
   onResult(true)
  }
  movie.onerror=()=>{aborted=true;cleanup();onResult(false)}
  movie.start(800)
 }catch(e){cleanup();throw e}
 return {stop(cancel=false){
  if(movie.state==='inactive')return
  aborted=cancel
  movie.stop()
 }}
}
