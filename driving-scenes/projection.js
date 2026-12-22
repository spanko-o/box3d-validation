// Calibrated HDMap and BEV projection adapted from ../../viewer/player.js.
function path(points){
 const p=new Path2D()
 for(let i=0;i<points.length;i+=2)p.lineTo(points[i],points[i+1])
 p.closePath();return p
}
function hull(a){
 const v=[]
 for(let i=0;i<a.length;i+=2)v.push([a[i],a[i+1]])
 v.sort((a,b)=>a[0]-b[0]||a[1]-b[1])
 function part(order){
  const h=[]
  for(const p of order){
   while(h.length>=2){
    const a=h[h.length-2],b=h[h.length-1]
    if((b[0]-a[0])*(p[1]-a[1])>(b[1]-a[1])*(p[0]-a[0]))break
    h.pop()
   }
   h.push(p)
  }
  return h.slice(0,-1)
 }
 return path(part(v).concat(part(v.reverse())).flat())
}
function active(){
 return over||focus
}
function hit(key,pos,id){(hits[key]??=[]).push({pos,id:id})}
function front(ctx,rows,key){
 const s=ctx.canvas.width/W
 hits[key]=[]
 ctx.setTransform(s,0,0,s,0,0)
 const map=panel.images[Math.floor(frame/9)],x=frame%3*W,y=Math.floor(frame%9/3)*H
 const plate=()=>ctx.drawImage(map,x,y,W,H,0,0,W,H)
 plate()
 const shown=rows.filter(r=>r.frames[frame]?.[2]).sort((a,b)=>b.frames[frame][3]-a.frames[frame][3])
 ctx.lineJoin='round';ctx.lineCap='round'
 for(const tr of shown){
  const u=tr.frames[frame][2],k=tr.role,c=colors[k],p=hull(u),sel=active()===tr.id
  hit(key,p,tr.id)
  ctx.save();ctx.clip(p);plate()
  ctx.fillStyle=c;ctx.globalAlpha=sel?.36:(k==='keep'?.12:.21);ctx.fill(p)
  ctx.restore()
  ctx.strokeStyle=c;ctx.globalAlpha=sel?.95:.72;ctx.lineWidth=k==='keep'?1.2:1.6
  ctx.beginPath()
  if(tr.frames[frame][4]==='clipped'){
   for(let i=0;i<u.length;i+=4){ctx.moveTo(u[i],u[i+1]);ctx.lineTo(u[i+2],u[i+3])}
  }else for(let i=0;i<8;i++){
   let j=(i+1)%4+4*Math.floor(i/4)
   ctx.moveTo(u[2*i],u[2*i+1]);ctx.lineTo(u[2*j],u[2*j+1])
   if(i<4){ctx.moveTo(u[2*i],u[2*i+1]);ctx.lineTo(u[2*i+8],u[2*i+9])}
  }
  ctx.stroke()
  ctx.globalAlpha=.94;ctx.strokeStyle='#010f16';ctx.lineWidth=k==='keep'?3.2:4;ctx.stroke(p)
  ctx.globalAlpha=1;ctx.lineWidth=sel?3.5:k==='keep'?1.8:2.5
  ctx.strokeStyle=sel?'#fff':c;ctx.stroke(p)
 }
 return shown.length
}
const center=arr=>[(arr[0]+arr[2]+arr[4]+arr[6])/4,(arr[1]+arr[3]+arr[5]+arr[7])/4]
function transform(){
 const [cx,cy,span,height]=$('zoom').checked?panel.zoom:panel.extent,scale=W/span
 BH=height||272
 return {scale,p:(x,y)=>[W/2+(x-cx)*scale,BH/2-(y-cy)*scale],cx,cy}
}
function flat(a,tr){const pp=[];for(let i=0;i<a.length;i+=2)pp.push(...tr.p(a[i],a[i+1]));return pp}
function ground(tr){
 const c=document.createElement('canvas');c.width=W*2;c.height=BH*2
 const b=c.getContext('2d');b.scale(2,2);b.fillStyle='#0c1722';b.fillRect(0,0,W,BH)
 const lines=(tag,fill,stroke,w)=>{
  b.lineWidth=w;b.fillStyle=fill;b.strokeStyle=stroke
  for(const shape of panel.layers[tag]){
   const clip=new Path2D()
   for(const ring of shape){
    for(let i=0;i<ring.length;i++){
     const [x,y]=tr.p(...ring[i]);if(i)clip.lineTo(x,y);else clip.moveTo(x,y)
    }
    if(tag!=='centerlines')clip.closePath()
   }
   if(fill)b.fill(clip,'evenodd')
   if(tag==='crosswalks'){
    b.save();b.clip(clip,'evenodd');b.strokeStyle='#bfaa86';b.lineWidth=3.7
    b.beginPath();for(let x=0;x<W+BH;x+=7){b.moveTo(x,0);b.lineTo(x-BH,BH)}b.stroke();b.restore()
   }
   if(stroke)b.stroke(clip)
  }
 }
 lines('walkways','#23694e','#86d9a8',1.8)
 lines('connectors','#2f465b',null,0)
 lines('lanes','#314e69','#80a2bc',1.6)
 b.setLineDash([5,6]);lines('centerlines',null,'#7294ac',1.1);b.setLineDash([])
 lines('crosswalks','#665744','#d3c6a8',1.8)
 // Metric reference in the uncluttered corner.
 const meters=tr.scale<10?10:tr.scale<18?5:2,ww=meters*tr.scale
 b.fillStyle='#0b1827e0';b.fillRect(W-ww-63,BH-27,ww+63,27)
 b.strokeStyle='#c5d4de';b.lineWidth=1.7;b.beginPath()
 b.moveTo(W-ww-13,BH-16);b.lineTo(W-ww-13,BH-10);b.lineTo(W-13,BH-10);b.lineTo(W-13,BH-16);b.stroke()
 b.fillStyle='#cedeea';b.font='14px ui-monospace,monospace';b.textAlign='right';b.fillText(meters+' m',W-ww-21,BH-8)
 return c
}
function bev(ctx,rows,key){
 const tr=transform(),s=ctx.canvas.width/W,name=$('zoom').checked?'tight':'all'
 const base=plates[name]??=ground(tr)
 if(ctx.canvas.height!==base.height)ctx.canvas.height=base.height
 hits[key]=[]
 ctx.setTransform(s,0,0,s,0,0);ctx.drawImage(base,0,0,W,BH);ctx.lineJoin='round';ctx.lineCap='round'
 function trail(data,color,dashed,full){
  ctx.save()
  ctx.globalAlpha=dashed?.9:full?.9:.6;ctx.strokeStyle=color;ctx.lineWidth=dashed?1.8:full?2.6:1.7
  if(dashed)ctx.setLineDash([6,4])
  ctx.beginPath()
  let pen=false
  for(let i=0;i<=(full?56:frame);i++){
   const a=data[i]
   if(!a){pen=false;continue}
   const p=tr.p(...center(a))
   if(pen)ctx.lineTo(...p);else ctx.moveTo(...p)
   pen=true
  }
  ctx.stroke();ctx.restore()
 }
 if($('trail').checked){
  trail(panel.ego,colors.ego,false,false)
  for(const row of rows){
   if(row.frames[frame])trail(row.frames.map(x=>x?.[0]),colors[row.role],false,row.id===active())
  }
 }
 function box(coords,color,id,hidden=false,ped=false){
  const p=flat(coords,tr),c=center(p),poly=path(p),sel=id&&active()===id
  if(id)hit(key,poly,id)
  const ax=(p[0]+p[2])/2-c[0],ay=(p[1]+p[3])/2-c[1],length=Math.hypot(ax,ay)
  ctx.save()
  ctx.lineWidth=sel?4:2.6;ctx.strokeStyle='#07141f';ctx.stroke(poly)
  ctx.fillStyle=color;ctx.globalAlpha=hidden?.17:sel?.95:.74;ctx.fill(poly);ctx.globalAlpha=1
  ctx.lineWidth=sel?3.4:1.8;ctx.strokeStyle=sel?'#fff':color
  if(hidden)ctx.setLineDash([2.5,2.5])
  ctx.stroke(poly);ctx.setLineDash([])
  if(panel.surface[id]){
   ctx.strokeStyle=sel?'#fff':'#ffcf7d';ctx.lineWidth=2.3;ctx.stroke(poly)
   ctx.beginPath();ctx.arc(...c,Math.max(4,Math.min(7,length*.34)),0,Math.PI*2)
   ctx.fillStyle='#8d400c';ctx.fill();ctx.strokeStyle='#fff';ctx.lineWidth=2.2;ctx.stroke()
   ctx.beginPath();ctx.arc(...c,Math.max(10,Math.hypot(c[0]-p[0],c[1]-p[1])+4),0,Math.PI*2)
   ctx.strokeStyle='#ffd298';ctx.lineWidth=1.45;ctx.stroke()
  }else if(length>=10&&!ped){
   ctx.translate(...c);ctx.rotate(Math.atan2(ay,ax));ctx.strokeStyle=hidden?color:'#0a2532'
   ctx.lineWidth=2.4;ctx.beginPath();ctx.moveTo(.42*length-4,-3.4);ctx.lineTo(.42*length,0);ctx.lineTo(.42*length-4,3.4);ctx.stroke()
  }else if(length<8){
   ctx.beginPath();ctx.arc(...c,Math.max(6,1.25*length),0,Math.PI*2);ctx.globalAlpha=.6;ctx.strokeStyle=color;ctx.lineWidth=1.5;ctx.stroke()
  }
  ctx.restore()
 }
 box(panel.ego[frame],colors.ego,'')
 for(const row of rows.slice().sort((a,b)=>+(b.role==='keep')-+(a.role==='keep'))){
  const cur=row.frames[frame];if(!cur)continue
  box(cur[0],colors[row.role],row.id,!cur[2],row.kind==='pedestrian')
  if(row.role==='event'&&row.kind==='czone_sign'){
   const [x,y]=tr.p(...center(cur[0]))
   ctx.save();ctx.strokeStyle='#ffc375';ctx.lineWidth=1.55
   ctx.beginPath();ctx.moveTo(x,y-7);ctx.lineTo(x,y-28);ctx.stroke()
   ctx.fillStyle='#54330c';ctx.beginPath();ctx.roundRect(x-41,y-53,82,25,5);ctx.fill()
   ctx.fillStyle='#ffe3b1';ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='600 16px sans-serif';ctx.fillText('施工牌',x,y-40)
   ctx.restore()
  }
  if(row.role==='yield'){
   const k=rows.filter(r=>r.role==='yield').indexOf(row)
   const [x,y]=tr.p(...center(cur[0]))
   const offset=Math.min(35,Math.max(16,tr.scale*1.3))
   ctx.save();ctx.fillStyle='#271545';ctx.strokeStyle=colors.yield;ctx.lineWidth=1.8
   ctx.beginPath();ctx.arc(x,y>52?y-offset:y+offset,12,0,Math.PI*2);ctx.fill();ctx.stroke()
   ctx.fillStyle='#fff';ctx.font='bold 15px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(String.fromCharCode(65+k),x,y>52?y-offset:y+offset)
   ctx.restore()
  }
 }
}

