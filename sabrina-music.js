/* Música de Fundo Luxury Lounge — Sincronizada com o Vídeo e a Barra de Rolagem */
(function () {
  'use strict';

  var style = document.createElement('style');
  style.textContent =
    '.sab-mbtn{position:fixed;left:14px;bottom:14px;z-index:60;display:inline-flex;align-items:center;gap:6px;' +
    'padding:6px 12px 6px 10px;border-radius:999px;cursor:pointer;' +
    'background:rgba(44,34,30,.36);color:rgba(250,247,242,.90);' +
    'border:1px solid rgba(212,175,55,.34);box-shadow:0 4px 14px rgba(44,34,30,.14);' +
    'backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);' +
    'font-family:"Jost",sans-serif;font-size:.58rem;font-weight:500;letter-spacing:.16em;text-transform:uppercase;' +
    'opacity:.66;transition:opacity .28s,background .28s,border-color .28s,transform .16s ease}' +
    '.sab-mbtn:hover,.sab-mbtn:focus-visible{opacity:1;background:rgba(44,34,30,.72);border-color:rgba(212,175,55,.65)}' +
    '.sab-mbtn svg{width:13px;height:13px;flex:none;color:#eec27f}' +
    '.sab-mbtn .eq{display:none;align-items:flex-end;gap:1.5px;height:10px}' +
    '.sab-mbtn .eq i{width:2px;background:#eec27f;border-radius:2px;animation:sabBeatEq .72s ease-in-out infinite}' +
    '.sab-mbtn .eq i:nth-child(1){height:55%}' +
    '.sab-mbtn .eq i:nth-child(2){height:100%;animation-delay:.18s}' +
    '.sab-mbtn .eq i:nth-child(3){height:45%;animation-delay:.36s}' +
    '.sab-mbtn .eq i:nth-child(4){height:78%;animation-delay:.54s}' +
    '@keyframes sabBeatEq{0%,100%{transform:scaleY(.35)}50%{transform:scaleY(1)}}' +
    '.sab-mbtn.playing .eq{display:inline-flex}' +
    '.sab-mbtn.playing .note-ic{display:none}' +
    '@media(max-width:560px){.sab-mbtn{left:10px;bottom:10px;padding:5px 10px 5px 9px;font-size:.54rem}}';
  document.head.appendChild(style);

  var btn = document.createElement('button');
  btn.type = 'button';
  btn.id = 'sabrinaMusicBtn';
  btn.className = 'sab-mbtn';
  btn.setAttribute('aria-label', 'Ligar música de fundo');
  btn.setAttribute('aria-pressed', 'false');
  btn.innerHTML =
    '<svg class="note-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>' +
    '<span class="eq" aria-hidden="true"><i></i><i></i><i></i><i></i></span>' +
    '<span id="sabMLabel">Som</span>';
  document.body.appendChild(btn);

  var label = document.getElementById('sabMLabel');
  var heroVideo = document.getElementById('heroVideo');

  var VIDEO_LEN = 17.4167;
  var VIDEO_SCENES = [0, 1.625, 4.458, 7.0, 9.125, 10.417];
  var CHORDS = [
    { bass: 73.42, notes: [146.83, 220.0, 261.63, 329.63, 349.23] }, // Dm9
    { bass: 58.27, notes: [116.54, 174.61, 220.0, 293.66, 349.23] }, // Bbmaj7
    { bass: 98.0,  notes: [146.83, 174.61, 220.0, 293.66, 392.0] },  // Gm9
    { bass: 55.0,  notes: [110.0, 164.81, 196.0, 261.63, 329.63] }   // A7alt
  ];

  var ctx = null;
  var master = null;
  var lpFilter = null;
  var noiseBuf = null;
  var playing = false;
  var userStopped = false;
  var beatTimer = null;
  var step = 0;
  var lastSceneIdx = -1;
  var scrollProgress = 0;

  function ensureAudio() {
    if (ctx) return true;
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.0001;

    lpFilter = ctx.createBiquadFilter();
    lpFilter.type = 'lowpass';
    lpFilter.frequency.value = 650;
    lpFilter.Q.value = 0.8;
    lpFilter.connect(master);
    master.connect(ctx.destination);

    // Soft brushed shaker buffer
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 0.08, ctx.sampleRate);
    var ch = noiseBuf.getChannelData(0);
    for (var i = 0; i < ch.length; i++) {
      ch[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.018));
    }
    return true;
  }

  function triggerKick(strength) {
    if (!ctx || !playing) return;
    var now = ctx.currentTime;
    var osc = ctx.createOscillator();
    var g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(105, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.14);
    g.gain.setValueAtTime(0.32 * strength, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);
    osc.connect(g);
    g.connect(lpFilter);
    osc.start(now);
    osc.stop(now + 0.25);

    btn.style.transform = 'scale(1.045)';
    setTimeout(function () { btn.style.transform = ''; }, 130);
  }

  function triggerShaker(vol) {
    if (!ctx || !playing || !noiseBuf) return;
    var now = ctx.currentTime;
    var src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    var hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 4200;
    var g = ctx.createGain();
    g.gain.value = vol;
    src.connect(hp);
    hp.connect(g);
    g.connect(master);
    src.start(now);
  }

  function triggerChord(idx) {
    if (!ctx || !playing) return;
    var c = CHORDS[idx % CHORDS.length];
    var now = ctx.currentTime;

    var sub = ctx.createOscillator();
    var subG = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(c.bass, now);
    subG.gain.setValueAtTime(0.0001, now);
    subG.gain.exponentialRampToValueAtTime(0.18, now + 0.35);
    subG.gain.exponentialRampToValueAtTime(0.0001, now + 3.2);
    sub.connect(subG);
    subG.connect(lpFilter);
    sub.start(now);
    sub.stop(now + 3.3);

    c.notes.forEach(function (freq, i) {
      var osc = ctx.createOscillator();
      var g = ctx.createGain();
      var t = now + i * 0.055;
      osc.type = i % 2 === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.052, t + 0.28);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 3.1);
      osc.connect(g);
      g.connect(lpFilter);
      osc.start(t);
      osc.stop(t + 3.2);
    });
  }

  function getVideoSceneIndex() {
    if (!heroVideo || heroVideo.readyState < 1 || !isFinite(heroVideo.currentTime)) return -1;
    var t = heroVideo.currentTime % VIDEO_LEN;
    for (var i = VIDEO_SCENES.length - 1; i >= 0; i--) {
      if (t >= VIDEO_SCENES[i]) return i;
    }
    return 0;
  }

  function tickBeat() {
    if (!playing) return;
    // Check if video switched scene -> sync chord & strong beat
    var vIdx = getVideoSceneIndex();
    if (vIdx !== -1 && vIdx !== lastSceneIdx && scrollProgress < 0.25) {
      lastSceneIdx = vIdx;
      triggerKick(1.0);
      triggerChord(vIdx);
    } else {
      if (step % 4 === 0) triggerKick(0.85);
      if (step % 8 === 0) triggerChord(Math.floor(step / 8));
    }
    if (step % 2 === 1) triggerShaker(0.032 + scrollProgress * 0.018);
    step++;
  }

  // Sync filter warmth & subtle shimmer to scroll bar
  var lastScrollBeat = 0;
  window.addEventListener('scroll', function () {
    var doc = document.documentElement;
    var max = doc.scrollHeight - doc.clientHeight;
    scrollProgress = max > 0 ? Math.max(0, Math.min(1, window.scrollY / max)) : 0;

    if (lpFilter && ctx) {
      // Smoothly opens filter in the middle vitrine & softens near footer
      var freq = 580 + Math.sin(scrollProgress * Math.PI) * 560;
      lpFilter.frequency.setTargetAtTime(freq, ctx.currentTime, 0.12);
    }

    // Subtle rhythmic pulse synced to scroll milestones
    if (playing && ctx) {
      var nowMs = performance.now();
      if (nowMs - lastScrollBeat > 420) {
        lastScrollBeat = nowMs;
        triggerShaker(0.028);
      }
    }
  }, { passive: true });

  function startMusic() {
    if (!ensureAudio()) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(function () {});
    }
    if (playing) return;
    playing = true;
    btn.classList.add('playing');
    btn.setAttribute('aria-pressed', 'true');
    btn.setAttribute('aria-label', 'Desligar música de fundo');
    if (label) label.textContent = 'Música';

    var now = ctx.currentTime;
    master.gain.cancelScheduledValues(now);
    master.gain.setValueAtTime(0.0001, now);
    master.gain.exponentialRampToValueAtTime(0.18, now + 1.1);

    step = 0;
    tickBeat();
    clearInterval(beatTimer);
    beatTimer = setInterval(tickBeat, 416); // ~72 BPM eighth-notes
  }

  function stopMusic() {
    playing = false;
    clearInterval(beatTimer);
    btn.classList.remove('playing');
    btn.setAttribute('aria-pressed', 'false');
    btn.setAttribute('aria-label', 'Ligar música de fundo');
    if (label) label.textContent = 'Som';
    if (ctx && master) {
      var now = ctx.currentTime;
      master.gain.cancelScheduledValues(now);
      master.gain.setValueAtTime(Math.max(0.0001, master.gain.value), now);
      master.gain.exponentialRampToValueAtTime(0.0001, now + 0.4);
    }
  }

  btn.addEventListener('click', function (e) {
    e.stopPropagation();
    if (playing) {
      userStopped = true;
      stopMusic();
    } else {
      userStopped = false;
      startMusic();
    }
  });

  function autoStart() {
    if (userStopped || playing) return;
    startMusic();
  }
  ['pointerdown', 'touchstart', 'keydown', 'scroll'].forEach(function (ev) {
    window.addEventListener(ev, autoStart, { once: true, passive: true });
  });
})();
