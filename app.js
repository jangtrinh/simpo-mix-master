(() => {
  const audioOld = document.getElementById("audioOld");
  const audioNew = document.getElementById("audioNew");
  const deckOld = document.getElementById("deckOld");
  const deckNew = document.getElementById("deckNew");
  const stateOld = document.getElementById("stateOld");
  const stateNew = document.getElementById("stateNew");
  const btnPlay = document.getElementById("btnPlay");
  const iconPlay = document.getElementById("iconPlay");
  const iconPause = document.getElementById("iconPause");
  const playLabel = document.getElementById("playLabel");
  const btnSwitchOld = document.getElementById("btnSwitchOld");
  const btnSwitchNew = document.getElementById("btnSwitchNew");
  const btnMatch = document.getElementById("btnMatch");
  const btnMono = document.getElementById("btnMono");
  const volSlider = document.getElementById("volSlider");
  const curTimeEl = document.getElementById("curTime");
  const totTimeEl = document.getElementById("totTime");
  const sectionsBar = document.getElementById("sectionsBar");
  const loudnessNote = document.getElementById("loudnessNote");
  const topActivePill = document.getElementById("topActivePill");
  const topActiveText = document.getElementById("topActiveText");
  const canvasOld = document.getElementById("canvasOld");
  const canvasNew = document.getElementById("canvasNew");
  const waveWrapOld = document.getElementById("waveWrapOld");
  const waveWrapNew = document.getElementById("waveWrapNew");

  let peaksData = null;
  let duration = 193.973;
  let trimOldDb = -1.628;
  let activeDeck = "new"; // "old" | "new"
  let equalLoudness = true;
  let monoMode = false;
  let isPlaying = false;
  let rafId = null;

  // Web Audio graph for click-free 25ms A/B crossfade, exact equal-loudness gain, and real Mono Check
  let audioCtx = null;
  let gainOld = null;
  let gainNew = null;
  let masterGain = null;
  let monoSplitter = null;
  let monoSumGain = null;
  let monoMerger = null;
  let mixBus = null;
  let webAudioReady = false;

  function dbToLin(db) {
    return Math.pow(10, db / 20);
  }

  function ensureWebAudio() {
    if (webAudioReady) {
      if (audioCtx && audioCtx.state === "suspended") audioCtx.resume().catch(() => {});
      return;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      audioCtx = new AC();
      const srcOld = audioCtx.createMediaElementSource(audioOld);
      const srcNew = audioCtx.createMediaElementSource(audioNew);
      gainOld = audioCtx.createGain();
      gainNew = audioCtx.createGain();
      mixBus = audioCtx.createGain();
      masterGain = audioCtx.createGain();

      // Stereo <-> Mono bus
      monoSplitter = audioCtx.createChannelSplitter(2);
      monoSumGain = audioCtx.createGain();
      monoSumGain.gain.value = 0.5;
      monoMerger = audioCtx.createChannelMerger(2);

      srcOld.connect(gainOld);
      srcNew.connect(gainNew);
      gainOld.connect(mixBus);
      gainNew.connect(mixBus);
      masterGain.connect(audioCtx.destination);

      audioOld.volume = 1;
      audioNew.volume = 1;
      audioOld.muted = false;
      audioNew.muted = false;
      webAudioReady = true;
      applyRouting();
      applyGains(true);
    } catch (_err) {
      webAudioReady = false;
    }
  }

  function applyRouting() {
    if (!webAudioReady) return;
    try {
      mixBus.disconnect();
      monoSplitter.disconnect();
      monoSumGain.disconnect();
      monoMerger.disconnect();
    } catch (_e) {}
    if (monoMode) {
      mixBus.connect(monoSplitter);
      monoSplitter.connect(monoSumGain, 0);
      monoSplitter.connect(monoSumGain, 1);
      monoSumGain.connect(monoMerger, 0, 0);
      monoSumGain.connect(monoMerger, 0, 1);
      monoMerger.connect(masterGain);
    } else {
      mixBus.connect(masterGain);
    }
  }

  function applyGains(instant = false) {
    const oldTarget = activeDeck === "old" ? (equalLoudness ? dbToLin(trimOldDb) : 1.0) : 0.0;
    const newTarget = activeDeck === "new" ? 1.0 : 0.0;
    const vol = parseFloat(volSlider.value || "0.9");
    if (webAudioReady && audioCtx) {
      const now = audioCtx.currentTime;
      if (instant) {
        gainOld.gain.setValueAtTime(oldTarget, now);
        gainNew.gain.setValueAtTime(newTarget, now);
        masterGain.gain.setValueAtTime(vol, now);
      } else {
        gainOld.gain.setTargetAtTime(oldTarget, now, 0.012);
        gainNew.gain.setTargetAtTime(newTarget, now, 0.012);
        masterGain.gain.setTargetAtTime(vol, now, 0.012);
      }
    } else {
      audioOld.volume = oldTarget * vol;
      audioNew.volume = newTarget * vol;
    }
  }

  function setActiveDeck(deck) {
    activeDeck = deck === "old" ? "old" : "new";
    deckOld.classList.toggle("is-active", activeDeck === "old");
    deckNew.classList.toggle("is-active", activeDeck === "new");
    deckOld.setAttribute("aria-pressed", String(activeDeck === "old"));
    deckNew.setAttribute("aria-pressed", String(activeDeck === "new"));
    btnSwitchOld.classList.toggle("is-active", activeDeck === "old");
    btnSwitchNew.classList.toggle("is-active", activeDeck === "new");
    btnSwitchOld.setAttribute("aria-pressed", String(activeDeck === "old"));
    btnSwitchNew.setAttribute("aria-pressed", String(activeDeck === "new"));
    stateOld.textContent = activeDeck === "old" ? "Đang nghe" : "Dự bị";
    stateNew.textContent = activeDeck === "new" ? "Đang nghe" : "Dự bị";
    stateOld.classList.toggle("is-on", activeDeck === "old");
    stateNew.classList.toggle("is-on", activeDeck === "new");
    topActivePill.dataset.deck = activeDeck;
    topActiveText.textContent = activeDeck === "old" ? "Bản cũ (A)" : "Bản mới (B)";
    applyGains(false);
    drawWaveforms();
  }

  function fmtTime(sec) {
    const s = Math.max(0, sec || 0);
    const m = Math.floor(s / 60);
    const rem = s - m * 60;
    return `${String(m).padStart(2, "0")}:${rem.toFixed(1).padStart(4, "0")}`;
  }

  function fmtShort(sec) {
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${m}:${String(s).padStart(2, "0")}`;
  }

  function getCurrentTime() {
    return (activeDeck === "old" ? audioOld : audioNew).currentTime || 0;
  }

  function syncSeek(targetSec) {
    const t = Math.max(0, Math.min(duration - 0.05, targetSec));
    audioOld.currentTime = t;
    audioNew.currentTime = t;
    curTimeEl.textContent = fmtTime(t);
    highlightActiveSection(t);
    drawWaveforms();
  }

  async function togglePlay() {
    ensureWebAudio();
    if (!isPlaying) {
      const t = getCurrentTime();
      audioOld.currentTime = t;
      audioNew.currentTime = t;
      try {
        await Promise.all([audioOld.play(), audioNew.play()]);
        isPlaying = true;
      } catch (_e) {
        isPlaying = !audioNew.paused || !audioOld.paused;
      }
    } else {
      audioOld.pause();
      audioNew.pause();
      isPlaying = false;
    }
    updatePlayUI();
  }

  function updatePlayUI() {
    iconPlay.hidden = isPlaying;
    iconPause.hidden = !isPlaying;
    playLabel.textContent = isPlaying ? "Tạm dừng" : "Phát";
  }

  function drawSingleWave(canvas, arr, progress, isAct, colorActive, colorPlayed, colorRest) {
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(100, Math.round(rect.width * dpr));
    const h = Math.max(40, Math.round(rect.height * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, w, h);

    // Subtle section dividers
    if (peaksData && peaksData.sections) {
      ctx.strokeStyle = "rgba(120, 113, 108, 0.22)";
      ctx.lineWidth = dpr;
      peaksData.sections.slice(1, -1).forEach((s) => {
        const sx = (s.start / duration) * w;
        ctx.beginPath();
        ctx.moveTo(sx, 0);
        ctx.lineTo(sx, h);
        ctx.stroke();
      });
    }

    const mid = h / 2;
    const bars = arr ? arr.length : 120;
    const step = w / bars;
    const bw = Math.max(1, step * 0.62);

    for (let i = 0; i < bars; i++) {
      const val = arr ? arr[i] : 0.25;
      const bh = Math.max(2 * dpr, val * (h * 0.84));
      const x = i * step;
      const frac = i / bars;
      ctx.fillStyle = frac <= progress ? (isAct ? colorActive : colorPlayed) : colorRest;
      ctx.fillRect(x, mid - bh / 2, bw, bh);
    }

    // Playhead
    const px = Math.max(0, Math.min(w - 2 * dpr, progress * w));
    ctx.fillStyle = isAct ? colorActive : "#57534e";
    ctx.fillRect(px, 0, 2 * dpr, h);
  }

  function drawWaveforms() {
    const t = getCurrentTime();
    const prog = duration > 0 ? Math.min(1, Math.max(0, t / duration)) : 0;
    drawSingleWave(
      canvasOld,
      peaksData ? peaksData.old : null,
      prog,
      activeDeck === "old",
      "#9a3412",
      "rgba(154, 52, 18, 0.42)",
      "rgba(161, 161, 170, 0.45)"
    );
    drawSingleWave(
      canvasNew,
      peaksData ? peaksData.new : null,
      prog,
      activeDeck === "new",
      "#047857",
      "rgba(4, 120, 87, 0.42)",
      "rgba(161, 161, 170, 0.45)"
    );
  }

  function highlightActiveSection(t) {
    const pills = sectionsBar.querySelectorAll(".sec-pill");
    pills.forEach((p) => {
      const s0 = parseFloat(p.dataset.start);
      const s1 = parseFloat(p.dataset.end);
      p.classList.toggle("is-active", t >= s0 && t < s1);
    });
  }

  function buildSectionsUI() {
    if (!peaksData || !peaksData.sections) return;
    sectionsBar.innerHTML = "";
    peaksData.sections.forEach((s) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "sec-pill";
      btn.dataset.start = s.start;
      btn.dataset.end = s.end;
      btn.innerHTML = `<span>${s.label} · ${s.role}</span><span class="sec-t">${fmtShort(s.start)}</span>`;
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        syncSeek(s.start);
      });
      sectionsBar.appendChild(btn);
    });
    highlightActiveSection(getCurrentTime());
  }

  // Keep locked sync + smooth 60fps playhead
  let lastDriftCheck = 0;
  function tick(ts) {
    if (isPlaying) {
      const lead = activeDeck === "old" ? audioOld : audioNew;
      const lag = activeDeck === "old" ? audioNew : audioOld;
      if (ts - lastDriftCheck > 350) {
        if (Math.abs(lead.currentTime - lag.currentTime) > 0.045) {
          lag.currentTime = lead.currentTime;
        }
        lastDriftCheck = ts;
      }
      const t = lead.currentTime || 0;
      curTimeEl.textContent = fmtTime(t);
      highlightActiveSection(t);
      drawWaveforms();
    }
    rafId = requestAnimationFrame(tick);
  }

  // Attach waveform scrubbing
  function attachScrub(wrap) {
    let dragging = false;
    function seekFromEvent(e) {
      const rect = wrap.getBoundingClientRect();
      const clientX = e.touches ? e.touches[0].clientX : e.clientX;
      const frac = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
      syncSeek(frac * duration);
    }
    wrap.addEventListener("mousedown", (e) => {
      e.stopPropagation();
      dragging = true;
      seekFromEvent(e);
    });
    window.addEventListener("mousemove", (e) => {
      if (dragging) seekFromEvent(e);
    });
    window.addEventListener("mouseup", () => { dragging = false; });
    wrap.addEventListener("touchstart", (e) => {
      e.stopPropagation();
      seekFromEvent(e);
    }, { passive: true });
  }

  // Wire controls
  btnPlay.addEventListener("click", togglePlay);
  btnSwitchOld.addEventListener("click", () => { ensureWebAudio(); setActiveDeck("old"); });
  btnSwitchNew.addEventListener("click", () => { ensureWebAudio(); setActiveDeck("new"); });
  deckOld.addEventListener("click", () => { ensureWebAudio(); setActiveDeck("old"); });
  deckNew.addEventListener("click", () => { ensureWebAudio(); setActiveDeck("new"); });
  deckOld.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); ensureWebAudio(); setActiveDeck("old"); } });
  deckNew.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); ensureWebAudio(); setActiveDeck("new"); } });

  btnMatch.addEventListener("click", () => {
    equalLoudness = !equalLoudness;
    btnMatch.classList.toggle("is-on", equalLoudness);
    btnMatch.setAttribute("aria-pressed", String(equalLoudness));
    loudnessNote.textContent = equalLoudness
      ? `Đồng độ lớn: Deck A hạ ${trimOldDb.toFixed(2)} dB khớp B`
      : "Mức gốc: A (−10.19 LUFS) vs B (−11.82 LUFS)";
    applyGains(false);
  });

  btnMono.addEventListener("click", () => {
    ensureWebAudio();
    monoMode = !monoMode;
    btnMono.classList.toggle("is-on", monoMode);
    btnMono.setAttribute("aria-pressed", String(monoMode));
    applyRouting();
  });

  volSlider.addEventListener("input", () => applyGains(false));

  attachScrub(waveWrapOld);
  attachScrub(waveWrapNew);

  [audioOld, audioNew].forEach((el) => {
    el.addEventListener("ended", () => {
      audioOld.pause();
      audioNew.pause();
      isPlaying = false;
      updatePlayUI();
      syncSeek(0);
    });
  });

  window.addEventListener("keydown", (e) => {
    if (["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement.tagName)) return;
    if (e.code === "Space") { e.preventDefault(); togglePlay(); }
    else if (e.key === "a" || e.key === "A") { ensureWebAudio(); setActiveDeck("old"); }
    else if (e.key === "b" || e.key === "B") { ensureWebAudio(); setActiveDeck("new"); }
    else if (e.key === "s" || e.key === "S" || e.key === "Tab") {
      e.preventDefault();
      ensureWebAudio();
      setActiveDeck(activeDeck === "old" ? "new" : "old");
    }
    else if (e.key === "m" || e.key === "M") {
      btnMono.click();
    }
    else if (e.key === "ArrowRight") { syncSeek(getCurrentTime() + 5); }
    else if (e.key === "ArrowLeft") { syncSeek(getCurrentTime() - 5); }
  });

  window.addEventListener("resize", drawWaveforms);

  fetch("data/peaks.json")
    .then((r) => r.json())
    .then((d) => {
      peaksData = d;
      duration = d.duration_s || duration;
      trimOldDb = d.equal_loudness_trim_old_db ?? trimOldDb;
      totTimeEl.textContent = fmtTime(duration);
      loudnessNote.textContent = `Đồng độ lớn: Deck A hạ ${trimOldDb.toFixed(2)} dB khớp B`;
      buildSectionsUI();
      drawWaveforms();
    })
    .catch(() => {
      drawWaveforms();
    });

  rafId = requestAnimationFrame(tick);
})();
