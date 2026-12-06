(()=>{
'use strict';
const canvas=document.getElementById('game'),ctx=canvas.getContext('2d');
ctx.imageSmoothingEnabled=false;
const W=320,H=240,T=16, VIEW={x:0,y:32,w:320,h:192};
const C={ink:'#17213a',night:'#101a31',navy:'#263455',blue:'#3c5880',sky:'#81c6cc',cream:'#f8e6ad',gold:'#ffd266',red:'#d85a61',pink:'#ed9a9d',green:'#477b50',grass:'#65a957',light:'#9bc85d',dark:'#305c48',bark:'#76513f',brown:'#a66e46',white:'#fff2d1',purple:'#8e70bd'};
let mode='title', keys={}, gameTime=0, last=0;
const world={w:32,h:24,tiles:[],props:[],relics:[],mobs:[],signs:[],player:null,boss:null, camera:{x:0,y:0},toast:'',toastTime:0,altarOpen:false,won:false,shake:0};
const rnd=(x,y)=>{let n=Math.sin(x*127.1+y*311.7+17.3)*43758.5453;return n-Math.floor(n)};
function rect(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),w,h)}
function text(s,x,y,size=8,color=C.cream,align='left'){ctx.font=`bold ${size}px monospace`;ctx.textAlign=align;ctx.textBaseline='top';ctx.fillStyle='#111827';ctx.fillText(s,x+1,y+1);ctx.fillStyle=color;ctx.fillText(s,x,y)}
function newGame(){
 world.tiles=Array.from({length:world.h},(_,y)=>Array.from({length:world.w},(_,x)=>(x===0||y===0||x===world.w-1||y===world.h-1)?1:0));
 world.props=[];world.relics=[{x:8.5,y:5.5,name:'Raiz',got:false,color:C.gold},{x:22.5,y:7.5,name:'Brisa',got:false,color:C.sky},{x:13.5,y:17.5,name:'Lua',got:false,color:C.pink}];
 world.signs=[{x:4.5,y:4.5,msg:'A floresta guardou 3 fragmentos. Encontre-os e desperte o altar!'}, {x:26.5,y:19.5,msg:'O altar da Lua. Traga os 3 fragmentos para acordar a guardiã.'}];
 // Tree groves leave winding lanes between clearings.
 const groves=[[3,8,4,3],[11,2,3,2],[16,5,3,3],[25,3,4,3],[4,15,4,4],[19,14,4,3],[27,14,3,3],[8,21,4,2],[23,21,3,2],[14,11,2,2]];
 for(const [gx,gy,gw,gh] of groves)for(let y=gy;y<gy+gh;y++)for(let x=gx;x<gx+gw;x++)if(rnd(x,y)>.23)world.tiles[y][x]=1;
 // A sparkling stream and stepping-stone crossing.
 for(let y=1;y<world.h-1;y++){let x=16+Math.round(Math.sin(y*.42)*2);for(let dx=-1;dx<=0;dx++)if(x+dx>0&&x+dx<world.w-1)world.tiles[y][x+dx]=2;}
 for(let y=10;y<=12;y++)for(let x=14;x<=18;x++)world.tiles[y][x]=0;
 // Small ponds.
 [[6,5,2,2],[27,9,2,2],[6,20,2,2],[20,3,2,1]].forEach(([x,y,w,h])=>{for(let yy=y;yy<y+h;yy++)for(let xx=x;xx<x+w;xx++)world.tiles[yy][xx]=2});
 // Clearings, safe paths and important places.
 for(const [cx,cy,rx,ry] of [[3,3,2,2],[8,5,2,2],[22,7,2,2],[13,17,2,2],[26,19,3,2]])for(let y=cy-ry;y<=cy+ry;y++)for(let x=cx-rx;x<=cx+rx;x++)if(x>0&&y>0&&x<31&&y<23&&world.tiles[y][x]!==2)world.tiles[y][x]=0;
 // Add tiny non-blocking flowers and rocks to make the meadow feel alive.
 for(let y=1;y<23;y++)for(let x=1;x<31;x++)if(world.tiles[y][x]===0&&rnd(x+42,y-13)>.955)world.props.push({x,y,type:rnd(x,y+81)>.5?'flower':'rock',phase:rnd(x,y)*6});
 world.mobs=[{x:11.5,y:6.5,hp:2,kind:'moth',alive:true,phase:0},{x:19.5,y:9.5,hp:2,kind:'moth',alive:true,phase:1.6},{x:8.5,y:16.5,hp:2,kind:'moth',alive:true,phase:3},{x:23.5,y:17.5,hp:2,kind:'moth',alive:true,phase:4}];
 world.player={x:3.5,y:3.5,dir:'down',hp:4,maxHp:4,ifr:0,attack:0,attackCd:0,walk:0,relics:0};world.boss=null;world.altarOpen=false;world.won=false;world.camera={x:0,y:0};world.toast='';world.toastTime=0;mode='play';
}
function solid(tx,ty){if(tx<0||ty<0||tx>=world.w||ty>=world.h)return true;return world.tiles[ty][tx]===1||world.tiles[ty][tx]===2}
function canAt(x,y,r=.26){return !solid(Math.floor(x-r),Math.floor(y-r))&&!solid(Math.floor(x+r),Math.floor(y-r))&&!solid(Math.floor(x-r),Math.floor(y+r))&&!solid(Math.floor(x+r),Math.floor(y+r))}
function say(s,t=2.7){world.toast=s;world.toastTime=t}
function update(dt){gameTime+=dt;if(mode!=='play')return;const p=world.player;if(p.ifr>0)p.ifr-=dt;if(p.attackCd>0)p.attackCd-=dt;if(p.attack>0)p.attack-=dt;if(world.toastTime>0)world.toastTime-=dt;
 let dx=(keys.ArrowRight||keys.KeyD?1:0)-(keys.ArrowLeft||keys.KeyA?1:0),dy=(keys.ArrowDown||keys.KeyS?1:0)-(keys.ArrowUp||keys.KeyW?1:0);if(dx||dy){let m=Math.hypot(dx,dy);dx/=m;dy/=m;p.dir=Math.abs(dx)>Math.abs(dy)?(dx>0?'right':'left'):(dy>0?'down':'up');p.walk+=dt*10;let nx=p.x+dx*3.1*dt,ny=p.y+dy*3.1*dt;if(canAt(nx,p.y))p.x=nx;if(canAt(p.x,ny))p.y=ny;}
 if(keys.KeyZ&&p.attackCd<=0){p.attack=.18;p.attackCd=.34;strike();}
 if(keys.KeyX&& !keys._x){keys._x=true;interact();}if(!keys.KeyX)keys._x=false;
 for(const m of world.mobs){if(!m.alive)continue;m.phase+=dt;let vx=p.x-m.x,vy=p.y-m.y,d=Math.hypot(vx,vy);if(d<5.2&&d>.45){let nx=m.x+vx/d*.72*dt,ny=m.y+vy/d*.72*dt;if(canAt(nx,m.y,.22))m.x=nx;if(canAt(m.x,ny,.22))m.y=ny;}if(d<.58)hurt();}
 if(world.boss&&!world.boss.dead){let b=world.boss;b.phase+=dt;let vx=p.x-b.x,vy=p.y-b.y,d=Math.hypot(vx,vy);if(d>1.0){let speed=b.hp<3?1.05:.75,nx=b.x+vx/d*speed*dt,ny=b.y+vy/d*speed*dt;if(canAt(nx,b.y,.35))b.x=nx;if(canAt(b.x,ny,.35))b.y=ny;}if(d<.85)hurt();if(b.hp<=0){b.dead=true;world.won=true;mode='victory';}}
 for(const r of world.relics)if(!r.got&&Math.hypot(p.x-r.x,p.y-r.y)<.58){r.got=true;p.relics++;say(`FRAGMENTO DA ${r.name.toUpperCase()} ENCONTRADO!`,2.5);}
 world.camera.x=clamp(p.x*T-W/2,0,world.w*T-W);world.camera.y=clamp(p.y*T-(VIEW.h/2),0,world.h*T-VIEW.h);if(world.shake>0)world.shake-=dt;
}
function hurt(){const p=world.player;if(p.ifr>0)return;p.hp--;p.ifr=1.15;world.shake=.18;if(p.hp<=0){p.hp=4;p.x=3.5;p.y=3.5;world.mobs.forEach(m=>m.alive=true);say('A floresta te trouxe de volta. Tente outra vez!');}}
function strike(){const p=world.player;let ax=p.x+(p.dir==='right'?.65:p.dir==='left'?-.65:0),ay=p.y+(p.dir==='down'?.65:p.dir==='up'?-.65:0);for(const m of world.mobs)if(m.alive&&Math.hypot(m.x-ax,m.y-ay)<.85){m.hp--;if(m.hp<=0)m.alive=false;world.shake=.08;}if(world.boss&&!world.boss.dead&&Math.hypot(world.boss.x-ax,world.boss.y-ay)<1.15){world.boss.hp--;world.boss.flash=.16;world.shake=.12;}}
function interact(){const p=world.player;let near=world.signs.find(s=>Math.hypot(p.x-s.x,p.y-s.y)<1.25);if(near){say(near.msg,4.2);return;}let altar=world.relics.length&&Math.hypot(p.x-26.5,p.y-19.5)<2.2;if(altar){if(p.relics<3){say(`O altar dorme... faltam ${3-p.relics} fragmento(s) da Lua.`);return;}if(!world.altarOpen){world.altarOpen=true;world.boss={x:26.5,y:18.5,hp:6,dead:false,phase:0,flash:0};say('A GUARDIÃ DA LUA DESPERTA! Acerte-a com Z!',3);return;}}else say('Só o vento responde. Explore a floresta!',1.8)}
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function draw(){ctx.clearRect(0,0,W,H);if(mode==='title'){drawTitle();return;}if(mode==='story'){drawStory();return;}if(mode==='victory'){drawVictory();return;}drawGame();}
function drawTitle(){rect(0,0,W,H,C.night);for(let i=0;i<55;i++){let x=(i*67+gameTime*3)%320,y=(i*37)%175;rect(x,y,1,1,i%4===0?C.gold:'#65799a');}rect(0,178,320,62,'#1c3440');for(let i=0;i<320;i+=16){rect(i,179,15,61,i%32===0?'#315745':'#294c42');rect(i+4,184,2,2,'#83b767');}drawTree(26,184,1.3);drawTree(272,184,1.5);drawMia(159,175,gameTime,'down',1.8);
 text('UMA AVENTURA DE',160,24,8,C.sky,'center');text('A LENDA DE',160,42,18,C.cream,'center');text('MÍA',160,62,38,C.gold,'center');text('◆  O SEGREDO DA FLORESTA  ◆',160,111,8,C.sky,'center');rect(70,139,180,1,'#597392');text('UMA LENDA 8-BIT NASCE AQUI',160,149,8,'#b4c1cc','center');if(Math.floor(gameTime*2)%2===0)text('APERTE ENTER / TOQUE PARA JOGAR',160,211,8,C.gold,'center');text('© 1987  •  MIA SYSTEM',160,228,6,'#8796aa','center');}
function drawStory(){rect(0,0,W,H,C.night);text('A LENDA COMEÇA...',160,25,10,C.gold,'center');rect(24,52,272,130,'#1b2b49');rect(27,55,266,124,'#273b5d');drawMia(62,95,0,'right',1.25);drawTree(252,98,1.3);text('A LUA perdeu seus três fragmentos.',160,67,9,C.cream,'center');text('Sem eles, a Guardiã dorme e a floresta',160,86,8,'#c7d7dc','center');text('vai desaparecer na névoa.',160,99,8,'#c7d7dc','center');text('Mía, encontre os fragmentos e',160,125,8,C.gold,'center');text('restaure a luz antes que seja tarde.',160,138,8,C.gold,'center');if(Math.floor(gameTime*2)%2===0)text('ENTER / TOQUE PARA COMEÇAR',160,204,8,C.sky,'center');}
function drawVictory(){rect(0,0,W,H,'#162442');for(let i=0;i<60;i++){let x=(i*53+Math.sin(gameTime+i)*7)%320,y=(i*31+gameTime*9)%240;rect(x,y,2,2,i%2?C.gold:C.sky);}rect(22,28,276,184,'#263b5d');rect(25,31,270,178,'#172a49');text('✦',160,48,24,C.gold,'center');text('A FLORESTA ESTÁ',160,88,10,C.sky,'center');text('SALVA!',160,103,23,C.gold,'center');drawMia(160,160,gameTime,'down',1.4);text('MÍA RESTAUROU A LUZ DA LUA',160,185,7,C.cream,'center');text('ENTER PARA JOGAR DE NOVO',160,220,8,C.sky,'center');}
function drawGame(){let sx=world.shake>0?(Math.random()*3-1.5):0,sy=world.shake>0?(Math.random()*3-1.5):0;ctx.save();ctx.beginPath();ctx.rect(0,32,320,192);ctx.clip();ctx.translate(sx,sy);rect(0,32,320,192,'#3f714e');let cx=Math.floor(world.camera.x/T),cy=Math.floor(world.camera.y/T);for(let ty=cy;ty<cy+14;ty++)for(let tx=cx;tx<cx+21;tx++){if(tx<0||ty<0||tx>=world.w||ty>=world.h)continue;let x=Math.round(tx*T-world.camera.x),y=Math.round(ty*T-world.camera.y);drawTile(tx,ty,x,y);}
 for(const prop of world.props){let x=prop.x*T-world.camera.x,y=prop.y*T-world.camera.y;if(x<-8||x>328||y<20||y>232)continue;if(prop.type==='flower'){let col=['#f5cb6a','#f7a3a4','#d9ee96'][Math.floor(prop.phase*3)%3];rect(x+7,y+8,2,2,col);rect(x+8,y+7,2,2,col)}else{rect(x+6,y+9,4,3,'#567b57');rect(x+7,y+8,2,2,'#9b9e77')}}
 for(const r of world.relics)if(!r.got){let x=r.x*T-world.camera.x,y=r.y*T-world.camera.y+Math.sin(gameTime*4)*2;drawRelic(x,y,r.color)}
 // altar at the far eastern clearing
 let ax=26.5*T-world.camera.x,ay=19*T-world.camera.y;drawAltar(ax,ay,world.altarOpen);
 for(const s of world.signs){let x=s.x*T-world.camera.x,y=s.y*T-world.camera.y;drawSign(x,y);if(Math.hypot(world.player.x-s.x,world.player.y-s.y)<1.35&&Math.floor(gameTime*2)%2===0)text('X',x,y-15,8,C.gold,'center')}
 for(const m of world.mobs)if(m.alive)drawMoth(m.x*T-world.camera.x,m.y*T-world.camera.y,m.phase);
 if(world.boss&&!world.boss.dead)drawBoss(world.boss.x*T-world.camera.x,world.boss.y*T-world.camera.y,world.boss);
 let p=world.player;if(!(p.ifr>0&&Math.floor(gameTime*14)%2===0))drawMia(p.x*T-world.camera.x,p.y*T-world.camera.y,p.walk,p.dir,1);
 if(p.attack>0){let dx=p.dir==='right'?13:p.dir==='left'?-13:0,dy=p.dir==='down'?12:p.dir==='up'?-12:0;let x=p.x*T-world.camera.x+dx,y=p.y*T-world.camera.y+dy;rect(x-2,y-2,4,4,C.white);rect(x-5,y-1,2,2,C.gold);rect(x+3,y-1,2,2,C.gold);rect(x-1,y-5,2,2,C.gold);}
 ctx.restore();drawHud();if(world.toastTime>0){rect(20,190,280,22,'#111a2beF');rect(22,192,276,18,'#243656');text(world.toast,160,197,7,C.cream,'center');}
}
function drawTile(tx,ty,x,y){let type=world.tiles[ty][tx];if(type===0){rect(x,y,16,16,'#65a957');if((tx+ty)%2===0)rect(x+2,y+4,2,1,'#7dbb60');if(rnd(tx,ty)>.72)rect(x+11,y+10,1,2,'#4e914e');if((tx*3+ty)%7===0)rect(x+5,y+13,2,1,'#8dc56b');}else if(type===1){rect(x,y,16,16,'#355d48');rect(x+2,y+2,12,11,'#327248');rect(x+4,y,8,10,'#438854');rect(x+6,y+2,4,7,'#559b5c');rect(x+5,y+10,6,5,'#72503b');rect(x+4,y+14,9,2,'#523d38');rect(x+1,y+5,3,4,'#397e4d');rect(x+11,y+6,3,4,'#2e6848');}else{rect(x,y,16,16,'#39899a');rect(x,y+2,16,1,'#62b6b0');rect((x+Math.floor(gameTime*5)+tx*3)%16,y+7,3,1,'#8bd0c5');rect((x+8+tx*2)%16,y+12,2,1,'#64b9b4');}}
function drawTree(x,y,s=1){x=Math.round(x);y=Math.round(y);rect(x-8*s,y+4*s,16*s,4*s,'#684736');rect(x-10*s,y-4*s,20*s,12*s,'#276047');rect(x-7*s,y-10*s,15*s,11*s,'#387b4d');rect(x-4*s,y-13*s,9*s,7*s,'#4e9352');rect(x-5*s,y-9*s,3*s,3*s,'#82b65b');rect(x+4*s,y-3*s,3*s,3*s,'#69a955');}
function drawMia(x,y,walk=0,dir='down',scale=1){x=Math.round(x);y=Math.round(y);let bob=Math.sin(walk)*1.2, s=scale;ctx.save();ctx.translate(x,y+bob);ctx.scale(s,s);rect(-5,5,10,3,'#1d3340');rect(-4,1,8,7,'#d94c58');rect(-6,-4,12,8,'#f1bc72');rect(-5,-9,10,6,'#332c50');rect(-6,-8,12,3,'#d75659');rect(-4,-12,8,4,'#f1bc72');rect(-3,-8,2,2,'#342b42');rect(2,-8,2,2,'#342b42');rect(-5,8,4,3,'#34334b');rect(2,8,4,3,'#34334b');if(dir==='right')rect(4,-5,2,2,C.white);else if(dir==='left')rect(-6,-5,2,2,C.white);else rect(1,-5,2,2,C.white);rect(-6,-13,4,2,C.gold);rect(1,-14,4,2,C.gold);ctx.restore();}
function drawMoth(x,y,phase){let flap=Math.sin(phase*12)>0?2:0;rect(x-3,y-3,6,6,'#753f76');rect(x-7,y-4-flap,4,4,'#c782d0');rect(x+3,y-4-flap,4,4,'#e5a0d4');rect(x-2,y-2,2,2,C.gold);rect(x+1,y-2,2,2,C.gold);rect(x-1,y-6,1,3,'#f2d6e0');rect(x+2,y-6,1,3,'#f2d6e0');}
function drawRelic(x,y,color){x=Math.round(x);y=Math.round(y);rect(x-5,y+4,10,3,'#355643');rect(x-4,y,8,6,color);rect(x-2,y-4,4,5,C.white);rect(x-1,y-6,2,3,color);rect(x-1,y+1,2,3,'#fff5c8');}
function drawSign(x,y){rect(x-1,y-1,2,12,'#80543b');rect(x-6,y-7,12,7,'#c28b4c');rect(x-5,y-6,10,5,'#efd184');rect(x-3,y-5,2,1,'#79523e');rect(x+1,y-4,2,1,'#79523e');}
function drawAltar(x,y,active){let glow=active||world.player.relics>=3;rect(x-10,y+6,20,5,'#355543');rect(x-8,y-2,16,8,'#786e85');rect(x-6,y-7,12,6,'#a49ab2');rect(x-4,y-10,8,4,glow?C.gold:'#69768e');rect(x-2,y-13,4,4,glow?'#fff1a0':'#586684');if(glow&&Math.floor(gameTime*3)%2===0)rect(x-1,y-16,2,3,C.white);}
function drawBoss(x,y,b){if(b.flash>0)b.flash-=.016;let col=b.flash>0?C.white:'#8469b8';rect(x-12,y+9,24,5,'#35445e');rect(x-10,y-4,20,14,col);rect(x-8,y-11,16,10,'#aa8ace');rect(x-10,y-9,4,6,'#d7a7d8');rect(x+6,y-9,4,6,'#d7a7d8');rect(x-7,y-1,4,3,C.gold);rect(x+3,y-1,4,3,C.gold);rect(x-2,y+3,4,2,'#362d54');rect(x-13,y-8,3,3,C.white);rect(x+10,y-8,3,3,C.white);rect(x-12,y+15,24,3,'#532c62');rect(x-12,y+15,24*b.hp/6,3,C.red);}
function drawHud(){rect(0,0,320,32,'#111a2c');rect(0,30,320,2,'#425777');text('MÍA',8,5,11,C.gold);text('VIDA',55,6,7,'#aab8ca');for(let i=0;i<4;i++){let x=85+i*12;rect(x,7,8,8,i<world.player.hp?C.red:'#394459');if(i<world.player.hp){rect(x+2,5,3,3,C.red);rect(x+5,5,3,3,C.red);rect(x+3,9,2,3,'#ffb0a7');}}
 text('FRAGMENTOS',151,6,7,'#aab8ca');for(let i=0;i<3;i++){let x=211+i*13;rect(x,7,7,7,i<world.player.relics?C.gold:'#394459');if(i<world.player.relics)rect(x+2,5,3,3,C.white);}
 text('✦',271,5,10,C.sky);if(world.boss&&!world.boss.dead){text('GUARDIÃ',316,5,7,C.pink,'right');}
 text('BOSQUE DA LUA',8,19,6,'#91a7b5');text('Z ✦  /  X ◉',312,19,6,'#91a7b5','right');}
function start(){if(mode==='title'){mode='story';gameTime=0;}else if(mode==='story')newGame();else if(mode==='victory')newGame();}
function down(e){let k=e.code;if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(k))e.preventDefault();keys[k]=true;if((mode==='title'||mode==='story'||mode==='victory')&&(k==='Enter'||k==='Space'||k==='KeyZ'))start();}
function up(e){keys[e.code]=false}
window.addEventListener('keydown',down);window.addEventListener('keyup',up);window.addEventListener('blur',()=>keys={});
canvas.addEventListener('pointerdown',()=>{if(mode!=='play')start();});
document.querySelectorAll('.tbtn').forEach(b=>{let k=b.dataset.key;const on=e=>{e.preventDefault();keys[k]=true;b.classList.add('down');if((mode==='title'||mode==='story'||mode==='victory'))start()};const off=e=>{e.preventDefault();keys[k]=false;b.classList.remove('down')};b.addEventListener('pointerdown',on);b.addEventListener('pointerup',off);b.addEventListener('pointercancel',off);b.addEventListener('pointerleave',off)});
function loop(ts){let dt=Math.min(.04,(ts-last)/1000||0);last=ts;update(dt);draw();requestAnimationFrame(loop)}requestAnimationFrame(loop);
})();
