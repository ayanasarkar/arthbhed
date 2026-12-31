/* Everything drawn with dots on the ArthBhed page.
   FX.air and FX.tick are plain-JavaScript versions of Particles and Number Ticker from Magic UI
   (MIT, listed on 21st.dev); Ripple is in style.css. The voice wave, the phone dots and the
   96-recording chart are written for this project. */
const FX=(()=>{
const calm=matchMedia('(prefers-reduced-motion:reduce)'),still=()=>calm.matches,C={},all=[];
const rnd=(a=1,b)=>b===undefined?Math.random()*a:a+Math.random()*(b-a),any=a=>a[Math.random()*a.length|0],clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v,smooth=t=>(t=clamp(t),t*t*(3-2*t)),ease=t=>t<.5?4*t*t*t:1-(2-2*t)**3/2,out=t=>1-(1-t)**3;
const hash=(a,b)=>{const z=Math.sin(a*12.9898+b*78.233)*43758.5453;return z-Math.floor(z)};

/* one disc and one soft glow per colour, drawn scaled: far cheaper than thousands of arcs */
const pics={},disc=(c,soft)=>pics[c+(soft||'')]??=(()=>{const e=document.createElement('canvas');e.width=e.height=48;const g=e.getContext('2d');if(soft){const r=g.createRadialGradient(24,24,0,24,24,24);r.addColorStop(0,c);r.addColorStop(1,c+'00');g.fillStyle=r}else g.fillStyle=c;g.beginPath();g.arc(24,24,soft?24:23,0,7);g.fill();return e})();
const dot=(c,col,x,y,r,a=1,soft)=>{if(a<.015||r<.15)return;c.globalAlpha=a;c.drawImage(disc(col,soft),x-r,y-r,r*2,r*2)};
const theme=()=>{const g=getComputedStyle(document.body);for(const k of['ink','mid','dim','line','line2','sub','rose','blue','card'])C[k]=g.getPropertyValue('--'+k).trim();C.dark=document.body.classList.contains('dark');all.forEach(s=>s.redraw())};

/* a canvas that only runs while it is on screen; `once` ones redraw only when asked */
function stage(cv,draw,{fit,once,max=2}={}){const c=cv.getContext('2d'),s={c,cv,w:0,h:0,t:0,on:false,slow:0};let raf=0,last=0,D=1;const quiet=()=>once||still();
 const paint=dt=>{if(!s.w)return;c.setTransform(D,0,0,D,0,0);c.globalAlpha=1;c.clearRect(0,0,s.w,s.h);draw(s,dt);c.globalAlpha=1};
 const size=()=>{const w=cv.offsetWidth,h=cv.offsetHeight;if(!w||!h||(w===s.w&&h===s.h))return;s.w=w;s.h=h;D=Math.min(once?3:max,(devicePixelRatio||1)*(once?1.3:1));cv.width=w*D;cv.height=h*D;fit?.(s);if(quiet())paint(0)};
 const tick=n=>{const raw=(n-last)/1000,dt=Math.min(.05,raw);last=n;s.t+=dt;s.slow=s.slow*.97+(raw>.027?.03:0);paint(dt);raf=s.on&&!quiet()?requestAnimationFrame(tick):0},wake=()=>{if(s.on&&!raf&&!quiet()){last=performance.now();raf=requestAnimationFrame(tick)}};
 s.redraw=()=>{size();if(quiet()||!raf)paint(0)};new ResizeObserver(size).observe(cv);new IntersectionObserver(e=>{s.on=e[e.length-1].isIntersecting;wake()}).observe(cv);calm.addEventListener?.('change',()=>{s.redraw();wake()});all.push(s);size();return s}

/* sound as a halftone: columns of dots under a loudness curve */
const strip=(cv,env,col='rose',gap=5.6)=>{let E=env;const s=stage(cv,({c,w,h})=>{const n=w/gap|0;for(let i=0;i<n;i++){const v=E[i/n*E.length|0]**.75*(h/2-2);for(let k=0;k*gap<=v;k++)for(const d of k?[1,-1]:[1])dot(c,C[col],(i+.5)*gap,h/2+d*k*gap,gap*.36*(1-.6*k*gap/(v+gap)))}},{once:1});return{set(e){E=e;s.redraw()}}};

/* ---------- hero: one voice, two meanings ---------- */
function wave(cv,E){const p={x:-999,y:-999},box=cv.closest('header');addEventListener('pointermove',e=>{const r=cv.getBoundingClientRect();p.x=e.clientX-r.left;p.y=e.clientY-r.top},{passive:true});
 const env=u=>{const n=E.length,i=((u%n)+n)%n,a=i|0,f=i-a;return E[a]*(1-f)+E[(a+1)%n]*f};
 stage(cv,({c,w,h,t,slow})=>{const m=innerWidth<860,x0=m?8:28,xs=m?w*.3:150,len=m?w*.36:Math.min(215,w*.3),cy=m?h/2:236,sp=m?64:128,gap=(m?5.2:6.5)*(slow>.5?1.3:1),am=m?.52:1,R=m?46:74;if(still())t=1.3;
  /* a soft glow that follows how loud the voice is */
  if(slow<.5||still())for(let x=x0+40;x<w;x+=30){const q=smooth((x-xs)/len),v=env((x-x0)/gap-t*14);for(const s of q>0?[-1,1]:[0])dot(c,s?(s<0?C.rose:C.blue):C.ink,x,cy+s*sp*q,(50+90*v)*am,(C.dark?.17:.063)*(s?q:.5),1)}
  const put=(col,x,y,r,a)=>{const dx=x-p.x,dy=y-p.y,q=dx*dx+dy*dy;if(q<R*R){const l=Math.sqrt(q)||1,f=(1-l/R)**2*34;x+=dx/l*f;y+=dy/l*f}dot(c,col,x,y,r,a)};
  for(let x=x0,i=0;x<w+4;x+=gap,i++){const f=smooth((x-x0)/(m?60:130)),q=smooth((x-xs)/len),A=(15+116*env(i-t*14)**.8)*f*(1-.4*q)*am;
   for(const s of q>0?[-1,1]:[0]){const y=cy+s*sp*q,to=s<0?C.rose:C.blue;
    for(let k=0;k*gap<A;k++)for(const d of k?[1,-1]:[1]){const yy=y+d*k*gap;if(s&&(yy-cy)*s<gap*.3)continue;/* ink turns to colour dot by dot */
     put(s&&q>hash(i,k*d+s*50)*.5+.02?to:C.ink,x,yy,(m?1.9:2.35)*(1-.72*k*gap/A),.94*f)}
    for(let n=0;n<(m?2:3);n++){const u=hash(i*3+n,s+4);if(u>.4){const l=(t*.35+u*7)%1;put(s?to:C.ink,x+u*6+l*14,y+(hash(i,n+9)>.5?-1:1)*(A+3+l*62*am),1.9*(1-l),(1-l)*.75*f)}}}}});}

/* ---------- Particles, after Magic UI: drifting dots that lean towards the pointer ---------- */
function air(cv){const m={x:0,y:0};let L=[];const make=s=>({x:rnd(s.w),y:rnd(s.h),tx:0,ty:0,r:rnd(.6,1.7),a:0,to:rnd(.08,.34),dx:rnd(-6,6),dy:rnd(-9,3),g:rnd(.1,4),c:any(['dim','dim','rose','blue'])});
 addEventListener('pointermove',e=>{const r=cv.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2;if(Math.abs(x)<r.width/2&&Math.abs(y)<r.height/2){m.x=x;m.y=y}},{passive:true});
 stage(cv,(s,dt)=>{for(let i=0;i<L.length;i++){const p=L[i],e=Math.min(p.x+p.tx,s.w-p.x-p.tx,p.y+p.ty,s.h-p.y-p.ty)/20;p.a=still()?p.to:e>1?Math.min(p.to,p.a+.4*dt):p.to*Math.max(0,e);p.x+=p.dx*dt;p.y+=p.dy*dt;p.tx+=(m.x*p.g/50-p.tx)*dt*1.2;p.ty+=(m.y*p.g/50-p.ty)*dt*1.2;dot(s.c,C[p.c],p.x+p.tx,p.y+p.ty,p.r,p.a);if(p.x<-4||p.x>s.w+4||p.y<-4||p.y>s.h+4)L[i]=make(s)}},{max:1,fit:s=>{L=Array.from({length:Math.min(90,s.w*s.h/9000|0)},()=>make(s))}})}

/* ---------- 96 recordings, 96 dots ---------- */
function swarm(cv,names,tip){let cut=.006,band=0,D=[],S,G,hot=-1;const T=(c,t,x,y,al='left',col=C.mid,f='500 14.5px Dev,Sans')=>{c.globalAlpha=1;c.font=f;c.fillStyle=col;c.textAlign=al;c.fillText(t,x,y)};
 const X=v=>G.L+(clamp(v,-.0178,.0178)+.0178)/.0356*(G.R-G.L),row=n=>G.top+G.rh*(n+.5)+(G.m?9:0);
 const nest=d=>{const j=d.i%32;return{x:(G.m?8:4)+(j%8)*(G.m?7:9),y:row(d.n)+(G.m?-14:18)+(j/8|0)*(G.m?7:9)}};
 const place=()=>{for(const n of[0,1,2]){const put=[];for(const d of D.filter(d=>d.n===n&&d.lean!==null).sort((a,b)=>a.lean-b.lean)){const x=X(d.lean);let k=0,y;for(;;k++){y=(k%2?1:-1)*Math.ceil(k/2)*(G.m?11:13);if(!put.some(p=>Math.hypot(p.x-x,p.y-y)<(G.m?10.5:13)))break}put.push({x,y});d.tx=x;d.ty=row(n)+y;d.up=y<=0}}};
 const layout=s=>{const m=s.w<500;G={m,L:m?6:96,R:s.w-(m?6:14),top:54,rh:(s.h-98)/3};place();if(still())D.forEach(d=>{if(d.lean!==null){d.x=d.tx;d.y=d.ty}})};
 S=stage(cv,(s,dt)=>{const{c,w,h}=s,m=G.m;band+=(cut-band)*(dt?1-Math.exp(-10*dt):1);
  c.globalAlpha=1;c.fillStyle=C.sub;c.fillRect(X(-band),G.top-8,X(band)-X(-band),h-G.top-28);c.fillStyle=C.line2;for(const v of[-band,band])c.fillRect(X(v)-.5,G.top-8,1,h-G.top-28);
  const b='560 15px Sans';T(c,m?'“Stop”':'Types “stop”',(X(-.0178)+X(-band))/2,24,'center',C.ink,b);if(band>.0022)T(c,'Asks',X(0),24,'center',C.ink,b);T(c,m?'“Don’t stop”':'Types “don’t stop”',(X(.0178)+X(band))/2,24,'center',C.ink,b);
  names.forEach((n,i)=>{T(c,n,m?6:0,m?G.top+G.rh*i+18:row(i)+5,'left',C.ink,'540 15px Sans');if(i){c.fillStyle=C.line;c.globalAlpha=1;c.fillRect(0,G.top+G.rh*i-4,w,1)}});
  const r=m?4.5:5.3,late=[];for(const d of D){const wait=d.lean===null;const q=wait?nest(d):{x:d.tx,y:d.ty};if(d.x===undefined){Object.assign(d,nest(d),{vx:0,vy:0,d:rnd(.05,1)})}
   if(!dt){d.x=q.x;d.y=q.y;d.d=0}else if((d.d-=dt)<0||wait){const k=wait?90:46;d.vx=(d.vx+(q.x-d.x)*k*dt)*Math.exp(-8.5*dt);d.vy=(d.vy+(q.y-d.y)*k*dt)*Math.exp(-8.5*dt);d.x+=d.vx*dt;d.y+=d.vy*dt}
   const sp=Math.hypot(d.vx,d.vy),col=wait||d.d>0?C.line2:d.y1?C.rose:C.blue,near=Math.hypot(d.x-q.x,d.y-q.y);
   if(sp>60)for(let k=1;k<6;k++)dot(c,col,d.x-d.vx*k*.011,d.y-d.vy*k*.011,r*(1-k*.15),.32-k*.05);
   dot(c,col,d.x,d.y,wait||d.d>0?2.7:r);
   if(!wait&&near<3&&Math.abs(d.lean)>=cut&&(d.lean>0)!==!!d.y1)late.push(d);if(d.i===hot){c.globalAlpha=1;c.strokeStyle=C.ink;c.lineWidth=1.5;c.beginPath();c.arc(d.x,d.y,r+3,0,7);c.stroke()}}
  const said=[];for(const d of late){c.globalAlpha=1;c.strokeStyle=C.ink;c.lineWidth=1.6;c.beginPath();c.arc(d.x,d.y,r+4,0,7);c.stroke();if(late.filter(e=>e.n===d.n).length<3&&!said.some(e=>e.n===d.n&&Math.abs(e.x-d.x)<52)&&said.push(d))T(c,'Wrong',d.x,d.y+(d.up?-15:26),'center',C.ink,'560 13px Sans')}
  const y=h-6,x=m?6:G.L;dot(c,C.rose,x+5,y-5,5);T(c,'Person said “don’t”',x+17,y);dot(c,C.blue,x+165,y-5,5);T(c,'Left it out',x+177,y)},{fit:layout});
 const look=e=>{const r=cv.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;let best=18,h=null;for(const d of D){const l=Math.hypot(d.x-x,d.y-y);if(d.lean!==null&&l<best){best=l;h=d}}const was=hot;hot=h?h.i:-1;if(!h)tip.hidden=true;else{tip.innerHTML=h.say(h);tip.hidden=false;const half=tip.offsetWidth/2;tip.style.left=clamp(h.x,half,S.w-half)+'px';tip.style.top=h.y+'px'}if(was!==hot&&still())S.redraw()};
 cv.addEventListener('pointermove',look);cv.addEventListener('pointerdown',look);cv.addEventListener('pointerleave',()=>{hot=-1;tip.hidden=true;if(still())S.redraw()});
 return{set(d){D=d;layout(S);S.redraw()},cut(v){cut=v;if(still())S.redraw()},reset(){D.forEach(d=>{d.lean=null;d.d=0});if(still())S.redraw()},put(i,lean){D[i].lean=lean;D[i].d=0;D[i].vy=rnd(-260,260);place();if(still())S.redraw()}}}

/* ---------- the phone ---------- */
const pen=document.createElement('canvas').getContext('2d',{willReadFrequently:true});
function ink(word,z,want){const f=`600 ${z}px Dev`;pen.font=f;const w=Math.ceil(pen.measureText(word).width)+8,b=Math.ceil(z*1.05),h=Math.ceil(z*1.55);pen.canvas.width=w;pen.canvas.height=h;pen.font=f;pen.fillText(word,4,b);const d=pen.getImageData(0,0,w,h).data,p=[];for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(d[(y*w+x)*4+3]>130)p.push({x:x-4,y:y-b});for(let i=0;i<want&&p.length;i++){const j=i+Math.random()*(p.length-i)|0;[p[i],p[j]]=[p[j]||p[i],p[i]]}return p.slice(0,want)}
function dust(cv,el){let P=[],step='idle',mode='arth',risk=null,lv=null,front=0,near=false,arms=[],B={};const ROSE='#E0246E',BLUE='#2A6FDB',INK='#121815',PALE='#C3CBC6',off=()=>mode==='plain';
 const box=e=>{const a=B.cv??=cv.getBoundingClientRect(),k=cv.offsetWidth/a.width,b=e.getBoundingClientRect();return{x:(b.left-a.left)*k,y:(b.top-a.top)*k,w:b.width*k,h:b.height*k,cx:(b.left-a.left+b.width/2)*k,cy:(b.top-a.top+b.height/2)*k}},live=(n,e)=>B[n]??=box(e);
 const add=p=>{if(P.length<560&&!still())P.push({t:0,a:1,r:rnd(1,2.2),c:ROSE,...p})},fly=(x0,y0,o)=>add({k:'fly',x0,y0,b:rnd(-34,34),T:rnd(.4,.75),end:.3,...o});
 stage(cv,(s,dt)=>{B={};const c=s.c,L=live('say',el.say),M=live('mic',el.mic),z=el.size(),ly=L.y+z*.346,per=n=>{const v=n*dt;return(v|0)+(Math.random()<v%1?1:0)};
  if(step==='idle'&&!off()){c.globalAlpha=1;c.fillStyle='#DDE3DF';c.fillRect(0,ly,s.w,1.5);for(let x=8,i=0;x<s.w;x+=6,i++)dot(c,PALE,x,ly+9+Math.sin(i*.35-s.t*2.6)*1.6,1.5)}
  if(step==='listen'&&lv){const col=off()?'#8A9690':ROSE;c.globalAlpha=1;c.fillStyle=col;if(!off())c.fillRect(front-3,ly,s.w,2);for(let x=front+3,i=0;x<s.w;x+=6,i++){const v=Math.min(1,.06+lv(i));for(let k=0;k*6<v*50;k++)dot(c,col,x,ly+8+k*6,2.2*(1-k*6/(v*50)*.55));if(!off()&&Math.random()<v*dt*5)add({k:'free',x,y:ly+8+v*50,vx:rnd(-30,10),vy:rnd(10,70),T:rnd(.4,.9),r:rnd(.8,1.7)})}}
  if(near&&risk!==null)for(let i=per(110);i--;)add({k:'orbit',q:rnd(6.283),R:rnd(34,74),v:rnd(3,5)*any([1,-1]),T:rnd(.5,.95),c:any([ROSE,BLUE])});
  if(step==='ask'&&risk!==null&&!off()){const on=[...el.cards.children].findIndex(q=>q.classList.contains('on'));for(let i=per(on<0?46:74);i--;){const j=on<0?(Math.random()<.5?0:1):Math.random()<.9?on:1-on;add({k:'path',j,o:rnd(-6,6),T:rnd(.6,1.05),c:j?ROSE:BLUE,r:rnd(.9,2.1)})}}
  P=P.filter(p=>(p.t+=dt)<p.T+(p.end||0));for(const p of P){const u=Math.min(1,p.t/p.T);let x,y,a=p.a;
   if(p.k==='fly'){if(p.to){const b=live(p.n,p.to);p.x1=b.x+b.w*p.fx;p.y1=b.y+b.h*p.fy}const e=ease(u),dx=p.x1-p.x0,dy=p.y1-p.y0,l=Math.hypot(dx,dy)||1,q=Math.sin(Math.PI*u)*p.b;x=p.x0+dx*e-dy/l*q;y=p.y0+dy*e+dx/l*q;a*=Math.min(1,u*5)*(p.t>p.T?1-(p.t-p.T)/p.end:1)}
   else if(p.k==='free'){const d=Math.exp(-3*dt);p.vx*=d;p.vy=p.vy*d+120*dt;x=p.x+=p.vx*dt;y=p.y+=p.vy*dt;a*=1-u*u}
   else if(p.k==='path'){const A=arms[p.j];if(step!=='ask'||!A)continue;const F=live('fork',el.fork),q=A[Math.min(39,ease(u)*39|0)];x=F.x+q.x+p.o*(.3+u);y=F.y+q.y+(u>.9?(u-.9)*60:0);a*=u<.1?u*10:u>.8?(1-u)*5:1}
   else{const r=p.R+(12-p.R)*out(u);p.q+=p.v*dt*(1+u);x=L.x+risk+Math.cos(p.q)*r;y=ly+16+Math.sin(p.q)*r*.7;a*=Math.sin(Math.PI*u)}
   dot(c,p.c,x,y,p.r,a)}});
 return{step(s,m){mode=m;near=false;if(s==='ready'&&step!=='ready'&&!off()){B={};const L=box(el.say);for(let i=0;i<64;i++)fly(L.x+rnd(L.w),L.y+rnd(40),{to:el.typed,n:'typed',fx:rnd(),fy:rnd(),c:any([ROSE,INK,INK]),T:rnd(.45,.85)})}step=s;if(s!=='listen')lv=null},
  risk(x){risk=x;arms=x===null?[]:[...el.fork.children].map(p=>{const n=p.getTotalLength();return Array.from({length:40},(_,i)=>p.getPointAtLength(n*i/39))})},
  level(f,x){lv=f;front=x},compare(v){near=v&&!off()},
  word(w,x,z){if(off()||still())return;B={};const L=box(el.say),y=L.y+z*(.346+.6385);ink(w,z,74).forEach(p=>fly(rnd()<.7?rnd(L.w*.6,L.w+20):rnd(L.w),L.y+rnd(-24,90),{x1:L.x+x+p.x,y1:y+p.y,c:Math.random()<.6?ROSE:INK,T:rnd(.2,.42),r:rnd(.8,1.5)}))},
  choose(i){if(off())return;B={};const b=box(el.cards.children[i]),col=i?ROSE:BLUE;for(let n=0;n<80;n++){const h=Math.random()<.5,x=h?b.x+rnd(b.w):b.x+(Math.random()<.5?0:b.w),y=h?b.y+(Math.random()<.5?0:b.h):b.y+rnd(b.h),a=Math.atan2(y-b.cy,x-b.cx),v=rnd(40,220);add({k:'free',x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-60,T:rnd(.5,1.1),c:col,r:rnd(1,2.8)})}},
  send(b){if(off())return;B={};const f=box(el.send);for(let i=0;i<80;i++)fly(f.cx+rnd(-12,12),f.cy+rnd(-12,12),{to:b,n:'out',fx:rnd(),fy:rnd(),c:any([ROSE,INK,INK]),T:rnd(.35,.8),b:rnd(-70,70)})}}}

/* ---------- Number Ticker, after Magic UI ---------- */
const run=new WeakMap();
function tick(el,to){let o=run.get(el);if(!o)run.set(el,o={v:+el.textContent||0,raf:0});o.to=to;if(still()){o.v=to;el.textContent=to;return}if(o.raf)return;let last=performance.now();const f=n=>{const dt=Math.min(.05,(n-last)/1000);last=n;o.v+=(o.to-o.v)*(1-Math.exp(-9*dt));if(Math.abs(o.to-o.v)<.05)o.v=o.to;el.textContent=Math.round(o.v);o.raf=o.v===o.to?0:requestAnimationFrame(f)};o.raf=requestAnimationFrame(f)}
return{C,theme,stage,dot,strip,wave,air,swarm,dust,tick,still,ink}})();
