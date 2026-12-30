import { Quaternion, Vector3, MathUtils } from './vendor/three.module.js';
import { createCubeMotion } from './cube-motion.js?v=10';
import { advanceSpin } from './spin.js';

// Project the same cube and quaternion into a 2D canvas. The flat playground
// stays usable on browsers without WebGL or an immersive session.
const corners = Array.from({length: 8}, (_, i) =>
  new Vector3(i & 1 ? 1 : -1, i & 2 ? 1 : -1, i & 4 ? 1 : -1));
const faces = [[0,1,3,2],[4,5,7,6],[0,4,6,2],[1,5,7,3],[0,1,5,4],[2,3,7,6]]
  .map(ids => ({ids, normal: ids.reduce((n,i) => n.add(corners[i]), new Vector3()).normalize()}));

function drawCube(ctx, rotation, size, state, hover) {
  const pts = corners.map(p => p.clone().applyQuaternion(rotation));
  const held = state === 'held', returning = state === 'returning';
  const hue = held ? 35 : returning ? 256 : hover ? 166 : 211;
  const color = (shift, light, alpha = 1) => `hsla(${hue + shift},100%,${light}%,${alpha})`;
  ctx.save();
  const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, size * 1.05);
  glow.addColorStop(0, color(0, 55, .5));
  glow.addColorStop(.48, color(6, 50, .16));
  glow.addColorStop(1, color(12, 50, 0));
  ctx.fillStyle = glow;
  ctx.fillRect(-size*1.5,-size*1.5,size*3,size*3);
  const k = size / 2;
  for (const p of pts) p.multiplyScalar(k / (1 - p.z * .097));
  ctx.scale(1,-1);
  ctx.lineJoin = 'round';
  const outline = new Path2D();
  for (const face of faces) {
    const n = face.normal.clone().applyQuaternion(rotation);
    if (n.z <= .097) continue;
    const points = face.ids.map(i => pts[i]);
    const path = new Path2D();
    points.forEach((p, i) => i ? path.lineTo(p.x, p.y) : path.moveTo(p.x, p.y));
    path.closePath();
    outline.addPath(path);
    const mid = points.reduce((v,p) => v.add(p), new Vector3()).multiplyScalar(.25);
    const light = 48 + n.y * 18 - n.x * 9 + n.z * 5;
    const fill = ctx.createLinearGradient(mid.x - k, mid.y + k, mid.x + k, mid.y - k);
    fill.addColorStop(0, color(-11, light + 15));
    fill.addColorStop(.45, color(1, light + 3));
    fill.addColorStop(1, color(16, light - 14));
    ctx.fillStyle = fill;
    ctx.fill(path);
    ctx.save();
    ctx.clip(path);
    ctx.strokeStyle = color(-12, 80, .85);
    ctx.lineWidth = 1.5;
    ctx.shadowColor = color(-22, 80);
    ctx.shadowBlur = 4;
    ctx.stroke(path);
    ctx.shadowBlur = 0;
    ctx.translate(mid.x, mid.y);
    ctx.scale(.925,.925);
    ctx.translate(-mid.x,-mid.y);
    ctx.strokeStyle = color(-12, 91, .32);
    ctx.lineWidth = .95;
    ctx.stroke(path);
    // Small etched corner marks stay attached to the rotating face.
    ctx.strokeStyle = color(-15, 96, .84);
    ctx.lineWidth = 1.5;
    points.forEach((p,i) => {
      const a = p.clone().lerp(points[(i+3)%4], .095);
      const b = p.clone().lerp(points[(i+1)%4], .095);
      ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(p.x,p.y);ctx.lineTo(b.x,b.y);ctx.stroke();
    });
    ctx.restore();
  }
  ctx.strokeStyle = color(-16, 86, .94);
  ctx.shadowColor = color(-7, 68);
  ctx.shadowBlur = 8;
  ctx.lineWidth = Math.max(1.25, size * .008);
  ctx.stroke(outline);
  ctx.restore();
}

// The grid, distant points and landing rings are static. Paint once per resize.
function environment(w,h,cx,base,size,ratio) {
  const canvas = document.createElement('canvas');
  canvas.width = w*ratio; canvas.height = h*ratio;
  const c = canvas.getContext('2d');
  c.scale(ratio,ratio);
  let seed=7421;
  const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  for (let i=0; i<Math.min(w*h/3900,480); i++) {
    const x=rand()*w, y=rand()*h*.85, r=rand();
    c.fillStyle='rgba(161,213,255,'+(.1+r*.55)+')';
    c.beginPath();c.arc(x,y,.4+r*.85,0,2*Math.PI);c.fill();
  }
  const horizon = base - .49*size;
  const fade = c.createLinearGradient(0,horizon,0,h);
  fade.addColorStop(0,'#498eff00'); fade.addColorStop(.42,'#498eff30');fade.addColorStop(1,'#498eff00');
  c.strokeStyle=fade; c.lineWidth=.9;
  c.beginPath();
  for(let i=-44;i<=44;i++) {
    c.moveTo(cx + i*size*.14,horizon);
    c.lineTo(cx + i*size*.66,h);
  }
  for (let y=.035; y<1; y=y*1.33+.038) {
    c.moveTo(0,horizon+(h-horizon)*y);
    c.lineTo(w,horizon+(h-horizon)*y);
  }
  c.stroke();
  c.save();
  c.translate(cx,base);c.scale(1,.19);
  const glow=c.createRadialGradient(0,0,0,0,0,size*1.42);
  glow.addColorStop(0,'#489fff9a');glow.addColorStop(.48,'#156bff56');glow.addColorStop(1,'#194af200');
  c.fillStyle=glow;c.fillRect(-size*1.5,-size*1.5,size*3,size*3);
  c.restore();
  for (const [radius,color] of [[.55,'#87e1ff65'],[.71,'#54baffb5'],[.9,'#4e91f85a'],[1.18,'#467ff32e']]) {
    c.beginPath();c.ellipse(cx,base,radius*size,radius*size*.19,0,0,2*Math.PI);
    c.strokeStyle=color;c.lineWidth=1.15;c.stroke();
  }
  for(let i=0;i<72;i++) {
    const a = i/72*2*Math.PI;
    const point = r => [cx+Math.cos(a)*r*size,base+Math.sin(a)*r*size*.19];
    c.beginPath();c.moveTo(...point(.935));c.lineTo(...point(i % 6 ? .966 : 1.03));
    c.strokeStyle=i%6?'#579af657':'#8acfffbc';c.stroke();
  }
  return canvas;
}

export function createPreview(canvas, cube, spin, isRotating, announce) {
  const ctx = canvas.getContext('2d');
  const bounds = {x:1,y:1};
  const motion = createCubeMotion(cube,bounds);
  const viewer = new Vector3(0,0,1.2), home = new Vector3();
  const pointer = {captured:true, point:new Vector3(), rotation:new Quaternion(), gap: Infinity};
  let w,h,ratio,size,scale,cx,cy,base,backdrop,previous;
  let drag = null, hover = false, running = false, id;
  function resize() {
    if (!running) return;
    w=canvas.clientWidth;h=canvas.clientHeight;
    if (!w || !h) return;
    ratio=Math.min(devicePixelRatio || 1, 2);
    canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
    ctx.setTransform(ratio,0,0,ratio,0,0);
    size=Math.min(w*.43,h*.405,285);scale=size/.25;
    cx=w/2;cy=h*.435;base=h*.83;
    bounds.x=Math.max(.01,(w/2-.84*size)/scale);
    bounds.y=Math.max(.01,(cy-.81*size)/scale);
    motion.reset((cy-base)/scale);
    cube.position.copy(home);
    drag=null;hover=false;canvas.style.cursor='default';
    backdrop=environment(w,h,cx,base,size,ratio);
  }
  new ResizeObserver(resize).observe(canvas);

  function draw(time) {
    if (!running) return;
    const dt = MathUtils.clamp((time-previous)/1000 || 0,0,.05);
    previous = time;
    if (isRotating() && motion.state !== 'held' && motion.state !== 'returning') {
      advanceSpin(cube.quaternion,spin,dt);
    }
    if (drag === null) motion.update([],viewer,time);
    ctx.clearRect(0,0,w,h);
    ctx.drawImage(backdrop,0,0,w,h);
    const x=cx+cube.position.x*scale, y=cy-cube.position.y*scale;
    ctx.save();
    ctx.translate(x,base);
    ctx.scale(1,.14);
    const shadow=ctx.createRadialGradient(0,0,0,0,0,size*.64);
    shadow.addColorStop(0,'#03102ac4'); shadow.addColorStop(1,'#07152d00');
    ctx.fillStyle=shadow;ctx.fillRect(-size,-size,size*2,size*2);
    ctx.restore();
    ctx.save();ctx.translate(x,y);
    drawCube(ctx,cube.quaternion,size,motion.state,hover);
    ctx.restore();
    id=requestAnimationFrame(draw);
  }
  function start() {
    if (running) return;
    running=true;previous=0;resize();id=requestAnimationFrame(draw);
  }
  function stop() {
    running=false;cancelAnimationFrame(id);drag=null;backdrop=null;
  }
  function recall() {
    if (!running) return;
    drag=null;hover=false;canvas.style.cursor='default';
    motion.returnHome(home,performance.now());
    announce('Returning to center');
  }
  function locate(event) {
    const r=canvas.getBoundingClientRect();
    pointer.point.set((event.clientX-r.left-cx)/scale,(cy-event.clientY+r.top)/scale,0);
  }
  function over() {
    return motion.state!=='returning' && pointer.point.distanceTo(cube.position)<.205;
  }
  canvas.addEventListener('pointerdown',event=>{
    if (!event.isPrimary || event.button!==0 || drag!==null) return;
    locate(event);
    if (!over()) return;
    drag=event.pointerId;canvas.setPointerCapture(drag);
    pointer.pressed=true;pointer.cancelled=false;pointer.gap=0;
    pointer.offset=cube.position.clone().sub(pointer.point);
    pointer.point.copy(cube.position);
    motion.update([pointer],viewer,event.timeStamp);
    canvas.style.cursor='grabbing';
    announce('Release while moving to throw');
  });
  canvas.addEventListener('pointermove',event=>{
    if (!event.isPrimary) return;
    locate(event);
    if (drag===null) {
      hover=event.pointerType!=='touch' && over();
      canvas.style.cursor=hover?'grab':'default';
    } else if (drag===event.pointerId) {
      pointer.point.add(pointer.offset);
      pointer.point.x=MathUtils.clamp(pointer.point.x,-bounds.x,bounds.x);
      pointer.point.y=MathUtils.clamp(pointer.point.y,(cy-base)/scale+.19,bounds.y);
      motion.update([pointer],viewer,event.timeStamp);
    }
  });
  canvas.addEventListener('pointerleave',()=>{hover=false;});
  function finish(event) {
    if (drag!==event.pointerId) return;
    drag=null;hover=false;canvas.style.cursor='default';
    pointer.pressed=false;pointer.gap=Infinity;pointer.cancelled=event.type!=='pointerup';
    motion.update([pointer],viewer,event.timeStamp);
    announce(motion.state==='thrown'?'Thrown · Grab again or recall':'');
  }
  for (const event of ['pointerup','pointercancel','lostpointercapture']) canvas.addEventListener(event,finish);
  canvas.addEventListener('keydown',event=>{
    if (event.key===' ' || event.key==='Enter') {event.preventDefault();recall();return;}
    if (!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(event.key) || drag!==null) return;
    event.preventDefault();
    const dx = event.key==='ArrowLeft' ? -1.3 : event.key==='ArrowRight' ? 1.3 : 0;
    motion.toss(dx, event.key==='ArrowDown' ? -1 : 1.8);
    announce('Thrown · Press Space to recall');
  });
  return {start,stop,recall};
}
