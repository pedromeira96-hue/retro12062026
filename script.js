const slides = [...document.querySelectorAll(".slide")];
const bars   = document.getElementById("storyBars");
const music  = document.getElementById("music");
const loader = document.getElementById("loader");

let current = 0;
let touchStartX = 0, touchStartY = 0;
let wheelLock = false;

/* ── Progress bars ── */
slides.forEach(() => {
  const bar = document.createElement("span");
  bar.innerHTML = "<i></i>";
  bars.appendChild(bar);
});
const barItems = [...bars.querySelectorAll("i")];

/* ── Confetti dots ── */
function buildDots() {
  const container = document.getElementById("coverDots");
  if (!container) return;
  const colors = ["#1ed760","#ff5cac","#ffd23f","#9b5de5","#00d4ff","#ff6b35"];
  for (let i = 0; i < 18; i++) {
    const d = document.createElement("div");
    d.className = "dot";
    d.style.cssText = `
      left:${Math.random()*100}%;bottom:-10px;
      background:${colors[i%colors.length]};
      width:${6+Math.random()*8}px;height:${6+Math.random()*8}px;
      animation-duration:${5+Math.random()*8}s;
      animation-delay:${Math.random()*6}s;
    `;
    container.appendChild(d);
  }
}

/* ── Carrossel dots ── */
function initCarousel(trackId, dotsId) {
  const track = document.getElementById(trackId);
  const dotsEl = document.getElementById(dotsId);
  if (!track || !dotsEl) return;

  const items = track.querySelectorAll(".carousel-item");
  items.forEach((_, i) => {
    const dot = document.createElement("span");
    if (i === 0) dot.classList.add("active");
    dotsEl.appendChild(dot);
  });

  const dotSpans = dotsEl.querySelectorAll("span");
  track.addEventListener("scroll", () => {
    const idx = Math.round(track.scrollLeft / track.clientWidth);
    dotSpans.forEach((d, i) => d.classList.toggle("active", i === idx));
  }, { passive: true });
}

/* ── Fade de música ── */
function fadeMusic(to = 0.7, duration = 1200) {
  if (!music) return;
  const from = music.volume;
  const diff = to - from;
  const start = performance.now();
  const step = t => {
    const p = Math.min(1, (t - start) / duration);
    music.volume = Math.max(0, Math.min(1, from + diff * p));
    if (p < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

/* ── Contadores básicos ── */
function diffDays(d) {
  return Math.max(0, Math.floor((Date.now() - new Date(d + "T00:00:00")) / 86400000));
}
function animateNumber(id, value) {
  const el = document.getElementById(id);
  if (!el) return;
  const dur = 900, t0 = performance.now();
  const step = t => {
    const p = Math.min(1, (t - t0) / dur);
    el.textContent = Math.floor(value * (1 - Math.pow(1-p, 3))).toLocaleString("pt-BR");
    if (p < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

/* ── Count-up animado (Spotify style) ── */
function formatPtNumber(value) {
  return Math.round(value).toLocaleString("pt-BR");
}
function animateCountUp(el, duration = 1500) {
  const target = Number(el.dataset.count);
  if (!target || el.dataset.animating === "1") return;
  el.dataset.animating = "1";
  el.classList.remove("done");
  el.classList.add("counting");
  const start = performance.now();
  function easeOutExpo(t) { return t === 1 ? 1 : 1 - Math.pow(2, -10 * t); }
  function frame(now) {
    const p = Math.min((now - start) / duration, 1);
    el.textContent = formatPtNumber(target * easeOutExpo(p));
    if (p < 1) {
      requestAnimationFrame(frame);
    } else {
      el.textContent = formatPtNumber(target);
      el.classList.remove("counting");
      el.classList.add("done");
      el.dataset.animating = "0";
    }
  }
  el.textContent = "0";
  requestAnimationFrame(frame);
}
function runStatsCountUp() {
  const s = slides[current];
  if (!s) return;
  s.querySelectorAll(".count-up[data-count]").forEach((el, i) => {
    el.dataset.animating = "0";
    el.textContent = "0";
    setTimeout(() => animateCountUp(el, 1300 + i * 260), 180 + i * 180);
  });
}

/* ── Reiniciar animações Wrapped ── */
function restartWrappedStatsAnimation() {
  const s = slides[current];
  if (!s) return;
  if (!s.classList.contains("spotify-days-card") && !s.classList.contains("spotify-conversions-card")) return;
  s.classList.remove("wrapped-restart");
  void s.offsetWidth;
  s.classList.add("wrapped-restart");
}

/* ── Navegar para slide ── */
function setSlide(index, direction = 1) {
  if (index < 0 || index >= slides.length || index === current) return;

  slides[current].classList.remove("active");
  slides[current].classList.toggle("leaving-left", direction > 0);

  const prev = current;
  current = index;
  slides[current].classList.add("active");
  slides[current].classList.remove("leaving-left");

  setTimeout(() => slides[prev]?.classList.remove("leaving-left"), 500);

  updateBars();
  vibrateTiny();

  /* Efeitos por slide */
  const title = slides[current].dataset.title || "";
  const emotional = ["Final", "Amor", "Escolher vocês", "Dia dos Namorados", "Mundo mudou", "Dois para três"];
  const quiet = ["Mural", "Mundo mudou", "Dois para três"];

  if (emotional.includes(title)) {
    document.body.classList.add("show-heart-rain");
    fadeMusic(.5, 900);
  } else {
    document.body.classList.remove("show-heart-rain");
    if (quiet.includes(title)) fadeMusic(.58, 900);
    else if (!music?.paused) fadeMusic(.7, 900);
  }

  /* Contadores específicos */
  if (title === "Contador" && !slides[current]._counted) {
    slides[current]._counted = true;
    animateNumber("diasNamoro", diffDays("2022-06-12"));
  }
  if (title === "Estatísticas" && !slides[current]._counted) {
    slides[current]._counted = true;
    animateNumber("diasNamoro2", diffDays("2022-06-12"));
    animateNumber("diasPais",    diffDays("2024-07-27"));
    animateNumber("diasLar",     diffDays("2025-01-01"));
  }

  /* Count-up e wrapped com pequeno delay */
  setTimeout(runStatsCountUp, 120);
  setTimeout(restartWrappedStatsAnimation, 20);

  /* Garantir música no segundo slide */
  if (current === 1 && music?.paused) {
    music.volume = 0;
    music.play().catch(() => {});
    fadeMusic(.7, 1800);
  }
}

function updateBars() {
  barItems.forEach((bar, i) => {
    bar.style.width = i <= current ? "100%" : "0%";
  });
}

function nextSlide() { setSlide(Math.min(current + 1, slides.length - 1), 1); }
function prevSlide() { setSlide(Math.max(current - 1, 0), -1); }

function openGift() {
  if (music) {
    music.volume = 0;
    music.play().catch(() => {});
    fadeMusic(.7, 1800);
  }
  setSlide(1, 1);
}

function startStory() {
  setSlide(1, 1);
}

function restartStory() { setSlide(0, -1); }

function toggleMusic() {
  if (!music) return;
  if (music.paused) fadeMusic(.7, 900);
  else fadeMusic(0, 700);
  /* Sincroniza ícone */
  setTimeout(() => {
    const btn = document.getElementById("musicToggle");
    if (btn) btn.textContent = music.paused ? "♪" : "♫";
  }, 50);
}

function vibrateTiny() {
  if ("vibrate" in navigator) navigator.vibrate(10);
}

/* ── Partículas ambiente ── */
function drawAmbientParticles() {
  const canvas = document.getElementById("ambientParticles");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  const particles = Array.from({ length: 60 }, () => ({
    x: Math.random() * canvas.width,
    y: Math.random() * canvas.height,
    r: .5 + Math.random() * 1.5,
    dx: (Math.random() - .5) * .3,
    dy: -.1 - Math.random() * .4,
    a: Math.random(),
  }));
  function loop() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    particles.forEach(p => {
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255,255,255,${p.a * .35})`;
      ctx.fill();
      p.x += p.dx; p.y += p.dy;
      if (p.y < -5) { p.y = canvas.height + 5; p.x = Math.random() * canvas.width; }
    });
    requestAnimationFrame(loop);
  }
  loop();
}

/* ── Chuva de corações ── */
function drawHeartRain() {
  const canvas = document.getElementById("heartRain");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  const hearts = Array.from({ length: 28 }, () => ({
    x: Math.random() * canvas.width,
    y: Math.random() * canvas.height,
    size: 8 + Math.random() * 14,
    dy: .6 + Math.random() * 1.2,
    a: .2 + Math.random() * .5,
  }));
  function drawHeart(ctx, x, y, size) {
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.bezierCurveTo(x, y - size * .4, x - size * .7, y - size * .8, x - size, y - size * .5);
    ctx.bezierCurveTo(x - size * 1.4, y - size * .1, x - size, y + size * .4, x, y + size * .9);
    ctx.bezierCurveTo(x + size, y + size * .4, x + size * 1.4, y - size * .1, x + size, y - size * .5);
    ctx.bezierCurveTo(x + size * .7, y - size * .8, x, y - size * .4, x, y);
    ctx.closePath();
    ctx.fill();
  }
  function loop() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const visible = document.body.classList.contains("show-heart-rain");
    if (visible) {
      hearts.forEach(h => {
        ctx.fillStyle = `rgba(255,92,172,${h.a})`;
        drawHeart(ctx, h.x, h.y, h.size);
        h.y += h.dy;
        if (h.y > canvas.height + 20) { h.y = -20; h.x = Math.random() * canvas.width; }
      });
    }
    requestAnimationFrame(loop);
  }
  loop();
}

/* ── Cápsula musical ── */
function getCapsuleCarousel() { return document.getElementById("capsuleCarousel"); }
function updateCapsuleIndex() {
  const c = getCapsuleCarousel();
  const el = document.getElementById("capsuleIndex");
  if (!c || !el) return;
  const card = c.querySelector(".capsule-card");
  if (!card) return;
  const step = card.offsetWidth + 22;
  const index = Math.round(c.scrollLeft / step) + 1;
  el.textContent = Math.max(1, Math.min(index, c.children.length)) + " / " + c.children.length;
}
function capsuleNext() {
  const c = getCapsuleCarousel();
  const card = c?.querySelector(".capsule-card");
  if (!card) return;
  c.scrollBy({ left: card.offsetWidth + 22, behavior: "smooth" });
  setTimeout(updateCapsuleIndex, 350);
}
function capsulePrev() {
  const c = getCapsuleCarousel();
  const card = c?.querySelector(".capsule-card");
  if (!card) return;
  c.scrollBy({ left: -(card.offsetWidth + 22), behavior: "smooth" });
  setTimeout(updateCapsuleIndex, 350);
}

/* ── Cápsula musical final compacta ── */
function getCleanCapsuleCarousel() { return document.getElementById("cleanCapsuleCarousel"); }
function updateCleanCapsuleIndex() {
  const c = getCleanCapsuleCarousel();
  const el = document.getElementById("cleanCapsuleIndex");
  if (!c || !el) return;
  const card = c.querySelector(".clean-year-card");
  if (!card) return;
  const step = card.offsetWidth + 24;
  const index = Math.round(c.scrollLeft / step) + 1;
  el.textContent = Math.max(1, Math.min(index, c.children.length)) + " / " + c.children.length;
}
function cleanCapsuleNext() {
  const c = getCleanCapsuleCarousel();
  const card = c?.querySelector(".clean-year-card");
  if (!card) return;
  c.scrollBy({ left: card.offsetWidth + 24, behavior: "smooth" });
  setTimeout(updateCleanCapsuleIndex, 350);
}
function cleanCapsulePrev() {
  const c = getCleanCapsuleCarousel();
  const card = c?.querySelector(".clean-year-card");
  if (!card) return;
  c.scrollBy({ left: -(card.offsetWidth + 24), behavior: "smooth" });
  setTimeout(updateCleanCapsuleIndex, 350);
}

/* ── Rolagem no mural ── */
function isInsideMuralScroll(target) {
  return !!target.closest?.(".mural-scroll");
}

/* ── Init ── */
window.addEventListener("load", () => {
  slides[0].classList.add("active");
  updateBars();
  buildDots();
  initCarousel("carousel1", "cdots1");
  initCarousel("carousel2", "cdots2");
  drawAmbientParticles();
  drawHeartRain();

  const capsule = getCapsuleCarousel();
  if (capsule) capsule.addEventListener("scroll", updateCapsuleIndex, { passive: true });
  const cleanCapsule = getCleanCapsuleCarousel();
  if (cleanCapsule) cleanCapsule.addEventListener("scroll", updateCleanCapsuleIndex, { passive: true });

  setTimeout(() => loader.classList.add("hidden"), 1700);
  setTimeout(runStatsCountUp, 500);
});

/* ── Teclado ── */
window.addEventListener("keydown", e => {
  if (["ArrowRight","ArrowDown"," "].includes(e.key)) nextSlide();
  if (["ArrowLeft","ArrowUp"].includes(e.key)) prevSlide();
});

/* ── Scroll ── */
window.addEventListener("wheel", e => {
  const activeSlide = slides[current];
  if (activeSlide?.classList.contains("memory-mural") || e.target.closest?.(".mural-scroll")) return;
  if (wheelLock) return;
  wheelLock = true;
  e.deltaY > 0 ? nextSlide() : prevSlide();
  setTimeout(() => wheelLock = false, 650);
}, { passive: true, capture: true });

/* ── Touch ── */
window.addEventListener("touchstart", e => {
  touchStartX = e.changedTouches[0].clientX;
  touchStartY = e.changedTouches[0].clientY;
}, { passive: true });

window.addEventListener("touchend", e => {
  const dx = e.changedTouches[0].clientX - touchStartX;
  const dy = e.changedTouches[0].clientY - touchStartY;
  const activeSlide = slides[current];
  const isCarousel = activeSlide?.querySelector(".carousel-track");
  const isMural = activeSlide?.querySelector(".mural-scroll");
  const isCleanCapsule = activeSlide?.classList.contains("music-capsule-clean") || e.target.closest?.(".clean-capsule-carousel");
  const isCapsule = activeSlide?.classList.contains("music-capsule-premium") || e.target.closest?.(".capsule-carousel");
  const isManualSpotify = activeSlide?.classList.contains("spotify-manual-slide") || e.target.closest?.(".manual-carousel");
  if (isMural || isManualSpotify) return;
  if ((isCarousel || isCapsule || isCleanCapsule) && Math.abs(dx) > Math.abs(dy) * .8) return;
  if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.2) {
    dx < 0 ? nextSlide() : prevSlide();
  }
}, { passive: true });


/* ═══════════════════════════════════════════════════════════
   MELHORIAS V2 — INTERAÇÕES + CURSOR + FEEDBACK
   ═══════════════════════════════════════════════════════════ */

/* ── Ripple nos botões ── */
(function initRipples() {
  const rippleStyle = document.createElement('style');
  rippleStyle.textContent = `
    .ripple-wave {
      position: absolute;
      border-radius: 50%;
      background: rgba(255,255,255,.28);
      transform: scale(0);
      animation: rippleAnim .55s ease-out forwards;
      pointer-events: none;
      z-index: 99;
    }
    @keyframes rippleAnim { to { transform: scale(3); opacity: 0; } }
  `;
  document.head.appendChild(rippleStyle);

  function addRipple(el) {
    el.style.position = 'relative';
    el.style.overflow = 'hidden';
    el.addEventListener('click', function(e) {
      const r = this.getBoundingClientRect();
      const size = Math.max(r.width, r.height) * 1.2;
      const span = document.createElement('span');
      span.className = 'ripple-wave';
      span.style.width  = span.style.height = size + 'px';
      span.style.left   = (e.clientX - r.left - size / 2) + 'px';
      span.style.top    = (e.clientY - r.top  - size / 2) + 'px';
      this.appendChild(span);
      span.addEventListener('animationend', () => span.remove());
    });
  }
  document.querySelectorAll('.primary, .floating-btn, .clean-arrow, .manual-arrow, .gift-open').forEach(addRipple);
})();

/* ── Cursor personalizado (desktop) ── */
(function initCursor() {
  if (window.matchMedia('(pointer: coarse)').matches) return;
  const dot = document.createElement('div');
  dot.id = 'cur-dot';
  dot.style.cssText = `
    position:fixed;z-index:99999;pointer-events:none;
    width:12px;height:12px;border-radius:50%;
    background:rgba(255,255,255,.9);
    transform:translate(-50%,-50%);
    transition:transform .08s ease,width .15s ease,height .15s ease,background .15s ease;
    mix-blend-mode:difference;
  `;
  const ring = document.createElement('div');
  ring.id = 'cur-ring';
  ring.style.cssText = `
    position:fixed;z-index:99998;pointer-events:none;
    width:36px;height:36px;border-radius:50%;
    border:1.5px solid rgba(255,255,255,.5);
    transform:translate(-50%,-50%);
    transition:left .12s ease,top .12s ease,width .18s ease,height .18s ease,border-color .18s ease;
  `;
  document.body.append(dot, ring);

  let mx = 0, my = 0;
  document.addEventListener('mousemove', e => {
    mx = e.clientX; my = e.clientY;
    dot.style.left  = mx + 'px'; dot.style.top  = my + 'px';
    ring.style.left = mx + 'px'; ring.style.top = my + 'px';
  });
  document.addEventListener('mousedown', () => {
    dot.style.transform = 'translate(-50%,-50%) scale(.6)';
    ring.style.width = ring.style.height = '20px';
  });
  document.addEventListener('mouseup', () => {
    dot.style.transform = 'translate(-50%,-50%) scale(1)';
    ring.style.width = ring.style.height = '36px';
  });
  document.querySelectorAll('button, a, .tap-left, .tap-right, .memory-polaroid').forEach(el => {
    el.addEventListener('mouseenter', () => {
      ring.style.width = ring.style.height = '56px';
      ring.style.borderColor = 'rgba(255,92,172,.7)';
    });
    el.addEventListener('mouseleave', () => {
      ring.style.width = ring.style.height = '36px';
      ring.style.borderColor = 'rgba(255,255,255,.5)';
    });
  });
})();

/* ── Parallax no fundo das fotos (desktop) ── */
(function initParallax() {
  if (window.matchMedia('(pointer: coarse)').matches) return;
  document.addEventListener('mousemove', e => {
    const slide = slides[current];
    if (!slide) return;
    const bg = slide.querySelector('.bg');
    if (!bg) return;
    const mx = (e.clientX / window.innerWidth  - .5) * 12;
    const my = (e.clientY / window.innerHeight - .5) * 12;
    bg.style.transform = `scale(1.1) translate(${mx}px,${my}px)`;
  });
})();

/* ── Tilt 3D nas fotos (desktop) ── */
(function initTilt() {
  if (window.matchMedia('(pointer: coarse)').matches) return;
  document.querySelectorAll('.main-img.phone-frame, .main-img.photo-card').forEach(img => {
    img.addEventListener('mousemove', e => {
      const r  = img.getBoundingClientRect();
      const rx = ((e.clientY - r.top  - r.height / 2) / r.height) * -14;
      const ry = ((e.clientX - r.left - r.width  / 2) / r.width ) *  14;
      img.style.transition = 'transform .05s ease';
      img.style.transform  = `scale(1.02) perspective(900px) rotateX(${rx}deg) rotateY(${ry}deg)`;
    });
    img.addEventListener('mouseleave', () => {
      img.style.transition = 'transform .4s ease';
      img.style.transform  = '';
    });
  });
})();

/* ── Feedback visual ao tocar (anel que expande) ── */
(function initTapFeedback() {
  const s = document.createElement('style');
  s.textContent = `
    .tap-ring {
      position:fixed;pointer-events:none;z-index:9997;
      border-radius:50%;
      border:2px solid rgba(255,255,255,.4);
      animation:tapRing .5s ease-out forwards;
    }
    @keyframes tapRing {
      from { width:0;height:0;margin:0;opacity:.8; }
      to   { width:90px;height:90px;margin:-45px 0 0 -45px;opacity:0; }
    }
  `;
  document.head.appendChild(s);

  function showRing(x, y) {
    const el = document.createElement('div');
    el.className = 'tap-ring';
    el.style.left = x + 'px';
    el.style.top  = y + 'px';
    document.body.appendChild(el);
    el.addEventListener('animationend', () => el.remove());
  }
  ['click', 'touchstart'].forEach(ev => {
    document.addEventListener(ev, e => {
      const x = ev === 'touchstart' ? e.touches[0].clientX : e.clientX;
      const y = ev === 'touchstart' ? e.touches[0].clientY : e.clientY;
      const target = e.target;
      if (target.closest('.primary, .floating-btn, .tap-left, .tap-right, .clean-arrow, .manual-arrow')) {
        showRing(x, y);
      }
    }, { passive: true });
  });
})();

/* ── Music toggle — classe .playing ── */
(function patchMusicToggle() {
  const _orig = window.toggleMusic;
  window.toggleMusic = function() {
    _orig && _orig();
    setTimeout(() => {
      const btn = document.getElementById('musicToggle');
      if (!btn || !music) return;
      btn.classList.toggle('playing', !music.paused);
      btn.textContent = music.paused ? '♪' : '♫';
    }, 80);
  };
  // patch openGift para marcar playing
  const _origGift = window.openGift;
  window.openGift = function() {
    _origGift && _origGift();
    setTimeout(() => {
      const btn = document.getElementById('musicToggle');
      if (btn && music && !music.paused) btn.classList.add('playing');
    }, 2200);
  };
})();

/* ── Dica de swipe — aparece na capa ── */
(function swipeHint() {
  const hint = document.createElement('div');
  hint.style.cssText = `
    position:fixed;bottom:28px;left:50%;transform:translateX(-50%);
    z-index:980;pointer-events:none;
    background:rgba(0,0,0,.52);border:1px solid rgba(255,255,255,.14);
    border-radius:999px;padding:7px 18px;
    font-size:13px;font-weight:800;color:rgba(255,255,255,.75);
    backdrop-filter:blur(12px);letter-spacing:.5px;
    opacity:0;transition:opacity .5s ease;
    font-family:var(--font,'Inter',sans-serif);
  `;
  hint.textContent = '‹ deslize para navegar ›';
  document.body.appendChild(hint);
  // Mostra só quando chega na capa (slide 1)
  const _origSet = window.setSlide;
  window.setSlide = function(index, dir) {
    _origSet && _origSet(index, dir);
    if (index === 1) {
      setTimeout(() => { hint.style.opacity = '1'; }, 900);
      setTimeout(() => { hint.style.opacity = '0'; }, 4200);
    } else {
      hint.style.opacity = '0';
    }
  };
})();

console.log('✨ Melhorias V2 carregadas!');



/* =========================================================
   CORREÇÃO MOBILE / WHATSAPP / HOSPEDAGEM
   ========================================================= */
function setAppHeight() {
  const h = window.visualViewport ? window.visualViewport.height : window.innerHeight;
  document.documentElement.style.setProperty("--app-vh", `${h * 0.01}px`);
}
setAppHeight();
window.addEventListener("resize", setAppHeight, { passive: true });
window.visualViewport?.addEventListener("resize", setAppHeight, { passive: true });

/* Reforço de centralização ao trocar de aba */
function normalizeActiveSlideScroll() {
  const s = slides[current];
  if (!s) return;
  if (s.scrollTop) s.scrollTop = 0;
}

const __stableSetSlide = setSlide;
setSlide = function(index, direction = 1) {
  __stableSetSlide(index, direction);
  setTimeout(normalizeActiveSlideScroll, 30);
};

/* Evita travar em carrosséis/rolagens internas e melhora swipe no WhatsApp */
window.addEventListener("touchmove", function(e) {
  const activeSlide = slides[current];
  const target = e.target;
  if (
    target.closest?.(".mural-scroll") ||
    target.closest?.(".clean-capsule-carousel") ||
    target.closest?.(".manual-carousel") ||
    target.closest?.(".carousel-track")
  ) {
    return;
  }
}, { passive: true });
