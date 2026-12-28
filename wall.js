const wall=$('#wall'),tiles=$('#tiles'),count=$('#count')
let selected=[0,1],run
for(let n=0;n<=scenes.length;n++)count.add(new Option(String(n),String(n)))
try{
 const ids=JSON.parse(localStorage.getItem('wall-scenes'))
 if(Array.isArray(ids)&&ids.every(i=>Number.isInteger(i)&&scenes[i]))selected=[...new Set(ids)]
}catch{}
const picks=Array.from(document.querySelectorAll('.card'),(card,i)=>{
 const box=document.createElement('div'),pick=document.createElement('button')
 box.className='choice';pick.className='pick'
 card.replaceWith(box);box.append(card,pick)
 pick.setAttribute('aria-label','Выбрать «'+scenes[i][1]+'»')
 pick.onclick=()=>{
  selected=selected.includes(i)?selected.filter(j=>j!==i):[...selected,i]
  renderSelection()
 }
 return pick
})
const memes=new Set(['leo','swamp','helm','fry','wolf','snow','winter','pooh','ogre','penguins','pilot','moon','flight','cold','aziz','emu'])
const fresh=new Set(['flight','cold','aziz','emu','win'])
const foreignRU=new Set(['pilot','ogre','penguins','ice','scooby','moon',...fresh])
const greetings=new Set(['rain','venkman','frost','lights','journey','night','summer','tale','win'])
const filters=[
 ['Все',()=>true],
 ['Новинки',id=>fresh.has(id)],
 ['Зарубежные на русском',id=>foreignRU.has(id)],
 ['Мемы',id=>memes.has(id)],
 ['Поздравления и подарки',id=>greetings.has(id)],
 ['Семья и друзья',id=>id==='ice'||id==='scooby']
]
let active=0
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
 try{localStorage.setItem('wall-scenes',JSON.stringify(selected))}catch{}
}
count.onchange=()=>{
 const visible=visibleIndices()
 selected=[...new Set([...selected,...visible,...scenes.keys()])].slice(0,+count.value)
 renderSelection()
}
renderSelection()

function makeTile(index,order,session){
 const scene=scenes[index],f=replacements.get(scene[3])
 const tile=document.createElement('div')
 tile.innerHTML='<div class="movie"><video playsinline preload="auto"></video><span></span></div><div class="caption"><div></div><button></button></div>'
 tiles.append(tile)
 const v=tile.querySelector('video'),speaker=tile.querySelector('button'),label=tile.querySelector('span')
 tile.querySelector('.caption div').textContent=f?f.name:scene[1]
 v.poster='covers/'+scene[0]+'.jpg'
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
  const saved=readTiming(timingKey(scene,f))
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
