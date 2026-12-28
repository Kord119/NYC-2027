const http=require('node:http'), fs=require('node:fs')
const url='http://127.0.0.1:4828/'
const open=()=>require('node:child_process').spawn('explorer.exe',[url])
const server=http.createServer((req,res)=>{
  const path=req.url.split('?')[0]
  if(/^\/clips\/(?:leo|rain|swamp|helm|fry|venkman|frost|lights|journey|wolf|night|snow|summer|winter|tale|pooh|pilot|ogre|penguins|ice|scooby|moon|flight|cold|aziz)\.mp4$/.test(path)){
    const file=__dirname+path
    if(!fs.existsSync(file))return res.writeHead(404).end()
    const size=fs.statSync(file).size
    const range=/^bytes=(\d+)-(\d*)$/.exec(req.headers.range||'')
    const start=range?Number(range[1]):0,end=range?.[2]?Math.min(size-1,Number(range[2])):size-1
    if(start>end)return res.writeHead(416).end()
    if(range)res.setHeader('Content-Range',`bytes ${start}-${end}/${size}`)
    res.writeHead(range?206:200,{'Content-Type':path.endsWith('.mp4')?'video/mp4':'audio/mpeg','Content-Length':end-start+1,'Accept-Ranges':'bytes'})
    fs.createReadStream(file,{start,end}).pipe(res)
    return
  }
  const type={'/':'text/html','/app.js':'text/javascript','/wall.js':'text/javascript','/style.css':'text/css'}[path] || (/^\/covers\/[\w-]{1,32}\.jpg$/.test(path)&&'image/jpeg')
  if(!type)return res.writeHead(404).end()
  fs.readFile(__dirname+(path==='/'?'/index.html':path),(err,data)=>{
    if(err)return res.writeHead(404).end()
    res.writeHead(200,{'Content-Type':type+'; charset=utf-8'}).end(data)
  })
})
server.on('error',e=>{if(e.code==='EADDRINUSE'&&process.argv.includes('--open'))open();else throw e})
server.listen(4828,'127.0.0.1',()=>{console.log(url);if(process.argv.includes('--open'))open()})
