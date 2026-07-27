/* ==========================================================================
   FLORES PARA JU — lógica de la experiencia
   Todo en vainilla: sin frameworks, con mucho cariño en cada detalle.
   ========================================================================== */

(() => {
  'use strict';

  /* -------------------- utilidades -------------------- */
  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  const rand = (min, max) => Math.random() * (max - min) + min;
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const $ = (sel) => document.querySelector(sel);

  /* ==========================================================================
     1. SISTEMA DE PARTÍCULAS AMBIENTALES (canvas)
     Motas de luz, pétalos cayendo y mariposas ocasionales.
     ========================================================================== */
  const canvas = document.getElementById('fx-canvas');
  const ctx = canvas.getContext('2d');
  let dpr = Math.min(window.devicePixelRatio || 1, 2);

  function resizeCanvas() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = window.innerWidth * dpr;
    canvas.height = window.innerHeight * dpr;
    canvas.style.width = window.innerWidth + 'px';
    canvas.style.height = window.innerHeight + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  window.addEventListener('resize', resizeCanvas);
  resizeCanvas();

  const PETAL_COLORS = ['#fbeef1', '#f0a8b8', '#e98ca0', '#f4c24c', '#e2a86b', '#dccdf0'];

  let dust = [];
  let petals = [];
  let butterflies = [];
  let petalSpawnMs = 3200; // intervalo base entre pétalos ambientales
  let lastPetalSpawn = 0;
  let lastDustSpawn = 0;
  let lastButterflySpawn = 0;

  function makeDustMote(w, h) {
    return {
      x: rand(0, w),
      y: rand(0, h),
      r: rand(1, 2.6),
      vy: -rand(0.08, 0.25),
      vx: rand(-0.06, 0.06),
      phase: rand(0, Math.PI * 2),
      alpha: rand(0.25, 0.6),
    };
  }

  function makePetal(w, x) {
    return {
      x: x !== undefined ? x : rand(0, w),
      y: -20,
      size: rand(7, 13),
      color: pick(PETAL_COLORS),
      vy: rand(0.55, 1.1),
      vx: rand(-0.3, 0.3),
      rot: rand(0, Math.PI * 2),
      vr: rand(-0.02, 0.02),
      swayPhase: rand(0, Math.PI * 2),
      swayAmp: rand(0.6, 1.6),
    };
  }

  function makeButterfly(w, h) {
    const side = Math.random() < 0.5 ? -1 : 1;
    return {
      x: side < 0 ? -30 : w + 30,
      y: rand(h * 0.25, h * 0.65),
      baseY: 0,
      vx: -side * rand(0.5, 0.9),
      t: rand(0, Math.PI * 2),
      wing: 0,
      color: pick(['#e98ca0', '#f4c24c', '#a695c9', '#fbeef1']),
      life: 0,
      maxLife: rand(600, 900),
    };
  }

  function drawPetal(p) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.ellipse(0, 0, p.size * 0.55, p.size, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawButterfly(b) {
    const flap = Math.sin(b.wing) * 0.5 + 0.5; // 0..1
    const wingW = 7 + flap * 3;
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.rotate(Math.sin(b.t * 0.5) * 0.15);
    ctx.fillStyle = b.color;
    ctx.globalAlpha = 0.9;
    // ala izquierda
    ctx.beginPath();
    ctx.ellipse(-wingW * 0.55, -2, wingW, wingW * 0.7, -0.3, 0, Math.PI * 2);
    ctx.fill();
    // ala derecha
    ctx.beginPath();
    ctx.ellipse(wingW * 0.55, -2, wingW, wingW * 0.7, 0.3, 0, Math.PI * 2);
    ctx.fill();
    // cuerpo
    ctx.fillStyle = '#5c4a42';
    ctx.beginPath();
    ctx.ellipse(0, 0, 1.4, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function tick(timestamp) {
    const w = window.innerWidth;
    const h = window.innerHeight;
    ctx.clearRect(0, 0, w, h);

    // -- motas de luz --
    if (timestamp - lastDustSpawn > 900 && dust.length < 26) {
      dust.push(makeDustMote(w, h));
      lastDustSpawn = timestamp;
    }
    dust.forEach((d) => {
      d.y += d.vy;
      d.x += d.vx + Math.sin(timestamp * 0.001 + d.phase) * 0.15;
      if (d.y < -10) { d.y = h + 10; d.x = rand(0, w); }
      ctx.beginPath();
      ctx.fillStyle = `rgba(255, 244, 214, ${d.alpha})`;
      ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
      ctx.fill();
    });

    // -- pétalos cayendo --
    if (timestamp - lastPetalSpawn > petalSpawnMs) {
      petals.push(makePetal(w));
      lastPetalSpawn = timestamp;
    }
    petals = petals.filter((p) => p.y < h + 30);
    petals.forEach((p) => {
      p.y += p.vy;
      p.x += p.vx + Math.sin(timestamp * 0.0016 + p.swayPhase) * p.swayAmp * 0.05;
      p.rot += p.vr;
      drawPetal(p);
    });

    // -- mariposas ocasionales --
    if (timestamp - lastButterflySpawn > rand(9000, 16000) && butterflies.length < 2) {
      butterflies.push(makeButterfly(w, h));
      lastButterflySpawn = timestamp;
    }
    butterflies = butterflies.filter((b) => b.life < b.maxLife);
    butterflies.forEach((b) => {
      b.life++;
      b.t += 0.05;
      b.wing += 0.35;
      b.x += b.vx;
      b.y += Math.sin(b.t) * 0.6;
      drawButterfly(b);
    });

    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);

  // permite intensificar la caída de pétalos (para el gran final)
  function setPetalRate(ms) { petalSpawnMs = ms; }
  function burstPetals(count) {
    const w = window.innerWidth;
    for (let i = 0; i < count; i++) {
      const p = makePetal(w);
      p.y = rand(-h_safe(), 0);
      petals.push(p);
    }
  }
  function h_safe() { return window.innerHeight * 0.6; }

  /* ==========================================================================
     2. DATOS DE LAS FLORES
     ========================================================================== */
  const FLOWERS = [
    {
      key: 'margarita',
      message: 'Gracias por nuestras partidas.',
      stemHeight: 118,
      centerDelay: 1.3,
    },
    {
      key: 'lavanda',
      message: 'Gracias por recomendarme historias que terminaron gustándome.',
      stemHeight: 128,
    },
    {
      key: 'tulipan',
      message: 'Gracias por hacerme sonreír incluso sin darte cuenta.',
      stemHeight: 104,
      centerDelay: 1.2,
    },
    {
      key: 'rosa',
      message: 'Gracias por dejarme formar parte de tu vida.',
      stemHeight: 100,
      centerDelay: 1.6,
    },
    {
      key: 'girasol',
      message: 'Y gracias... simplemente por ser vos.',
      stemHeight: 150,
      centerDelay: 1.3,
    },
  ];

  /* -------------------- constructor de flores -------------------- */
  function makeRing(container, count, angleStart, angleSpan, delayBase, extraClass) {
    for (let i = 0; i < count; i++) {
      const wrap = document.createElement('div');
      wrap.className = 'petal-wrap' + (extraClass ? ' ' + extraClass : '');
      const angle = angleSpan >= 360
        ? angleStart + i * (360 / count)
        : angleStart + (count === 1 ? 0 : i * (angleSpan / (count - 1)));
      wrap.style.setProperty('--angle', angle + 'deg');
      const petal = document.createElement('div');
      petal.className = 'petal';
      petal.style.setProperty('--delay', (delayBase + i * 0.055) + 's');
      wrap.appendChild(petal);
      container.appendChild(wrap);
    }
  }

  function createFlower(type, opts = {}) {
    const data = FLOWERS.find((f) => f.key === type) || {};
    const flower = document.createElement('div');
    flower.className = `flower flower--${type}`;
    flower.style.setProperty('--stem-h', (opts.stemHeight || data.stemHeight || 110) + 'px');

    const stem = document.createElement('div');
    stem.className = 'flower__stem';
    const leafL = document.createElement('div');
    leafL.className = 'flower__leaf flower__leaf--left';
    const leafR = document.createElement('div');
    leafR.className = 'flower__leaf flower__leaf--right';
    stem.appendChild(leafL);
    stem.appendChild(leafR);
    flower.appendChild(stem);

    if (type === 'lavanda') {
      const spike = document.createElement('div');
      spike.className = 'lavender-spike';
      const budCount = 9;
      for (let i = 0; i < budCount; i++) {
        const bud = document.createElement('div');
        bud.className = 'lavender-bud';
        const t = i / (budCount - 1);
        bud.style.bottom = (t * 56) + 'px';
        bud.style.marginLeft = (Math.sin(i * 2.1) * 5) + 'px';
        bud.style.setProperty('--delay', (0.85 + i * 0.06) + 's');
        spike.appendChild(bud);
      }
      flower.appendChild(spike);
    } else if (type === 'tulipan') {
      const bloom = document.createElement('div');
      bloom.className = 'flower__bloom flower__bloom--tulipan';

      const base = document.createElement('div');
      base.className = 'tulip-base';
      base.style.setProperty('--delay', '1.05s');
      bloom.appendChild(base);

      ['left', 'right', 'center'].forEach((pos, i) => {
        const posWrap = document.createElement('div');
        posWrap.className = 'tulip-petal-pos tulip-petal-pos--' + pos;
        const petal = document.createElement('div');
        petal.className = 'tulip-petal tulip-petal--' + pos;
        petal.style.setProperty('--delay', (0.7 + i * 0.12) + 's');
        posWrap.appendChild(petal);
        bloom.appendChild(posWrap);
      });

      flower.appendChild(bloom);
    } else {
      const bloom = document.createElement('div');
      bloom.className = 'flower__bloom';

      if (type === 'margarita') {
        makeRing(bloom, 12, 0, 360, 0.9);
      } else if (type === 'rosa') {
        makeRing(bloom, 8, 0, 360, 0.9);
        makeRing(bloom, 6, 25, 360, 1.35, 'petal-wrap--inner');
      } else if (type === 'girasol') {
        makeRing(bloom, 16, 0, 360, 0.85);
      }

      const center = document.createElement('div');
      center.className = 'flower__center';
      center.style.setProperty('--center-delay', (data.centerDelay || 1.2) + 's');
      bloom.appendChild(center);
      flower.appendChild(bloom);
    }

    if (opts.static) {
      flower.classList.add('is-static');
    }

    return flower;
  }

  /* aproximación del tiempo (ms) que tarda cada flor en terminar de florecer */
  function bloomDuration(type) {
    const durations = { margarita: 2500, lavanda: 2300, tulipan: 2350, rosa: 2750, girasol: 2500 };
    return durations[type] || 2400;
  }

  /* ==========================================================================
     3. TRANSICIONES DE ESCENA
     ========================================================================== */
  const sceneIntro = document.getElementById('scene-intro');
  const sceneGarden = document.getElementById('scene-garden');
  const sceneFinal = document.getElementById('scene-final');

  function switchScene(from, to) {
    return new Promise((resolve) => {
      from.classList.add('is-leaving');
      setTimeout(() => {
        from.hidden = true;
        from.classList.remove('is-leaving');
        to.hidden = false;
        to.classList.add('is-entering');
        setTimeout(() => to.classList.remove('is-entering'), 1700);
        resolve();
      }, 900);
    });
  }

  /* ==========================================================================
     4. ESCENA INICIO → primer clic
     ========================================================================== */
  const btnStart = document.getElementById('btn-start');
  btnStart.addEventListener('click', async () => {
    btnStart.disabled = true;
    await switchScene(sceneIntro, sceneGarden);
    setPetalRate(3200);
  }, { once: true });

  /* ==========================================================================
     5. ESCENA JARDÍN → plantar semillas
     ========================================================================== */
  const gardenBed = document.getElementById('garden-bed');
  const btnPlant = document.getElementById('btn-plant');
  const flowerMessage = document.getElementById('flower-message');

  let flowerIndex = 0;
  let busy = false;

  btnPlant.addEventListener('click', async () => {
    if (busy || flowerIndex >= FLOWERS.length) return;
    busy = true;
    await plantNextFlower();
    busy = false;
  });

  async function plantNextFlower() {
    const data = FLOWERS[flowerIndex];

    // ocultar el botón y desvanecer el mensaje anterior mientras crece la nueva flor
    btnPlant.classList.add('is-hidden');
    btnPlant.disabled = true;
    flowerMessage.classList.remove('is-visible');

    // crear la parcela de tierra
    const plot = document.createElement('div');
    plot.className = 'plot';
    const mound = document.createElement('div');
    mound.className = 'plot__mound';
    plot.appendChild(mound);
    gardenBed.appendChild(plot);

    await wait(150);

    // 1. la semilla cae
    const seed = document.createElement('div');
    seed.className = 'seed';
    plot.appendChild(seed);
    await wait(750);

    // 2. la tierra se mueve
    mound.classList.add('is-wiggling');
    seed.remove();
    await wait(550);
    mound.classList.remove('is-wiggling');

    // 3. sale un pequeño brote
    const sprout = document.createElement('div');
    sprout.className = 'sprout';
    plot.appendChild(sprout);
    await wait(950);
    sprout.remove();

    // 4. florece lentamente
    const flower = createFlower(data.key);
    plot.appendChild(flower);
    await wait(bloomDuration(data.key));

    // 5. aparece la frase debajo
    flowerMessage.textContent = data.message;
    flowerMessage.classList.add('is-visible');

    flowerIndex++;

    if (flowerIndex < FLOWERS.length) {
      await wait(1400);
      btnPlant.querySelector('span').textContent = 'Plantar la siguiente semilla';
      btnPlant.disabled = false;
      btnPlant.classList.remove('is-hidden');
    } else {
      // era la quinta flor: dejamos el mensaje un momento y pasamos al final
      await wait(2600);
      goToFinalScene();
    }
  }

  /* ==========================================================================
     6. ESCENA FINAL → el ramo, el mensaje y Mía
     ========================================================================== */
  const bouquetArea = document.getElementById('bouquet-area');
  const finalMessage = document.getElementById('final-message');
  const signature = document.querySelector('.signature');

  // orden de aparición: rosa, margarita, lavanda, tulipán y, al final, el girasol
  const BOUQUET_LAYOUT = [
    { type: 'rosa', leftSpread: 148, leftGather: 58, bottom: 24, rotIn: 54, rotSpread: 26, rotGather: 14, scale: 0.8, z: 1, delay: 0 },
    { type: 'margarita', leftSpread: -150, leftGather: -62, bottom: 26, rotIn: -58, rotSpread: -28, rotGather: -15, scale: 0.8, z: 2, delay: 0.17 },
    { type: 'lavanda', leftSpread: 64, leftGather: 18, bottom: 36, rotIn: 32, rotSpread: 12, rotGather: 5, scale: 0.88, z: 3, delay: 0.34 },
    { type: 'tulipan', leftSpread: -115, leftGather: -26, bottom: 38, rotIn: -42, rotSpread: -20, rotGather: -9, scale: 0.86, z: 4, delay: 0.51 },
    { type: 'girasol', leftSpread: 0, leftGather: 0, bottom: 44, rotIn: 0, rotSpread: 0, rotGather: 0, scale: 1, z: 5, delay: 0.68 },
  ];

  // pequeños elementos de relleno: no deben llamar la atención, solo dar volumen
  const FILLER_ITEMS = [
    { type: 'leaf', left: -92, bottom: 46, rot: -20 },
    { type: 'leaf', left: 84, bottom: 50, rot: 18 },
    { type: 'leaf', left: -8, bottom: 72, rot: 4 },
    { type: 'eucalipto', left: -62, bottom: 58, rot: -12 },
    { type: 'eucalipto', left: 56, bottom: 64, rot: 14 },
    { type: 'eucalipto', left: -124, bottom: 34, rot: -26 },
    { type: 'paniculata', left: -42, bottom: 76, rot: 0 },
    { type: 'paniculata', left: 40, bottom: 78, rot: 0 },
    { type: 'paniculata', left: 2, bottom: 88, rot: 0 },
  ];

  async function goToFinalScene() {
    // ráfaga de pétalos apenas empieza la transición
    burstPetals(26);
    setPetalRate(650);

    await switchScene(sceneGarden, sceneFinal);

    await buildBouquet();

    finalMessage.classList.add('is-visible');

    await wait(2200);
    signature.classList.add('is-visible');

    await wait(1600);
    setPetalRate(1400); // el jardín se calma un poco, pero nunca del todo
    startCatSequence();
  }

  async function buildBouquet() {
    // 0. relleno verde, oculto por ahora — aparecerá cuando el ramo se junte
    const filler = document.createElement('div');
    filler.className = 'bouquet-filler-group';
    FILLER_ITEMS.forEach((f) => {
      const item = document.createElement('div');
      item.className = `bouquet-filler bouquet-filler--${f.type}`;
      item.style.left = `calc(50% + ${f.left}px)`;
      item.style.bottom = `${f.bottom}px`;
      item.style.transform = `rotate(${f.rot}deg)`;
      if (f.type === 'paniculata') {
        for (let i = 0; i < 3; i++) {
          const dot = document.createElement('span');
          dot.className = 'paniculata-dot';
          dot.style.setProperty('--i', i);
          item.appendChild(dot);
        }
      }
      filler.appendChild(item);
    });
    bouquetArea.appendChild(filler);

    // envoltorio de papel kraft, oculto hasta que el ramo se arme
    const wrap = document.createElement('div');
    wrap.className = 'bouquet-wrap';
    wrap.innerHTML = `
      <div class="wrap-flap wrap-flap--left"></div>
      <div class="wrap-flap wrap-flap--right"></div>
      <div class="wrap-pocket"></div>
      <div class="wrap-cord"></div>
      <div class="wrap-bow">
        <div class="bow-loop bow-loop--left"></div>
        <div class="bow-loop bow-loop--right"></div>
        <div class="bow-knot"></div>
      </div>`;
    bouquetArea.appendChild(wrap);

    const shine = document.createElement('div');
    shine.className = 'bouquet-shine';
    bouquetArea.appendChild(shine);

    // 1. las flores aparecen una por una
    const holders = BOUQUET_LAYOUT.map((cfg) => {
      const holder = document.createElement('div');
      holder.className = 'bouquet-flower';
      holder.style.left = `calc(50% + ${cfg.leftSpread}px)`;
      holder.style.bottom = `${cfg.bottom}px`;
      holder.style.zIndex = String(cfg.z);
      holder.style.animationDelay = `${cfg.delay}s`;
      holder.style.setProperty('--rot-in', `${cfg.rotIn}deg`);
      holder.style.setProperty('--rot', `${cfg.rotSpread}deg`);
      holder.style.setProperty('--scale', cfg.scale);

      const flower = createFlower(cfg.type, { static: true });
      holder.appendChild(flower);
      bouquetArea.appendChild(holder);
      return { el: holder, cfg };
    });

    const last = BOUQUET_LAYOUT[BOUQUET_LAYOUT.length - 1];
    await wait(last.delay * 1000 + 1150 + 150);

    // 2. cuando aparece la última flor, todas se acercan al centro y forman el ramo
    filler.classList.add('is-visible');
    holders.forEach(({ el, cfg }) => {
      el.style.animation = 'none';
      el.style.transform = `translateY(0) scale(${cfg.scale}) rotate(${cfg.rotSpread}deg)`;
      el.style.opacity = '1';
    });
    void bouquetArea.offsetHeight; // fuerza el reflow antes de animar hacia el centro
    requestAnimationFrame(() => {
      holders.forEach(({ el, cfg }) => {
        el.style.left = `calc(50% + ${cfg.leftGather}px)`;
        el.style.transform = `translateY(0) scale(${cfg.scale}) rotate(${cfg.rotGather}deg)`;
      });
    });
    await wait(1900);

    // 3. el papel kraft envuelve el ramo
    wrap.classList.add('is-visible');
    await wait(1300);

    // 4. aparece el lazo
    wrap.classList.add('show-cord');
    await wait(1100);

    // 5. un brillo muy sutil recorre el ramo
    shine.classList.add('is-sweeping');
    await wait(1500);
  }

  /* -------------------- Mía -------------------- */
  const catStage = document.getElementById('cat-stage');
  const catSvg = document.getElementById('cat-svg');
  const catBubble = document.getElementById('cat-bubble');

  async function startCatSequence() {
    catStage.style.setProperty('--cat-x', '68vw');
    catSvg.classList.add('is-walking');

    await wait(300);
    catStage.style.setProperty('--cat-x', '-14vw');

    await wait(4600);
    catSvg.classList.remove('is-walking');
    catSvg.classList.add('is-sitting');

    await wait(700);
    catBubble.classList.add('is-visible');

    await wait(2200);
    catBubble.classList.remove('is-visible');
  }

const frasesMia = [
    "Miau :3",
    "Prrr... ♡",
    "Más mimos, por favor!",
    "Espero que te hayan gustado las flores.",
    "Gracias por visitar este pequeño bosque.",
    "Ju, hoy también te ves linda :3",

    "San Mía aprueba este regalo.",
    "San Mía te bendice.",
    "Algunos milagros ya están en camino...",
    "Siempre escucho las plegarias sinceras.",
    "Los milagros toman su tiempo... pero llegan.",
    "Todo florece cuando llega el momento.",
    "Hecho por alguien que te quiere muchísimo. :3",

    "No seas tan injusta contigo, Ju. Eres muy bonita.",
    "Aqui siempre te recibiremos con cariño. :3",
    "Quien hizo esto sonríe cuando piensa en ti. :3"
];

let bolsaFrases = [];
let indiceFrase = 0;

function mezclarFrases(array) {
    const copia = [...array];

    for (let i = copia.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [copia[i], copia[j]] = [copia[j], copia[i]];
    }

    return copia;
}

function obtenerFraseAleatoria() {

    if (indiceFrase >= bolsaFrases.length) {
        bolsaFrases = mezclarFrases(frasesMia);
        indiceFrase = 0;
    }

    return bolsaFrases[indiceFrase++];
}

let bubbleTimer;

catSvg.addEventListener("click", () => {

    const frase = obtenerFraseAleatoria();
    clearTimeout(bubbleTimer);

    if (catBubble.classList.contains("is-visible")) {

        // 1. Oculta la burbuja
        catBubble.classList.remove("is-visible");

        // 2. Espera a que desaparezca
        setTimeout(() => {

            // 3. Recién aquí cambia el texto
            catBubble.querySelector("span").textContent = frase;

            // 4. La vuelve a mostrar
            catBubble.classList.add("is-visible");

            bubbleTimer = setTimeout(() => {
                catBubble.classList.remove("is-visible");
            }, 4000);

        }, 250); // Debe ser el mismo tiempo que dura el transition del CSS

    } else {

        catBubble.querySelector("span").textContent = frase;
        catBubble.classList.add("is-visible");

        bubbleTimer = setTimeout(() => {
            catBubble.classList.remove("is-visible");
        }, 2500);

    }

});

})();
