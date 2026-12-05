(()=>{
"use strict";
const host = document.getElementById("atlas");
const shadow = host.attachShadow({mode:"open"});
shadow.innerHTML = `
<style>
:host{display:block;padding:clamp(55px,9vh,104px) var(--gutter,24px);background:#f1f1f1;color:#141414;font:16px/1.35 Arial,sans-serif}
*,*::before,*::after{box-sizing:border-box}
h2,h3,p{margin:0}
h2{font-size:clamp(30px,3.1vw,59px);font-weight:400;letter-spacing:-.05em;text-align:center}
.intro{text-align:center;color:#4b4b4b;margin:12px auto 27px;max-width:42ch;text-wrap:balance}
.stage{position:relative;isolation:isolate;overflow:hidden;margin:auto;max-width:1300px;height:clamp(420px,68svh,770px);border:1px solid #404040;background:radial-gradient(ellipse at 60% 38%,#535353,transparent 68%),linear-gradient(154deg,#171717,#303030 58%,#0d0d0d)}
canvas,.labels{position:absolute;inset:0;width:100%;height:100%;touch-action:none}
.labels{pointer-events:none}
.graph-label{position:absolute;top:0;left:0;pointer-events:auto;max-width:min(185px,72%);border:1px solid #a8a8a8;background:#fafafa;color:#151515;border-radius:4px;padding:4px 8px;font:13px/1.18 Arial,sans-serif;text-align:left;overflow-wrap:anywhere;cursor:pointer}
.graph-label:hover,.graph-label:focus-visible{background:#141414;color:#fff;border-color:#141414}
button,select{font:inherit;color:inherit}
button{cursor:pointer}
button:focus-visible,select:focus-visible,a:focus-visible,canvas:focus-visible{outline:2px solid #141414;outline-offset:2px}
.stage button:focus-visible,canvas:focus-visible{outline:2px solid #fff;outline-offset:2px}
canvas:focus-visible{outline-offset:-4px}
.toolbar{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;margin:14px auto 0;max-width:1300px}
.controls{display:flex;align-items:center;gap:6px}
.controls button,select{min-height:40px;border:1px solid #d6d6d6;border-radius:5px;background:#fdfdfd;padding:0 10px}
.controls button:hover,select:hover{background:#e9e9e9}
#spin[aria-pressed=true]{background:#202020;color:#fff;border-color:#202020}
#out,#in{min-width:40px}
select{max-width:min(100%,420px);font-size:14px}
.topics{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr));gap:8px;max-width:1300px;margin:24px auto 0;padding:0;list-style:none}
.topics button{display:flex;justify-content:space-between;align-items:center;gap:10px;width:100%;height:100%;min-height:44px;padding:9px 12px;border:1px solid #bdbdbd;border-radius:5px;background:#fafafa;text-align:left;overflow-wrap:anywhere}
.topics button:hover{background:#222;color:#fff;border-color:#222}
.topics button span{flex:none}
.caption{max-width:1300px;margin:10px auto 0;font-size:13px;color:#555}
dialog{position:fixed;inset:0;margin:auto;width:min(520px,calc(100% - 32px));max-height:calc(100dvh - 32px);padding:clamp(54px,7vw,66px) clamp(24px,5vw,44px) clamp(25px,5vw,42px);overflow:auto;overscroll-behavior:contain;border:1px solid #bdbdbd;border-radius:8px;background:#fafafa;color:#141414;box-shadow:0 18px 80px #0006}
dialog::backdrop{background:#111b}
dialog[open]{animation:arrive 180ms ease-out}
@keyframes arrive{from{opacity:0;transform:translateY(5px)}to{opacity:1;transform:none}}
dialog h3{font-size:clamp(25px,3.3vw,37px);line-height:1.04;font-weight:400;letter-spacing:-.037em;margin:0 0 14px;overflow-wrap:anywhere}
dialog p{line-height:1.52;margin-bottom:18px}
dialog a{color:inherit;text-underline-offset:.2em;font-size:14px}
#close{position:absolute;top:8px;right:8px;width:44px;height:44px;border:0;background:transparent;border-radius:5px;font-size:25px;line-height:1}
#close:hover{background:#ededed}
@media(max-width:600px){.stage{height:clamp(350px,55svh,540px)}.graph-label{font-size:12px;padding:4px 6px;max-width:145px}.controls button{font-size:13px}}
@media(prefers-reduced-motion:reduce){dialog[open]{animation:none}}
</style>
<h2 id="atlas-heading">Карта психических расстройств</h2>
<p class="intro">Нажмите на название или точку, чтобы открыть описание. Перетаскивайте точки, чтобы двигать сеть.</p>
<div class="stage">
 <canvas id="canvas" tabindex="0" aria-label="Интерактивная сеть. Используйте стрелки для поворота, плюс и минус для изменения масштаба."></canvas>
 <div class="labels"></div>
</div>
<div class="toolbar">
 <select id="topics" aria-label="Выбрать расстройство"><option value="">Выбрать расстройство</option></select>
 <div class="controls" aria-label="Управление картой">
  <button id="spin" type="button" aria-pressed="true">Автовращение</button>
  <button id="out" type="button" aria-label="Уменьшить">−</button>
  <button id="in" type="button" aria-label="Увеличить">+</button>
  <button id="reset" type="button">Сбросить вид</button>
 </div>
</div>
<ul class="topics" aria-label="Список психических расстройств"></ul>
<p class="caption">Описания носят справочный характер.</p>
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
    "#ededed",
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
    "#cccccc",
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
    "#e0e0e0",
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
    "#bdbdbd",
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
    "#f5f5f5",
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
    "#d3d3d3",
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
const topics = $("#topics");
const topicList = $(".topics");
const details = $("#details");
const closeButton = $("#close");
const canvas = $("#canvas");
const spinButton = $("#spin");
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
 const target = returnFocus?.isConnected && !returnFocus.hidden ? returnFocus : topics;
 target.focus({preventScroll:true});
 returnFocus = null;
});
const disorders=groups.flatMap(g=>g.labels);
const disordersByName=new Map(disorders.map(disorder=>[disorder.short,disorder]));
for(const button of document.querySelectorAll("[data-disorder]")){
 const disorder=disordersByName.get(button.dataset.disorder);
 if(disorder) button.addEventListener("click",()=>showDetails(disorder,button));
}
for(const [index,disorder] of disorders.entries()){
 const option=new Option(disorder.title,String(index));
 topics.add(option);
 const item = document.createElement("li");
 const button = document.createElement("button");
 const symbol = document.createElement("span");
 button.type = "button";
 button.textContent = disorder.title;
 button.setAttribute("aria-haspopup", "dialog");
 symbol.textContent = "+";
 symbol.setAttribute("aria-hidden", "true");
 button.append(symbol);
 button.addEventListener("click", () => showDetails(disorder, button));
 item.append(button);
 topicList.append(item);
}
topics.onchange=()=>{
 if(topics.value!=="") showDetails(disorders[Number(topics.value)],topics);
 topics.value="";
};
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
 color:group?.color||"#bdbdbd",alpha:group ? .20 : .12,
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
   const wasHidden=button.hidden;
   button.hidden=false;
   hub.labelWidth=button.offsetWidth; hub.labelHeight=button.offsetHeight;
   button.hidden=wasHidden;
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
 const occupied=[];
 for(const n of [...hubs].sort((a,b)=>b.depth-a.depth)) {
   const button=n.labelButton;
   // Keep focused or hovered labels visible.
   const pinned=shadow.activeElement===button || button.matches(":hover");
   const w=n.labelWidth,h=n.labelHeight;
   const gap=n.pr+5;
   const positions=[
     {x:n.sx+gap,y:n.sy-h/2},
     {x:n.sx-gap-w,y:n.sy-h/2},
     {x:n.sx-w/2,y:n.sy-gap-h},
     {x:n.sx-w/2,y:n.sy+gap}
   ];
   // Keep labels readable as hubs pass one another during rotation.
   const place=positions.find(({x,y})=>
     x>=0 && x+w<=width && y>=0 && y+h<=height &&
     !occupied.some(box=>x<box.x+box.w+3&&x+w+3>box.x&&y<box.y+box.h+2&&y+h+2>box.y)
   );
   button.hidden=!pinned&&!place;
   if(button.hidden) continue;
   const {x,y}=place||positions[0];
   const left=Math.max(0,Math.min(width-w,x)),top=Math.max(0,Math.min(height-h,y));
   button.style.transform="translate("+left+"px,"+top+"px)";
   occupied.push({x:left,y:top,w,h});
 }
 const highlighted=drag?.node||hover;
 if(highlighted) {
   ctx.globalAlpha=1;ctx.lineWidth=1.25;ctx.strokeStyle="#fff";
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
function setAuto(value) {auto=value;spinButton.setAttribute("aria-pressed",String(auto));}
setAuto(auto);
reducedMotion.addEventListener("change",event=>{if(event.matches){setAuto(false);rotationRate=0;}});
spinButton.onclick=()=>setAuto(!auto);
function changeZoom(factor) {if(!drag) zoom=Math.min(2.6,Math.max(.55,zoom*factor));}
$("#in").onclick=()=>changeZoom(1.16);
$("#out").onclick=()=>changeZoom(1/1.16);
$("#reset").onclick=()=>{
 if(drag) return;
 yaw=initialYaw;rotationRate=0;zoom=1;hover=null;activeFrames=0;offsetX=offsetY=offsetZ=0;
 for(const n of nodes) {n.x=n.ox;n.y=n.oy;n.z=n.oz;n.vx=n.vy=n.vz=0;}
};
canvas.addEventListener("keydown",event=>{
 if(event.key==="+"||event.key==="=") changeZoom(1.16);
 else if(event.key==="-") changeZoom(1/1.16);
 else if((event.key==="ArrowLeft"||event.key==="ArrowRight")&&!drag) yaw+=(event.key==="ArrowLeft"?-.14:.14);
 else return;
 event.preventDefault();
});
})();
