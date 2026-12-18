function drawBEV(c,S,F,tracks){
 const ctx=c.getContext('2d'),w=c.clientWidth,h=c.clientHeight
 if(w<18||h<18||!S)return
 const dpr=Math.min(2,window.devicePixelRatio||1)
 c.width=Math.round(w*dpr);c.height=Math.round(h*dpr);ctx.scale(dpr,dpr)
 ctx.fillStyle='#0d1c32';ctx.fillRect(0,0,w,h)
 const all=[{xy:S.ego,yaw:S.yaw,size:[4.8,1.95],id:'自车',color:'#f5fbff',kind:'ego'},...S.actors]
 const dots=all.flatMap(a=>a.xy),xs=dots.map(p=>p[0]),ys=dots.map(p=>p[1])
 const rear=Math.min(...xs)-5,front=Math.max(...xs)+6,left=Math.max(...ys)+5,right=Math.min(...ys)-5
 const k=Math.min((w-14)/(left-right),(h-38)/(front-rear))
 function xy(p){return [w/2-(p[1]-(left+right)/2)*k,h/2+9-(p[0]-(rear+front)/2)*k]}
 function line(pts){ctx.beginPath();pts.forEach((p,i)=>i?ctx.lineTo(...xy(p)):ctx.moveTo(...xy(p)))}
 ctx.strokeStyle='#182840';ctx.lineWidth=.6
 for(let x=0;x<w;x+=5*k){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,h);ctx.stroke()}
 for(let y=0;y<h;y+=5*k){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(w,y);ctx.stroke()}
 const styles={walkways:['#172d47','#2a465f'],connectors:['#203952','#3a5969'],lanes:['#263d56','#496480'],centerlines:[null,'#59788a'],crosswalks:['#395466','#8096a4']}
 for(const [key,[fill,stroke]] of Object.entries(styles)){
  ctx.setLineDash(key==='centerlines'?[3,5]:[]);ctx.lineWidth=.75
  function paintPolygon(pts){
   if(!pts?.length)return
   if(typeof pts[0][0]!=='number'){pts.forEach(paintPolygon);return}
   line(pts)
   if(fill){ctx.fillStyle=fill;ctx.fill()}
   ctx.strokeStyle=stroke;ctx.stroke()
   if(key==='crosswalks'){
    ctx.save();ctx.clip();ctx.strokeStyle='#839ea777';ctx.lineWidth=Math.max(1,k*.42)
    for(let x=0;x<w;x+=Math.max(4,k*1.1)){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,h);ctx.stroke()}
    ctx.restore()
   }
  }
  Object.values(S.features[key]||{}).forEach(q=>paintPolygon(q.coordinates))
 }
 ctx.lineCap='round'
 if(tracks)for(const a of all){
  ctx.lineWidth=1.5;ctx.globalAlpha=.7;ctx.setLineDash([3,4]);line(a.xy);ctx.strokeStyle=a.color;ctx.stroke()
  ctx.setLineDash([]);line(a.xy.slice(0,F+1));ctx.lineWidth=1.85;ctx.stroke()
 }
 ctx.globalAlpha=1;ctx.setLineDash([])
 for(const a of all){
  const [x,y]=xy(a.xy[F]);ctx.save();ctx.translate(x,y);ctx.rotate(-a.yaw[F])
  let L=Math.max(5,k*a.size[0]),B=Math.max(5,k*a.size[1])
  ctx.fillStyle=a.color;ctx.strokeStyle='#091b26';ctx.lineWidth=1.2;ctx.beginPath()
  if(a.kind==='pedestrian'||a.kind==='traffic_cone')ctx.arc(0,0,Math.max(3,Math.min(6,B*.65)),0,2*Math.PI)
  else ctx.roundRect(-B/2,-L/2,B,L,Math.min(2,B*.2))
  ctx.fill();ctx.stroke()
  if(L>13){
   ctx.fillStyle='#122834';ctx.beginPath();ctx.moveTo(-B*.29,-L*.1);ctx.lineTo(0,-L*.36);ctx.lineTo(B*.29,-L*.1);ctx.fill()
   ctx.globalAlpha=.45;ctx.fillRect(-B*.29,L*.19,B*.58,L*.08)
  }
  ctx.restore()
 }
 const used=[]
 ctx.font='600 '+(w<190?10:11)+'px system-ui,SC';ctx.textBaseline='middle'
 for(const a of all){
  const [x,y]=xy(a.xy[F]),text=a.id,tw=ctx.measureText(text).width
  const r=Math.max(5,k*a.size[1]/2)+3,side=x<w*.5?-1:1
  let tx=x+(side===1?r:-r-tw),ty=y
  tx=Math.max(3,Math.min(w-tw-3,tx))
  for(let n=0;n<14&&used.some(([xx,yy,l])=>Math.abs(yy-ty)<12&&xx<tx+tw+4&&tx<xx+l+4);n++)ty=y+(n%2?1:-1)*Math.ceil((n+1)/2)*12
  ty=Math.min(h-7,Math.max(7,ty));used.push([tx,ty,tw])
  if(Math.abs(ty-y)>6){ctx.strokeStyle=a.color;ctx.lineWidth=.7;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(tx+tw/2,ty);ctx.stroke()}
  ctx.strokeStyle='#0d1c32';ctx.lineWidth=3;ctx.strokeText(text,tx,ty);ctx.fillStyle=a.color;ctx.fillText(text,tx,ty)
 }
 ctx.fillStyle='#c7d5e4';ctx.font='10px system-ui';ctx.fillRect(9,h-8,5*k,1.3);ctx.fillText('5 m',9,h-16)
}
