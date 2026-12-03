"use strict";
const cv=document.getElementById("c"),g=cv.getContext("2d");
const ov=document.getElementById("ov"),elT=document.getElementById("t"),elM=document.getElementById("m"),elS=document.getElementById("s"),btn=document.getElementById("go"),elD=document.getElementById("dif");
let W,H,u,cx,cy,S="menu",muted=false,hi=0,ac=null,mode="normal";
/* ---------- Difficulty modes ---------- */
const MODES={easy:{name:"EASY",speed:.8,spawn:1.3,lives:5},normal:{name:"NORMAL",speed:1,spawn:1,lives:3},hard:{name:"HARD",speed:1.3,spawn:.75,lives:2}};
try{mode=localStorage.getItem("orbit-mode")||"normal"}catch(e){}
if(!MODES[mode])mode="normal";
function loadHi(){hi=0;try{hi=+localStorage.getItem("orbit-hi-"+mode)||0}catch(e){}}
const hs=()=>MODES[mode].name+" high score "+String(hi).padStart(6,"0");
function setMode(m){
  mode=m;try{localStorage.setItem("orbit-mode",m)}catch(e){}
  loadHi();
  document.querySelectorAll("#dif button").forEach(b=>b.classList.toggle("on",b.dataset.m==m));
  elS.textContent=hs();
}
const dm={Digit1:"easy",Digit2:"normal",Digit3:"hard"};
loadHi();
const K={},TAU=Math.PI*2,rnd=(a,b)=>a+Math.random()*(b-a);
const stars=Array.from({length:90},()=>({x:Math.random(),y:Math.random(),s:rnd(.5,1.8),p:rnd(0,TAU)}));
function resize(){const d=Math.min(devicePixelRatio||1,2);W=innerWidth;H=innerHeight;cv.width=W*d;cv.height=H*d;g.setTransform(d,0,0,d,0,0);u=Math.min(W,H)/2;cx=W/2;cy=H/2}
addEventListener("resize",resize);resize();

/* ---------- Audio (Web Audio API, sounds generated in code) ---------- */
function snd(f,d,type,v,slide){
  if(muted)return;
  try{
    ac=ac||new AudioContext();
    const o=ac.createOscillator(),n=ac.createGain(),t=ac.currentTime;
    o.type=type||"square";o.frequency.setValueAtTime(f,t);
    if(slide)o.frequency.exponentialRampToValueAtTime(Math.max(30,f+slide),t+d);
    n.gain.setValueAtTime(v||.05,t);n.gain.exponentialRampToValueAtTime(.001,t+d);
    o.connect(n);n.connect(ac.destination);o.start();o.stop(t+d);
  }catch(e){}
}

/* ---------- Game state ---------- */
let ship,ast,bul,items,par,score,lives,wave,t,spT,coreT,charge,shieldOn,slow,dbl,shake;
const lane=i=>(i?.62:.36)*u, PR=()=>.17*u;
function reset(){
  ship={a:-Math.PI/2,r:lane(1),ln:1,inv:0,cd:0};
  ast=[];bul=[];items=[];par=[];score=0;lives=MODES[mode].lives;wave=1;t=0;spT=1;coreT=1;charge=0;shieldOn=false;slow=0;dbl=0;shake=0;
}
reset();
function show(title,msg,sub,label){elD.style.display=title=="PAUSED"?"none":"flex";elT.textContent=title;elM.textContent=msg;elS.textContent=sub;btn.textContent=label;ov.classList.remove("hide")}
function start(){reset();S="play";ov.classList.add("hide");snd(440,.2,"sine",.06,440)}
function pause(){
  if(S=="play"){S="pause";show("PAUSED","Take a breath. Press P or the button to resume.","","RESUME")}
  else if(S=="pause"){S="play";ov.classList.add("hide")}
}
function over(){
  S="over";
  const best=score>hi;
  if(best){hi=score;try{localStorage.setItem("orbit-hi-"+mode,hi)}catch(e){}}
  snd(300,.8,"sawtooth",.07,-250);
  show("GAME OVER",MODES[mode].name+" · Score "+String(score).padStart(6,"0")+" · Wave "+wave,(best?"New high score! ":"")+hs(),"PLAY AGAIN");
}
btn.onclick=()=>S=="pause"?pause():start();
document.querySelectorAll("#dif button").forEach(b=>b.onclick=()=>setMode(b.dataset.m));
setMode(mode);
show("ORBIT RUSH",elM.textContent,hs(),"START");

/* ---------- Input ---------- */
addEventListener("keydown",e=>{
  K[e.code]=1;
  if(e.code=="Space")e.preventDefault();
  if(e.code=="KeyP"||e.code=="Escape")pause();
  else if(e.code=="KeyM")muted=!muted;
  else if(dm[e.code]&&(S=="menu"||S=="over"))setMode(dm[e.code]);
  else if(e.code=="Enter"&&S!="play"){S=="pause"?pause():start()}
});
addEventListener("keyup",e=>K[e.code]=0);
document.querySelectorAll("#tc button").forEach(b=>{
  const k=b.dataset.k;
  b.addEventListener("pointerdown",e=>{e.preventDefault();K[k]=1;if(k=="ln"&&S=="play")ship.ln=1-ship.ln});
  ["pointerup","pointerleave","pointercancel"].forEach(ev=>b.addEventListener(ev,()=>K[k]=0));
});
document.addEventListener("visibilitychange",()=>{if(document.hidden&&S=="play")pause()});

/* ---------- Helpers ---------- */
const pos=(a,r)=>({x:cx+Math.cos(a)*r,y:cy+Math.sin(a)*r});
function burst(x,y,col,n){for(let i=0;i<n;i++){const a=rnd(0,TAU),v=rnd(40,200);par.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,l:rnd(.3,.8),m:.8,c:col})}}
function fire(){
  if(ship.cd>0)return;
  ship.cd=.22;
  const p=pos(ship.a,ship.r),v=.95*u;
  bul.push({x:p.x,y:p.y,vx:Math.cos(ship.a)*v,vy:Math.sin(ship.a)*v});
  snd(880,.1,"square",.03,-500);
}
function spawnAst(){
  const r=rnd(.035,.065)*u,d=Math.hypot(W,H)/2+r+10;
  ast.push({a:rnd(0,TAU),d,r,v:(.2+wave*.035+rnd(0,.1))*u*MODES[mode].speed,sp:rnd(-.12,.12),rot:rnd(0,TAU),
    sh:Array.from({length:9},()=>rnd(.75,1.15))});
}
const PU={shield:{c:"#4df0ff",l:"S"},slow:{c:"#b78bff",l:"T"},x2:{c:"#ffd54d",l:"2"}};

/* ---------- Update ---------- */
function update(dt){
  t+=dt;wave=1+Math.floor(t/30);
  const ts=slow>0?.45:1;
  const dir=((K.ArrowRight||K.KeyD||K.tr)?1:0)-((K.ArrowLeft||K.KeyA||K.tl)?1:0);
  ship.a+=dir*2.8*dt;
  if(K.ArrowUp||K.KeyW)ship.ln=1;
  if(K.ArrowDown||K.KeyS)ship.ln=0;
  ship.r+=(lane(ship.ln)-ship.r)*Math.min(1,dt*10);
  ship.cd-=dt;ship.inv-=dt;slow-=dt;dbl-=dt;shake=Math.max(0,shake-dt*3);
  if(K.Space||K.fb)fire();
  const sp=pos(ship.a,ship.r);

  spT-=dt*ts;
  if(spT<=0){spT=Math.max(.3,1.1-wave*.1)*MODES[mode].spawn;spawnAst()}
  coreT-=dt;
  if(coreT<=0){coreT=2.6;if(items.filter(i=>i.k=="core").length<3)items.push({k:"core",a:rnd(0,TAU),r:lane(0),l:12})}

  for(let i=bul.length-1;i>=0;i--){
    const b=bul[i];b.x+=b.vx*dt;b.y+=b.vy*dt;
    if(b.x<-20||b.y<-20||b.x>W+20||b.y>H+20)bul.splice(i,1);
  }
  for(let i=ast.length-1;i>=0;i--){
    const s=ast[i];
    s.d-=s.v*dt*ts;s.a+=s.sp*dt*ts;s.rot+=dt;
    const p=pos(s.a,s.d);s.x=p.x;s.y=p.y;
    if(s.d<PR()+s.r*.5){burst(p.x,p.y,"#ff9a4d",8);ast.splice(i,1);snd(120,.2,"sawtooth",.04,-60);continue}
    let dead=false;
    for(let j=bul.length-1;j>=0;j--){
      if(Math.hypot(bul[j].x-p.x,bul[j].y-p.y)<s.r+4){
        bul.splice(j,1);dead=true;break;
      }
    }
    if(dead){
      score+=10*(dbl>0?2:1);burst(p.x,p.y,"#ffb36b",14);snd(200,.18,"sawtooth",.05,-120);
      if(Math.random()<.12){
        const keys=Object.keys(PU);
        items.push({k:keys[Math.floor(Math.random()*keys.length)],a:s.a,r:Math.abs(s.d-lane(0))<Math.abs(s.d-lane(1))?lane(0):lane(1),l:10});
      }
      ast.splice(i,1);continue;
    }
    if(ship.inv<=0&&Math.hypot(sp.x-p.x,sp.y-p.y)<s.r+.03*u){
      burst(p.x,p.y,"#ff9a4d",16);ast.splice(i,1);
      if(shieldOn){shieldOn=false;ship.inv=.6;snd(500,.3,"sine",.06,-300)}
      else{lives--;ship.inv=1.6;shake=1;snd(160,.35,"sawtooth",.07,-100);if(lives<=0){over();return}}
    }
  }
  for(let i=items.length-1;i>=0;i--){
    const it=items[i];it.a+=.25*dt;it.l-=dt;
    const p=pos(it.a,it.r);
    if(it.l<=0){items.splice(i,1);continue}
    if(Math.hypot(sp.x-p.x,sp.y-p.y)<.065*u){
      if(it.k=="core"){score+=50*(dbl>0?2:1);charge+=25;if(charge>=100){charge=0;shieldOn=true}snd(900,.12,"sine",.05,500)}
      else{
        score+=25;snd(600,.25,"triangle",.06,600);
        if(it.k=="shield")shieldOn=true;else if(it.k=="slow")slow=6;else dbl=8;
      }
      burst(p.x,p.y,PU[it.k]?PU[it.k].c:"#6bff9a",12);items.splice(i,1);
    }
  }
  for(let i=par.length-1;i>=0;i--){
    const q=par[i];q.x+=q.vx*dt;q.y+=q.vy*dt;q.l-=dt;if(q.l<=0)par.splice(i,1);
  }
}

/* ---------- Drawing ---------- */
function draw(now){
  g.save();
  g.fillStyle="#070b1a";g.fillRect(0,0,W,H);
  if(shake>0)g.translate(rnd(-1,1)*shake*8,rnd(-1,1)*shake*8);
  for(const s of stars){g.globalAlpha=.4+.4*Math.sin(now/700+s.p);g.fillStyle="#fff";g.fillRect(s.x*W,s.y*H,s.s,s.s)}
  g.globalAlpha=1;
  // lanes
  g.strokeStyle="rgba(77,240,255,.18)";g.lineWidth=1.5;g.setLineDash([6,10]);
  for(const i of [0,1]){g.beginPath();g.arc(cx,cy,lane(i),0,TAU);g.stroke()}
  g.setLineDash([]);
  // planet
  const pg=g.createRadialGradient(cx-PR()*.3,cy-PR()*.3,PR()*.1,cx,cy,PR());
  pg.addColorStop(0,"#6fb6ff");pg.addColorStop(1,"#1b3a8a");
  g.fillStyle=pg;g.shadowColor="#4d8dff";g.shadowBlur=30;
  g.beginPath();g.arc(cx,cy,PR(),0,TAU);g.fill();g.shadowBlur=0;
  // items
  for(const it of items){
    const p=pos(it.a,it.r),c=it.k=="core"?"#6bff9a":PU[it.k].c;
    g.globalAlpha=it.l<3?.5+.5*Math.sin(now/80):1;
    g.fillStyle=c;g.shadowColor=c;g.shadowBlur=14;
    g.beginPath();g.arc(p.x,p.y,it.k=="core"?.022*u:.035*u,0,TAU);g.fill();g.shadowBlur=0;
    if(it.k!="core"){g.fillStyle="#070b1a";g.font="bold "+Math.round(.04*u)+"px system-ui";g.textAlign="center";g.textBaseline="middle";g.fillText(PU[it.k].l,p.x,p.y+1)}
    g.globalAlpha=1;
  }
  // asteroids
  g.strokeStyle="#c9b8a6";g.fillStyle="#3a3340";g.lineWidth=2;
  for(const s of ast){
    g.beginPath();
    s.sh.forEach((m,i)=>{const a=s.rot+i/s.sh.length*TAU;const x=s.x+Math.cos(a)*s.r*m,y=s.y+Math.sin(a)*s.r*m;i?g.lineTo(x,y):g.moveTo(x,y)});
    g.closePath();g.fill();g.stroke();
  }
  // bullets
  g.fillStyle="#fff";g.shadowColor="#ff4d8d";g.shadowBlur=10;
  for(const b of bul){g.beginPath();g.arc(b.x,b.y,3.5,0,TAU);g.fill()}
  g.shadowBlur=0;
  // ship
  if(S!="over"&&!(ship.inv>0&&Math.floor(now/90)%2)){
    const p=pos(ship.a,ship.r),z=.04*u;
    g.save();g.translate(p.x,p.y);g.rotate(ship.a);
    g.fillStyle="#4df0ff";g.shadowColor="#4df0ff";g.shadowBlur=14;
    g.beginPath();g.moveTo(z,0);g.lineTo(-z*.8,z*.7);g.lineTo(-z*.4,0);g.lineTo(-z*.8,-z*.7);g.closePath();g.fill();
    g.shadowBlur=0;
    if(shieldOn){g.strokeStyle="rgba(255,255,255,.85)";g.lineWidth=2.5;g.beginPath();g.arc(0,0,z*1.5,0,TAU);g.stroke()}
    g.restore();
  }
  // particles
  for(const q of par){g.globalAlpha=Math.max(0,q.l/q.m);g.fillStyle=q.c;g.fillRect(q.x,q.y,3,3)}
  g.globalAlpha=1;g.restore();
  hud();
}
function hud(){
  const m=Math.max(12,u*.05),fs=Math.max(14,Math.round(u*.05));
  g.font="bold "+fs+"px system-ui";g.textBaseline="top";g.fillStyle="#e8f0ff";
  g.textAlign="left";g.fillText("SCORE "+String(score).padStart(6,"0"),m,m);
  g.fillStyle="#4df0ff";g.fillText("WAVE "+wave,m,m+fs*1.4);
  g.fillStyle="#8fa0c8";g.font=Math.round(fs*.7)+"px system-ui";g.fillText(MODES[mode].name+" \u00B7 BEST "+String(hi).padStart(6,"0"),m,m+fs*2.8);
  g.textAlign="right";g.fillStyle="#ff4d8d";g.font="bold "+fs+"px system-ui";
  g.fillText("LIVES "+"\u2665 ".repeat(Math.max(0,lives)).trim(),W-m,m);
  g.font=Math.round(fs*.75)+"px system-ui";
  let y=m+fs*1.5;
  if(slow>0){g.fillStyle=PU.slow.c;g.fillText("SLOW-MO "+Math.ceil(slow)+"s",W-m,y);y+=fs}
  if(dbl>0){g.fillStyle=PU.x2.c;g.fillText("DOUBLE SCORE "+Math.ceil(dbl)+"s",W-m,y)}
  // shield bar
  const bw=Math.min(W*.5,320),bx=(W-bw)/2,by=H-m-(matchMedia("(pointer:coarse)").matches?96:0)-10;
  g.fillStyle="rgba(255,255,255,.12)";g.fillRect(bx,by,bw,10);
  g.fillStyle=shieldOn?"#ffffff":"#4df0ff";g.fillRect(bx,by,bw*(shieldOn?1:charge/100),10);
  g.textAlign="center";g.fillStyle="#8fa0c8";g.font=Math.round(fs*.7)+"px system-ui";
  g.fillText(shieldOn?"SHIELD READY":"SHIELD",W/2,by-fs);
}

/* ---------- Main loop ---------- */
let last=performance.now();
function frame(now){
  const dt=Math.min(.05,(now-last)/1000);last=now;
  if(S=="play")update(dt);
  draw(now);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
