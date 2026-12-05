(()=>{
"use strict";
const host = document.getElementById("atlas");
const shadow = host.attachShadow({mode:"open"});
shadow.innerHTML = `
<style>
:host{display:block;padding-inline:clamp(6px,2vw,32px);color:#141414;font:16px/1.35 Arial,sans-serif}
*,*::before,*::after{box-sizing:border-box}
h3,p{margin:0}
.stage{position:relative;overflow:hidden;margin:auto;max-width:1300px;height:clamp(420px,68svh,770px)}
canvas,.labels{position:absolute;inset:0;width:100%;height:100%}
canvas{touch-action:pan-y}
.labels{pointer-events:none}
.graph-label{position:absolute;top:0;left:0;pointer-events:auto;max-width:min(185px,42%);border:0;border-radius:3px;background:#fffffff5;color:#171717;padding:4px 6px;font:13px/1.2 Arial,sans-serif;text-align:left;overflow-wrap:anywhere}
.graph-label:hover,.graph-label:focus-visible{background:#171717;color:#fff}
button{font:inherit;color:inherit;cursor:pointer}
button:focus-visible,a:focus-visible,canvas:focus-visible{outline:2px solid #141414;outline-offset:2px}
canvas:focus-visible{outline-offset:-4px}
dialog{position:fixed;inset:0;margin:auto;width:min(520px,calc(100% - 32px));max-height:calc(100dvh - 32px);padding:clamp(54px,7vw,66px) clamp(24px,5vw,44px) clamp(25px,5vw,42px);overflow:auto;overscroll-behavior:contain;border:1px solid #bdbdbd;border-radius:8px;background:#fafafa;color:#141414;box-shadow:0 18px 80px #0006}
dialog::backdrop{background:#111b}
dialog[open]{animation:arrive 180ms ease-out}
@keyframes arrive{from{opacity:0;transform:translateY(5px)}to{opacity:1;transform:none}}
dialog h3{font-size:clamp(25px,3.3vw,37px);line-height:1.04;font-weight:400;letter-spacing:-.037em;margin:0 0 14px;overflow-wrap:anywhere}
dialog p{line-height:1.52;margin-bottom:18px}
dialog a{color:inherit;text-underline-offset:.2em;font-size:14px}
#close{position:absolute;top:8px;right:8px;width:44px;height:44px;border:0;background:transparent;border-radius:5px;font-size:25px;line-height:1}
#close:hover{background:#ededed}
@media(max-width:600px){.stage{height:clamp(470px,73svh,620px)}.graph-label{font-size:12px;padding:4px;max-width:min(145px,42%)}}
@media(prefers-reduced-motion:reduce){dialog[open]{animation:none}}
</style>
<div class="stage">
 <canvas id="canvas" tabindex="0" aria-label="Интерактивная сеть. Стрелки поворачивают схему, плюс и минус меняют масштаб, пробел останавливает или запускает вращение."></canvas>
 <div class="labels"></div>
</div>
<dialog id="details" aria-labelledby="disorder-title" aria-describedby="disorder-text">
  <button id="close" type="button" aria-label="Закрыть описание" autofocus>×</button>
  <h3 id="disorder-title"></h3><p id="disorder-text"></p><a id="disorder-source" target="_blank" rel="noopener"></a>
 </dialog>
`;
const $ = selector => shadow.querySelector(selector);
const sources = {
  "anxiety": [
    "NIMH",
    "https://www.nimh.nih.gov/health/topics/anxiety-disorders"
  ],
  "depression": [
    "ВОЗ",
    "https://www.who.int/news-room/fact-sheets/detail/depression"
  ],
  "bipolar": [
    "ВОЗ",
    "https://www.who.int/news-room/fact-sheets/detail/bipolar-disorder/"
  ],
  "who": [
    "ВОЗ",
    "https://www.who.int/news-room/fact-sheets/detail/mental-disorders"
  ],
  "grief": [
    "МКБ-11 · ВОЗ",
    "https://icd.who.int/dev11/l-m/en/GetConcept?ConceptId=http%3A%2F%2Fid.who.int%2Ficd%2Fentity%2F1183832314"
  ],
  "eating": [
    "NIMH",
    "https://www.nimh.nih.gov/health/publications/what-are-common-types-of-eating-disorders"
  ],
  "borderline": [
    "NIMH",
    "https://www.nimh.nih.gov/health/topics/borderline-personality-disorder"
  ],
  "ocd": [
    "NIMH",
    "https://www.nimh.nih.gov/health/topics/obsessive-compulsive-disorder-ocd"
  ],
  "adhd": [
    "NIMH",
    "https://www.nimh.nih.gov/health/topics/attention-deficit-hyperactivity-disorder-adhd"
  ]
};
const groups = [
  [
    "Тревожные расстройства",
    "#414141",
    220,
    [
      -143,
      -85,
      35
    ],
    [
      [
        "ГТР",
        "Генерализованное тревожное расстройство",
        "Трудно контролируемое беспокойство о разных повседневных вещах сохраняется длительное время и мешает обычной жизни. Оно может сопровождаться напряжением, утомляемостью и нарушениями сна.",
        "anxiety"
      ],
      [
        "Паническое расстройство",
        "Паническое расстройство",
        "Повторяются неожиданные приступы сильного страха. Между приступами человек может долго тревожиться о следующей атаке или менять привычки, чтобы её избежать.",
        "anxiety"
      ],
      [
        "Социальная тревога",
        "Социальное тревожное расстройство",
        "Сильный страх оценки или осуждения в социальных ситуациях может приводить к их избеганию и мешать работе, учёбе или общению.",
        "anxiety"
      ]
    ]
  ],
  [
    "Расстройства настроения",
    "#656565",
    198,
    [
      115,
      -130,
      -42
    ],
    [
      [
        "Депрессия",
        "Депрессивное расстройство",
        "Подавленное настроение или потеря интереса к привычным занятиям сохраняются длительное время. Могут меняться сон, аппетит, энергия и способность сосредоточиться.",
        "depression"
      ],
      [
        "Биполярное расстройство",
        "Биполярное расстройство",
        "Настроение, энергия и активность меняются выраженными эпизодами. Во время мании или гипомании человек может спать меньше обычного и при этом ощущать прилив энергии. Возможны и депрессивные эпизоды.",
        "bipolar"
      ]
    ]
  ],
  [
    "Реакции на стресс",
    "#505050",
    144,
    [
      169,
      10,
      77
    ],
    [
      [
        "ПТСР",
        "Посттравматическое стрессовое расстройство",
        "После травмирующего события могут повторяться кошмары или навязчивые воспоминания, возникать избегание напоминаний и сохраняться острое ощущение угрозы.",
        "who"
      ],
      [
        "Длительное горе",
        "Расстройство, связанное с длительным горем",
        "После смерти близкого человека тоска по нему или поглощённость мыслями о нём сохраняются необычно долго для культурного контекста и заметно нарушают повседневную жизнь.",
        "grief"
      ]
    ]
  ],
  [
    "Расстройства пищевого поведения",
    "#737373",
    172,
    [
      83,
      138,
      18
    ],
    [
      [
        "Нервная анорексия",
        "Нервная анорексия",
        "Человек существенно ограничивает питание. Это часто сопровождается выраженным страхом набрать вес или искажённым восприятием своего тела и может серьёзно влиять на здоровье.",
        "eating"
      ],
      [
        "Нервная булимия",
        "Нервная булимия",
        "Повторяющиеся эпизоды переедания с потерей контроля сопровождаются действиями, направленными на компенсацию съеденного. Эти эпизоды могут занимать много мыслей и влиять на здоровье.",
        "eating"
      ],
      [
        "Приступообразное переедание",
        "Расстройство приступообразного переедания",
        "Повторяются эпизоды переедания с ощущением потери контроля и выраженным эмоциональным дискомфортом. Регулярные компенсаторные действия для этого расстройства не характерны.",
        "eating"
      ]
    ]
  ],
  [
    "Другие расстройства",
    "#363636",
    150,
    [
      -188,
      85,
      -56
    ],
    [
      [
        "Шизофрения",
        "Шизофрения",
        "Может существенно меняться восприятие и мышление. Возможны стойкие убеждения, которые не разделяют окружающие, галлюцинации или трудности с последовательным изложением мыслей.",
        "who"
      ],
      [
        "ПРЛ",
        "Пограничное расстройство личности",
        "Характерны выраженные трудности с регуляцией эмоций. Отношения и представление о себе могут быть нестабильными, а реакции на стресс иногда бывают импульсивными.",
        "borderline"
      ]
    ]
  ],
  [
    "Навязчивости и внимание",
    "#5b5b5b",
    116,
    [
      -23,
      28,
      100
    ],
    [
      [
        "ОКР",
        "Обсессивно-компульсивное расстройство",
        "Повторяющиеся навязчивые мысли, образы или побуждения вызывают дискомфорт. Могут возникать повторяющиеся действия или мысленные ритуалы, которые человек чувствует себя вынужденным выполнять.",
        "ocd"
      ],
      [
        "СДВГ",
        "Синдром дефицита внимания и гиперактивности",
        "Это расстройство нейроразвития. Устойчивые трудности с вниманием, организацией дел, контролем импульсов или чрезмерной активностью начинаются в детстве и могут сохраняться во взрослом возрасте.",
        "adhd"
      ]
    ]
  ]
].map(([name,color,count,center,labels]) => ({
 name,color,count,center,labels:labels.map(([short,title,description,source]) => ({short,title,description,source}))
}));
const details = $("#details");
const closeButton = $("#close");
const canvas = $("#canvas");
const ctx = canvas.getContext("2d");
const labelLayer = $(".labels");
let returnFocus = null;
function showDetails(disorder, trigger) {
 returnFocus=trigger;
 $("#disorder-title").textContent=disorder.title;
 $("#disorder-text").textContent=disorder.description;
 const [name,href]=sources[disorder.source];
 const source=$("#disorder-source");
 source.textContent="Источник · "+name;
 source.href=href;
 if(!details.open) details.showModal();
 closeButton.focus({preventScroll:true});
}
closeButton.addEventListener("click", () => details.close());
function isBackdrop(event) {
 if (event.target !== details) return false;
 const {left, right, top, bottom} = details.getBoundingClientRect();
 return event.clientX < left || event.clientX > right ||
   event.clientY < top || event.clientY > bottom;
}
let startedOnBackdrop = false;
details.addEventListener("pointerdown", event => {
 startedOnBackdrop = isBackdrop(event);
});
details.addEventListener("click", event => {
 if (startedOnBackdrop && isBackdrop(event)) details.close();
 startedOnBackdrop = false;
});
details.addEventListener("close", () => {
 startedOnBackdrop = false;
 const target = returnFocus?.isConnected ? returnFocus : canvas;
 target.focus({preventScroll:true});
 returnFocus = null;
});
const disorders=groups.flatMap(g=>g.labels);
const disordersByName=new Map(disorders.map(disorder=>[disorder.short,disorder]));
for(const button of document.querySelectorAll("[data-disorder]")){
 const disorder=disordersByName.get(button.dataset.disorder);
 if(disorder) button.addEventListener("click",()=>showDetails(disorder,button));
}
const nodes = [], edges = [];
const edgeKeys = new Set();
let seed = 42762;
function rand() {
 seed = (Math.imul(seed,1664525) + 1013904223) >>> 0;
 return seed / 4294967296;
}
function normal() {
 return Math.sqrt(-2 * Math.log(Math.max(rand(), 1e-8))) * Math.cos(Math.PI*2*rand());
}
function addNode(x,y,z,g,r,label) {
 const n = {id:nodes.length, x,y,z, ox:x,oy:y,oz:z, vx:0,vy:0,vz:0, fx:0,fy:0,fz:0, sx:0,sy:0,depth:0,pr:0,g,r,label,disorder:label,degree:0};
 nodes.push(n);
 return n;
}
function link(a,b) {
 if (a === b) return;
 const key = Math.min(a.id,b.id)*1000 + Math.max(a.id,b.id);
 if (edgeKeys.has(key)) return;
 edgeKeys.add(key);
 a.degree++; b.degree++;
 edges.push({a,b,x:b.ox-a.ox,y:b.oy-a.oy,z:b.oz-a.oz,weight:0});
}
for (const g of groups) {
 const [x,y,z] = g.center;
 g.hubs = g.labels.map((label,i) => {
   const arc = i*2.39996 + groups.indexOf(g)*.66;
   const distance = i ? 42 + i*12 + rand()*15 : 0;
   return addNode(x+Math.cos(arc)*distance,y+Math.sin(arc)*distance,z+(rand()-.5)*185,g,4.1+rand()*1.6,label);
 });
 const cluster = [...g.hubs];
 for (let i=g.hubs.length; i<g.count; i++) {
   const hub=g.hubs[i % g.hubs.length];
   const spread=rand()>.81 ? 35 : 19+rand()*17;
   const n=addNode(hub.ox+normal()*spread,hub.oy+normal()*spread*.83,hub.oz+normal()*spread*1.08,g,.95+Math.pow(rand(),2)*2.85,null);
   n.disorder=hub.disorder;
   link(n,hub);
   const nearest=cluster.map(other=>[other,(n.x-other.x)**2+(n.y-other.y)**2+(n.z-other.z)**2]).sort((a,b)=>a[1]-b[1]);
   link(n,nearest[0][0]);
   if (rand()<.79) link(n,nearest[1+Math.floor(rand()*Math.min(5,nearest.length-1))][0]);
   cluster.push(n);
 }
 g.nodes = cluster;
 g.hubs.forEach((hub,i)=>link(hub,g.hubs[(i+1)%g.hubs.length]));
}
for (let i=0;i<groups.length;i++) {
 for (let j=i+1;j<groups.length;j++) {
   const a=groups[i], b=groups[j];
   const pairs=[];
   for(const n of a.hubs) for(const m of b.hubs) pairs.push([n,m,(m.x-n.x)**2+(m.y-n.y)**2+(m.z-n.z)**2]);
   pairs.sort((p,q)=>p[2]-q[2]);
   for(const [n,m] of pairs.slice(0,3)) link(n,m);
   for(let k=0;k<4;k++) link(a.nodes[Math.floor(rand()*a.count)],b.nodes[Math.floor(rand()*b.count)]);
 }
}
for (const e of edges) e.weight=(e.a.g===e.b.g ? .29 : .16) / Math.sqrt(e.a.degree*e.b.degree);
for(const n of nodes.filter(node=>node.label)) {
 const label=document.createElement("button");
 label.type="button";
 label.className="graph-label";
 label.textContent=n.label.title;
 label.setAttribute("aria-haspopup","dialog");
 label.addEventListener("click",()=>showDetails(n.disorder,label));
 labelLayer.append(label);
 n.labelButton=label;
}
const hubs=nodes.filter(n=>n.labelButton);
const edgeGroups=[null,...groups].map(group=>({
 color:group?.color||"#737373",alpha:group ? .19 : .10,
 links:edges.filter(({a,b})=>(a.g===b.g?a.g:null)===group)
}));
const reducedMotion=matchMedia("(prefers-reduced-motion: reduce)");
const initialYaw=-.15, tau=Math.PI*2;
const cosTilt=Math.cos(.14), sinTilt=Math.sin(.14), cameraDepth=1100;
let yaw=initialYaw,zoom=1,rotationRate=0,auto=!reducedMotion.matches;
let width,height,cx,cy,baseScale,stretch,dpr,drag=null,hover=null,activeFrames=0,clock=0,last=0;
let offsetX=0,offsetY=0,offsetZ=0;
let targetX=0,targetY=0,targetZ=0;
const screenOrder=[...nodes];
function resize() {
 const bounds=canvas.getBoundingClientRect();
 width=bounds.width;height=bounds.height;
 for(const hub of hubs) {
   const button=hub.labelButton;
   hub.labelWidth=button.offsetWidth; hub.labelHeight=button.offsetHeight;
 }
 if(!width||!height) return;
 dpr=Math.min(devicePixelRatio||1,2);
 canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);
 ctx.setTransform(dpr,0,0,dpr,0,0);
 cx=width*.5;
 cy=height*.5;
 baseScale=Math.min(width*.90/590,height*.93/525);
 stretch=Math.min(1.38,Math.max(1,width/height*.70));
 baseScale=Math.max(.18,baseScale);
}
new ResizeObserver(resize).observe(canvas);
resize();

function simulate() {
 const held=drag?.moved?drag.node:null;
 // Edges transmit displacement locally. A softer, delayed pull carries the whole network.
 offsetX+=(targetX-offsetX)*.025;
 offsetY+=(targetY-offsetY)*.025;
 offsetZ+=(targetZ-offsetZ)*.025;
 for (const n of nodes) {
   n.fx=(n.ox+offsetX-n.x)*.006;
   n.fy=(n.oy+offsetY-n.y)*.006;
   n.fz=(n.oz+offsetZ-n.z)*.006;
 }
 for (const e of edges) {
   const {a,b,weight}=e;
   const fx=(b.x-a.x-e.x)*weight, fy=(b.y-a.y-e.y)*weight, fz=(b.z-a.z-e.z)*weight;
   a.fx+=fx;a.fy+=fy;a.fz+=fz;
   b.fx-=fx;b.fy-=fy;b.fz-=fz;
 }
 for (const n of nodes) {
   if(n===held) continue;
   n.vx=(n.vx+n.fx)*.88;n.vy=(n.vy+n.fy)*.88;n.vz=(n.vz+n.fz)*.88;
   n.x+=n.vx;n.y+=n.vy;n.z+=n.vz;
 }
}
function project() {
 const c=Math.cos(yaw),s=Math.sin(yaw);
 const scale=baseScale*zoom;
 for(const n of nodes) {
   const x=n.x*c+n.z*s, z=-n.x*s+n.z*c;
   const y=n.y*cosTilt-z*sinTilt;
   n.depth=n.y*sinTilt+z*cosTilt;
   const perspective=cameraDepth/Math.max(cameraDepth/2,cameraDepth-n.depth);
   n.sx=cx+x*scale*stretch*perspective;n.sy=cy+y*scale*perspective;
   n.pr=Math.max(.65,n.r*scale*perspective);
 }
 screenOrder.sort((a,b)=>a.depth-b.depth);
}
function labelPosition(node, occupied) {
 const w = node.labelWidth, h = node.labelHeight;
 const gap = node.pr + 5;
 const x = node.sx, y = node.sy;
 const fits = (left, top) => left >= 0 && top >= 0 && left + w <= width && top + h <= height &&
   !occupied.some(box => left < box.x + box.w + 3 && left + w + 3 > box.x &&
     top < box.y + box.h + 2 && top + h + 2 > box.y);
 const near = [
   [x + gap, y - h / 2], [x - gap - w, y - h / 2],
   [x - w / 2, y - gap - h], [x - w / 2, y + gap]
 ].find(([left, top]) => fits(left, top));
 if (near) return near;

 // Place crowded labels in the closest free space between neighboring labels.
 const nearestX = Math.max(0, Math.min(width - w, x - w / 2));
 const nearestY = Math.max(0, Math.min(height - h, y - h / 2));
 const columns = [nearestX, 0, width - w];
 const rows = [nearestY, 0, height - h];
 for (const box of occupied) {
   columns.push(box.x - w - 4, box.x + box.w + 4);
   rows.push(box.y - h - 3, box.y + box.h + 3);
 }
 let closest = null, bestDistance = Infinity;
 for (const left of columns) {
   for (const top of rows) {
     const distance = (left + w / 2 - x) ** 2 + (top + h / 2 - y) ** 2;
     if (distance >= bestDistance || !fits(left, top)) continue;
     closest = [left, top];
     bestDistance = distance;
   }
 }
 return closest;
}
function layoutLabels() {
 const positions = [];
 for (const node of [...hubs].sort((a,b) => b.depth - a.depth)) {
   const position = labelPosition(node, positions);
   if (!position) return layoutLabelColumns();
   const [x, y] = position;
   positions.push({node, x, y, w:node.labelWidth, h:node.labelHeight});
 }
 return positions;
}
function layoutLabelColumns() {
 const byX = [...hubs].sort((a,b) => a.sx - b.sx);
 const mid = Math.ceil(byX.length / 2);
 const columns = [byX.slice(0, mid), byX.slice(mid)];
 return columns.flatMap((column, index) => {
   const centerX = width * (index ? .75 : .25);
   const gap = 4;
   let nextY = 0;
   let remaining = column.reduce((sum, node) => sum + node.labelHeight + gap, -gap);
   return column.sort((a,b) => a.sy - b.sy).map(node => {
     const w = node.labelWidth, h = node.labelHeight;
     const x = Math.max(0, Math.min(width - w, centerX - w / 2));
     const y = Math.max(nextY, Math.min(height - remaining, node.sy - h / 2));
     nextY = y + h + gap;
     remaining -= h + gap;
     return {node, x, y, w, h};
   });
 });
}
function draw() {
 ctx.clearRect(0,0,width,height);
 ctx.lineWidth=.62;
 for (const {color,alpha,links} of edgeGroups) {
   ctx.beginPath();
   for (const {a,b} of links) {
     ctx.moveTo(a.sx,a.sy);ctx.lineTo(b.sx,b.sy);
   }
   ctx.strokeStyle=color;
   ctx.globalAlpha=alpha;
   ctx.stroke();
 }
 for(const n of screenOrder) {
   ctx.globalAlpha=Math.min(.94,Math.max(.42,.62+n.depth/640));
   ctx.fillStyle=n.g.color;
   ctx.beginPath();ctx.arc(n.sx,n.sy,n.pr,0,tau);ctx.fill();
 }
 for (const {node, x, y, w, h} of layoutLabels()) {
   node.labelButton.style.transform = "translate(" + x + "px," + y + "px)";

   const edgeX = Math.max(x, Math.min(x + w, node.sx));
   const edgeY = Math.max(y, Math.min(y + h, node.sy));
   if (Math.hypot(edgeX - node.sx, edgeY - node.sy) <= node.pr + 7) continue;
   ctx.globalAlpha = .45;
   ctx.strokeStyle = node.g.color;
   ctx.lineWidth = .7;
   ctx.beginPath();
   ctx.moveTo(node.sx, node.sy);
   ctx.lineTo(edgeX, edgeY);
   ctx.stroke();
 }
 const highlighted=drag?.node||hover;
 if(highlighted) {
   ctx.globalAlpha=1;ctx.lineWidth=1.25;ctx.strokeStyle="#141414";
   ctx.beginPath();ctx.arc(highlighted.sx,highlighted.sy,highlighted.pr+4,0,tau);ctx.stroke();
 }
 ctx.globalAlpha=1;
}
function frame(now) {
 const dt=last?Math.min(50,now-last):16.67;last=now;
 if(!drag && !details.open && !labelLayer.matches(":hover") && !shadow.activeElement?.matches(".graph-label:focus-visible")) {
   rotationRate+=(Number(auto)*.000151-rotationRate)*(1-Math.exp(-dt/530));
   yaw=(yaw+rotationRate*dt)%tau;
 }
 if(activeFrames>0||drag?.node) {
   clock+=dt;
   while(clock>=1000/60) {
     simulate();clock-=1000/60;activeFrames=Math.max(0,activeFrames-1);
   }
 } else clock=0;
 if(width&&height) {project();draw();}
  if(visible) raf=requestAnimationFrame(frame);
}
let visible=false,raf=0;
new IntersectionObserver(([entry])=>{
 visible=entry.isIntersecting;
 if(visible && !raf){last=0;raf=requestAnimationFrame(frame);}
 if(!visible && raf){cancelAnimationFrame(raf);raf=0;}
}).observe(canvas);

function point(event) {
 const rect=canvas.getBoundingClientRect();
 return {x:event.clientX-rect.left,y:event.clientY-rect.top};
}
function hit(p) {
 let best=null,closest=Infinity;
 for(let i=screenOrder.length-1;i>=0;i--) {
   const n=screenOrder[i];
   const d=Math.hypot(n.sx-p.x,n.sy-p.y);
   if(d<Math.max(6,n.pr+3)&&d<closest) {closest=d;best=n;}
 }
 return best;
}
function beginDrag(event) {
 if(drag||event.button!==0) return;
 project();
 const p=point(event),node=hit(p);
 drag={id:event.pointerId,node,start:p,yaw,depth:node?.depth,dx:node?node.sx-p.x:0,dy:node?node.sy-p.y:0,moved:false};
 hover=null;
 canvas.setPointerCapture(event.pointerId);
 canvas.style.cursor="grabbing";
}
canvas.addEventListener("pointerdown",event=>beginDrag(event));
canvas.addEventListener("pointermove",event=>{
 const p=point(event);
 if(!drag) {hover=hit(p);canvas.style.cursor=hover?"grab":"";return;}
 if(drag.id!==event.pointerId) return;
 if(!drag.moved) {
   if(Math.hypot(p.x-drag.start.x,p.y-drag.start.y)<6) return;
   drag.moved=true;
 }
 const n=drag.node;
 if(!n) {yaw=drag.yaw+(p.x-drag.start.x)*.009;return;}
 n.vx=n.vy=n.vz=0;
 const depth=drag.depth;
 const factor=(cameraDepth-Math.min(cameraDepth/2,depth))/(cameraDepth*baseScale*zoom);
 const x=(p.x+drag.dx-cx)*factor/stretch, y=(p.y+drag.dy-cy)*factor;
 const z=depth*cosTilt-y*sinTilt;
 const c=Math.cos(yaw),s=Math.sin(yaw);
 n.x=x*c-z*s;n.y=y*cosTilt+depth*sinTilt;n.z=x*s+z*c;
 targetX=Math.max(-240,Math.min(240,(n.x-n.ox)*.72));
 targetY=Math.max(-240,Math.min(240,(n.y-n.oy)*.72));
 targetZ=Math.max(-240,Math.min(240,(n.z-n.oz)*.72));
 activeFrames=420;
});
function release(event) {
 if(drag?.id!==event.pointerId) return;
 if(drag.node && drag.moved) activeFrames=420;
 if(event.type==="pointerup" && drag.node && !drag.moved) showDetails(drag.node.disorder,canvas);
 drag=null;hover=null;targetX=targetY=targetZ=0;
 canvas.style.cursor="";
}
for(const type of ["pointerup","pointercancel","lostpointercapture"]) canvas.addEventListener(type,release);
canvas.addEventListener("pointerleave",()=>{if(!drag) hover=null;});
reducedMotion.addEventListener("change", event => {
 auto = !event.matches;
 rotationRate = 0;
});
function changeZoom(factor) {if(!drag) zoom=Math.min(2.6,Math.max(.55,zoom*factor));}
canvas.addEventListener("keydown",event=>{
 if(event.key==="+"||event.key==="=") changeZoom(1.16);
 else if(event.key==="-") changeZoom(1/1.16);
 else if(event.key===" ") { auto=!auto; rotationRate=0; }
 else if((event.key==="ArrowLeft"||event.key==="ArrowRight")&&!drag) yaw+=(event.key==="ArrowLeft"?-.14:.14);
 else return;
 event.preventDefault();
});
})();
