for (const trigger of document.querySelectorAll('[data-open]')) {
  const dialog = document.getElementById(trigger.dataset.open);
  const close = document.createElement('button');
  close.className = 'close';
  close.textContent = '×';
  close.setAttribute('aria-label','Close');
  close.onclick = () => dialog.close();
  dialog.append(close);
  trigger.onclick = () => dialog.showModal();
}

function subnet(value) {
  const match = value.trim().match(/^((?:\d{1,3}\.){3}\d{1,3})\/(\d{1,2})$/);
  const error = 'Enter an address like 192.168.1.42/26. Use octets from 0 to 255 and a prefix from 0 to 32.';
  if (!match || +match[2]>32) return error;
  const parts = match[1].split('.');
  if (parts.some(n => +n>255 || String(+n)!==n)) return error;
  const address = parts.reduce((sum,n)=>sum*256+Number(n),0);
  const size = 2**(32-Number(match[2]));
  const first = Math.floor(address/size)*size;
  const last = first+size-1;
  const ip = n => [24,16,8,0].map(shift => (n>>>shift)&255).join('.');
  return ['Network: '+ip(first), 'Mask: '+ip(2**32-size),
    size>2 ? 'Broadcast: '+ip(last) : 'Broadcast: none',
    size>2 ? 'Usable hosts: '+(size-2).toLocaleString('en-GB') : size===2 ? 'Point-to-point endpoints: 2' : 'Single host route',
    size>1 ? 'Range: '+ip(first+(size>2))+ ' – '+ip(last-(size>2)) : ''
  ].join('\n');
}
const calculate = () => document.querySelector('output').textContent=subnet(document.querySelector('#cidr').value);
document.querySelector('#calc').onsubmit = e => {e.preventDefault();calculate()};
calculate();

// Sweep a circular wire mesh along a trefoil. Sort faces back to front.
const canvas = document.querySelector('canvas');
const ctx = canvas.getContext('2d');
const {sin,cos,PI} = Math;
const path = t => [sin(t)+2*sin(2*t),cos(t)-2*cos(2*t),-1.1*sin(3*t)];
const unit = v => v.map(x => x/Math.hypot(...v));
const cross = ([a,b,c],[x,y,z])=>[b*z-c*y,c*x-a*z,a*y-b*x];
const rings=144, sides=28;
const mesh = Array.from({length:rings},(_,i)=>{
  const t=2*PI*i/rings, p=path(t);
  const tangent=unit(path(t+.001).map((x,k)=>x-p[k]));
  const u=unit(cross(tangent,[0,0,1])), v=cross(u,tangent);
  return Array.from({length:sides},(_,j)=>{
    const a=2*PI*j/sides;
    return p.map((x,k)=>x+.64*(cos(a)*u[k]+sin(a)*v[k]));
  });
});
let angle=.35;
function draw(){
  const points=mesh.map(r=>r.map(([x,y,z])=>{
    const h=x*cos(angle)+z*sin(angle);
    return [540+137*(h*.965-y*.26),495+137*(h*.26+y*.965),z*cos(angle)-x*sin(angle)];
  }));
  const vertices=points.flat();
  const bounds=k=>{
    const values=vertices.map(p=>p[k]);
    return [Math.min(...values),Math.max(...values)];
  };
  const [left,right]=bounds(0),[top,bottom]=bounds(1);
  const scale=Math.min(940/(right-left),810/(bottom-top));
  for(const p of vertices){
    p[0]=540+(p[0]-(left+right)/2)*scale;
    p[1]=430+(p[1]-(top+bottom)/2)*scale;
  }
  const faces=[];
  points.forEach((row,i)=>row.forEach((a,j)=>{
    const next=points[(i+1)%rings], k=(j+1)%sides;
    const b=row[k],c=next[k],d=next[j];
    faces.push({q:[a,b,c,d],depth:a[2]+b[2]+c[2]+d[2],i});
  }));
  ctx.clearRect(0,0,1080,900);
  ctx.lineWidth=1.55;
  ctx.lineJoin='round';
  ctx.strokeStyle='#20221f';
  for(const {q,i} of faces.sort((a,b)=>a.depth-b.depth)){
    ctx.fillStyle=(i>=22&&i<29)||(i>=91&&i<95)?'#ff5423':'#faf9f6';
    ctx.beginPath();
    for(const [x,y] of q)ctx.lineTo(x,y);
    ctx.closePath();ctx.fill();ctx.stroke();
  }
}
draw();
let start;
canvas.onpointerdown=e=>{start=e.clientX;canvas.setPointerCapture(e.pointerId)};
canvas.onpointermove=e=>{
  if(start===undefined)return;
  angle+=(e.clientX-start)*.009;start=e.clientX;draw();
};
canvas.onlostpointercapture=()=>start=undefined;
document.querySelector('#spin').onclick=()=>{angle+=PI/5;draw()};
