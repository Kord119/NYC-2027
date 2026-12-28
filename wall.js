const wall=$('#wall'),tiles=$('#tiles'),count=$('#count')
let selected=[],run,active=0,picks=[],db
const personalId=id=>id.startsWith('mine-')
function openLibrary(){
 return new Promise((resolve,reject)=>{
  const req=indexedDB.open('NYC-2027-library',1)
  req.onupgradeneeded=()=>req.result.createObjectStore('clips',{keyPath:'id'})
  req.onsuccess=()=>resolve(req.result)
  req.onerror=()=>reject(req.error)
 })
}
function library(action,value){
 return new Promise((resolve,reject)=>{
  const tx=db.transaction('clips',action==='getAll'?'readonly':'readwrite')
  const store=tx.objectStore('clips')
  const req=action==='getAll'?store.getAll():store[action](value)
  tx.oncomplete=()=>resolve(req.result)
  tx.onabort=()=>reject(tx.error)
 })
}
function personalScene(record){
 const scene=[null,record.title,'Мой клип · полночь на '+fmt(record.point),record.id,record.point]
 scene.personal=record
 return scene
}
async function installedScenes(){
 const installed=document.documentElement.dataset.installed
 if(installed!==undefined){
  const files=new Set(installed.split(','))
  return catalog.filter(s=>files.has(clipPath(s).slice(6)))
 }
 // При запуске index.html напрямую проверяем каждый уникальный файл один раз.
 const available=new Set(),paths=[...new Set(catalog.map(clipPath))]
 async function worker(){
  while(paths.length){
   const path=paths.shift()
   const ok=await new Promise(resolve=>{
    const v=document.createElement('video')
    const timer=setTimeout(()=>finish(false),12000)
    function finish(found){
     clearTimeout(timer);v.onloadedmetadata=v.onerror=null
     v.removeAttribute('src');v.load();resolve(found)
    }
    v.preload='metadata';v.onloadedmetadata=()=>finish(true);v.onerror=()=>finish(false);v.src=path
   })
   if(ok)available.add(path)
  }
 }
 await Promise.all(Array.from({length:5},worker))
 return catalog.filter(s=>available.has(clipPath(s)))
}
function addPick(scene,i){
 const card=makeCard(scene)
 const box=document.createElement('div'),pick=document.createElement('button')
 box.className='choice';pick.className='pick'
 card.replaceWith(box);box.append(card,pick)
 pick.setAttribute('aria-label','Выбрать «'+scene[1]+'»')
 pick.onclick=()=>{
  selected=selected.includes(i)?selected.filter(j=>j!==i):[...selected,i]
  renderSelection()
 }
 return pick
}

const memes=new Set(['leo','swamp','helm','fry','wolf','snow','winter','pooh','ogre','penguins','pilot','moon','flight','cold','aziz','emu'])
const fresh=new Set(['flight','cold','aziz','emu','win'])
const foreignRU=new Set(['pilot','ogre','penguins','ice','scooby','moon',...fresh])
const greetings=new Set(['rain','venkman','frost','lights','journey','night','summer','tale','win'])
const filters=[
 ['Все',()=>true],
 ['Мои клипы',personalId],
 ['Новинки',id=>fresh.has(id)],
 ['Зарубежные на русском',id=>foreignRU.has(id)],
 ['Мемы',id=>memes.has(id)],
 ['Поздравления и подарки',id=>greetings.has(id)],
 ['Семья и друзья',id=>id==='ice'||id==='scooby']
]

const buttons=filters.map(([title,matches],i)=>{
 const button=document.createElement('button')
 button.textContent=title+' · '+scenes.filter(scene=>matches(scene[3])).length
 button.onclick=()=>{active=i;renderSelection()}
 $('#filters').append(button)
 return button
})
const groupPick=document.createElement('button')
groupPick.textContent='Выбрать только эти сцены'
groupPick.onclick=()=>{
 selected=visibleIndices()
 renderSelection()
}
$('#filters').append(groupPick)
function visibleIndices(){
 return Array.from(scenes.keys()).filter(i=>filters[active][1](scenes[i][3]))
}
function renderSelection(){
 groupPick.hidden=active===0
 buttons.forEach((b,i)=>b.setAttribute('aria-pressed',i===active))
 count.value=selected.length
 $('#plan').disabled=$('#demo').disabled=!selected.length
 picks.forEach((b,i)=>{
  const checked=selected.includes(i)
  b.parentElement.hidden=!filters[active][1](scenes[i][3])
  b.setAttribute('aria-pressed',checked)
  b.textContent=checked?'✓ '+(selected.indexOf(i)+1):'+'
  b.parentElement.classList.toggle('picked',checked)
 })
 try{localStorage.setItem('wall-ids',JSON.stringify(selected.map(i=>scenes[i][3])))}catch{}
}
count.onchange=()=>{
 const visible=visibleIndices()
 selected=[...new Set([...selected,...visible,...scenes.keys()])].slice(0,+count.value)
 renderSelection()
}
function makeTile(index,order,session){
 const scene=scenes[index],f=scene.personal?.file||replacements.get(scene[3])
 const tile=document.createElement('div')
 tile.innerHTML='<div class="movie"><video playsinline preload="auto"></video><span></span></div><div class="caption"><div></div><button></button></div>'
 tiles.append(tile)
 const v=tile.querySelector('video'),speaker=tile.querySelector('button'),label=tile.querySelector('span')
 tile.querySelector('.caption div').textContent=scene.personal?scene[1]:f?f.name:scene[1]
 v.poster=poster(scene)
 v.muted=order!==0
 function volume(){
  speaker.textContent=v.muted?'Без звука':'Звук вкл.'
  speaker.setAttribute('aria-pressed',!v.muted)
  speaker.setAttribute('aria-label','Звук · '+scene[1])
 }
 speaker.onclick=()=>{v.muted=!v.muted;volume()}
 volume()
 const item={v,label,state:'loading'}
 function fail(msg){item.state='error';label.hidden=false;label.textContent=msg;v.pause()}
 label.textContent='Подготовка…'
 v.onerror=()=>{if(run===session)fail('Ошибка видео · проверьте файл')}
 v.onloadedmetadata=()=>{
  if(run!==session)return
  const saved=scene.personal||readTiming(timingKey(scene,f))
  if(f&&!saved)return fail('Отметьте кадр в настройках сцены')
  const cue=saved?.point??scene[4],total=Math.min(600,v.duration)
  const lead=saved?.before??Math.min(cue,Math.max(total/2,total-v.duration+cue))
  const tail=saved?.after??(total-lead)
  if(![lead,tail,cue].every(Number.isFinite)||cue<0||cue>v.duration||lead+tail<.05)return fail('Проверьте длительность сцены')
  item.cue=cue
  item.lead=Math.min(cue,lead,session.demo?5:Infinity)
  item.tail=Math.min(v.duration-cue,tail,session.demo?5:Infinity)
  item.state='waiting'
  label.textContent='Старт в '+new Date(session.time-item.lead*1000).toLocaleTimeString('ru-RU')
  v.currentTime=cue-item.lead
 }
 if(f)item.url=URL.createObjectURL(f)
 v.src=item.url||clipPath(scene)
 item.start=()=>{
  item.state='playing';label.hidden=true
  v.play().catch(()=>{
   if(run!==session||item.state!=='playing')return
   item.state='blocked';label.hidden=false;label.textContent='Нажмите для запуска ▶'
  })
 }
 tile.querySelector('.movie').onclick=()=>{if(item.state==='blocked')item.start()}
 return item
}
async function keepAwake(session){
 if(session.lock||document.hidden)return
 try{
  const lock=await navigator.wakeLock.request('screen')
  if(run!==session){lock.release();return}
  session.lock=lock
  lock.onrelease=()=>{session.lock=null}
 }catch{}
}
function closeWall(){
 const session=run
 if(!session)return
 run=null
 cancelAnimationFrame(session.frame);clearInterval(session.timer)
 session.lock?.release()
 for(const {v,url} of session.items){
  v.pause();v.removeAttribute('src');v.load()
  if(url)URL.revokeObjectURL(url)
 }
 tiles.replaceChildren()
 if(document.fullscreenElement===tiles)document.exitFullscreen().catch(()=>{})
 if(wall.open)wall.close()
}
function runWall(demo){
 const session=run={demo,time:demo?Date.now()+8000:+nextYear()}
 wall.showModal()
 const cols=Math.ceil(Math.sqrt(selected.length))
 tiles.style.setProperty('--cols',cols)
 tiles.style.setProperty('--rows',Math.ceil(selected.length/cols))
 tiles.style.setProperty('--mobileRows',selected.length>3?Math.ceil(selected.length/2):selected.length)
 tiles.style.setProperty('--mobileCols',selected.length>3?2:1)
 session.items=selected.map((id,i)=>makeTile(id,i,session))
 $('#notice').textContent='Оставьте вкладку открытой и активной. Звук каждого видео можно переключать отдельно.'
 keepAwake(session)
 function update(){
  if(run!==session)return
  const now=Date.now(),left=(session.time-now)/1000
  if(session.second!==Math.ceil(left)){
   session.second=Math.ceil(left)
   const seconds=Math.max(0,session.second)
   const hms=[Math.floor(seconds/3600)%24,Math.floor(seconds/60)%60,seconds%60].map(n=>String(n).padStart(2,'0')).join(':')
   $('#headline').textContent=left>0?(demo?'Репетиция · ':'До курантов · ')+(seconds>=86400?Math.floor(seconds/86400)+' д. ':'')+hms:demo?'Репетиция · 00:00':'С Новым годом!'
   $('#wallTime').textContent=new Date(now).toLocaleString('ru-RU')+' → '+new Date(session.time).toLocaleString('ru-RU')
  }
  for(const item of session.items){
   const {v,cue,lead,tail,label}=item
   if(['error','done','loading'].includes(item.state))continue
   const ideal=cue-left
   if(left<=-tail){
    v.pause();item.state='done';label.hidden=false;label.textContent='Показ завершён';continue
   }
   if(left>lead+.035){
    if(item.state!=='waiting'){v.pause();v.currentTime=cue-lead;item.state='waiting'}
    label.hidden=false
    if(item.startLabel===undefined)item.startLabel='Старт в '+new Date(session.time-lead*1000).toLocaleTimeString('ru-RU')
    if(label.textContent!==item.startLabel)label.textContent=item.startLabel
    continue
   }
   if(item.state==='waiting'){
    if(ideal>cue-lead+.06)v.currentTime=ideal
    item.start()
   }
   if(item.state==='playing'&&!v.paused&&!v.seeking&&v.readyState>=2){
    const drift=ideal-v.currentTime
    if(Math.abs(drift)>.18)v.currentTime=Math.max(0,ideal)
    else {
     const rate=Math.abs(drift)<.012?1:1+Math.max(-.07,Math.min(.07,drift*3))
     if(Math.abs(v.playbackRate-rate)>.004)v.playbackRate=rate
    }
   }
  }
  if(session.items.every(i=>['done','error'].includes(i.state))){
   session.finished=true
   session.lock?.release();clearInterval(session.timer)
   $('#notice').textContent=session.items.some(i=>i.state==='error')?'Проверьте сообщения на экранах.':demo?'Репетиция завершена. Закройте её и запланируйте показ.':'Показ завершён. С Новым годом!'
  }
 }
 function frame(){
  if(run!==session||session.finished)return
  if(session.time-Date.now()<610000)update()
  session.frame=requestAnimationFrame(frame)
 }
 session.timer=setInterval(update,500)
 update();frame()
}
document.addEventListener('visibilitychange',()=>{if(run&&!run.finished)keepAwake(run)})
$('#expand').onclick=()=>tiles.requestFullscreen?.().catch(()=>{})
$('#leave').onclick=closeWall
wall.oncancel=e=>{e.preventDefault();closeWall()}
$('#demo').onclick=()=>runWall(true)
$('#plan').onclick=()=>runWall(false)


function rebuild(ids){
 $('#grid').replaceChildren()
 picks=scenes.map(addPick)
 count.replaceChildren()
 for(let n=0;n<=scenes.length;n++)count.add(new Option(String(n),String(n)))
 selected=ids.map(id=>scenes.findIndex(s=>s[3]===id)).filter(i=>i>=0)
 buttons.forEach((b,i)=>{
  const [title,matches]=filters[i],n=scenes.filter(s=>matches(s[3])).length
  b.hidden=!n
  b.textContent=title+' · '+n
 })
 if(buttons[active].hidden)active=0
 $('#filters').hidden=$('#bar').hidden=!scenes.length
 $('#heading h2').textContent=scenes.length?'Выберите сцены':'Ваша коллекция'
 const status=$('#libraryStatus')
 status.textContent=!db?'Хранилище недоступно. Для разового показа выберите свой клип.':scenes.length?'':'Добавьте первое видео и отметьте кадр, который хотите увидеть ровно в полночь.'
 status.hidden=!status.textContent
 renderSelection()
}
async function initialize(){
 const ready=installedScenes()
 let mine=[]
 try{db=await openLibrary();mine=await library('getAll')}catch{db=null}
 scenes.push(...await ready,...mine.map(personalScene))
 let ids
 try{ids=JSON.parse(localStorage.getItem('wall-ids'))}catch{}
 if(!Array.isArray(ids)||ids.length&&!ids.some(id=>scenes.some(s=>s[3]===id)))ids=scenes.slice(0,2).map(s=>s[3])
 rebuild(ids)
 $('#own').disabled=false
}
async function captureFrame(v,time){
 v.pause()
 if(v.currentTime!==time)v.currentTime=time
 if(v.seeking||v.readyState<2)await new Promise((resolve,reject)=>{
  const timer=setTimeout(()=>finish(false),8000)
  function finish(ok){
   clearTimeout(timer);v.removeEventListener('seeked',check);v.removeEventListener('loadeddata',check)
   if(ok)resolve();else reject(Error('frame'))
  }
  function check(){if(!v.seeking&&v.readyState>=2)finish(true)}
  v.addEventListener('seeked',check);v.addEventListener('loadeddata',check)
  check()
 })
 if(!v.videoWidth)throw Error('frame')
 const c=document.createElement('canvas')
 c.width=480;c.height=Math.min(900,Math.round(480*v.videoHeight/v.videoWidth))
 c.getContext('2d').drawImage(v,0,0,c.width,c.height)
 return c.toDataURL('image/jpeg',.84)
}
let saving=false
modal.oncancel=e=>{if(saving)e.preventDefault()}
function busy(value){
 saving=value
 for(const el of [...controls,arm,modal.querySelector('form button')])el.disabled=value
}
$('#saveClip').onclick=async()=>{
 if(!db)return say('Нет доступа к хранилищу. Разрешите хранение данных или запустите разовый показ.')
 const title=$('#clipTitle').value.trim()
 if(!title){$('#clipTitle').focus();return say('Введите название клипа.')}
 if(saving||job||point===null||!currentFile)return
 const id=clip.personal?.id||'mine-'+crypto.randomUUID()
 const record={id,title,point,before,after,file:currentFile}
 busy(true);say('Создаём обложку и сохраняем видео…')
 try{
  record.cover=await captureFrame(video,point)
  await library('put',record)
  const ids=selected.map(i=>scenes[i][3])
  if(clip.personal)scenes[scenes.indexOf(clip)]=personalScene(record)
  else {scenes.push(personalScene(record));ids.push(id)}
  active=1;rebuild(ids)
  modal.close()
 }catch(e){
  say(e.message==='frame'?'Нет кадра для обложки. Выберите другой момент.':'Не удалось сохранить копию. Проверьте свободное место и разрешения браузера.')
 }finally{busy(false)}
}
const deletion=$('#deleteDialog')
$('#removeClip').onclick=()=>{
 $('#deleteTitle').textContent=clip.personal.title
 deletion.showModal()
}
$('#confirmDelete').onclick=async()=>{
 const id=clip.personal.id
 $('#confirmDelete').disabled=true
 deletion.close();busy(true)
 try{
  await library('delete',id)
  const ids=selected.map(i=>scenes[i][3]).filter(key=>key!==id)
  scenes.splice(scenes.indexOf(clip),1)
  rebuild(ids);modal.close()
 }catch{say('Не удалось удалить копию. Попробуйте ещё раз.')}
 finally{busy(false);$('#confirmDelete').disabled=false}
}
initialize()
