/* ===== טיול מחלקת הגנה מיצד — app.js ===== */

/* ---------- INTRO ---------- */
const intro = document.getElementById('intro');
const enterBtn = document.getElementById('enterBtn');
function enter(){
  intro.classList.add('gone');
  burst(window.innerWidth/2, window.innerHeight/2, 120);
  startMusic(); // try to start on user gesture
}
enterBtn.addEventListener('click', enter);

/* ---------- COUNTDOWN to Sun 18 Jul 2027 08:00 (י"ג תמוז תשפ"ז) ---------- */
const target = new Date('2027-07-18T08:00:00+03:00').getTime();
const cd = {
  d: document.getElementById('cd-days'),
  h: document.getElementById('cd-hours'),
  m: document.getElementById('cd-min'),
  s: document.getElementById('cd-sec'),
};
function pad(n){return String(n).padStart(2,'0');}
function tick(){
  const diff = target - Date.now();
  if(diff <= 0){
    cd.d.textContent='0';cd.h.textContent='00';cd.m.textContent='00';cd.s.textContent='00';
    document.querySelector('.count-sub').textContent='הטיול כאן! יוצאים לדרך! 🚙🔥';
    return;
  }
  const day = Math.floor(diff/864e5);
  const hr  = Math.floor(diff%864e5/36e5);
  const mn  = Math.floor(diff%36e5/6e4);
  const sc  = Math.floor(diff%6e4/1e3);
  cd.d.textContent=day; cd.h.textContent=pad(hr); cd.m.textContent=pad(mn); cd.s.textContent=pad(sc);
}
tick(); setInterval(tick,1000);

/* ---------- REVEAL on scroll ---------- */
const io = new IntersectionObserver((entries)=>{
  entries.forEach(e=>{ if(e.isIntersecting){ e.target.classList.add('show'); io.unobserve(e.target);} });
},{threshold:.12});
document.querySelectorAll('.reveal').forEach(el=>io.observe(el));

/* ---------- COUNT-UP stats ---------- */
const statIO = new IntersectionObserver((entries)=>{
  entries.forEach(e=>{
    if(!e.isIntersecting) return;
    const el=e.target, to=+el.dataset.to, suf=el.dataset.suf||'';
    let n=0; const step=Math.max(1,Math.ceil(to/40));
    const t=setInterval(()=>{ n+=step; if(n>=to){n=to;clearInterval(t);} el.textContent=n+suf; },30);
    statIO.unobserve(el);
  });
},{threshold:.5});
document.querySelectorAll('.stat .num').forEach(el=>statIO.observe(el));

/* ---------- DAY TABS ---------- */
document.querySelectorAll('.day-tab').forEach(tab=>{
  tab.addEventListener('click',()=>{
    const d=tab.dataset.day;
    document.querySelectorAll('.day-tab').forEach(t=>t.classList.toggle('active',t===tab));
    document.querySelectorAll('.day-panel').forEach(p=>p.classList.toggle('active',p.dataset.day===d));
    document.querySelectorAll(`.day-panel[data-day="${d}"] .reveal`).forEach(el=>el.classList.add('show'));
  });
});

/* ---------- PACKING CHECKLIST (localStorage) ---------- */
const KEY='mitzad-pack';
const saved = JSON.parse(localStorage.getItem(KEY)||'{}');
const boxes = document.querySelectorAll('#packGrid input');
const fill = document.getElementById('packFill');
const status = document.getElementById('packStatus');
function updatePack(){
  let n=0;
  boxes.forEach(b=>{ if(b.checked) n++; });
  fill.style.width = (n/boxes.length*100)+'%';
  const msgs=['קדימה לארוז!','יופי, ממשיכים!','חצי הדרך!','כמעט שם!','עוד אחד!','מוכנים לטיול! 🎉'];
  status.textContent = n===boxes.length ? `${n} / ${boxes.length} — מוכנים לטיול! 🎉` : `${n} / ${boxes.length} — ${msgs[n]||''}`;
  if(n===boxes.length) burst(window.innerWidth/2, window.innerHeight*0.6, 90);
}
boxes.forEach(b=>{
  if(saved[b.dataset.k]) b.checked=true;
  b.addEventListener('change',()=>{
    saved[b.dataset.k]=b.checked;
    localStorage.setItem(KEY,JSON.stringify(saved));
    if(b.checked) burst(0,0,0,b);
    updatePack();
  });
});
updatePack();

/* ---------- FIREWORKS / CONFETTI CANVAS ---------- */
const cv=document.getElementById('fx'), ctx=cv.getContext('2d');
let W,H; function size(){W=cv.width=innerWidth;H=cv.height=innerHeight;} size(); addEventListener('resize',size);
const COL=['#ff2e9a','#ff009d','#7b2ff7','#b14aff','#ff7a00','#ffd200','#1fe0ff','#ffffff'];
let parts=[];
function burst(x,y,count=80,fromEl){
  if(fromEl){ const r=fromEl.getBoundingClientRect(); x=r.left+r.width/2; y=r.top+r.height/2; count=40; }
  for(let i=0;i<count;i++){
    const a=Math.random()*Math.PI*2, sp=Math.random()*6+2;
    parts.push({x,y,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp-2,life:1,
      c:COL[Math.floor(Math.random()*COL.length)],sz:Math.random()*4+2});
  }
}
function loop(){
  ctx.clearRect(0,0,W,H);
  parts.forEach(p=>{
    p.x+=p.vx; p.y+=p.vy; p.vy+=0.12; p.vx*=0.99; p.life-=0.012;
    ctx.globalAlpha=Math.max(0,p.life);
    ctx.fillStyle=p.c; ctx.shadowBlur=12; ctx.shadowColor=p.c;
    ctx.beginPath(); ctx.arc(p.x,p.y,p.sz,0,7); ctx.fill();
  });
  ctx.globalAlpha=1; ctx.shadowBlur=0;
  parts=parts.filter(p=>p.life>0 && p.y<H+30);
  requestAnimationFrame(loop);
}
loop();
// auto fireworks now and then
setInterval(()=>{ if(!intro.classList.contains('gone')) return;
  burst(Math.random()*W, Math.random()*H*0.5+40, 50); }, 4500);

document.getElementById('boomBtn').addEventListener('click',()=>{
  for(let i=0;i<5;i++) setTimeout(()=>burst(Math.random()*W,Math.random()*H*0.6+40,80),i*220);
});

/* ---------- MUSIC (WebAudio synth — upbeat party loop, no files needed) ---------- */
let actx, musicOn=false, musicTimer, gain;
const musicBtn=document.getElementById('music');
function buildAudio(){
  actx = new (window.AudioContext||window.webkitAudioContext)();
  gain = actx.createGain(); gain.gain.value=0.0; gain.connect(actx.destination);
}
// cheerful major-key arpeggio loop
const notes=[523.25,659.25,783.99,659.25, 587.33,698.46,880,698.46, 659.25,830.61,987.77,830.61, 587.33,698.46,880,1046.5];
let nIdx=0;
function playNote(){
  if(!musicOn) return;
  const o=actx.createOscillator(), g=actx.createGain();
  o.type='triangle'; o.frequency.value=notes[nIdx%notes.length];
  // bass
  const b=actx.createOscillator(), bg=actx.createGain();
  b.type='sawtooth'; b.frequency.value=notes[nIdx%notes.length]/2;
  o.connect(g); g.connect(gain); b.connect(bg); bg.connect(gain);
  const t=actx.currentTime;
  g.gain.setValueAtTime(0,t); g.gain.linearRampToValueAtTime(0.25,t+0.02); g.gain.exponentialRampToValueAtTime(0.001,t+0.28);
  bg.gain.setValueAtTime(0,t); bg.gain.linearRampToValueAtTime(0.12,t+0.02); bg.gain.exponentialRampToValueAtTime(0.001,t+0.30);
  o.start(t); o.stop(t+0.3); b.start(t); b.stop(t+0.32);
  nIdx++;
  musicTimer=setTimeout(playNote,180);
}
function startMusic(){
  if(musicOn) return;
  if(!actx) buildAudio();
  if(actx.state==='suspended') actx.resume();
  musicOn=true; musicBtn.textContent='🎵'; musicBtn.classList.add('on');
  gain.gain.setTargetAtTime(0.5, actx.currentTime, 0.3);
  playNote();
}
function stopMusic(){
  musicOn=false; musicBtn.textContent='🔇'; musicBtn.classList.remove('on');
  clearTimeout(musicTimer);
  if(gain) gain.gain.setTargetAtTime(0, actx.currentTime, 0.2);
}
musicBtn.addEventListener('click',()=> musicOn?stopMusic():startMusic());
