/* Website engine. Ee file edit cheyyenda aavashyam illa. */
"use strict";
const $ = id => document.getElementById(id);
const el = (tag, text, cls) => { const e = document.createElement(tag); if (text) e.textContent = text; if (cls) e.className = cls; return e; };
const safe = url => /^https:\/\//i.test(url || "") ? url : "";

// Links
const links = { youtube: CONFIG.youtube, instagram: CONFIG.instagram, liveLink: CONFIG.liveLink || CONFIG.youtube };
document.querySelectorAll("[data-link]").forEach(a => {
  const url = safe(links[a.dataset.link]);
  if (url) { a.href = url; a.target = "_blank"; a.rel = "noopener noreferrer"; }
  else { a.classList.add("off"); a.title = "Link coming soon"; }
});

// Countdown
const start = Date.parse(CONFIG.date);
if (start) {
  const tick = () => {
    let s = Math.floor((start - Date.now()) / 1000);
    const box = $("countdown");
    if (s <= 0) { box.textContent = s > -14400 ? "Tournament is live!" : "Season 1 match day completed"; return; }
    box.replaceChildren(...[["Days", 86400], ["Hours", 3600], ["Mins", 60], ["Secs", 1]].map(([name, size]) => {
      const part = el("span", String(Math.floor(s / size)).padStart(2, "0"));
      s %= size; part.append(el("small", name)); return part;
    }));
  };
  tick(); setInterval(tick, 1000);
}

// Rules
RULES.forEach((sec, i) => {
  const d = el("details"), list = el("ol");
  d.append(el("summary", `${i + 1}. ${sec.title}`));
  sec.items.forEach(([head, body]) => { const li = el("li"); li.append(el("b", head), body); list.append(li); });
  d.append(list); $("rulelist").append(d);
});

// Bracket
const rounds = [["Round of 16", BRACKET.players, BRACKET.quarterFinal, 16], ["Quarter-Finals", BRACKET.quarterFinal, BRACKET.semiFinal, 8],
  ["Semi-Finals", BRACKET.semiFinal, BRACKET.final, 4], ["Grand Final", BRACKET.final, [BRACKET.champion], 2], ["Champion", [BRACKET.champion], [], 1]];
rounds.forEach(([title, names, winners, count]) => {
  const col = el("div", "", "round"); col.append(el("h3", title));
  for (let i = 0; i < count; i += 2) {
    const match = el("div", "", "match");
    for (let j = i; j < Math.min(i + 2, count); j++) {
      const n = (names[j] || "").trim();
      const won = n && (title === "Champion" || winners.some(w => w.trim() === n));
      match.append(el("p", n || "TBD", !n ? "tbd" : won ? "win" : ""));
    }
    col.append(match);
  }
  $("tree").append(col);
});

// Registration
const form = $("form");
for (let t = 19; t >= 10; t--) form.th.add(new Option("TH" + t, t));
if (!CONFIG.registrationOpen) { form.hidden = true; $("closed").hidden = false; }
const say = (text, good) => { $("msg").textContent = text; $("msg").className = good ? "good" : "bad"; };

form.addEventListener("submit", async e => {
  e.preventDefault();
  const d = Object.fromEntries(new FormData(form));
  d.tag = "#" + (d.tag || "").toUpperCase().replace(/[#\s]/g, "").replace(/O/g, "0");
  d.phone = (d.phone || "").replace(/[\s()-]/g, "");
  if (!d.name.trim() || !d.ign.trim()) return say("Enter your name and in-game name.");
  if (!/^#[0289PYLQGRJCUV]{4,12}$/.test(d.tag)) return say("Check your player tag (copy it from your game profile).");
  if (!d.th) return say("Select your Town Hall.");
  if (!/^(\+\d{8,14}|[6-9]\d{9})$/.test(d.phone)) return say("Enter a valid WhatsApp number. Outside India, start with + and country code.");
  if (!d.consent) return say("Please tick the box to accept the rules.");
  if (!safe(CONFIG.formURL)) return say("Registration is not open yet. Please check back soon.");

  const button = form.querySelector("button");
  button.disabled = true; say("Sending…", true);
  try {
    const res = await fetch(CONFIG.formURL, { method: "POST", body: new URLSearchParams(d), signal: AbortSignal.timeout(30000) });
    const out = await res.json();
    say(out.message, out.ok);
    if (out.ok) {
      form.reset();
      if (safe(out.group)) { $("group").href = out.group; $("group").hidden = false; }
    }
  } catch {
    say("Could not confirm your registration. Check your internet and try again.");
  }
  button.disabled = false;
});

// Scroll reveal
if ("IntersectionObserver" in window) {
  document.documentElement.classList.add("js");
  const io = new IntersectionObserver(list => list.forEach(x => { if (x.isIntersecting) { x.target.classList.add("in"); io.unobserve(x.target); } }), { rootMargin: "0px 0px -40px" });
  document.querySelectorAll(".reveal").forEach(s => io.observe(s));
}

// Fire embers + logo tilt
if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
  const c = $("embers"), x = c.getContext("2d");
  const size = () => { c.width = innerWidth; c.height = innerHeight; };
  size(); addEventListener("resize", size);
  const dots = Array.from({ length: innerWidth < 700 ? 35 : 70 }, () => ({ x: Math.random(), y: Math.random(), r: Math.random() * 2 + .6, v: Math.random() * .0012 + .0004 }));
  (function draw(t) {
    x.clearRect(0, 0, c.width, c.height);
    dots.forEach(p => {
      p.y -= p.v; if (p.y < 0) { p.y = 1; p.x = Math.random(); }
      x.fillStyle = `rgba(255,${130 + p.r * 40},20,${p.y * .8})`;
      x.beginPath(); x.arc(p.x * c.width + Math.sin(t / 900 + p.r * 9) * 8, p.y * c.height, p.r, 0, 7); x.fill();
    });
    requestAnimationFrame(draw);
  })(0);
  const box = document.querySelector(".logo");
  box.addEventListener("pointermove", e => {
    const r = box.getBoundingClientRect();
    box.style.transform = `rotateY(${((e.clientX - r.left) / r.width - .5) * 24}deg) rotateX(${(.5 - (e.clientY - r.top) / r.height) * 24}deg)`;
  });
  box.addEventListener("pointerleave", () => box.style.transform = "");
}
// Trigger flying CoC dragon with thunder // ഇടയ്ക്കിടെ ഡ്രാഗണും ഇടിമിന്നൽ സ്പാർക്കും പറപ്പിക്കാൻ
if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
  const dragonWrap = $("dragon-flight"); // Dragon container // ഡ്രാഗൺ കണ്ടെയ്നർ
  const runDragon = () => {
    if (!dragonWrap) return; // Exit safely if missing // കണ്ടെയ്നർ ഇല്ലെങ്കിൽ നിർത്തുക
    dragonWrap.classList.remove("fly"); // Reset flight class // പഴയ ഫ്ലൈറ്റ് ക്ലാസ് നീക്കുക
    void dragonWrap.offsetWidth; // Force reflow for clean restart // ആനിമേഷൻ വീണ്ടും തുടങ്ങാൻ റീഫ്ലോ
    dragonWrap.classList.add("fly"); // Start dragon flight + thunder // പറക്കൽ തുടങ്ങുക
  };
  setTimeout(runDragon, 1800); // First flight shortly after load // പേജ് ലോഡ് ആയി 1.8s-ൽ ആദ്യ പറക്കൽ
  setInterval(runDragon, 14000); // Repeat every 14 seconds // ഓരോ 14 സെക്കൻഡിലും ആവർത്തിക്കുക
}
// Stay strictly in the top hero zone (logo down to below Register/Watch Live buttons, above info cards)
// Scroll cheyyumbol thazhotte varathe, mukalile aa area-yil maathram nilkkunnu
if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
  const fxCanvas = $("fx-overlay");
  const titleEl = document.querySelector("header h1");
  const factsSec = document.querySelector("main .facts");

  if (fxCanvas) {
    const fxCtx = fxCanvas.getContext("2d");

    const resizeFx = () => { fxCanvas.width = innerWidth; fxCanvas.height = innerHeight; };
    resizeFx();
    addEventListener("resize", resizeFx);

    // Hero zone in page (document) coordinates: from top nav to just above the 4 info cards
    // പേജിന്റെ മുകളിലെ ആ ഏരിയ മാത്രം (4 കാർഡുകൾക്ക് മുകളിൽ വരെ)
    const getZoneDocBounds = () => {
      const sy = scrollY || window.pageYOffset || 0;
      const topDocY = 82;
      const cardsDocY = factsSec ? factsSec.getBoundingClientRect().top + sy : sy + innerHeight * 0.75;
      const bottomDocY = Math.max(topDocY + 180, cardsDocY - 46);
      return { sy, topDocY, bottomDocY };
    };

    const getTextSeatsDoc = () => {
      const sy = scrollY || window.pageYOffset || 0;
      if (!titleEl) {
        return {
          electro: { x: innerWidth * 0.34, y: 240 },
          fire: { x: innerWidth * 0.66, y: 240 }
        };
      }
      const r = titleEl.getBoundingClientRect();
      return {
        electro: { x: r.left + r.width * 0.14, y: r.top + sy - 10 },
        fire: { x: r.left + r.width * 0.86, y: r.top + sy - 10 }
      };
    };

    const angleDiff = (a, b) => {
      let d = (b - a + Math.PI) % (Math.PI * 2);
      if (d < 0) d += Math.PI * 2;
      return d - Math.PI;
    };

    const startSeats = getTextSeatsDoc();

    const makeDragon = (cfg) => {
      const flyer = $(cfg.flyerId), vid = $(cfg.vidId), cv = $(cfg.cvId);
      if (!flyer || !vid || !cv) return null;
      vid.playbackRate = 0.92;
      vid.play().catch(() => {});
      return {
        ...cfg,
        flyer, vid, cv,
        ctx: cv.getContext("2d", { willReadFrequently: true }),
        docX: cfg.seat.x,
        docY: cfg.seat.y,
        heading: cfg.startHeading,
        speed: 0,
        tx: cfg.seat.x,
        ty: cfg.seat.y,
        wavePhase: cfg.phaseOffset,
        facing: cfg.startFacing,
        scaleX: cfg.startFacing,
        bank: 0,
        state: "landing",
        lastTouch: 0
      };
    };

    const dragons = [
      makeDragon({
        type: "electro",
        flyerId: "electro-flyer",
        vidId: "electro-src",
        cvId: "electro-canvas",
        seat: startSeats.electro,
        startFacing: 1,
        startHeading: -0.2,
        phaseOffset: 0,
        cruiseSpeed: 115,
        turnRate: 1.6,
        waveFreq: 1.7,
        waveHeight: 12
      }),
      makeDragon({
        type: "fire",
        flyerId: "fire-flyer",
        vidId: "fire-src",
        cvId: "fire-canvas",
        seat: startSeats.fire,
        startFacing: -1,
        startHeading: Math.PI + 0.2,
        phaseOffset: 2.6,
        cruiseSpeed: 100,
        turnRate: 1.4,
        waveFreq: 1.4,
        waveHeight: 15
      })
    ].filter(Boolean);

    const pickZonePoint = (dr, other) => {
      const { topDocY, bottomDocY } = getZoneDocBounds();
      const padX = 115;
      let nx = padX + Math.random() * Math.max(innerWidth - padX * 2, 160);
      let ny = topDocY + Math.random() * Math.max(bottomDocY - topDocY, 90);

      const midX = innerWidth * 0.5;
      const midY = (topDocY + bottomDocY) * 0.55;
      if (Math.abs(nx - midX) < innerWidth * 0.16 && Math.abs(ny - midY) < 70) {
        nx = nx < midX ? padX + Math.random() * (innerWidth * 0.24) : innerWidth - padX - Math.random() * (innerWidth * 0.24);
      }

      if (other && Math.hypot(nx - other.docX, ny - other.docY) < 220) {
        nx = innerWidth - nx;
      }
      dr.tx = Math.max(padX, Math.min(innerWidth - padX, nx));
      dr.ty = Math.max(topDocY, Math.min(bottomDocY, ny));
    };

    const launchDragons = () => {
      dragons.forEach((dr, idx) => {
        dr.state = "flying";
        pickZonePoint(dr, dragons[1 - idx]);
        dr.speed = dr.cruiseSpeed * 0.8;
      });
    };

    const returnToText = () => {
      const seats = getTextSeatsDoc();
      dragons.forEach((dr) => {
        const s = dr.type === "electro" ? seats.electro : seats.fire;
        dr.tx = s.x;
        dr.ty = s.y;
        dr.state = "returning";
        dr.speed = dr.cruiseSpeed * 0.9;
      });
    };

    returnToText();
    setTimeout(launchDragons, 1600);

    let idleTimer;
    const resetIdle = () => {
      clearTimeout(idleTimer);
      if (dragons.some((d) => d.state === "returning" || d.state === "seated")) {
        launchDragons();
      }
      idleTimer = setTimeout(() => {
        returnToText();
      }, 5500);
    };

    ["pointermove", "pointerdown", "keydown", "scroll", "touchstart"].forEach((ev) => {
      addEventListener(ev, resetIdle, { passive: true });
    });
    resetIdle();

    let shockFlash = 0;
    let fireFlash = 0;
    const bolts = [];
    const flames = [];
    const shockwaves = [];

    const addBolt = (x1, y1, x2, y2, depth = 0) => {
      const pts = [{ x: x1, y: y1 }];
      const steps = depth === 0 ? 15 : 8;
      for (let i = 1; i < steps; i++) {
        const t = i / steps;
        const jitter = depth === 0 ? 72 : 30;
        pts.push({
          x: x1 + (x2 - x1) * t + (Math.random() - 0.5) * jitter,
          y: y1 + (y2 - y1) * t + (Math.random() - 0.5) * jitter
        });
      }
      pts.push({ x: x2, y: y2 });
      bolts.push({ pts, alpha: 1, width: depth === 0 ? 4.6 : 2.2 });

      if (depth === 0) {
        const b1 = pts[Math.floor(pts.length * 0.38)];
        const b2 = pts[Math.floor(pts.length * 0.74)];
        addBolt(b1.x, b1.y, b1.x + (Math.random() - 0.5) * 350, b1.y + (Math.random() - 0.3) * 290, 1);
        addBolt(b2.x, b2.y, b2.x + (Math.random() - 0.5) * 310, b2.y + (Math.random() - 0.3) * 250, 1);
      }
    };

    const spawnFirestorm = (ox, oy) => {
      shockwaves.push({ x: ox, y: oy, r: 12, maxR: Math.max(innerWidth, innerHeight) * 0.7, alpha: 0.94, color: "#ff7b00" });
      for (let i = 0; i < 105; i++) {
        const riseFromBottom = i < 50;
        flames.push({
          x: riseFromBottom ? Math.random() * innerWidth : ox + (Math.random() - 0.5) * 95,
          y: riseFromBottom ? innerHeight + Math.random() * 50 : oy + (Math.random() - 0.5) * 75,
          vx: (Math.random() - 0.5) * (riseFromBottom ? 120 : 440),
          vy: riseFromBottom ? -(240 + Math.random() * 440) : -(100 + Math.random() * 340),
          size: 11 + Math.random() * 36,
          life: 1,
          decay: 0.012 + Math.random() * 0.018
        });
      }
    };

    const shakeScreen = () => {
      document.body.classList.remove("fx-shake");
      void document.body.offsetWidth;
      document.body.classList.add("fx-shake");
    };

    dragons.forEach((dr, idx) => {
      const onTouch = () => {
        const now = performance.now();
        if (now - dr.lastTouch < 550) return;
        dr.lastTouch = now;
        shakeScreen();

        const sy = scrollY || window.pageYOffset || 0;
        const sx = dr.docX;
        const sPosY = dr.docY - sy;

        if (dr.type === "electro") {
          shockFlash = 0.95;
          shockwaves.push({ x: sx, y: sPosY, r: 12, maxR: Math.max(innerWidth, innerHeight) * 0.72, alpha: 0.95, color: "#5ce1ff" });
          addBolt(sx, sPosY, Math.random() * innerWidth, 0);
          addBolt(sx, sPosY, Math.random() * innerWidth, innerHeight);
          addBolt(sx, sPosY, 0, Math.random() * innerHeight);
          addBolt(sx, sPosY, innerWidth, Math.random() * innerHeight);
        } else {
          fireFlash = 0.95;
          spawnFirestorm(sx, sPosY);
        }

        dr.state = "flying";
        pickZonePoint(dr, dragons[1 - idx]);
        dr.speed = dr.cruiseSpeed * 1.18;
        resetIdle();
      };

      dr.flyer.addEventListener("pointerenter", onTouch);
      dr.flyer.addEventListener("click", onTouch);
    });

    const W = 180;
    let frameCount = 0;
    let lastTime = performance.now();

    const loop = (now) => {
      const dt = Math.min((now - lastTime) / 1000, 0.033);
      lastTime = now;
      frameCount++;

      const seats = getTextSeatsDoc();
      const { sy, topDocY, bottomDocY } = getZoneDocBounds();

      dragons.forEach((dr, idx) => {
        if (frameCount % 2 === 0 && dr.vid.readyState >= 2 && dr.vid.videoWidth) {
          const H = Math.round((dr.vid.videoHeight / dr.vid.videoWidth) * W);
          if (dr.cv.width !== W || dr.cv.height !== H) { dr.cv.width = W; dr.cv.height = H; }
          dr.ctx.drawImage(dr.vid, 0, 0, W, H);
          const frame = dr.ctx.getImageData(0, 0, W, H);
          const d = frame.data;

          for (let i = 0; i < d.length; i += 4) {
            const r = d[i], g = d[i + 1], b = d[i + 2];
            const maxC = r > g ? (r > b ? r : b) : (g > b ? g : b);
            const tint = dr.type === "electro"
              ? Math.max(0, b - Math.max(r, g))
              : Math.max(0, r - b);
            const score = maxC + tint * 1.4;
            if (score < 36) d[i + 3] = 0;
            else if (score < 82) d[i + 3] = ((score - 36) / 46) * 255;
          }
          dr.ctx.putImageData(frame, 0, 0);
        }

        const seatPos = dr.type === "electro" ? seats.electro : seats.fire;
        let turnDelta = 0;

        if (dr.state === "seated") {
          dr.docX += (seatPos.x - dr.docX) * (1 - Math.exp(-8 * dt));
          dr.docY += (seatPos.y + Math.sin(now / 420 + dr.phaseOffset) * 3 - dr.docY) * (1 - Math.exp(-8 * dt));
          dr.speed = 0;
          dr.facing = dr.startFacing;
        } else {
          if (dr.state === "returning") {
            dr.tx = seatPos.x;
            dr.ty = seatPos.y;
            if (Math.hypot(dr.tx - dr.docX, dr.ty - dr.docY) < 18) {
              dr.state = "seated";
            }
          } else {
            if (dr.ty > bottomDocY) dr.ty = bottomDocY;
            if (dr.ty < topDocY) dr.ty = topDocY;
            if (Math.hypot(dr.tx - dr.docX, dr.ty - dr.docY) < 95) pickZonePoint(dr, dragons[1 - idx]);
          }

          const targetSpd = dr.state === "returning"
            ? Math.min(dr.cruiseSpeed, Math.max(45, Math.hypot(dr.tx - dr.docX, dr.ty - dr.docY) * 1.2))
            : dr.cruiseSpeed;
          dr.speed += (targetSpd - dr.speed) * (1 - Math.exp(-3.5 * dt));

          const desiredAngle = Math.atan2(dr.ty - dr.docY, dr.tx - dr.docX) + (dr.state === "flying" ? Math.sin(dr.wavePhase * 0.85) * 0.2 : 0);
          const diff = angleDiff(dr.heading, desiredAngle);
          const maxStep = dr.turnRate * dt;
          turnDelta = Math.max(-maxStep, Math.min(maxStep, diff));
          dr.heading += turnDelta;
          dr.wavePhase += dt * dr.waveFreq;

          const vx = Math.cos(dr.heading) * dr.speed;
          const vy = Math.sin(dr.heading) * dr.speed + (dr.state === "flying" ? Math.cos(dr.wavePhase) * dr.waveHeight : 0);

          dr.docX += vx * dt;
          dr.docY += vy * dt;

          const halfW = (dr.flyer.offsetWidth || 120) * 0.5 + 22;
          if (dr.docX < halfW) { dr.docX = halfW; dr.heading = angleDiff(0, dr.heading) * 0.5; }
          if (dr.docX > innerWidth - halfW) { dr.docX = innerWidth - halfW; dr.heading = Math.PI - angleDiff(Math.PI, dr.heading) * 0.5; }

          if (dr.state === "flying") {
            if (dr.docY < topDocY) { dr.docY = topDocY; dr.heading = Math.abs(dr.heading); }
            if (dr.docY > bottomDocY) { dr.docY = bottomDocY; dr.heading = -Math.abs(dr.heading); }
          }

          if (Math.abs(vx) > 18) dr.facing = vx >= 0 ? 1 : -1;
        }

        dr.scaleX += (dr.facing - dr.scaleX) * (1 - Math.exp(-10 * dt));
        const targetBank = dr.state === "seated" ? 0 : Math.max(-12, Math.min(12, (turnDelta / (dt || 0.016)) * 3.5));
        dr.bank += (targetBank - dr.bank) * (1 - Math.exp(-8 * dt));

        // Convert document Y to current viewport Y so dragons stay pinned to the hero zone on scroll
        const screenY = dr.docY - sy;
        const isNearText = dr.state === "seated" || dr.state === "returning";
        const dropGlow = dr.type === "electro"
          ? "drop-shadow(0 0 8px rgba(56,182,255,0.75))"
          : "drop-shadow(0 0 8px rgba(255,115,20,0.78))";
        dr.flyer.style.filter = isNearText ? `contrast(1.12) brightness(1.06) ${dropGlow}` : dropGlow;
        dr.flyer.style.transform = `translate3d(${dr.docX.toFixed(2)}px, ${screenY.toFixed(2)}px, 0) translate(-50%, -50%) scale(${dr.scaleX.toFixed(3)}, 1) rotate(${dr.bank.toFixed(2)}deg)`;
      });

      fxCtx.clearRect(0, 0, fxCanvas.width, fxCanvas.height);

      if (shockFlash > 0.01) {
        fxCtx.fillStyle = `rgba(110, 225, 255, ${shockFlash * 0.42})`;
        fxCtx.fillRect(0, 0, fxCanvas.width, fxCanvas.height);
        shockFlash *= Math.pow(0.85, dt * 60);
      }

      if (fireFlash > 0.01) {
        const grad = fxCtx.createRadialGradient(
          fxCanvas.width / 2, fxCanvas.height / 2, fxCanvas.width * 0.1,
          fxCanvas.width / 2, fxCanvas.height / 2, fxCanvas.width * 0.78
        );
        grad.addColorStop(0, `rgba(255, 175, 25, ${fireFlash * 0.18})`);
        grad.addColorStop(1, `rgba(255, 50, 0, ${fireFlash * 0.58})`);
        fxCtx.fillStyle = grad;
        fxCtx.fillRect(0, 0, fxCanvas.width, fxCanvas.height);
        fireFlash *= Math.pow(0.9, dt * 60);
      }

      for (let i = shockwaves.length - 1; i >= 0; i--) {
        const sw = shockwaves[i];
        sw.r += 1800 * dt;
        sw.alpha *= Math.pow(0.9, dt * 60);
        if (sw.alpha < 0.02 || sw.r > sw.maxR) { shockwaves.splice(i, 1); continue; }
        fxCtx.save();
        fxCtx.globalAlpha = sw.alpha;
        fxCtx.strokeStyle = sw.color;
        fxCtx.lineWidth = 4;
        fxCtx.beginPath();
        fxCtx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2);
        fxCtx.stroke();
        fxCtx.restore();
      }

      for (let i = bolts.length - 1; i >= 0; i--) {
        const b = bolts[i];
        fxCtx.save();
        fxCtx.globalAlpha = b.alpha;
        fxCtx.strokeStyle = "#eaffff";
        fxCtx.shadowColor = "#38b6ff";
        fxCtx.shadowBlur = 22;
        fxCtx.lineWidth = b.width;
        fxCtx.beginPath();
        b.pts.forEach((p, idx) => idx === 0 ? fxCtx.moveTo(p.x, p.y) : fxCtx.lineTo(p.x, p.y));
        fxCtx.stroke();
        fxCtx.restore();
        b.alpha -= 3.9 * dt;
        if (b.alpha <= 0) bolts.splice(i, 1);
      }

      for (let i = flames.length - 1; i >= 0; i--) {
        const f = flames[i];
        f.x += f.vx * dt;
        f.y += f.vy * dt;
        f.vx *= Math.pow(0.98, dt * 60);
        f.life -= f.decay * 60 * dt;
        if (f.life <= 0) { flames.splice(i, 1); continue; }

        fxCtx.save();
        fxCtx.globalAlpha = f.life;
        const g = fxCtx.createRadialGradient(f.x, f.y, 1, f.x, f.y, f.size);
        g.addColorStop(0, "#fff8b8");
        g.addColorStop(0.45, "#ff8800");
        g.addColorStop(1, "rgba(255,30,0,0)");
        fxCtx.fillStyle = g;
        fxCtx.beginPath();
        fxCtx.arc(f.x, f.y, f.size, 0, Math.PI * 2);
        fxCtx.fill();
        fxCtx.restore();
      }

      requestAnimationFrame(loop);
    };

    requestAnimationFrame(loop);
  }
}