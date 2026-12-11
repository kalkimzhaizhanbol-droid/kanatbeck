(() => {
  const canvas = document.getElementById("fxCanvas");
  const ctx = canvas.getContext("2d");

  const questionCard = document.getElementById("questionCard");
  const celebrationCard = document.getElementById("celebrationCard");
  const yesBtn = document.getElementById("yesBtn");
  const noBtn = document.getElementById("noBtn");
  const btnGroup = document.getElementById("btnGroup");
  const mascotSvg = document.getElementById("mascotSvg");
  const hintText = document.getElementById("hintText");
  const replayBtn = document.getElementById("replayBtn");
  const musicToggle = document.getElementById("musicToggle");
  const musicIcon = document.getElementById("musicIcon");
  const musicLabel = document.getElementById("musicLabel");

  let dodgeCount = 0;
  let hasDodged = false;
  let lastDodgeAt = 0;
  let celebrated = false;

  const hints = [
    "Жоқ демеші 🥺",
    "Шынымен кешірмейсің бе? 💔",
    "Менікі қате болды, кешірші 🙏",
    "Ия батырмасын басшы 💖",
    "Бұл батырма ұстатпайды 😜",
    "Зейнеп, өтінемін 🥺✨",
    "Тек «Ия» ғана қалды ғой 💘"
  ];

  // ---------------- Canvas & Particles ----------------
  let width = 0;
  let height = 0;
  let dpr = 1;

  function resizeCanvas() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    if (hasDodged && !celebrated) {
      clampNoButtonInsideViewport();
    }
  }

  window.addEventListener("resize", resizeCanvas);
  resizeCanvas();

  const ambientHearts = [];
  const burstParticles = [];
  const HEART_COLORS = ["#ff4d79", "#ff7597", "#ff8fab", "#fb7185", "#f43f5e", "#ffffff"];
  const CONFETTI_COLORS = ["#ff4d79", "#fbbf24", "#34d399", "#f472b6", "#ffffff", "#fb7185"];

  function createAmbientHeart(randomY = false) {
    return {
      x: Math.random() * width,
      y: randomY ? Math.random() * height : height + 20 + Math.random() * 40,
      size: 7 + Math.random() * 11,
      speedY: 0.45 + Math.random() * 0.85,
      swayAmp: 10 + Math.random() * 18,
      swayFreq: 0.008 + Math.random() * 0.012,
      phase: Math.random() * Math.PI * 2,
      alpha: 0.25 + Math.random() * 0.42,
      color: HEART_COLORS[Math.floor(Math.random() * HEART_COLORS.length)],
      rotation: (Math.random() - 0.5) * 0.4
    };
  }

  const initialCount = width < 500 ? 18 : 28;
  for (let i = 0; i < initialCount; i++) {
    ambientHearts.push(createAmbientHeart(true));
  }

  function drawHeart(x, y, size, color, alpha, rotation = 0) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rotation);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.beginPath();
    const s = size * 0.5;
    ctx.moveTo(0, s * 0.35);
    ctx.bezierCurveTo(0, -s * 0.45, -s * 1.25, -s * 0.45, -s * 1.25, s * 0.25);
    ctx.bezierCurveTo(-s * 1.25, s * 0.85, 0, s * 1.3, 0, s * 1.55);
    ctx.bezierCurveTo(0, s * 1.3, s * 1.25, s * 0.85, s * 1.25, s * 0.25);
    ctx.bezierCurveTo(s * 1.25, -s * 0.45, 0, -s * 0.45, 0, s * 0.35);
    ctx.fill();
    ctx.restore();
  }

  function spawnTrailHeart(x, y) {
    if (burstParticles.length > 220) return;
    burstParticles.push({
      kind: "heart",
      x,
      y,
      vx: (Math.random() - 0.5) * 1.6,
      vy: -1.1 - Math.random() * 1.4,
      size: 6 + Math.random() * 6,
      alpha: 0.85,
      decay: 0.022,
      gravity: 0.01,
      color: HEART_COLORS[Math.floor(Math.random() * HEART_COLORS.length)],
      rotation: (Math.random() - 0.5) * 0.6,
      vr: (Math.random() - 0.5) * 0.04
    });
  }

  function spawnDodgePuff(x, y) {
    for (let i = 0; i < 10; i++) {
      const angle = (Math.PI * 2 * i) / 10 + Math.random() * 0.3;
      const speed = 1.8 + Math.random() * 2.5;
      burstParticles.push({
        kind: "heart",
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 0.6,
        size: 6 + Math.random() * 6,
        alpha: 0.95,
        decay: 0.025,
        gravity: 0.05,
        color: "#ff4d79",
        rotation: (Math.random() - 0.5) * 0.7,
        vr: (Math.random() - 0.5) * 0.08
      });
    }
  }

  function spawnCelebrationBurst(cx, cy, count = 48) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 2.6 + Math.random() * 6.5;
      const isHeart = Math.random() < 0.58;
      burstParticles.push({
        kind: isHeart ? "heart" : "confetti",
        x: cx,
        y: cy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 2.2,
        size: isHeart ? 8 + Math.random() * 10 : 6 + Math.random() * 6,
        alpha: 1,
        decay: 0.008 + Math.random() * 0.007,
        gravity: 0.11,
        color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
        rotation: Math.random() * Math.PI * 2,
        vr: (Math.random() - 0.5) * 0.16
      });
    }
  }

  let tick = 0;
  function animateCanvas() {
    tick += 1;
    ctx.clearRect(0, 0, width, height);

    for (let i = 0; i < ambientHearts.length; i++) {
      const h = ambientHearts[i];
      h.y -= h.speedY;
      const drawX = h.x + Math.sin(tick * h.swayFreq + h.phase) * h.swayAmp;
      drawHeart(drawX, h.y, h.size, h.color, h.alpha, h.rotation);

      if (h.y < -30) {
        ambientHearts[i] = createAmbientHeart(false);
      }
    }

    for (let i = burstParticles.length - 1; i >= 0; i--) {
      const p = burstParticles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vy += p.gravity;
      p.vx *= 0.99;
      p.rotation += p.vr;
      p.alpha -= p.decay;

      if (p.alpha <= 0) {
        burstParticles.splice(i, 1);
        continue;
      }

      if (p.kind === "heart") {
        drawHeart(p.x, p.y, p.size, p.color, p.alpha, p.rotation);
      } else {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.65);
        ctx.restore();
      }
    }

    requestAnimationFrame(animateCanvas);
  }
  requestAnimationFrame(animateCanvas);

  // Subtle pointer trail
  let lastTrailAt = 0;
  window.addEventListener("pointermove", (e) => {
    const now = performance.now();
    if (now - lastTrailAt > 65) {
      lastTrailAt = now;
      spawnTrailHeart(e.clientX, e.clientY);
    }
  });

  // ---------------- Soft Romantic Piano (Web Audio API) ----------------
  let audioCtx = null;
  let musicEnabled = false;
  let musicTimer = null;
  let noteStep = 0;

  // Romantic gentle arpeggio in F major / D minor feel
  const melodyNotes = [
    523.25, 659.25, 783.99, 659.25, // C5 E5 G5 E5
    440.00, 523.25, 659.25, 523.25, // A4 C5 E5 C5
    349.23, 440.00, 523.25, 659.25, // F4 A4 C5 E5
    392.00, 493.88, 587.33, 493.88  // G4 B4 D5 B4
  ];

  function playSoftNote(freq, duration = 1.4, volume = 0.055) {
    if (!audioCtx || !musicEnabled) return;
    const now = audioCtx.currentTime;

    const osc1 = audioCtx.createOscillator();
    const osc2 = audioCtx.createOscillator();
    const filter = audioCtx.createBiquadFilter();
    const gain = audioCtx.createGain();

    osc1.type = "triangle";
    osc2.type = "sine";
    osc1.frequency.setValueAtTime(freq, now);
    osc2.frequency.setValueAtTime(freq * 2, now);

    filter.type = "lowpass";
    filter.frequency.setValueAtTime(1400, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    gain.connect(audioCtx.destination);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + duration + 0.05);
    osc2.stop(now + duration + 0.05);
  }

  function startMusic(forceEnable = true) {
    if (!audioCtx) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return;
      audioCtx = new AudioContext();
    }
    if (audioCtx.state === "suspended") {
      audioCtx.resume();
    }
    if (forceEnable) {
      musicEnabled = true;
    }
    updateMusicUI();

    if (!musicTimer && musicEnabled) {
      playSoftNote(melodyNotes[noteStep % melodyNotes.length]);
      noteStep += 1;
      musicTimer = setInterval(() => {
        if (!musicEnabled) return;
        playSoftNote(melodyNotes[noteStep % melodyNotes.length]);
        noteStep += 1;
      }, 480);
    }
  }

  function stopMusic() {
    musicEnabled = false;
    updateMusicUI();
  }

  function updateMusicUI() {
    if (musicEnabled) {
      musicToggle.classList.add("playing");
      musicIcon.textContent = "🎵";
      musicLabel.textContent = "Әуен қосулы";
    } else {
      musicToggle.classList.remove("playing");
      musicIcon.textContent = "🔇";
      musicLabel.textContent = "Әуен өшірулі";
    }
  }

  // Start soft music on first user interaction automatically (unless user explicitly muted)
  let userMutedManually = false;
  function tryAutoStartMusic() {
    if (!userMutedManually && !musicEnabled) {
      startMusic(true);
    }
  }

  musicToggle.addEventListener("click", (e) => {
    e.stopPropagation();
    if (musicEnabled) {
      userMutedManually = true;
      stopMusic();
    } else {
      userMutedManually = false;
      startMusic(true);
    }
  });

  // ---------------- Button Dodging & Growth Logic ----------------
  function growYesButton() {
    const step = Math.min(dodgeCount, 12);
    const maxFontPx = width < 480 ? 34 : 44;
    const baseFont = width < 480 ? 18 : 19;
    const nextFont = Math.min(baseFont + step * 2.2, maxFontPx);
    const padY = Math.min(14 + step * 2.4, width < 480 ? 28 : 34);
    const padX = Math.min(34 + step * 6.5, width < 480 ? 78 : 110);

    yesBtn.style.fontSize = `${nextFont}px`;
    yesBtn.style.padding = `${padY}px ${padX}px`;
  }

  function updateMascotAndHint() {
    const msg = hints[Math.min(dodgeCount - 1, hints.length - 1)];
    hintText.textContent = msg;
    hintText.classList.add("visible");

    if (dodgeCount >= 1) {
      mascotSvg.classList.add("is-pleading");
    }
    if (dodgeCount >= 3) {
      mascotSvg.classList.add("is-crying");
    }
  }

  function clampNoButtonInsideViewport() {
    const margin = 16;
    const rect = noBtn.getBoundingClientRect();
    const maxLeft = Math.max(margin, width - rect.width - margin);
    const maxTop = Math.max(margin, height - rect.height - margin);
    const left = Math.min(Math.max(margin, parseFloat(noBtn.style.left) || rect.left), maxLeft);
    const top = Math.min(Math.max(margin, parseFloat(noBtn.style.top) || rect.top), maxTop);
    noBtn.style.left = `${left}px`;
    noBtn.style.top = `${top}px`;
  }

  function getSafeRandomPosition(btnWidth, btnHeight) {
    const margin = 18;
    const topSafe = 68; // keep clear of music pill
    const maxX = Math.max(margin, width - btnWidth - margin);
    const maxY = Math.max(topSafe, height - btnHeight - margin);
    const yesRect = yesBtn.getBoundingClientRect();
    const pad = 16;

    for (let attempt = 0; attempt < 25; attempt++) {
      const x = margin + Math.random() * Math.max(1, maxX - margin);
      const y = topSafe + Math.random() * Math.max(1, maxY - topSafe);

      const overlapsYes = !(
        x + btnWidth + pad < yesRect.left ||
        x - pad > yesRect.right ||
        y + btnHeight + pad < yesRect.top ||
        y - pad > yesRect.bottom
      );

      if (!overlapsYes) {
        return { x, y };
      }
    }

    return {
      x: margin + Math.random() * Math.max(1, maxX - margin),
      y: topSafe + Math.random() * Math.max(1, maxY - topSafe)
    };
  }

  function dodgeNoButton(e) {
    if (celebrated) return;
    const now = performance.now();
    if (now - lastDodgeAt < 110) return;
    lastDodgeAt = now;

    tryAutoStartMusic();

    const currentRect = noBtn.getBoundingClientRect();
    spawnDodgePuff(
      currentRect.left + currentRect.width / 2,
      currentRect.top + currentRect.height / 2
    );

    if (!hasDodged) {
      hasDodged = true;
      // Reparent to body so fixed coordinates never get trapped by card backdrop-filter
      noBtn.style.left = `${currentRect.left}px`;
      noBtn.style.top = `${currentRect.top}px`;
      noBtn.classList.add("is-dodging");
      document.body.appendChild(noBtn);
      void noBtn.offsetWidth;
    }

    dodgeCount += 1;
    growYesButton();
    updateMascotAndHint();

    // Gently shrink "Жоқ" slightly after several attempts
    const shrinkScale = Math.max(0.76, 1 - dodgeCount * 0.025);
    noBtn.style.transform = `scale(${shrinkScale})`;

    const rectAfter = noBtn.getBoundingClientRect();
    const pos = getSafeRandomPosition(rectAfter.width, rectAfter.height);

    requestAnimationFrame(() => {
      noBtn.style.left = `${pos.x}px`;
      noBtn.style.top = `${pos.y}px`;
    });
  }

  // Desktop hover -> dodge immediately
  noBtn.addEventListener("pointerenter", (e) => {
    if (e.pointerType === "mouse") {
      dodgeNoButton(e);
    }
  });

  // Mobile touch / tap -> dodge immediately without triggering click navigation
  noBtn.addEventListener("pointerdown", (e) => {
    if (e.pointerType !== "mouse") {
      e.preventDefault();
      dodgeNoButton(e);
    }
  });

  // Keyboard or fallback click
  noBtn.addEventListener("click", (e) => {
    e.preventDefault();
    dodgeNoButton(e);
  });

  // ---------------- Celebration Flow ("Ия") ----------------
  let confettiLoop = null;

  yesBtn.addEventListener("click", () => {
    if (celebrated) return;
    celebrated = true;
    tryAutoStartMusic();

    // Play a sweet rising chord chime
    if (musicEnabled) {
      setTimeout(() => playSoftNote(523.25, 1.8, 0.07), 0);
      setTimeout(() => playSoftNote(659.25, 1.8, 0.07), 90);
      setTimeout(() => playSoftNote(783.99, 2.0, 0.07), 180);
      setTimeout(() => playSoftNote(1046.5, 2.4, 0.08), 280);
    }

    noBtn.classList.add("hidden");
    questionCard.classList.add("hidden");
    celebrationCard.classList.remove("hidden");

    spawnCelebrationBurst(width * 0.5, height * 0.45, 70);
    setTimeout(() => spawnCelebrationBurst(width * 0.25, height * 0.4, 38), 260);
    setTimeout(() => spawnCelebrationBurst(width * 0.75, height * 0.4, 38), 440);

    confettiLoop = setInterval(() => {
      if (!celebrated) return;
      spawnCelebrationBurst(
        width * (0.2 + Math.random() * 0.6),
        height * (0.25 + Math.random() * 0.4),
        18
      );
    }, 1800);
  });

  replayBtn.addEventListener("click", () => {
    celebrated = false;
    dodgeCount = 0;
    hasDodged = false;
    if (confettiLoop) {
      clearInterval(confettiLoop);
      confettiLoop = null;
    }

    // Restore No button inside card
    noBtn.classList.remove("hidden", "is-dodging");
    noBtn.style.left = "";
    noBtn.style.top = "";
    noBtn.style.transform = "";
    btnGroup.appendChild(noBtn);

    // Reset Yes button & mascot & hints
    yesBtn.style.fontSize = "";
    yesBtn.style.padding = "";
    hintText.textContent = "";
    hintText.classList.remove("visible");
    mascotSvg.classList.remove("is-pleading", "is-crying");

    celebrationCard.classList.add("hidden");
    questionCard.classList.remove("hidden");
  });

  updateMusicUI();
})();
