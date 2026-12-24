const esbuild=require('esbuild'),p=require('node:path')
process.chdir(__dirname)
const shared={absWorkingDir:__dirname,bundle:true,legalComments:'none',logLevel:'info',nodePaths:process.env.NODE_PATH?.split(p.delimiter)}
if(!process.env.CLIENT_ONLY)esbuild.buildSync({...shared,entryPoints:['src/host.cjs'],platform:'node',target:'node20',outfile:'server.cjs',external:['bufferutil','utf-8-validate']})
esbuild.buildSync({...shared,entryPoints:['src/main.js'],platform:'browser',target:'es2021',format:'iife',minify:true,outfile:'public/game.js',define:{'__DEV__':process.env.TEST_BUILD==='1'?'true':'false'}})
