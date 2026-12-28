import {Motion,assign} from './js/motion.js';
const A=4/3, T=0.2, fps=25; let seed=1; const R=()=>{seed=(seed*16807)%2147483647;return seed/2147483647-.5};
function body({up=0,x=0,arm=[.15,.1],kneeL=0,kneeR=0,scale=1,wr=0,armR=null,spread=0,noise=.004,crouch=0,yaw=0}={}){const t=T*scale,cx=A/2+x*T,sy=.42-up*T+crouch*T,hy=sy+t*(1-crouch*.25),l=Array.from({length:33},()=>({x:.5,y:.5,visibility:.9}));
 const set=(i,X,Y)=>{l[i]={x:1-(X+R()*noise)/A,y:Y+R()*noise,visibility:.9}};set(0,cx,sy-.45*t);set(7,cx-.2*t,sy-.5*t);set(8,cx+.2*t,sy-.5*t);
 [[-1,0],[1,1]].forEach(([s,i])=>{const S=[cx+s*.33*t*Math.cos(yaw),sy],Q=i&&armR||arm,E=[S[0]+s*Math.sin(Q[0])*.5*t,sy+Math.cos(Q[0])*.5*t],W=[E[0]+s*Math.sin(Q[1])*.5*t,E[1]+Math.cos(Q[1])*.5*t+s*wr*t];set(11+i,...S);set(13+i,...E);set(15+i,...W);const k=i?kneeR:kneeL;set(23+i,cx+s*.2*t*Math.cos(yaw),hy);set(25+i,cx+s*(.22+spread*.5)*t,hy+(.75-crouch*.5)*t-k*t*.4);set(27+i,cx+s*(.22+spread)*t,.42+t*2.55-k*t*.5-up*T)});return l}
function run(name,sec,f){const m=new Motion();let t=0,maxRun=0,fl=0,ducks=0,was=false,sumRun=0,n=0;const go=(s,g)=>{const t0=t;while(t-t0<s){t+=1/fps+R()*.01;assign([m],[body(g(t-t0))],t,A);if(g!==still){maxRun=Math.max(maxRun,m.run);sumRun+=m.run;fl+=m.flap;n++}if(m.ducking&&!was)ducks++;was=m.ducking}};go(3.2,still);const cal=!!m.base;go(sec,f);const o={cal,jumps:m.jumps,spins:m.spins,throws:m.throws,ducks,run:+(sumRun/n).toFixed(2),maxRun:+maxRun.toFixed(2),lane:+m.lane.toFixed(2),flap:+(fl/n).toFixed(2)};console.log(name.padEnd(26),JSON.stringify(o));return m}
const still=()=>({}),S=Math.sin,pi=Math.PI;
const hop=h=>t=>{const c=t%2;return c<.35?{up:4*h*(c/.35)*(1-c/.35)}:c>1.75?{up:-.12*S((c-1.75)/.25*pi)}:{}};
run('stand still 10s',10,()=>({}));
run('5 jumps, 10cm (.33T)',10,hop(.33));run('5 jumps, tiny (.24T)',10,hop(.24));run('5 jumps, big (.7T)',10,hop(.7));
run('run on spot (small)',8,t=>({up:.06+.06*S(t*2*pi*4),kneeL:Math.max(0,S(t*4*pi)),kneeR:Math.max(0,-S(t*4*pi)),wr:.2*S(t*4*pi)}));
run('run on spot (bouncy)',8,t=>({up:.1+.1*S(t*2*pi*4.5),kneeL:Math.max(0,S(t*4.5*pi)),kneeR:Math.max(0,-S(t*4.5*pi)),wr:.4*S(t*4.5*pi)}));
run('fidget/sway',8,t=>({x:.1*S(t*2),up:.03*S(t*3),wr:.1*S(t*2.5)}));
run('raise arms, shoulders +.1T',8,t=>({arm:[1.5+1.4*S(t*3),1.5+1.4*S(t*3)],up:.05+.05*S(t*3)}));
run('3 ducks',9,t=>{const c=t%3;return {crouch:c<.4?c/.4*.8:c<1.5?.8:c<1.9?(1.9-c)/.4*.8:0}});
run('step right',3,t=>({x:Math.min(1,t)*1.1}));run('step left',3,t=>({x:-Math.min(1,t)*1.1}));
run('walk closer',6,t=>({scale:1+t*.08,up:t*.06}));
const turn=(per,sec)=>t=>{const c=t%per;return{yaw:c<sec?c/sec*2*pi:0,up:.05*Math.abs(S(t*9))}};
run('SPIN 3 normal (1.5s)',12,turn(4,1.5));run('SPIN 3 slow (3s)',15,turn(5,3));run('SPIN 3 fast (0.8s)',9,turn(3,.8));
run('SPIN 3, tracker blind to backs',12,t=>{const o=turn(4,1.6)(t);o.yaw=Math.acos(Math.abs(Math.cos(o.yaw)));return o});
run('look sideways x3 (no spin)',15,t=>{const c=t%5;return{yaw:c<1.5?1.4*S(c/1.5*pi):0}});
const thr=(hi,lo,sec)=>t=>{const c=t%2;const a=c<.8?lo+(hi-lo)*c/.8:c<.8+sec?hi+(lo-hi)*(c-.8)/sec:lo;return{armR:[a,a]}};
run('THROW 5 overarm',10,thr(2.7,.5,.22));run('THROW 5 lazy overarm',10,thr(2.2,.6,.35));run('THROW 5 underarm',10,t=>{const c=t%2,a=c<.25?.1+c/.25*1.8:c<1.2?1.9-(c-.25)/.95*1.8:.1;return{armR:[a,a]}});
run('FLAP slow small',8,t=>{const a=1.5+.6*S(t*2*pi*1.2);return {arm:[a,a],up:.04*S(t*7)}});run('FLAP fast big',8,t=>{const a=1.5+.9*S(t*2*pi*2);return {arm:[a,a],up:.06+.06*S(t*12)}});
{const cl=(name,per,open)=>{const m=run(name,per*5+.1,t=>{const c=(t%per)/per,k=c<.5?1-c*2:c*2-1;return{arm:[.75,-1.35+k*open]}});console.log('    claps seen:',m.claps)};cl('CLAP 5 slow',1.2,2.0);cl('CLAP 5 quick',.6,2.0);for(const [n,f] of [['FALSE ducks',t=>({crouch:t%3<1?.8:0})],['FALSE dance',t=>({x:.12*S(t*5),arm:[1.2+.6*S(t*5),1.6+.6*S(t*5)]})],['FALSE jumps',t=>({up:.35*Math.abs(S(t*3))})]]){const q=run(n,6,f);console.log('    claps seen:',q.claps)}const w=run('RUN, no claps',6,t=>({arm:[.6+.3*S(t*12),1.6]}));console.log('    claps seen:',w.claps)}
const P={airplane:{arm:[1.5,1.6]},tree:{arm:[2.8,3]},bunny:{arm:[2,4]},hero:{arm:[.9,-.6]},flamingo:{arm:[1.3,1.4],kneeL:1},star:{arm:[2.1,2.2],spread:.6},stand:{}};
for(const k in P){const m=run('pose '+k,2,()=>P[k]);console.log('    matches:',Object.keys(P).filter(q=>m.matches(q)).join(' ')||'none')}
// two people: P1 jumps, P2 ducks and steps; the list order is shuffled every frame, and P2 leaves for a while
{const W=16/9,m=[new Motion([0,.5]),new Motion([.5,1])];let t=0,d=[0,0],w=[0,0],minmax=[[9,-9],[9,-9]],lostOk=true;
 const at=(o,cx)=>body(o).map(q=>({...q,x:1-(((1-q.x)*A-A/2)+cx)/W}));
 for(let i=0;i<25*16;i++){t+=1/25;const c=t<3.2?{}:hop(.35)(t-3.2),q=(t-3.2)%3,b=t<3.2?{}:{crouch:q<.4?q/.4*.8:q<1.2?.8:q<1.6?(1.6-q)/.4*.8:0,x:t>8?.7:0},gone=t>12&&t<13.5;
  let l=[at(c,W*.27)];if(!gone)l.push(at(b,W*.73));if(R()>0)l.reverse();assign(m,l,t,W);if(gone&&t>12.6&&(m[1].seen||!m[0].seen))lostOk=false;
  m.forEach((x,k)=>{if(x.ducking&&!w[k])d[k]++;w[k]=x.ducking;if(x.base)minmax[k]=[Math.min(minmax[k][0],x.lane),Math.max(minmax[k][1],x.lane)]})}
 console.log('TWO  P1 jumps',m[0].jumps,'ducks',d[0],'lane',minmax[0],'| P2 jumps',m[1].jumps,'ducks',d[1],'lane',minmax[1],'| absence noticed',lostOk)}
// dancing, freezing, waddling, stomping, balancing
{const go=(name,f,sec=6)=>{const m=new Motion();let t=0,s={moving:0,sway:0,stomp:0,out:0,jumps:0},n=0;while(t<3.2){t+=1/25;m.update(body({}),t,A)}const t0=t;while(t-t0<sec){t+=1/25;m.update(body(f(t-t0)),t,A);if(t-t0>1.5){n++;s.moving+=m.moving;s.sway+=m.sway;s.stomp+=m.stomp;s.out+=m.armsOut?1:0}}for(const k in s)s[k]=+(s[k]/n).toFixed(2);s.jumps=m.jumps;console.log(name.padEnd(26),JSON.stringify(s))};
go('STILL',()=>({}));go('STILL, noisy tracking',()=>({noise:.01}));go('DANCE gentle',t=>({x:.12*S(t*5),arm:[1.2+.6*S(t*5),1.6+.6*S(t*5)],up:.04*S(t*10)}));go('DANCE wild',t=>({x:.2*S(t*7),arm:[1.5+S(t*7),2+S(t*7)],up:.1+.1*S(t*14)}));
go('WADDLE',t=>({x:.28*S(t*5)}));go('WADDLE small',t=>({x:.16*S(t*5)}));go('STOMP slow',t=>({kneeL:Math.max(0,S(t*5)),kneeR:Math.max(0,-S(t*5))}));go('ARMS OUT',()=>({arm:[1.5,1.6]}));go('ARMS OUT droopy',()=>({arm:[1.15,1.2]}));go('ARMS DOWN',()=>({arm:[.2,.2]}));}
