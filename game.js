/* Patch Garden — presentation, controls, sound, and local score storage. */
(function () {
  "use strict";
  const G = window.PatchGarden;
  const canvas = document.getElementById("board");
  const ctx = canvas.getContext("2d");
  const ui = {};
  ["stage","hearts","fixed","score","message","moves","carried","best","overlay","overlay-top","overlay-title","overlay-text","overlay-note","main-action","sound","pause","restart","drop"].forEach(id => ui[id] = document.getElementById(id));
  const CELL = 48;
  const palette = {rose:"#ff8dbd", mint:"#78f0c7", violet:"#b7a0ff"};
  const symbols = {rose:"R",mint:"M",violet:"V"};
  let state = G.start(), started = false, paused = false, audio = false, audioContext;
  let best = 0, flashUntil = 0;
  try { best = Number(localStorage.getItem("patch-garden-best") || 0) || 0; } catch (_) {}
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function rect(x,y,w,h,fill) { ctx.fillStyle=fill;ctx.fillRect(Math.round(x),Math.round(y),w,h); }
  function text(s,x,y,fill,size,align) {
    ctx.fillStyle=fill; ctx.font="bold "+size+"px monospace";ctx.textAlign=align||"center";ctx.textBaseline="middle";
    ctx.fillText(s,x,y);
  }
  function diamond(cx,cy,r,color) {
    ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(cx,cy-r);ctx.lineTo(cx+r,cy);ctx.lineTo(cx,cy+r);ctx.lineTo(cx-r,cy);ctx.closePath();ctx.fill();
  }
  function tile(p) {return [p[0]*CELL,p[1]*CELL];}
  function glow(cx,cy,color,r) {
    const grad=ctx.createRadialGradient(cx,cy,1,cx,cy,r);grad.addColorStop(0,color+"55");grad.addColorStop(1,color+"00");
    ctx.fillStyle=grad;ctx.fillRect(cx-r,cy-r,r*2,r*2);
  }
  function flower(cx,cy,color) {
    rect(cx-2,cy-2,4,11,"#7abda5");rect(cx-6,cy+4,4,3,"#7abda5");
    rect(cx-7,cy-8,5,5,color);rect(cx+2,cy-8,5,5,color);
    rect(cx-3,cy-12,6,6,color);rect(cx-3,cy-5,6,6,"#fff1c4");
  }
  function drawBoard(t) {
    rect(0,0,canvas.width,canvas.height,"#14162e");
    for(let y=0;y<G.HEIGHT;y++) for(let x=0;x<G.WIDTH;x++) {
      const px=x*CELL, py=y*CELL;
      rect(px+1,py+1,CELL-2,CELL-2,(x+y)%2 ? "#1c1c38":"#20213e");
      rect(px+3,py+3,4,2,"#34344d");
      if((x*13+y*7)%11===0){rect(px+30,py+32,3,3,"#4d456b");rect(px+34,py+28,2,2,"#55456e");}
    }
    const level=G.LEVELS[state.level];
    // Decorative spawn marker and fixed walls.
    let [sx,sy]=tile(level.spawn);
    rect(sx+7,sy+7,34,34,"#262947");rect(sx+11,sy+11,26,26,"#34375a");
    text("⌂",sx+24,sy+24,"#a4a8cc",18);
    level.walls.forEach(p=>{
      let [x,y]=tile(p);
      rect(x+3,y+5,42,39,"#100e23");
      rect(x+3,y+3,42,35,"#3d3158");rect(x+5,y+5,38,5,"#5a4776");
      rect(x+5,y+19,38,3,"#241c3d");rect(x+18,y+10,3,9,"#241c3d");rect(x+29,y+22,3,14,"#241c3d");
      rect(x+3,y+38,42,4,"#21172f");
      rect(x+8,y+12,3,3,"#a17fc7");
    });
    // Terminals use a letter as well as color, so colors are not the only cue.
    state.terminals.forEach(terminal=>{
      let [x,y]=tile(terminal.pos),c=palette[terminal.color];
      if(terminal.fixed) {
        glow(x+24,y+22,c,30);
        rect(x+5,y+33,38,7,"#355c50");rect(x+9,y+28,30,7,"#476f58");
        flower(x+24,y+22,c); flower(x+11,y+29,c);flower(x+37,y+28,c);
        return;
      }
      glow(x+24,y+22,c,26);
      rect(x+8,y+9,32,28,"#0d0e22");rect(x+10,y+7,28,25,c);rect(x+13,y+10,22,18,"#202139");
      rect(x+15,y+12,18,14,"#30324e"); text(symbols[terminal.color],x+24,y+19,c,14);
      rect(x+20,y+32,8,7,"#827594");rect(x+15,y+38,18,3,"#827594");
      rect(x+33,y+29,3,2,"#ffa06a");
    });
    state.patches.filter(p=>p.state==="available").forEach(p=>{
      let [x,y]=tile(p.pos),c=palette[p.color],lift=reduced?0:Math.round(Math.sin(t/370+p.pos[0])*2);
      glow(x+24,y+24,c,26);
      diamond(x+24,y+24+lift,15,"#110f25");diamond(x+24,y+22+lift,12,c);
      diamond(x+24,y+22+lift,8,"#3d2c53");
      text(symbols[p.color],x+24,y+22+lift,c,12);
      rect(x+22,y+8+lift,4,3,"#fff1dd");
    });
    state.bugs.forEach(b=>{
      let [x,y]=tile(G.bugPos(b));
      const bcol="#ffa06a";
      glow(x+24,y+24,bcol,24);
      rect(x+9,y+14,30,21,"#48223a");rect(x+13,y+10,22,28,bcol);
      rect(x+10,y+18,5,5,bcol);rect(x+33,y+18,5,5,bcol);rect(x+10,y+29,5,5,bcol);rect(x+33,y+29,5,5,bcol);
      rect(x+17,y+17,5,5,"#261b36");rect(x+27,y+17,5,5,"#261b36");
      rect(x+20,y+29,9,3,"#643247");rect(x+20,y+7,3,3,bcol);rect(x+28,y+7,3,3,bcol);
    });
    // Player: a little pixel gardener in a rose-colored jacket.
    let [x,y]=tile(state.player);
    rect(x+9,y+36,30,7,"#111227");
    const sprite=[
      "..HHHH..",".HHHHHH.","HHHSSHHH","HSSSSSHH","HSDSDSHH",
      ".SSSSS..",".PPPPPP.","SPPPPPPS","..PPPP..","..BB.BB."
    ];
    const inks={H:"#32233e",S:"#f4c9ac",D:"#332339",P:"#ee8ebd",B:"#a0a9eb"};
    if(t<flashUntil && Math.floor(t/65)%2===0) glow(x+24,y+22,"#ff8b7b",32);
    sprite.forEach((row,ry)=>[...row].forEach((ch,rx)=>{if(inks[ch])rect(x+8+rx*4,y+3+ry*4,4,4,inks[ch]);}));
    if(state.carry){let c=palette[state.carry];diamond(x+38,y+7,8,c);text(symbols[state.carry],x+38,y+7,"#22203a",9);}
  }

  function updateHUD() {
    ui.stage.textContent=String(state.level+1).padStart(2,"0")+" / "+String(G.LEVELS.length).padStart(2,"0");
    ui.hearts.textContent=Array.from({length:G.MAX_ENERGY},(_,i)=>i<state.energy?"♥":"♡").join(" ");
    ui.fixed.textContent=state.terminals.filter(t=>t.fixed).length+" / "+state.terminals.length;
    ui.score.textContent=String(G.score(state)).padStart(3,"0");
    ui.moves.textContent=state.moves+" "+(state.moves===1?"step":"steps");
    ui.carried.textContent=state.carry ? state.carry.toUpperCase()+" ("+symbols[state.carry]+")" : "—";
    ui.carried.style.color=state.carry?palette[state.carry]:"#a9a0c4";
    ui.best.textContent=best?String(best).padStart(3,"0"):"—";
    ui.message.textContent=started?state.message:"Ready to play.";
    ui.pause.disabled=!started||state.status!=="playing";
    ui.pause.textContent=paused?"▶ Resume":"Ⅱ Pause";
    ui.drop.disabled=!started||paused||!state.carry||state.status!=="playing";
    document.querySelectorAll("[data-dir]").forEach(b=>b.disabled=!started||paused||state.status!=="playing");
  }

  function setOverlay(top,title,description,button,note) {
    ui.overlay.hidden=false;ui["overlay-top"].textContent=top;ui["overlay-title"].textContent=title;
    ui["overlay-text"].textContent=description;ui["main-action"].textContent=button;ui["overlay-note"].textContent=note;
  }
  function syncOverlay() {
    if(!started) return;
    if(paused) setOverlay("PAUSED","Take a breather.","Your garden will be here when you're ready.","▶ Resume","Press Esc to resume");
    else if(state.status==="level-complete") setOverlay("STAGE CLEAR",G.LEVELS[state.level].name+" restored.","Every terminal is repaired. You'll recover one energy for the next stage.","▶ Next stage","Score "+G.score(state)+" · "+state.moves+" steps");
    else if(state.status==="won") {
      const score=G.score(state);if(score>best){best=score;try{localStorage.setItem("patch-garden-best",String(best));}catch(_){}}
      setOverlay("GARDEN RESTORED","You did it!","All nine terminals are repaired. You finished with "+state.energy+" energy remaining.","↻ Play again","Final score "+score+" · Best "+best);
    } else if(state.status==="lost") setOverlay("GAME OVER","Too many glitches.","The garden needs another attempt. Watch the bugs and plan your path.","↻ Try again","Score "+G.score(state)+" · "+state.repairs+" repairs");
    else ui.overlay.hidden=true;
  }
  function beep(kind) {
    if(!audio)return;
    try{
      audioContext=audioContext||new (window.AudioContext||window.webkitAudioContext)();
      if(audioContext.state==="suspended")audioContext.resume();
      const seq=kind==="hit"?[170,115]:kind==="complete"?[440,550,660,880]:kind==="repair"?[523,659,784]:kind==="collect"?[420,620]:[];
      seq.forEach((f,i)=>{
        const osc=audioContext.createOscillator(),gain=audioContext.createGain(),start=audioContext.currentTime+i*.07;
        osc.type="square";osc.frequency.value=f;gain.gain.setValueAtTime(.035,start);gain.gain.exponentialRampToValueAtTime(.001,start+.12);
        osc.connect(gain);gain.connect(audioContext.destination);osc.start(start);osc.stop(start+.13);
      });
    }catch(_){}
  }
  function newRun() {
    state=G.start(); started=true; paused=false;ui.overlay.hidden=true;updateHUD();
  }
  function action() {
    if(!started || state.status==="won" || state.status==="lost")newRun();
    else if(paused){paused=false;syncOverlay();updateHUD();}
    else if(state.status==="level-complete"){state=G.advance(state);syncOverlay();updateHUD();}
  }
  function move(direction) {
    if(!started||paused||state.status!=="playing")return;
    G.step(state,direction);
    if(state.event==="hit") flashUntil=performance.now()+400;
    beep(state.event);syncOverlay();updateHUD();
  }
  function pause() {
    if(!started||state.status!=="playing")return;
    paused=!paused;syncOverlay();updateHUD();
  }
  function returnPatch() {
    if(!started||paused||!state.carry||state.status!=="playing")return;
    G.drop(state);updateHUD();
  }
  ui["main-action"].addEventListener("click",action);
  ui.pause.addEventListener("click",pause);
  ui.restart.addEventListener("click",newRun);
  ui.drop.addEventListener("click",returnPatch);
  ui.sound.addEventListener("click",()=>{
    audio=!audio;ui.sound.setAttribute("aria-pressed",String(audio));ui.sound.querySelector("span").textContent=audio?"Sound on":"Sound off";
    if(audio)beep("collect");
  });
  document.querySelectorAll("[data-dir]").forEach(button=>button.addEventListener("click",()=>move(button.dataset.dir)));
  const keys={ArrowUp:"up",w:"up",ArrowDown:"down",s:"down",ArrowLeft:"left",a:"left",ArrowRight:"right",d:"right"};
  window.addEventListener("keydown",event=>{
    if(event.ctrlKey||event.metaKey||event.altKey)return;
    const k=event.key.length===1?event.key.toLowerCase():event.key;
    if(keys[k]&&started&&!paused&&state.status==="playing"){event.preventDefault();move(keys[k]);}
    else if(k==="Escape"){event.preventDefault();pause();}
    else if(k===" "&&started&&!paused&&state.status==="playing"&&document.activeElement?.tagName!=="BUTTON"){event.preventDefault();returnPatch();}
  });
  updateHUD();
  function animation(t){drawBoard(t);requestAnimationFrame(animation);}
  requestAnimationFrame(animation);
})();
