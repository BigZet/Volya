// Run the distribution itself. Bind only to loopback and let the OS choose
// a free port. Neither the active game nor saved rooms are used by this runner.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os')
const {spawn}=require('node:child_process'),{once}=require('node:events')
const dir=path.resolve(__dirname,'..')
const quick=process.argv.includes('--quick')
const compiled=process.argv.includes('--built')
const [major,minor]=process.versions.node.split('.').map(Number)
if(major<22||major===22&&minor<13)throw Error('Tests require Node.js 22.13 or later')
const options={windowsHide:true,cwd:dir}
async function node(args,env={}){
 const child=spawn(process.execPath,args,{...options,stdio:'inherit',env:{...process.env,...env}})
 const [status,signal]=await once(child,'exit')
 if(status!==0)throw Error('Test command stopped with '+(signal||status))
}
async function main(){
 const folder=fs.mkdtempSync(path.join(os.tmpdir(),'volya-tests-'))
 let service
 try{
  if(!compiled)await node(['build.cjs'],{TEST_BUILD:'',CLIENT_ONLY:''})
  const addr=await new Promise((resolve,reject)=>{
    service=spawn(process.execPath,['server.cjs'],{...options,stdio:['ignore','pipe','inherit'],
       env:{...process.env,HOST:'127.0.0.1',PORT:'0',DATA_DIR:folder}})
    const limit=setTimeout(()=>reject(Error('Local server did not start')),12000)
    limit.unref()
    let output=''
    service.once('error',reject)
    service.once('exit',()=>reject(Error('Local server closed')))
    service.stdout.on('data',data=>{
      output+=data
      let m=output.match(/http:\/\/127\.0\.0\.1:(\d+)\//)
      if(m){clearTimeout(limit);resolve(m[0])}
    })
  })
  console.log('Checking',addr)
  let files=fs.readdirSync(__dirname).filter(file=>file.endsWith('.test.cjs')&&(!quick||file!=='network.test.cjs'))
  await node(['--disable-warning=MODULE_TYPELESS_PACKAGE_JSON','--test','--test-reporter=spec','--test-concurrency=3',...files.map(n=>path.join('tests',n))],
    {TEST_URL:addr.replace('http:','ws:')+'flock',GAME_ORIGIN:addr})
 }finally{
  if(service?.pid&&service.exitCode===null&&service.signalCode===null){
    const stopped=once(service,'exit')
    service.kill()
    await stopped
  }
  if(path.dirname(folder)===path.resolve(os.tmpdir())&&/^volya-tests-[\w-]+$/.test(path.basename(folder))){
   fs.rmSync(folder,{recursive:true,force:true,maxRetries:4,retryDelay:120})
  }
 }
}
main().catch(e=>{console.error(e.message);process.exitCode=1})
