'use strict'
const $=id=>document.getElementById(id)
const {items,cases}=gallery
function sprite(n){
  const x=n%9, y=Math.floor(n/9)
  return `<div class="item" aria-hidden="true"><img src="./library.jpg" alt="" style="left:${-100*x}%;top:${-16600*y/139}%;--origin:${100*(x+.5)/9}% ${100*(166*y+69.5)/996}%"></div>`
}
const video=document.querySelector('video'), canvas=document.querySelector('canvas'), ctx=canvas.getContext('2d')
const labels=['解除固定','离车','触地']
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
let current, frame=-1, requested=0, pending=true
const allButtons=(id,n)=>Array.from($(id).children).forEach((b,i)=>b.setAttribute('aria-pressed',String(i===n)))
$('cases').innerHTML=cases.slice(0,3).map((c,i)=>`<button data-case="${i}">${sprite(items.findIndex(x=>x[1]===c.file))}<b>${i===0?'车顶滑落':c.title}</b><small>${c.mount}</small><span class="number">0${i+1}</span></button>`).join('')
function draw(t){
 if(pending || video.readyState<2)return
 const f=Math.max(0,Math.min(56,Math.floor(t*10+.0001)))
 const [x,y]=current.focus[f], w=current.width, h=w*canvas.height/canvas.width
 const left=Math.max(0,Math.min(video.videoWidth-w,x-w/2)), top=Math.max(0,Math.min(video.videoHeight-h,y-h/2))
 ctx.drawImage(video,left,top,w,h,0,0,canvas.width,canvas.height)
 frame=f
 $('frame').textContent=String(f+1).padStart(2,'0')+' / 57'
 $('elapsed').textContent=(f/10).toFixed(1)
 $('seek').value=f
 $('seek').style.setProperty('--fill',100*f/56+'%')
 const [a,b,c]=current.frames
 $('phase').textContent=f<a?'随车行驶':f<b?'已解除固定':f<c?'离车下落':'触地后'
 allButtons('events',current.frames.indexOf(f))
}
function seek(f){
 if(pending)return
 video.pause()
 requested=Math.max(0,Math.min(56,Math.round(f)))
 video.currentTime=(requested+.25)/10
}
function tick(){
 if(!video.paused&&!video.seeking&&!pending) {
   const t=video.currentTime
   if(Math.floor(t*10)!==frame)draw(t)
 }
 requestAnimationFrame(tick)
}
function toggle(){
 if(video.error){load(cases.indexOf(current));return}
 if(pending)return
 if(video.paused)video.play().catch(()=>{});else video.pause()
}
function controls(){
 const paused=video.paused
 $('toggle').querySelector('use').setAttribute('href',paused?'#play':'#pause')
 $('toggle').setAttribute('aria-label',paused?'播放':'暂停')
 $('overlay').querySelector('use').setAttribute('href',paused?'#play':'#pause')
}
function load(n){
 current=cases[n]
 pending=true
 const options=[0,3,4], group=options.includes(n)?0:n
 allButtons('cases',group)
 $('variants').hidden=group!==0
 $('variants').innerHTML=group===0?options.map(j=>`<button data-variant="${j}" aria-pressed="${j===n}">${cases[j].title}</button>`).join(''):''
 video.setAttribute('aria-label',current.mount+' · '+current.title+'掉落')

 frame=-1; requested=0
 $('status').hidden=false
 $('status').textContent='正在加载视频…'
 $('phase').textContent=current.title
 $('caption').textContent=current.desc
 $('frame').textContent='– / 57'
 ctx.clearRect(0,0,canvas.width,canvas.height)
 $('events').innerHTML=current.frames.map((f,i)=>`<button data-f="${f}">${labels[i]}<span>${(f/10).toFixed(1)} s</span></button>`).join('')
 document.querySelector('.ticks').innerHTML=current.frames.map(f=>`<i style="left:${100*f/56}%"></i>`).join('')
 video.pause()
 video.muted=true
 video.src='./'+current.file+'.webm?v=early2'
 video.defaultPlaybackRate=Number($('rate').value)
 video.load()
}
video.addEventListener('loadeddata',()=>{
 pending=false
 $('status').hidden=true
 video.playbackRate=Number($('rate').value)
 draw(video.currentTime)
 if(!reduced)video.play().catch(()=>{})
})
video.addEventListener('error',()=>{
 $('status').hidden=false
 $('status').textContent='无法播放视频，点击重试'
})
$('status').onclick=()=>{if(video.error)toggle()}
video.addEventListener('seeked',()=>draw(video.currentTime))
video.addEventListener('pause',()=>{controls();if(!video.seeking)draw(video.currentTime)})
video.addEventListener('play',controls)
$('overlay').onclick=$('toggle').onclick=toggle
$('rate').onchange=()=>video.playbackRate=Number($('rate').value)
$('seek').oninput=e=>seek(+e.target.value)
$('prev').onclick=()=>seek((video.seeking?requested:frame)-1)
$('next').onclick=()=>seek((video.seeking?requested:frame)+1)
$('events').onclick=e=>{const b=e.target.closest('button');if(b)seek(+b.dataset.f)}
$('variants').onclick=e=>{const b=e.target.closest('button');if(b)load(+b.dataset.variant)}
$('cases').onclick=e=>{const b=e.target.closest('button');if(b)load(+b.dataset.case)}
if('requestVideoFrameCallback' in video){
 const onFrame=(_,meta)=>{
  if(!video.paused&&!video.seeking&&!pending)draw(meta.mediaTime)
  video.requestVideoFrameCallback(onFrame)
 }
 video.requestVideoFrameCallback(onFrame)
}else tick()
load(0)
const groups=['全部',...new Set(items.map(a=>a[2]))]
let group=0
$('groups').innerHTML=groups.map((g,i)=>`<button data-g="${i}">${g}</button>`).join('')
function filter(){
 const keyword=$('query').value.trim().toLowerCase()
 allButtons('groups',group)
 let count=0,clips=0
 $('grid').innerHTML=items.map(([name,kind,g,num,mass],i)=>{
     if((group && groups[group]!==g)||!(name+' '+kind).includes(keyword))return ''
     count++;clips+=num
     return `<div class="tile" title="${name} · 标称质量 ${mass} kg">${sprite(i)}<b>${name}</b><small>${num} 条片段</small></div>`
 }).join('')
 $('result').textContent=count?`${count} 种货物　·　${clips.toLocaleString('en-US')} 条片段`:'没有匹配的货物，请更换分类或搜索词。'
}
$('groups').onclick=e=>{const b=e.target.closest('button');if(b){group=+b.dataset.g;filter()}}
$('query').oninput=filter
filter()
