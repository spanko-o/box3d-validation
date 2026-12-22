'use strict'
const $=id=>document.getElementById(id), pad=x=>String(x).padStart(2,'0')
const W=832, H=480, hits={}, colors={event:'#ffad48',keep:'#38e8cb',yield:'#c9a0ff',ego:'#64aeff'}
const panelNames={a:'前视条件',b:'俯视轨迹',c:'生成视频'}
const contexts=Object.fromEntries(Array.from(document.querySelectorAll('canvas')).map(c=>[c.id,c.getContext('2d',{alpha:false})]))
const q=new URLSearchParams(location.search)
const kindText={pedestrian:'行人',vehicle:'车辆',bicycle:'自行车',traffic_cone:'锥桶',barrier:'隔离墩',czone_sign:'施工标志',generic_object:'其他物体'}
const roleText={event:'事件对象',keep:'普通交通',yield:'响应车辆'}
let BH=480,plates={},book,panel,frame=0,focus='',over='',token=0,ready=false,playing=false,last=0
let categories=[],catalog=[],primary=[],running=[],versions=[],actual={},group='',expanded='',subset=[],paused=matchMedia('(prefers-reduced-motion: reduce)').matches
let movie=null
const glyph=(path,n=18)=>`<svg width="${n}" height="${n}" viewBox="0 0 20 20" aria-hidden="true"><path d="${path}"/></svg>`
const image=async src=>{const i=new Image();i.src=src;await i.decode();return i}
const get=async f=>{const r=await fetch(f,{cache:f.endsWith('status.json')?'no-store':'default'});if(!r.ok)throw Error(f);return r.json()}
const sheets=tile=>Promise.all(Array.from({length:7},(_,k)=>image(tile+'-'+k+'.webp')))
function displayError(e){
  $('error').hidden=false
  $('error').textContent='场景读取失败，请刷新页面重试。'
  console.error(e)
}
function setPoster(images,ctx){
  const x=frame%3*W,y=Math.floor(frame%9/3)*H
  ctx.drawImage(images[Math.floor(frame/9)],x,y,W,H,0,0,W,H)
}
function seek(n){
  if(!ready)return
  frame=((n%57)+57)%57
  if(!$('only').checked){
    front(contexts.front,panel.rows,'front')
    bev(contexts.bev,panel.rows,'bev')
  }
  if(movie?.images)setPoster(movie.images,contexts.video)
  $('time').textContent=(frame/8).toFixed(2)+' s'
  $('frame').textContent=pad(frame+1)+' / 57'
  $('seek').value=frame
  $('seek').style.setProperty('--pct',(frame/56*100)+'%')
  const selected=panel.rows.find(r=>r.id===(over||focus))
  if(selected){
    const f=selected.frames[frame]
    $('detail').textContent=[roleText[selected.role],kindText[selected.kind]||selected.kind,selected.id,f?f[1].toFixed(2)+' m/s':'当前无轨迹'].join('　')
  }else $('detail').textContent='点选框查看对象速度'
}
function clock(now){
  if(!playing)return
  const interval=125/Number($('speed').value)
  const ticks=Math.floor((now-last)/interval)
  if(ticks>0){
    last+=ticks*interval
    seek(frame+ticks)
  }
  timer=requestAnimationFrame(clock)
}
let timer=0
function play(v){
  playing=!!v&&ready&&!document.hidden
  cancelAnimationFrame(timer)
  $('play').innerHTML=glyph(playing?'M5 4H9V16H5ZM12 4H16V16H12Z':'M6 3L17 10L6 17Z',20)
  $('play').setAttribute('aria-label',playing?'暂停':'播放')
  if(playing){
    last=performance.now()
    timer=requestAnimationFrame(clock)
  }
}
function pauseAt(n){paused=true;play(false);seek(n)}
function mode(id=''){
  expanded=id
  const panes=$('panes')
  panes.classList.toggle('expanded',!!id)
  panes.classList.toggle('videos',$('only').checked)
  for(const b of document.querySelectorAll('[data-pane]')){
    const on=b.dataset.pane===id
    b.innerHTML=`<svg width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 20 20"><path d="${on?'M2 7H7V2M13 2V7H18M2 13H7V18M18 13H13V18':'M2 7V2H7M13 2H18V7M2 13V18H7M13 18H18V13'}"/></svg>`
    b.title=on?'恢复并排':'放大'+panelNames[b.dataset.pane]
    b.setAttribute('aria-label',b.title)
    $(b.dataset.pane).classList.toggle('open',on)
  }
  if(ready)seek(frame)
}
function stats(){
  $('total').textContent=catalog.length+' 条视频'
  for(const [i,name] of categories.entries()){
    const btn=$('switcher').children[i]
    const count=catalog.filter(r=>r.category===name).length
    btn.querySelector('.num').textContent=count+' 条'
    btn.setAttribute('aria-current',name===group)
  }
}
function statusHint(i, text, hint='请稍候'){
  const suf=''
  $('waiting'+suf).hidden=false
  $('state'+suf).textContent=text
  $('hint'+suf).textContent=hint
}
async function fill(i, item){
  const st=actual[item.id], suf='', link=$('raw'+suf)
  if(movie?.tile===st.tile)return
  const current=movie={tile:st.tile}
  link.href=st.raw;link.hidden=false
  statusHint(i,'正在加载视频','加载完毕后与地图同步播放')
  try {
    const imgs=await sheets(st.tile)
    if(movie!==current)return
    current.images=imgs
    setPoster(imgs,contexts['video'+suf])
    $('waiting'+suf).hidden=true
  }catch(e){
    if(movie!==current)return
    movie=null
    statusHint(i,'预览暂不可用','可下载原片或刷新后再试')
  }
}
function scenes(target){
  group=target.category
  subset=primary
  const base=target.parent||target.scene
  const baseRow=subset.find(r=>r.scene===base)
  $('scene').replaceChildren(...subset.map((r,i)=>new Option(pad(i+1)+' / '+pad(subset.length)+'　'+r.title,r.scene)))
  $('scene').value=base
  versions=[baseRow, ...['road','reference'].flatMap(type=>catalog.filter(r=>r.parent===base&&r.comparison===type))]
  $('variants').hidden=versions.length===1
  $('variants').replaceChildren()
  for(const v of versions){
    const b=document.createElement('button')
    const text=document.createElement('span')
    text.textContent={base:'道路一',road:'道路二',reference:'道路一 · 无图'}[v.comparison]
    const dot=document.createElement('span');dot.className='dot'
    b.id={base:'standard',road:'alternate',reference:'plain'}[v.comparison]
    b.setAttribute('aria-current',target.scene===v.scene)
    b.append(text,dot)
    b.onclick=()=>{if(target.scene!==v.scene)select(v,frame)}
    $('variants').appendChild(b)
  }
  $('back').disabled=$('forward').disabled=subset.length<2
  stats()
}
async function select(target, start=0){
  const ticket=++token
  const again=book&&book.file===target.file&&ready
  play(false)
  ready=false
  if(!again){
    panel=null
    for(const ctx of Object.values(contexts)){ctx.resetTransform();ctx.fillStyle='#0c1722';ctx.fillRect(0,0,ctx.canvas.width,ctx.canvas.height)}
  }
  movie=null
  $('stage').setAttribute('aria-busy','true')
  $('play').disabled=true;$('error').hidden=true
  $('request').textContent=target.request
  $('stats').textContent=''
  $('panes').className='single'
  book=target
  focus=over=''
  mode()
  scenes(target)
  const u=new URL(location.href)
  u.searchParams.set('case',book.scene);u.searchParams.delete('f')
  history.replaceState({},'',u)
  $('descC').textContent=book.outputs[0].reference?'有参考图':'无参考图'
  const rgbPromise=fill(0,book.outputs[0])
  try{
    if(!again){
      const packet=await get(target.file)
      if(token!==ticket)return
      packet.images=await sheets(packet.tile)
      if(token!==ticket)return
      panel=packet
      plates={}
    }
    await rgbPromise
    if(token!==ticket)return
    $('yield').hidden=!panel.yielding
    $('stats').textContent=panel.city+'　·　'+panel.road+'　·　自车均速 '+panel.speed.toFixed(2)+' m/s　·　事件 '+panel.event+' 个　·　普通交通 '+(panel.keep+panel.yielding)+' 条'
    $('stage').setAttribute('aria-busy','false')
    $('play').disabled=false
    ready=true
    seek(start)
    play(!paused)
  }catch(e){if(ticket===token)displayError(e)}
}
function swap(move){
  const index=subset.findIndex(r=>r.scene===(book.parent||book.scene))
  select(subset[(index+move+subset.length)%subset.length])
}
function toggle(){paused=!paused;play(!paused)}
$('play').onclick=toggle
$('next').onclick=()=>pauseAt(frame+1)
$('prev').onclick=()=>pauseAt(frame-1)
$('seek').oninput=e=>pauseAt(Number(e.target.value))
$('speed').onchange=()=>{last=performance.now()}
$('zoom').onchange=$('trail').onchange=()=>seek(frame)
$('only').onchange=()=>mode()
$('back').onclick=()=>swap(-1)
$('forward').onclick=()=>swap(1)
$('scene').onchange=()=>select(subset.find(r=>r.scene===$('scene').value))
document.addEventListener('visibilitychange',()=>play(!paused))
for(const b of document.querySelectorAll('[data-pane]'))b.onclick=()=>mode(expanded?'':b.dataset.pane)
window.addEventListener('keydown',e=>{
  if(!ready||e.ctrlKey||e.metaKey||e.altKey||e.target.matches('select,input'))return
  if(e.key==='ArrowLeft'){e.preventDefault();pauseAt(frame-1)}
  if(e.key==='ArrowRight'){e.preventDefault();pauseAt(frame+1)}
  if(e.key==='Escape')mode()
  if(e.code==='Space'&&!e.target.matches('button')){e.preventDefault();toggle()}
})
for(const k of ['front','bev']){
  const canvas=$(k)
  function find(e){
    const rect=canvas.getBoundingClientRect()
    const ctx=contexts[k], x=(e.clientX-rect.x)*canvas.width/rect.width,y=(e.clientY-rect.y)*canvas.height/rect.height
    return hits[k]?.findLast(it=>ctx.isPointInPath(it.pos,x,y))?.id||''
  }
  canvas.onpointermove=e=>{
    if(!ready)return
    const id=find(e)
    if(id!==over){over=id;canvas.style.cursor=id?'pointer':'default';seek(frame)}
  }
  canvas.onpointerleave=()=>{over='';seek(frame)}
  canvas.onclick=e=>{const id=find(e);focus=focus===id?'':id;seek(frame)}
}
async function boot(){
  catalog=await get('catalog.json')
  primary=catalog.filter(r=>!r.parent)
  categories=[...new Set(primary.map(r=>r.category))]
  $('switcher').style.setProperty('--n',categories.length)
  for(const name of categories){
    const b=document.createElement('button')
    b.append(document.createTextNode(name))
    const count=document.createElement('span');count.className='num';b.append(count)
    const dot=document.createElement('span');dot.className='dot';b.append(dot)
    b.onclick=()=>select(primary.find(r=>r.category===name))
    $('switcher').appendChild(b)
  }
  const id=q.get('case')
  const initial=catalog.find(r=>r.scene===id)||catalog[Number(id)-1]||catalog[0]
  paused=paused||q.has('f')
  actual=await get('status.json')
  select(initial,Math.max(0,Math.min(56,parseInt(q.get('f'),10)||0)))
}
boot().catch(displayError)
