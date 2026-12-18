'use strict'
const $=id=>document.getElementById(id),list=sel=>Array.from(document.querySelectorAll(sel))
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const icon=id=>`<svg aria-hidden="true" class="ico"><use href="#${id}"/></svg>`
const sec=t=>Number(t.toFixed(3))+' s'
const initURL=new URL(location.href)
const names=['自然语言需求','事件程序','选路与执行','模型输入','视频生成']
const docs=['查看原文','查看程序','查看计划','查看清单','查看规格']
const explanation={
12:['行人 / 行人 / 行人','三人向右过街，其中一人停步再继续。','给三人设置不同步速。P2 停稳后等待半秒再走，其余两人继续前行。','看 P2 是否停步，另外两人能否各自保持原来的步速。'],
16:['领头人 / 行人 / 行人 / 行人 / 末位行人','五人错峰向右过街，末位跟随领头人。','五人各走一条轨迹。P3、P4 错时出发，P5 等领头人走出 1.5 米后再跟上。','比较人群的步速和间距，观察最后一人何时跟上。'],
21:['厢式车 / 行人','行人在厢式车后等候两秒，再向左走出。','把行人放在停靠的厢式车后，确保起步前完全被挡住。行人迈步后还要走一段才露出。','观察行人先被车遮住、再从车侧走出的过程。'],
26:['厢式车 / 行人 / 轿车','行人从车后现身，来车在横道前停车。','行人从厢式车后向左走。起步 1.62 秒后，轿车开始减速，目标速度降为零。','检查行人何时露出，轿车有没有在到达横道前减速停车。'],
R14:['越野车','越野车尾门上的备胎脱落，车辆继续行驶。','历史案例沿用载车轨迹。在车上绑定初态参考图，并在对象文本里描述备胎松脱、落地和尾门空出的过程。','观察备胎与尾门分离后是否在路面继续运动，尾门上有无残留。'],
31:['狗 / 轿车','狗先通过，轿车在交点前减速。','GPT 创建狗和轿车两个对象，分别指定横穿和直行路线。轿车先减速让行，再恢复车速。','检查轿车减速后，狗是否已从车前通过，再观察轿车何时恢复车速。'],
33:['狗','横穿途中停稳 0.4 秒后再走。','先把目标速度设为零，等狗真正停稳后再计时。这样停留时间不会被减速过程占用。','对照停稳和重新起步两个时刻，观察腿部动作和身体位移。'],
35:['第一只猪 / 第二只猪','先后起步，两只小猪各有轨迹。','同一张参考图绑定两个对象 ID。第一只先走，第二只延迟出发，各自采用独立速度。','观察两只小猪的起步顺序、个体数量和运动方向。'],
36:['大象','横穿路口时为长体型预留空间。','按参考库中 4.7 米的长度设置对象框。选择宽度足够的横道，检查前沿位置和位移。','检查长体型通过横道时的尺度、朝向与步态。'],
42:['载车','第 2 秒掉落，之后车顶空出。','只创建载车。把带床垫的初始照片绑到车上，到指定时刻将滑落和车顶空出的要求写入对象文本。','第 2 秒是文字要求。查看床垫实际脱离、落地的时间，以及车顶是否还有残留。'],
44:['厢式车','先完成并线，再让梯子掉落。','并线完成后再等 0.32 秒，才写入梯子滑落描述。梯子没有单独的框或参考图。','观察梯子是否在并线后滑落，掉落后车顶是否空出。'],
52:['施工牌 / 锥桶 / 锥桶 / 厢式车','施工设施固定，厢式车先减速再通过。','三个静止设施分别占用对象 ID。厢式车沿相邻车道减速通过，四个对象都只绑定文本。','检查施工牌与两个锥桶的形状和数量，以及厢式车是否减速。'],
54:['导向牌 / 锥桶 / 轿车','在接近施工导向牌前完成并线。','为导向牌绑定左箭头拖车图，锥桶与轿车只给文本。让轿车提前离开右侧车道。','检查并线完成的位置。箭头形态和闪烁效果要在画面中单独确认。'],
55:['锥桶 / 锥桶 / 锥桶 / 隔离栏 / 压路机 / 轿车','右侧作业，左侧车辆正常通过。','设置四个静止设施和两条独立的行驶轨迹。压路机低速作业，轿车从旁边通过。','检查设施是否稳定、压路机是否缓慢前行，以及两车的通行关系。'],
61:['起重机 / 轿车','轿车从相邻车道超越移动起重机。','用不同初始位置与速度实现超越。要求两车都在移动，轿车最终完整超过起重机。','检查起重机方向、车身尺度和轿车超越过程。'],
62:['清扫车 / 轿车','后车接近清扫车后减速。','使用两车中心距离作为触发条件。何时减速取决于执行时两车的相对位置。','观察轿车是否减速跟随，清扫车的外观和速度是否稳定。'],
65:['平地机','完成右移后再降速。','给长车身留出 4.2 秒变道时间。确认进入右侧车道后，等待 0.25 秒再降速。','检查长车身变道的连续性以及降速次序。'],
66:['翻斗车 / 轿车','翻斗车起步，轿车从旁边超过它。','把翻斗车设置为静止，1.3 秒后起步。相邻车道安排速度更快的轿车从后方驶来。','观察工程车起步时刻和两车的前后关系。']
}
let info=null,data=null,movies={},catalog=[],frame=0,stage=1,boxes=true,playing=false,timer,job=0,ready=false,controller
const key=o=>`<b class="key" style="--tag:${o.color}">${o.id}</b>`
const label=t=>`<div class="eyebrow">${t}</div>`
const mapRoute={X:'左向右横穿',B:'遮挡车位',W:'右向左横穿',C:'行驶车道',L:'左侧',R:'右侧'}
function actor(o,i,type){
 const name=info[0].split(' / ')[i],d=o.draft||[]
 const photo=o.ref?`<button class="thumb" data-img="${i}" title="查看绑定给 ${o.id} 的参考图"><span>${o.ref.role==='initial_state'?'初态图':'参考图'}</span><img alt="${name}参考图" src="./${data.num}/${o.ref.img}"></button>`:'<span class="trailing">仅文本</span>'
 let detail=`<span class="desc">${d[4]?d[4]+' m/s':'静止'}</span>${photo}`
 if(type==='plan')detail=`<span class="desc">${mapRoute[d[2]]||d[2]} → ${o.route}</span><span class="trailing">${o.distance.toFixed(1)} m</span>`
 if(type==='text')detail=photo
 if(type==='size')detail=`<span class="trailing">${o.size.join(' × ')} m</span>`
 return `<div class="actorline">${key(o)}<strong>${name}</strong>${detail}</div>`
}
const roles=type=>data.actors.map((o,i)=>actor(o,i,type)).join('')
function actionText(action){
 if(!action)return [12,33].includes(data.num)?'已停稳':'并线完成'
 const [kind,id,n,t]=action
 if(kind==='change')return id+' '+(n==='R'?'右移':n==='L'?'左移':n==='C'?'并入中间车道':'并入 '+n)+' · '+t+' s'
 if(kind==='say')return '为 '+id+' 写入掉落描述'
 return id+(n===0?' 停下':' 目标速度 '+n+' m/s')
}
function condition(c){
 switch(c[0]){
  case 'time':return sec(c[1])
  case 'near':return c[1]+' 与 '+c[2]+' 接近至 '+c[3]+' m'
  case 'settled':return '并线完成 '+c[2]+' s 后'
  case 'rest':return '停稳 '+c[2]+' s 后'
  case 'distance':return c[1]+' 走出 '+c[2]+' m'
  case 'after':return (c[1]==='out'?'行人起步 ':c[1]==='g1'?'停稳 ':'掉落提示 ')+c[2]+' s 后'
 }
 return esc(c.join(' '))
}
function actions(){
 const r=data.walk?data.plan.events.filter(e=>e[2].length):data.draft[3]
 if(!r.length)return '<div class="summary">沿初始路径和速度执行，无额外事件触发。</div>'
 return r.map(([tag,c,acts])=>{
  const i=data.events.findIndex(e=>e.id===tag)
  return `<button class="action" data-ev="${i}" title="跳到实际触发帧"><span class="when">${condition(c)}</span>${icon('arrow')}<span>${actionText(acts[0])}</span></button>`
 }).join('')
}
const historicalNames=['场景描述','载车条件','历史轨迹','模型输入','视频生成']
const labels=list('#flow button span').map(x=>x.innerHTML)
function layoutType(d){
 const historic=['场景描述','载车条件','历史轨迹']
 const details=['说明掉落事件','绑定初态与描述','回放道路与运动']
 list('#flow button span').forEach((el,i)=>{
  el.innerHTML=d.historic&&i<3?`<b><i>0${i+1}</i>${historic[i]}</b><small>${details[i]}</small>`:labels[i]
 })
 document.querySelector('.request b').textContent=d.historic?'场景说明':'用户输入'
 document.querySelector('.strap h2').textContent=d.historic?'历史案例 · 尾门备胎脱落':'从一句话到可控驾驶视频'
 $('guide').classList.toggle('crowd',!!d.walk)
}
function guide(){
 const d=data,s=d.stats
 list('#flow button').forEach((el,i)=>el.setAttribute('aria-pressed',String(i===stage)))
 $('guideTitle').innerHTML=`<i>0${stage+1}</i>${(d.historic?historicalNames:names)[stage]}`
 $('source').innerHTML=icon('code')+(d.historic?['查看描述','查看绑定','查看轨迹','查看清单','查看规格'][stage]:d.walk&&stage===1?'查看程序':docs[stage])
 const html=[
 ()=>`<p>从原文提取参与者、运动关系和先后顺序。GPT 按需创建对象，组合动作和触发条件。样例按事件类别归档，编排时无需先选交互模板。</p>
 ${label('交互要求')}<div class="summary">${info[1]}</div>
 ${label('引擎采用的尺寸 · 长 × 宽 × 高')}${roles('size')}`,
 ()=>`<p>${info[2]}</p>${label('对象与初速度')}${roles('draft')}${label('计划触发条件与动作')}${actions()}`,
 ()=>`<p>在 nuPlan 中寻找合适的道路和自车轨迹。给每个对象分配车道或横道，以 32 Hz 执行程序。检查动作顺序、间距与可见性，不合适就换路段或位置重试。</p>
 <div class="stats"><div><strong>${s.tried}</strong>条候选记录</div><div><strong>${s.roads}</strong>个道路窗口</div><div><strong>${s.ready}</strong>条可选方案</div></div>
 ${label('路线匹配与行程')}${roles('plan')}
 <p>本次选用${d.city}的 ${d.road} 路段。框间最小距离为 ${d.gap} m。</p>`,
 ()=>`<p>每帧提供纯 HDMap、相机、自车位姿与 3D 框。用同一个 ID 绑定该对象的文本和可选参考图。</p>
 ${label('对象绑定')}${roles('text')}
 <p>${[42,44].includes(d.num)?'掉落只写进载车文本，没有给掉落物单独的框或图。':'BEV 和叠框图用于检查。关掉“叠框”可以查看输入底图。'}</p>
 <button class="link" id="inputDemo">${boxes?'查看纯 HDMap':'恢复叠框预览'} ${icon('arrow')}</button>`,
 ()=>`<p>视频模型根据道路结构、对象轨迹和图文条件生成前视画面。可以在同一时刻对照轨迹和生成结果。</p>
 ${label('本次生成')}<div class="stats"><div><strong>832 × 480</strong>分辨率</div><div><strong>57</strong>帧</div><div><strong>8</strong>fps</div></div>
 ${label('看画面时重点检查')}<div class="summary">${info[3]}</div><p><button class="link" id="seeMovie">放大成片 ${icon('open')}</button></p>`
 ]
 if(d.walk){
  html[2]=()=>`<p>沿用首轮选中的真实路段，调整行人的起点、步速和触发条件。在 32 Hz 下重算轨迹，复核间距、时序和遮挡。</p>
  ${label('路线与行程')}${roles('plan')}<p>${d.city} · ${d.road}，最小框距 ${d.gap} 米。</p>`
 }
 if(d.historic){
  html[0]=()=>`<p>这条历史样例用于观察后视跟车场景中的备胎脱落。保留原始车辆运动和当时的输入条件。</p>${label('事件要求')}<div class="summary">${info[1]}</div>${label('载车尺寸 · 长 × 宽 × 高')}${roles('size')}`
  html[1]=()=>`<p>${info[2]}</p>${label('对象与图像')}${roles('text')}${label('控制方式')}<div class="summary">只给载车一个框。备胎没有独立轨迹，也没有逐帧掉落指令。</div>`
  html[2]=()=>`<p>使用原始载车、相机与自车轨迹，按历史位姿和匹配到的道路地图重建 BEV。</p>${label('三维框轨迹')}${roles('size')}<p>前视投影和 BEV 都追踪同一辆越野车，画面中的备胎运动由视频模型生成。</p>`
 }
 $('detail').innerHTML=html[stage]()
 if($('inputDemo'))$('inputDemo').onclick=toggleLayer
 if($('seeMovie'))$('seeMovie').onclick=()=>zoom(true)
 $('guide').classList.toggle('many',d.actors.length>4)
}
function specificEvidence(d){
 if(d.historic){
  $('evidence').innerHTML=`<div class="proof"><h3>备胎如何脱落？</h3><p>初态参考图给出越野车及尾门上的备胎，对象文本要求备胎离开尾门、落地后滚动。点击回放可对照同一时刻的载车框和画面。</p><button class="link" data-frame="27">查看约 3.4 秒的画面 ${icon('arrow')}</button></div><div class="aside"><h3>历史补充案例</h3><p>R14 来自此前的正后方跟车实验。这里展示保存下来的输入和结果，未使用本轮 GPT 场景程序或候选选路记录。</p></div>`
  return
 }
 const occ=d.occlusion[0],times=d.events
 let fact,jumps=[]
 if(occ){
  fact=`行人从 ${sec(occ.trigger/8)} 开始移动，在 ${sec(occ.clear_from/8)} 达到可见判据。起步和从车后露出分别检查。`
  if(d.num===26)fact+=' 去掉轿车减速指令后，对照轨迹在 '+sec(d.noBrake)+' 首次发生框重叠。'
  jumps=[[occ.trigger,'行人起步'],[occ.clear_from,'查看露出']]
 }else if(d.num===12){
  fact='P2 在 '+sec(times[1].seconds)+' 停稳，等待半秒后重新迈步。另外两名行人按各自步速继续前行。'
  jumps=[[times[1].frame,'停稳'],[times[2].frame,'继续行走']]
 }else{
  fact='P3 和 P4 按时间起步。P5 等领头人位移达到 1.5 米再出发，实际触发时刻为 '+sec(times[2].seconds)+'。'
  jumps=[[times[0].frame,'第三人起步'],[times[2].frame,'末位起步']]
 }
 $('evidence').innerHTML=`<div class="proof"><h3>${occ?'起步和露出相隔多久？':'行人怎样错开步伐？'}</h3><p>${fact}</p><div class="jump">${jumps.map(([f,t])=>`<button data-frame="${f}" class="link">${t} ${icon('arrow')}</button>`).join('')}</div></div>
 <div class="aside"><h3>后续编排建议 · 行人优先近景</h3><p>优先选择离自车较近的横道和遮挡点。让行人起步、停步或从车后露出时占据更多画面，同时保留正常体型、自然步速和完整的遮挡过程。</p></div>`
}
function comparison(){
 const c=data.compare,d=data
 if(d.walk||d.historic)return specificEvidence(d)
 const band=(road,rec,ok)=>`<div class="band">
 <span class="name">${ok?'最终路段':'首个候选'} <em>${road}</em></span>
 <div class="range"><i style="left:${rec.enter*20}%;width:${(rec.exit-rec.enter)*20}%"></i><b style="left:${rec.arrival*20}%"></b></div>
 <span class="verdict ${ok?'pass':''}">${ok?'狗先通过':'车先通过'}</span></div>`
 if(c){
  $('evidence').innerHTML=`<div class="proof"><div class="prooftitle"><h3>怎样从轨迹判断轿车是否让行？</h3><div class="legend"><span>狗占用交点</span><span>车头到达</span></div></div>
  <div class="axis"><div>${Array.from({length:6},(_,i)=>`<span>${i} s</span>`).join('')}</div></div>
  ${band(c.rejected,c.before,false)}${band(d.road,c.after,true)}
  <p>两次都执行了减速。首个候选中，车先于狗通过交点。最终路段里，狗在 ${c.after.exit.toFixed(2)} 秒离开，车头在 ${c.after.arrival.toFixed(2)} 秒到达。</p></div>
  <div class="aside"><h3>去掉减速指令会怎样？</h3>
  <p>保持狗的轨迹不变，只撤销轿车的减速指令。对照轨迹中，两者的框在 <strong>${c.ablation.ablated.contact_s} 秒</strong>开始重叠。原方案全程至少相距 <strong>${d.gap.toFixed(2)} 米</strong>。</p>
  <button class="link" data-frame="18">定位原方案 2.25 秒 ${icon('arrow')}</button></div>`
 }else{
  const st=d.stats
  $('evidence').innerHTML=`<div class="proof"><div class="prooftitle"><h3>怎样匹配真实路段？</h3><span>nuPlan · ${d.city}</span></div>
  <div class="sequence">${[st.roads+' 个道路窗口',st.tried+' 条候选记录',st.ready+' 条可选方案','选中 '+d.road].map(s=>'<b>'+s+'</b>').join(icon('arrow'))}</div>
  <p>执行器把相对位置、路线意图和触发条件换成可计算的轨迹。检查语义、动作顺序、间距与可见性后，再结合成批案例的道路分配结果选出路段。</p></div>
  <div class="aside"><h3>这条轨迹检查了什么？</h3><p>${esc(d.idea)} 最小框距为 <strong>${d.gap.toFixed(2)} 米</strong>，每个新增对象至少有 <strong>${d.clear} 帧</strong>清晰可见。</p>
  <button class="link" id="auditBtn">查看执行记录 ${icon('arrow')}</button></div>`
  $('auditBtn').onclick=()=>source(2)
 }
}
function show(title,html){
 $('modTitle').textContent=title;$('contents').innerHTML=html;$('modal').showModal();$('contents').scrollTop=0
}
function source(idx){
 const d=data
 const code=s=>'<pre>'+esc(s)+'</pre>'
 const text=s=>'<p>'+esc(s)+'</p>'
 const section=s=>'<h4>'+esc(s)+'</h4>'
 const details=[
 ()=>section('原始请求')+text(d.text)+section('编排要点')+text(d.idea)+text('六类长尾事件用于整理样例。编排时由 GPT 组合对象、路径、触发条件和动作。'),
 ()=>section('programs.py · 第 '+d.num+' 条程序节选')+text('role 定义对象、路线意图、初始位置与速度，when 组合触发条件和动作。位置和车道会在选路时调整。')+code(d.program.join('\n\n'))+section('场景描述')+text(d.draft[1]),
 ()=>section('道路与候选')+text(d.source+'.json 中有 '+d.stats.tried+' 条候选记录。最终选中 '+d.city+' '+d.road+'，自车行驶 '+d.ego_m+' 米。')+section('执行时刻 · 32 Hz')+code(d.events.map(e=>e.seconds+' s   '+e.id+'   '+actionText(e.do[0])).join('\n')||'没有额外触发事件')+section('对象 · 轨迹与清晰帧')+code(d.actors.map(o=>o.id+'   '+o.route+'   '+o.distance.toFixed(2)+' m   '+o.visible+' / 57 帧').join('\n'))+section('plan.json · 道路适配后的程序')+code(Object.entries(d.plan).map(([k,v])=>k+' = '+JSON.stringify(v)).join('\n\n')),
 ()=>section('inference.jsonl · 全局文本')+text(d.prompt)+section('对象文本与参考绑定')+d.actors.map((o,i)=>actor(o,i,'text')+text(o.caption)).join('')+section('几何与时序')+text('纯 HDMap、相机、真实自车轨迹、逐帧三维框。57 帧，832 × 480，8 fps。首末采样点相距 7 秒。')+([42,44].includes(d.num)?text('掉落时刻写入载车文本，没有额外的逐帧掉落开关。'):''),
 ()=>section('视频生成参数')+text('832 × 480，57 帧，8 fps，采样 50 步，CFG 5，几何 CFG 1，种子 42。')+section('回放说明')+text('当前播放已选成片的逐帧预览。地图与视频按同一帧号显示，事件刻度标注程序执行时间。')+text(info[3])
 ]
 if(d.walk){
  details[1]=()=>section('行人重排 · 实际执行的事件程序')+text('每个对象拥有独立的 ID、路线和初速度。事件由触发条件和动作组成。下列数值来自本次重排后的计划。')+code(d.plan.actors.map(a=>JSON.stringify(a)).join('\n'))+section('事件规则')+code(d.plan.events.map(e=>JSON.stringify(e)).join('\n'))+section('场景描述')+text(d.plan.scene)
 }
 if(d.historic){
  details[0]=()=>section('历史场景描述')+text(d.prompt)
  details[1]=()=>section('整车初态参考')+roles('text')+text(d.actors[0].caption)
  details[2]=()=>section('载车 A · 局部平面轨迹，单位为米')+text('历史记录覆盖 57 帧，每隔 8 帧列出一个坐标点。')+code(d.actors[0].xy.map((p,i)=>i%8===0?sec(i/8)+'    '+JSON.stringify(p.slice(0,2)):'').filter(Boolean).join('\n'))
  details[3]=()=>section('历史全局文本')+text(d.prompt)+section('对象文本与载车初态图')+roles('text')+text(d.actors[0].caption)
  details[4]=()=>section('历史视频生成参数')+text('832 × 480，57 帧，8 fps，采样 50 步，CFG 5，几何 CFG 1，种子 '+d.seed+'。')+section('回放说明')+text(info[3])
 }
 show((d.historic?historicalNames:names)[idx],details[idx]())
}

async function readFrames(id,k,signal){
 const res=await fetch('./'+id+'/'+k+'.bin',{signal})
 if(!res.ok)throw Error('无法加载预览')
 const raw=await res.arrayBuffer(),view=new DataView(raw),frames=[]
 let cursor=0
 while(cursor<view.byteLength){
  const size=view.getUint32(cursor,true)
  cursor+=4
  if(size<12||cursor+size>view.byteLength)throw Error('帧索引无效')
  frames.push(new Uint8Array(raw,cursor,size))
  cursor+=size
 }
 if(frames.length!==57)throw Error('帧数有误')
 return frames
}
const frameLinks=frames=>frames.map(bytes=>URL.createObjectURL(new Blob([bytes],{type:bytes[0]===255?'image/jpeg':'image/webp'})))
function release(){
 for(const series of Object.values(movies))for(const url of series)URL.revokeObjectURL(url)
}
function attribution(o){
 const a=o.ref.credit
 const link=(url,t)=>'<a style="color:#2453b9" target="_blank" rel="noopener noreferrer" href="'+esc(url)+'">'+esc(t)+'</a>'
 return '<p>图源　'+link(a.url,a.name)+(a.link?'　'+link(a.link,a.license):'')+(a.edit?'　'+esc(a.edit):'')+'</p>'
}
function showRef(i){
 const o=data.actors[i]
 show(o.id+' · '+(o.ref.role==='initial_state'?'初态参考图':'外观参考图'),`<img class="reference" src="./${data.num}/${o.ref.img}" alt="${o.id} 参考图"><p>${esc(o.caption)}</p>${attribution(o)}`)
}
const read=async(path,signal)=>{const r=await fetch('./'+path,{signal});if(!r.ok)throw Error('读取失败 '+path);return r.json()}
function draw(){if(data)drawBEV($('bird'),data,frame,true)}
function paint(f){
 if(!ready)return
 frame=f
 $('map').src=movies[boxes?'map':'road'][f];$('rgb').src=movies.rgb[f]
 $('now').textContent=(f/8).toFixed(2);$('seek').value=f;$('seek').style.setProperty('--pct',f/56*100+'%')
 draw()
 const active=data.events.findLastIndex(e=>e.frame<=f)
 list('#eventbar button').forEach((b,i)=>b.classList.toggle('on',active===i))
}
function toggleLayer(){
 boxes=!boxes
 $('toggle').setAttribute('aria-pressed',String(boxes));$('mapname').textContent=boxes?'HDMap + 3D 框':'纯 HDMap'
 if(stage===3&&data)guide()
 paint(frame)
}
function run(value){
 clearTimeout(timer);playing=!!(value&&ready)
 $('playPause').innerHTML=icon(playing?'pause':'play');$('playPause').setAttribute('aria-label',playing?'暂停':'播放')
 if(!playing)return
 function step(){
  if(!playing)return
  if(!document.hidden&&!$('modal').open)paint((frame+1)%57)
  timer=setTimeout(step,125/Number($('speed').value))
 }
 timer=setTimeout(step,125/Number($('speed').value))
}
function seek(f){run(false);paint(f)}
function zoom(single=false){
 const big=!$('stage').classList.contains('big')||single
 $('stage').classList.toggle('big',big);$('stage').classList.toggle('solo',big&&single)
 document.body.classList.toggle('max',big)
 $('expand').innerHTML=icon(big?'close':'open')+(big?'还原':'放大')
 draw()
}
function choose(n){
 stage=n
 if(data)guide()
 list('#flow button').forEach((el,i)=>el.setAttribute('aria-pressed',String(i===n)))
}
function setURL(id){
 const url=new URL(location.href)
 url.searchParams.set('case',id);history.replaceState(null,'',url)
}
async function switchCase(id){
 const n=++job
 if(controller)controller.abort()
 controller=new AbortController()
 const signal=controller.signal
 run(false);ready=false;frame=0;release();movies={};data=null
 $('pick').value=id;$('wait').hidden=false;$('wait').textContent='加载回放…'
 $('detail').replaceChildren();$('eventbar').replaceChildren();$('evidence').replaceChildren();$('marks').replaceChildren()
 $('source').disabled=true;$('guideTitle').textContent='';$('sentence').textContent='正在读取场景…';$('category').textContent='';$('city').textContent=''
 $('seek').value=0;$('now').textContent='0.00';$('seek').style.setProperty('--pct','0%')
 try{
  const load=k=>read(id+'/'+k+'.json',signal)
  const d=await load('data')
  if(n!==job)return
  data=d;info=explanation[id];layoutType(d)
  $('sentence').textContent=d.text;$('category').textContent=d.category
  $('city').textContent=d.city+' · '+(d.historic?'历史案例':d.road)
  $('source').disabled=false
  $('eventbar').innerHTML=d.events.length?'<span title="以 32 Hz 执行，点击跳到对应的 8 fps 采样帧">实际触发 · 32 Hz</span>'+d.events.map((e,i)=>`<button data-ev="${i}" title="程序执行时刻 ${e.seconds} s">${sec(e.seconds)}　${actionText(e.do[0])}</button>`).join(''):'<span>按初始运动状态连续执行，全程没有额外触发事件。</span>'
  if(d.historic)$('eventbar').innerHTML='<span>历史载车轨迹 · 无独立掉落物框</span>'
  $('marks').innerHTML=d.events.map(e=>`<i style="left:${100*e.frame/56}%"></i>`).join('')
  guide();comparison();draw();setURL(id)
  const [map,road,rgb]=await Promise.all(['map','road','rgb'].map(k=>readFrames(id,k,signal)))
  if(n!==job)return
  if([map,road,rgb].some(v=>v.length!==57))throw Error('预览不完整')
  movies={map:frameLinks(map),road:frameLinks(road),rgb:frameLinks(rgb)};ready=true;paint(0);$('wait').hidden=true
  run(!matchMedia('(prefers-reduced-motion: reduce)').matches)
 }catch(e){
  if(n!==job)return
  console.error(e);$('wait').innerHTML='<button id="retry">加载失败，点击重试</button>'
  $('retry').onclick=()=>switchCase(id)
 }
}
function cycle(delta){
 const index=catalog.findIndex(r=>r.id===$('pick').value)
 switchCase(catalog[(index+delta+catalog.length)%catalog.length].id)
}
$('toggle').onclick=toggleLayer
$('expand').onclick=()=>zoom(false)
$('largeVideo').onclick=()=>zoom(true)
$('pick').onchange=e=>switchCase(e.target.value)
$('prev').onclick=()=>cycle(-1)
$('next').onclick=()=>cycle(1)
$('source').onclick=()=>source(stage)
$('dismiss').onclick=()=>$('modal').close()
$('modal').onclick=e=>{if(e.target===$('modal'))$('modal').close()}
$('seek').oninput=()=>seek(Number($('seek').value))
$('playPause').onclick=$('map').onclick=$('rgb').onclick=()=>run(!playing)
$('back').onclick=()=>seek((frame+56)%57)
$('forward').onclick=()=>seek((frame+1)%57)
$('first').onclick=()=>window.scrollTo(0,0)
$('full').onclick=async()=>{
 try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}
 catch{zoom()}
}
if(!document.fullscreenEnabled)$('full').hidden=true
document.addEventListener('fullscreenchange',()=>{$('full').innerHTML=icon(document.fullscreenElement?'close':'open')})
document.addEventListener('click',e=>{
 const b=e.target.closest('button')
 if(!b)return
 const d=b.dataset
 if(d.s!=null)choose(Number(d.s))
 if(d.ev!=null&&data&&ready)seek(data.events[d.ev].frame)
 if(d.frame!=null&&ready)seek(Number(d.frame))
 if(d.img!=null&&data)showRef(Number(d.img))
})
document.addEventListener('keydown',e=>{
 if($('modal').open)return
 if(e.key==='Escape'&&document.body.classList.contains('max'))zoom()
 if(['SELECT','INPUT','BUTTON'].includes(e.target.tagName))return
 if(e.key===' '){run(!playing);e.preventDefault()}
 if(e.key==='ArrowRight')seek((frame+1)%57)
 if(e.key==='ArrowLeft')seek((frame+56)%57)
})
new ResizeObserver(draw).observe($('bev'))
async function init(){
 catalog=await read('catalog.json?v=18')
 const groups=new Map()
 for(const r of catalog){
  if(!groups.has(r.category)){
   const g=document.createElement('optgroup');groups.set(r.category,g);g.label=r.category;$('pick').append(g)
  }
  groups.get(r.category).append(new Option(r.id+'　'+r.title,r.id))
 }
 const id=initURL.searchParams.get('case')
 await switchCase(catalog.some(r=>r.id===id)?id:'31')
}
init().catch(e=>{$('wait').textContent='场景读取失败，请刷新重试。';console.error(e)})

