const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const screens = $$('.screen');
const canvas = $('#previewCanvas');
const ctx = canvas.getContext('2d');
const photo = new Image();
let current = 'home';
let dragging = false, lastPoint = null, lastPinch = 0;

const styles = [
  {name:'소프트 아치', path:[[0,.70],[.18,.43],[.48,.27],[.73,.38],[1,.62]], thick:.17},
  {name:'내추럴 일자', path:[[0,.62],[.25,.49],[.58,.46],[.82,.51],[1,.64]], thick:.18},
  {name:'세미 아치', path:[[0,.72],[.22,.48],[.56,.29],[.78,.40],[1,.63]], thick:.16},
  {name:'슬림 일자', path:[[0,.59],[.28,.50],[.62,.48],[.85,.53],[1,.64]], thick:.11},
  {name:'클래식 아치', path:[[0,.75],[.20,.50],[.55,.18],[.74,.32],[1,.66]], thick:.17},
  {name:'젠틀 라운드', path:[[0,.72],[.25,.43],[.55,.35],[.78,.46],[1,.67]], thick:.19}
];
const colors = ['#2b211e','#49342d','#68483c','#855f50'];
const state = {style:0,size:100,gap:100,angle:0,opacity:78,color:1,x:0,y:0};

function show(id){ screens.forEach(s=>s.classList.toggle('active',s.id===id)); current=id; scrollTo(0,0); }
function toast(msg){ const t=$('#toast');t.textContent=msg;t.classList.add('show');setTimeout(()=>t.classList.remove('show'),1800); }
$$('[data-next]').forEach(b=>b.onclick=()=>show(b.dataset.next));
$('#restartBtn').onclick=()=>show('home'); $('#finishBtn').onclick=()=>{ $('#bookingForm').reset(); show('home'); };

function loadFile(file){
  if(!file) return;
  if(!file.type.startsWith('image/')) return toast('이미지 파일을 선택해 주세요.');
  const reader=new FileReader();
  reader.onload=e=>{ photo.onload=()=>{ setupCanvas(); show('editor'); draw(); }; photo.src=e.target.result; };
  reader.readAsDataURL(file);
}
$('#cameraInput').onchange=e=>loadFile(e.target.files[0]);
$('#galleryInput').onchange=e=>loadFile(e.target.files[0]);

function setupCanvas(){
  const max=1100, scale=Math.min(1,max/photo.width); canvas.width=photo.width*scale; canvas.height=photo.height*scale;
  state.x=0; state.y=-canvas.height*.04;
}
function traceBrow(c, style, x,y,w,flip,angle){
  c.save(); c.translate(x,y); c.rotate((flip?-angle:angle)*Math.PI/180); c.scale(flip?-1:1,1);
  const pts=style.path.map(([px,py])=>[px*w,(py-.5)*w*.35]);
  c.beginPath(); c.moveTo(...pts[0]);
  for(let i=1;i<pts.length-1;i++){ const mx=(pts[i][0]+pts[i+1][0])/2,my=(pts[i][1]+pts[i+1][1])/2;c.quadraticCurveTo(...pts[i],mx,my); }
  c.quadraticCurveTo(...pts.at(-2),...pts.at(-1));
  for(let i=pts.length-1;i>=0;i--){ const taper=1-Math.abs(i-(pts.length-1)/2)/((pts.length-1)/2); c.lineTo(pts[i][0],pts[i][1]+w*style.thick*(.35+.65*taper)); }
  c.closePath(); c.fill(); c.restore();
}
function draw(){
  if(!photo.complete)return; ctx.clearRect(0,0,canvas.width,canvas.height);ctx.drawImage(photo,0,0,canvas.width,canvas.height);
  const w=canvas.width*.245*(state.size/100), gap=canvas.width*.065*(state.gap/100), cx=canvas.width/2+state.x, y=canvas.height*.38+state.y;
  ctx.fillStyle=colors[state.color];ctx.globalAlpha=state.opacity/100;
  traceBrow(ctx,styles[state.style],cx-gap-w,y,w,false,state.angle); traceBrow(ctx,styles[state.style],cx+gap+w,y,w,true,state.angle);ctx.globalAlpha=1;
}
function styleSvg(s){ const p=s.path.map(([x,y])=>`${x*90+4},${y*27}`).join(' ');return `<svg viewBox="0 0 98 28"><polyline points="${p}" fill="none" stroke="#5a4036" stroke-width="${s.thick*17}" stroke-linecap="round" stroke-linejoin="round"/></svg>`; }
styles.forEach((s,i)=>{const b=document.createElement('button');b.className='style-card'+(i===0?' active':'');b.type='button';b.innerHTML=styleSvg(s)+`<small>${s.name}</small>`;b.onclick=()=>{state.style=i;$$('.style-card').forEach((x,j)=>x.classList.toggle('active',i===j));draw()};$('#styleList').append(b)});
colors.forEach((c,i)=>{const b=document.createElement('button');b.className='color'+(i===1?' active':'');b.type='button';b.style.background=c;b.setAttribute('aria-label',`눈썹 색상 ${i+1}`);b.onclick=()=>{state.color=i;$$('.color').forEach((x,j)=>x.classList.toggle('active',i===j));draw()};$('#colorList').append(b)});
[['sizeRange','size'],['gapRange','gap'],['angleRange','angle'],['opacityRange','opacity']].forEach(([id,key])=>{$('#'+id).oninput=e=>{state[key]=+e.target.value;draw()}});
$('#resetAdjust').onclick=()=>{Object.assign(state,{size:100,gap:100,angle:0,opacity:78,x:0,y:-canvas.height*.04});[['sizeRange',100],['gapRange',100],['angleRange',0],['opacityRange',78]].forEach(([id,v])=>$('#'+id).value=v);draw()};

function point(e){const r=canvas.getBoundingClientRect(),p=e.touches?e.touches[0]:e;return{x:(p.clientX-r.left)*canvas.width/r.width,y:(p.clientY-r.top)*canvas.height/r.height}}
canvas.addEventListener('pointerdown',e=>{dragging=true;lastPoint=point(e);canvas.setPointerCapture(e.pointerId)});canvas.addEventListener('pointermove',e=>{if(!dragging)return;const p=point(e);state.x+=p.x-lastPoint.x;state.y+=p.y-lastPoint.y;lastPoint=p;draw()});canvas.addEventListener('pointerup',()=>dragging=false);
canvas.addEventListener('touchmove',e=>{if(e.touches.length===2){e.preventDefault();const d=Math.hypot(e.touches[0].clientX-e.touches[1].clientX,e.touches[0].clientY-e.touches[1].clientY);if(lastPinch)state.size=Math.max(55,Math.min(145,state.size*d/lastPinch));lastPinch=d;$('#sizeRange').value=state.size;draw()}},{passive:false});canvas.addEventListener('touchend',()=>lastPinch=0);

$('#chooseBtn').onclick=()=>{$('#resultStyle').textContent=styles[state.style].name;$('#resultImage').src=canvas.toDataURL('image/jpeg',.9);show('result')};
$('#editAgain').onclick=()=>show('editor');
$('#downloadBtn').onclick=()=>{const a=document.createElement('a');a.download='my-brow-preview.jpg';a.href=$('#resultImage').src;a.click();toast('미리보기 사진을 저장했어요.')};
const today=new Date();today.setDate(today.getDate()+1);$('#dateInput').min=today.toISOString().slice(0,10);
$('#bookingForm').onsubmit=e=>{e.preventDefault();const d=Object.fromEntries(new FormData(e.target));$('#customerName').textContent=d.name;$('#bookingSummary').innerHTML=`<b>선택 디자인</b> · ${styles[state.style].name}<br><b>희망 일정</b> · ${d.date} ${d.time}<br><b>연락처</b> · ${d.phone}`;show('done')};
if('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(()=>{});
