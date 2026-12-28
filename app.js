const $=s=>document.querySelector(s)
const catalog=[
 ['3U1woiC4fMw','Великий Гэтсби','Бокал под фейерверки · испанский','leo',364.60],
 ['quyaaszg6jc','Будет ласковый дождь','Поздравление с 2027 годом · русский','rain',364.90],
 ['6XmHDZWTjnQ','Шрек','Выход под All Star · испанский','swamp',92.53],
 ['OLtHFVT7htM','Две крепости','«Итак, началось» · английский','helm',572.25],
 ['VxmiEjlnJuk','Футурама','Конец отсчёта · английский','fry',107.90],
 ['L5CQkebShJo','Охотники за привидениями 2','Поздравление Венкмана · английский','venkman',196.06],
 ['frost','Дед Мороз и серый волк','Поздравление Деда Мороза · русский','frost',594.60],
 ['lights','Когда зажигаются ёлки','«С Новым годом, ребята!» · русский','lights',598.76],
 ['journey','Новогоднее путешествие','Поздравление почтальона · русский','journey',603.12],
 ['wolf','Жил-был пёс','«Щас спою!» · русский','wolf',488.45],
 ['night','Новогодняя ночь','«С Новым годом, дорогие дети!» · русский','night',560.3],
 ['snow','Падал прошлогодний снег','«Маловато! Маловато будет!» · русский','snow',397.22],
 ['summer','Дед Мороз и лето','«Поздравляю вас с Новым годом!» · русский','summer',279.43],
 ['winter','Зима в Простоквашино','«До чего техника дошла!» · русский','winter',553.87],
 ['tale','Новогодняя сказка','«А теперь будем раздавать подарки!» · русский','tale',525.2],
 ['pooh','Винни-Пух и день забот','«Безвозмездно!» · русский','pooh',515.1],
 ['pilot','Футурама · Пробуждение','«Добро пожаловать в завтра!» · русский закадровый перевод','pilot',221.9],
 ['ogre','Шрек 2','«Мы ещё не приехали?» · русский закадровый перевод','ogre',568.04],
 ['penguins','Мадагаскар 2','«Взлёт!» · русский дубляж','penguins',591.18],
 ['ice','Ледниковый период 4','«Здесь вся моя семья!» · русский дубляж','ice',429.55],
 ['scooby','Скуби-Ду','«Настоящие друзья не разбегаются» · русский закадровый перевод','scooby',446.3],
 ['moon','Футурама · Луна-парк','«Я конфискую ваше спиртное, сэр!» · русский закадровый перевод','moon',488.9],
 ['flight','Пятый элемент · Мультипас','«Лилу Даллас, мультипас!» · русский','flight',605.05],
 ['cold','Послезавтра','«Я… я ничего не сделал!» · русский','cold',264.27],
 ['aziz','Пятый элемент · Азиз','«Азиз, свет!» · русский','aziz',200.78],
 ['emu','Пятый элемент · Проверка','«Я всего лишь страус эму» · русский','emu',324.06,'flight'],
 ['win','Пятый элемент · Выигрыш','«Поздравляю с победой в конкурсе!» · русский','win',572.83,'flight']
]
// У нескольких сцен могут быть разные метки и настройки в одном видео.
const scenes=[]
function clipPath(scene){return 'clips/'+(scene[5]||scene[3])+'.mp4'}
function poster(scene){return scene.personal?.cover||'covers/'+scene[0]+'.jpg'}
function nextYear(){return new Date(new Date().getFullYear()+1,0,1)}
let target=nextYear()
const replacements=new Map(),settings=new Map()
$('#year').textContent=target.getFullYear()
function tick(){
 $('#local').textContent=new Date().toLocaleString('ru-RU',{dateStyle:'long',timeStyle:'medium'})
 if(Date.now()>+target+3600000||target.getTimezoneOffset()!==nextYear().getTimezoneOffset()||Date.now()<+target-367*86400000){
  target=nextYear();$('#year').textContent=target.getFullYear()
 }
 let s=Math.max(0,Math.ceil((target-Date.now())/1000))
 $('#clock').innerHTML=s?[Math.floor(s/86400),Math.floor(s/3600)%24,Math.floor(s/60)%60,s%60].map((v,i)=>'<div>'+String(v).padStart(2,'0')+'<small>'+['дней','часов','минут','секунд'][i]+'</small></div>').join('·'):'С Новым годом!'
}
tick();setInterval(tick,500)
$('#help').onclick=()=>$('#info').showModal()
function makeCard(clip){
 const b=document.createElement('button')
 b.className='card'
 b.innerHTML='<div class="pic"><img alt=""><span class="play">▶</span></div><div class="desc"><strong></strong><span></span></div>'
 b.querySelector('strong').textContent=clip[1]
 b.querySelector('.desc span').textContent=replacements.get(clip[3])?.name||clip[2]
 b.onclick=()=>show(clip,clip.personal?.file||replacements.get(clip[3]))
 b.querySelector('img').onerror=e=>e.target.hidden=true
 b.querySelector('img').src=poster(clip)
 $('#grid').append(b)
 return b
}
const modal=$('#scene'),screenBox=$('#screen'),arm=$('#arm'),mark=$('#mark'),file=$('input[type=file]')
const lengthBox=$('#length')
let key,before,after
function fmt(n){
 const t=Math.round(n*100)
 return Math.floor(t/6000)+':'+String(Math.floor(t/100)%60).padStart(2,'0')+','+String(t%100).padStart(2,'0')
}
function setParts(a,b,save=true){
 const limit=video.duration-point
 before=Math.max(0,Math.min(point,a))
 after=Math.max(0,Math.min(limit,b))
 for(const [id,max,t] of [['pre',point,before],['post',limit,after]]){
  for(const suffix of ['','Num']){
   const input=$('#'+id+suffix)
   input.max=max
   if(document.activeElement!==input||!suffix)input.value=suffix?t.toFixed(2):t
  }
 }
 for(const btn of $('#presets').children){
  const sec=Number(btn.dataset.sec)
  btn.disabled=sec>video.duration
  btn.classList.toggle('active',Math.abs((sec||video.duration)-before-after)<.005)
 }
 const start=new Date(target.getTime()-before*1000)
 $('#summary').textContent='Показ '+fmt(before+after)+' из '+fmt(video.duration)+' · Старт '+start.toLocaleTimeString('ru-RU')+' · '+fmt(point-before)+' – '+fmt(point+after)
 arm.disabled=trial.disabled=$('#preview').disabled=before+after<.05
 $('#saveClip').disabled=arm.disabled||point===null||!!job
 if(clip.personal)return
 if(save){
  settings.set(key,{point,before,after})
  try{localStorage.setItem(key,JSON.stringify({point,before,after}))}catch{}
 }
}
function chooseLength(seconds){
 const total=Math.min(seconds||video.duration,video.duration)
 const lead=Math.min(point,Math.max(total/2,total-video.duration+point))
 setParts(lead,total-lead)
}
for(const btn of $('#presets').children)btn.onclick=()=>chooseLength(+btn.dataset.sec)
for(const input of lengthBox.querySelectorAll('input')){
 const pre=input.id.startsWith('pre')
 input.oninput=()=>{
  if(input.value==='')return
  const n=Number(input.value)
  setParts(pre?n:before,pre?after:n)
 }
 input.onblur=()=>input.value=(pre?before:after).toFixed(2)
}
let video,blob,point,clip,job,wake,currentFile
const ownClip=[null,'Свой клип','','personal',null]
const ownInput=document.createElement('input')
ownInput.type='file'
ownInput.accept='video/*'
$('#own').onclick=()=>ownInput.click()
ownInput.onchange=()=>{
 const chosen=ownInput.files[0]
 if(chosen)show(ownClip,chosen)
 ownInput.value=''
}
const trial=$('#trial'), controls=[mark,$('#minus'),$('#plus'),$('#choose'),$('#restore'),trial,lengthBox,$('#saveClip'),$('#removeClip'),$('#clipTitle')]
function say(msg){$('#status').textContent=msg}
function stop(){
 if(job)cancelAnimationFrame(job.frame)
 job=null;wake?.release().catch(()=>{});wake=null
 video?.pause()
 if(video){video.controls=true;video.playbackRate=1}
 arm.textContent='К полуночи'
 controls.forEach(b=>b.disabled=false)
}
function clean(){
 stop()
 if(blob)URL.revokeObjectURL(blob)
 blob=video=currentFile=null
 screenBox.replaceChildren()
}
modal.onclose=clean
function ready(){
 lengthBox.disabled=arm.disabled=trial.disabled=point===null
 if(point!==null){
  if(before===undefined)chooseLength(600)
  else setParts(before,after)
 }else $('#summary').textContent='Доступно '+fmt(video.duration)+' · Сначала отметьте кадр'
 mark.disabled=false
 if(blob)$('#steps').textContent=point===null?'Найдите начало реплики → Пауза → Отметить кадр.':'Настройте длительность и проверьте реплику на репетиции.'
 say(point===null?'Без отметки показ не запустится.':'Полночь на отметке '+fmt(point)+' · '+(blob?'Ваш файл':clip[2]))
}
function timingKey(scene,f){
 return 'timing-v3-'+scene[3]+(f?'-'+f.name+'-'+f.size+'-'+f.lastModified:'')
}
function readTiming(k){
 try{return settings.get(k)||JSON.parse(localStorage.getItem(k))}catch{return settings.get(k)}
}
function show(scene,f){
 clean();clip=scene;currentFile=f
 target=nextYear()
 point=f?null:clip[4]
 key=timingKey(clip,f)
 before=after=undefined
 const saved=scene.personal||readTiming(key)
 if(saved&&[saved.point,saved.before,saved.after].every(Number.isFinite))({point,before,after}=saved)
 const personal=scene===ownClip||!!scene.personal
 $('#name').textContent=personal?(scene.personal?'Мой клип':'Новый клип'):f?f.name:clip[1]
 $('#personalActions').hidden=$('#titleBox').hidden=!personal
 $('#clipTitle').value=scene.personal?.title||f?.name.replace(/\.[^.]+$/,'').slice(0,90)||''
 $('#saveClip').textContent=scene.personal?'Сохранить изменения':'Сохранить в мои клипы'
 $('#removeClip').hidden=!scene.personal
 $('#choose').hidden=$('#restore').hidden=!!scene.personal
 $('#steps').hidden=!f
 $('#steps').textContent=''
 $('#restore').textContent=clip===ownClip?'Сбросить метку':'Сбросить'
 if(!modal.open)modal.showModal()
 lengthBox.disabled=arm.disabled=trial.disabled=mark.disabled=$('#saveClip').disabled=true
 $('#summary').textContent=''
 say('Открываем видео…')
 const v=video=document.createElement('video')
 v.controls=v.playsInline=true;v.preload='auto'
 v.onloadedmetadata=()=>{if(v===video){ready();if(point!==null)v.currentTime=point}}
 v.onerror=()=>{if(v===video)say(f?'Не удалось открыть файл. Попробуйте MP4 с видео H.264 и звуком AAC.':'Видео недоступно. Выберите свой файл с устройства и отметьте момент полуночи.')}
 v.src=f?(blob=URL.createObjectURL(f)):clipPath(clip)
 screenBox.append(v)
}
$('#choose').onclick=()=>file.click()
function updateCard(){
 const card=document.querySelectorAll('.card')[scenes.indexOf(clip)]
 if(card)card.querySelector('.desc span').textContent=replacements.has(clip[3])?'Свой файл · '+replacements.get(clip[3]).name:clip[2]
}
file.onchange=()=>{
 const f=file.files[0]
 if(f){
  if(clip!==ownClip)replacements.set(clip[3],f)
  updateCard()
  show(clip,f)
 }
 file.value=''
}
$('#restore').onclick=()=>{
 try{localStorage.removeItem(key)}catch{}
 settings.delete(key);replacements.delete(clip[3])
 updateCard()
 show(clip,clip===ownClip?currentFile:null)
}
function adjust(t){
 if(!Number.isFinite(video.duration))return
 video.pause()
 point=Math.max(0,Math.min(video.duration-.01,t))
 video.currentTime=point
 ready()
}
mark.onclick=()=>adjust(video.currentTime)
$('#minus').onclick=()=>adjust((point??video.currentTime)-.05)
$('#plus').onclick=()=>adjust((point??video.currentTime)+.05)
function schedule(test){
 if(job){stop();ready();return}
 const short=test==='short'
 const start=point-(short?Math.min(5,before):before)
 const finish=point+(short?Math.min(5,after):after)
 const midnight=test?Date.now()+(short?3000:0)+Math.round((point-start)*1000):target.getTime()
 const due=midnight-(point-start)*1000
 const j=job={};const v=video
 v.pause();v.currentTime=start;v.controls=false;v.playbackRate=1
 controls.forEach(b=>b.disabled=true);arm.textContent='Отменить'
 navigator.wakeLock?.request('screen').then(lock=>{if(job===j)wake=lock;else lock.release()}).catch(()=>{})
 function loop(){
  if(job!==j)return
  const ms=midnight-Date.now()
  const ideal=point-ms/1000
  if(!j.started&&Date.now()>=due-35){
   j.started=true
   if(ideal>start+.08)v.currentTime=Math.min(ideal,v.duration-.01)
   v.play().catch(()=>{if(job===j){stop();say('Запуск заблокирован. Включите видео и повторите попытку.')}})
  }
  if(j.started&&!v.paused&&!v.seeking&&ms>80){
   const delta=ideal-v.currentTime
   if(Math.abs(delta)>.16)v.currentTime=Math.max(start,ideal)
   else v.playbackRate=1+Math.max(-.075,Math.min(.075,delta*3))
  }
  if(ms<=0&&!j.passed){
   j.passed=true;v.playbackRate=1
   j.offset=Math.round((v.currentTime-ideal)*1000)
  }
  const msg=test==='preview'?'Просмотр · осталось '+fmt(Math.max(0,finish-ideal)):ms>0?(test?'Репетиция · ':'До Нового года · ')+(ms/1000).toFixed(ms<10000?1:0)+' с':(test?'Репетиция · 00:00':'С Новым годом!')
  if(msg!==j.msg){say(msg);j.msg=msg}
  if(j.started&&(v.ended||ideal>=finish)){
   stop()
   if(test==='preview'){ready();return}
   say(test?'Репетиция завершена. '+(j.passed?'Отклонение позиции плеера '+j.offset+' мс.':'Проверьте отметку.'):'С Новым годом!')
   return
  }
  j.frame=requestAnimationFrame(loop)
 }
 loop()
}
trial.onclick=()=>schedule('short')
$('#preview').onclick=()=>schedule('preview')
arm.onclick=()=>schedule(false)

function decorate(){
 const el=$('canvas'),w=innerWidth,h=el.clientHeight
 el.width=w*2;el.height=h*2
 const c=el.getContext('2d');c.scale(2,2)
 let seed=12345
 const rnd=()=> (seed=seed*16807%2147483647)/2147483647
 function line(x,y,a,b,color,width){
  c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(x,y);c.lineTo(a,b);c.stroke()
 }
 for(let i=0;i<w*h/3000;i++){
  c.fillStyle='rgba(255,244,208,'+(.15+rnd()*.6)+')'
  c.beginPath();c.arc(rnd()*w,rnd()*h,rnd()*1.7+.3,0,7);c.fill()
 }
 for(let side=0;side<2;side++){
  c.save();if(side){c.translate(w,0);c.scale(-1,1)}
  const scale=Math.min(1.3,w/1150);c.scale(scale,scale)
  for(let n=0;n<18;n++){
   c.save();c.translate(n*16-15,-16);c.rotate(.35+rnd()*.95)
   const len=(320-n*13)*(.65+.45*rnd())
   line(0,0,len,0,'#61492a',3)
   for(let j=0;j<len;j++){
    const dx=rnd()*35+12,dy=(rnd()*28+8)*(j%2?1:-1)
    line(j,0,j+dx,dy*(1-j/len*.65),['#235a45','#397157','#123e2d','#082e25','#42765b'][Math.floor(rnd()*5)],1.35)
   }
   c.restore()
  }
  for(let i=0;i<12;i++){
   const x=i*27,y=115*Math.sin(i*.32+.8)-18
   line(x,y,x+27,115*Math.sin((i+1)*.32+.8)-18,'#372e16',1.8)
   c.shadowColor='#ffae35';c.shadowBlur=30;c.fillStyle='#ffe2a1'
   c.beginPath();c.arc(x,y,5,0,7);c.fill();c.fill();c.shadowBlur=0
  }
  for(const [x,y,r] of [[48,155,28],[167,110,19],[235,61,13]]){
   line(x,10,x,y,'#d7ad61',1)
   c.fillStyle='#ddb766';c.fillRect(x-6,y-6,12,10)
   const g=c.createRadialGradient(x-r*.4,y+r*.5,1,x,y+r,r)
   ;(r===19?['#fff6ca','#e0a141','#8c4f15']:['#ffb29c','#cd342e','#680b19']).forEach((col,i)=>g.addColorStop(i/2,col))
   c.fillStyle=g;c.beginPath();c.arc(x,y+r,r,0,7);c.fill()
   c.fillStyle='#ffe3ac';c.font=r+'px Georgia';c.fillText('✧',x-r*.43,y+r*1.35)
  }
  c.restore()
 }
}
decorate();window.onresize=decorate
