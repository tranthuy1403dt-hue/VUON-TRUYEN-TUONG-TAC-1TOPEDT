(function (global) {
  'use strict';

  var StoryApp = (global.StoryApp = global.StoryApp || {});
  var SFX_KEY = 'storyapp_sfx_enabled';
  var LEGACY_SOUND_KEY = 'storyapp_sound_enabled';
  var BGM_VOL_KEY = 'storyapp_bgm_volume';

  var ctx = null;
  var sfxEnabled = true;

  // Trạng thái nhạc nền (Web Audio ambient lo-fi / music box)
  var bgmPlaying = false;
  var bgmVolume = 0.45;
  var bgmMasterGain = null;
  var bgmFilter = null;
  var bgmTimer = null;
  var bgmStep = 0;
  var changeListeners = [];

  try {
    var savedSfx = global.localStorage.getItem(SFX_KEY);
    if (savedSfx === 'false') {
      sfxEnabled = false;
    } else if (savedSfx === null) {
      var legacySaved = global.localStorage.getItem(LEGACY_SOUND_KEY);
      if (legacySaved === 'false') sfxEnabled = false;
    }

    var savedVol = parseFloat(global.localStorage.getItem(BGM_VOL_KEY));
    if (isFinite(savedVol) && savedVol >= 0.05 && savedVol <= 1) {
      bgmVolume = savedVol;
    }
  } catch (e) {
    sfxEnabled = true;
    bgmVolume = 0.45;
  }

  function notifyListeners() {
    var snapshot = {
      sfxEnabled: sfxEnabled,
      bgmPlaying: bgmPlaying,
      bgmVolume: bgmVolume
    };
    for (var i = 0; i < changeListeners.length; i += 1) {
      try {
        changeListeners[i](snapshot);
      } catch (e) {}
    }
  }

  function onChange(fn) {
    if (typeof fn === 'function' && changeListeners.indexOf(fn) === -1) {
      changeListeners.push(fn);
    }
  }

  function offChange(fn) {
    var idx = changeListeners.indexOf(fn);
    if (idx !== -1) changeListeners.splice(idx, 1);
  }

  function ensureContext(forceWake) {
    if (!forceWake && !sfxEnabled && !bgmPlaying) return null;
    if (!ctx) {
      var AudioCtx = global.AudioContext || global.webkitAudioContext;
      if (!AudioCtx) return null;
      ctx = new AudioCtx();
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(function () {});
    }
    return ctx;
  }

  /* ==================== SFX (Hiệu ứng lật trang, đúng/sai) ==================== */
  function isSfxEnabled() {
    return sfxEnabled;
  }

  function setSfxEnabled(nextVal) {
    sfxEnabled = Boolean(nextVal);
    try {
      global.localStorage.setItem(SFX_KEY, String(sfxEnabled));
    } catch (e) {}
    notifyListeners();
    return sfxEnabled;
  }

  function toggleSfx() {
    return setSfxEnabled(!sfxEnabled);
  }

  function playTone(freq, duration, type, startOffset, gainVal) {
    if (!sfxEnabled) return;
    var audio = ensureContext(false);
    if (!audio) return;
    var now = audio.currentTime + (startOffset || 0);
    var osc = audio.createOscillator();
    var gain = audio.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainVal || 0.08, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(audio.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  /**
   * Âm thanh lật trang nhẹ nhàng bằng Web Audio API (filtered noise)
   */
  function playPageFlip() {
    if (!sfxEnabled) return;
    var audio = ensureContext(false);
    if (!audio) return;
    try {
      var duration = 0.095;
      var bufferSize = Math.floor(audio.sampleRate * duration);
      var buffer = audio.createBuffer(1, bufferSize, audio.sampleRate);
      var data = buffer.getChannelData(0);
      for (var i = 0; i < bufferSize; i += 1) {
        var env = Math.sin((i / bufferSize) * Math.PI);
        data[i] = (Math.random() * 2 - 1) * env * 0.35;
      }

      var noise = audio.createBufferSource();
      noise.buffer = buffer;

      var filter = audio.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1400, audio.currentTime);
      filter.Q.setValueAtTime(1.2, audio.currentTime);

      var gain = audio.createGain();
      gain.gain.setValueAtTime(0.14, audio.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + duration);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(audio.destination);
      noise.start();
    } catch (e) {}
  }

  function playCorrect() {
    playTone(523.25, 0.14, 'triangle', 0, 0.09);
    playTone(659.25, 0.15, 'triangle', 0.08, 0.09);
    playTone(783.99, 0.24, 'triangle', 0.16, 0.1);
  }

  function playWrong() {
    playTone(260, 0.14, 'sine', 0, 0.08);
    playTone(210, 0.18, 'sine', 0.11, 0.08);
  }

  function playUnlock() {
    playTone(587.33, 0.12, 'sine', 0, 0.07);
    playTone(739.99, 0.12, 'sine', 0.07, 0.07);
    playTone(880, 0.16, 'sine', 0.14, 0.08);
    playTone(1174.66, 0.26, 'sine', 0.21, 0.07);
  }

  function playFanfare() {
    var notes = [523.25, 659.25, 783.99, 1046.5];
    for (var i = 0; i < notes.length; i += 1) {
      playTone(notes[i], i === notes.length - 1 ? 0.38 : 0.15, 'triangle', i * 0.11, 0.1);
    }
  }

  function playBubblePop() {
    if (!sfxEnabled) return;
    var audio = ensureContext(false);
    if (!audio) return;
    try {
      var now = audio.currentTime;
      var osc = audio.createOscillator();
      var gain = audio.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(380, now);
      osc.frequency.exponentialRampToValueAtTime(720, now + 0.065);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.06, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.075);
      osc.connect(gain);
      gain.connect(audio.destination);
      osc.start(now);
      osc.stop(now + 0.085);
    } catch (e) {}
  }

  /* ==================== BGM (Nhạc nền đọc truyện dịu nhẹ) ==================== */
  // Chuỗi hợp âm êm dịu: Cmaj7 -> Am7 -> Fmaj7 -> G6 (8 bước/hợp âm = 32 bước/vòng)
  var CHORDS = [
    [261.63, 329.63, 392.00], // C4, E4, G4
    [220.00, 261.63, 329.63], // A3, C4, E4
    [174.61, 261.63, 349.23], // F3, C4, F4
    [196.00, 293.66, 392.00]  // G3, D4, G4
  ];

  // Giai điệu ngũ cung ấm áp (0 = nghỉ để câu nhạc có khoảng thở)
  var MELODY = [
    523.25, 659.25, 783.99, 659.25, 587.33, 523.25, 0, 392.00,
    440.00, 523.25, 659.25, 523.25, 440.00, 0, 523.25, 440.00,
    349.23, 440.00, 523.25, 659.25, 523.25, 440.00, 392.00, 0,
    392.00, 493.88, 587.33, 659.25, 587.33, 493.88, 392.00, 0
  ];

  function ensureBgmBus(audio) {
    if (!bgmFilter) {
      bgmFilter = audio.createBiquadFilter();
      bgmFilter.type = 'lowpass';
      bgmFilter.frequency.setValueAtTime(1650, audio.currentTime);
      bgmFilter.Q.setValueAtTime(0.6, audio.currentTime);
    }
    if (!bgmMasterGain) {
      bgmMasterGain = audio.createGain();
      bgmMasterGain.gain.setValueAtTime(0.0001, audio.currentTime);
      bgmFilter.connect(bgmMasterGain);
      bgmMasterGain.connect(audio.destination);
    }
  }

  function playBgmChordPad(audio, freqs) {
    if (!bgmFilter || !bgmPlaying) return;
    var now = audio.currentTime;
    var dur = 3.75;
    for (var i = 0; i < freqs.length; i += 1) {
      var osc = audio.createOscillator();
      var g = audio.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freqs[i], now);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.042, now + 0.65);
      g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(g);
      g.connect(bgmFilter);
      osc.start(now);
      osc.stop(now + dur + 0.05);
    }
  }

  function playBgmMelodyNote(audio, freq) {
    if (!bgmFilter || !bgmPlaying || !freq) return;
    var now = audio.currentTime;
    var osc = audio.createOscillator();
    var sub = audio.createOscillator();
    var g = audio.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    sub.type = 'sine';
    sub.frequency.setValueAtTime(freq * 2, now);

    var subGain = audio.createGain();
    subGain.gain.setValueAtTime(0.16, now);

    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.075, now + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.85);

    osc.connect(g);
    sub.connect(subGain);
    subGain.connect(g);
    g.connect(bgmFilter);

    osc.start(now);
    sub.start(now);
    osc.stop(now + 0.9);
    sub.stop(now + 0.9);
  }

  function tickBgm() {
    if (!bgmPlaying) return;
    var audio = ensureContext(true);
    if (!audio) return;
    var idx = bgmStep % MELODY.length;
    if (idx % 8 === 0) {
      var chordIdx = Math.floor(idx / 8) % CHORDS.length;
      playBgmChordPad(audio, CHORDS[chordIdx]);
    }
    var noteFreq = MELODY[idx];
    if (noteFreq) {
      playBgmMelodyNote(audio, noteFreq);
    }
    bgmStep += 1;
  }

  function startBgm() {
    if (bgmPlaying) return true;
    var audio = ensureContext(true);
    if (!audio) return false;
    ensureBgmBus(audio);
    bgmPlaying = true;
    bgmStep = 0;

    var now = audio.currentTime;
    try {
      bgmMasterGain.gain.cancelScheduledValues(now);
      bgmMasterGain.gain.setValueAtTime(Math.max(0.0001, bgmMasterGain.gain.value), now);
      bgmMasterGain.gain.linearRampToValueAtTime(bgmVolume * 0.42, now + 0.55);
    } catch (e) {}

    if (bgmTimer) {
      clearInterval(bgmTimer);
      bgmTimer = null;
    }
    tickBgm();
    bgmTimer = setInterval(tickBgm, 470);
    notifyListeners();
    return true;
  }

  function stopBgm() {
    if (!bgmPlaying && !bgmTimer) return false;
    bgmPlaying = false;
    if (bgmTimer) {
      clearInterval(bgmTimer);
      bgmTimer = null;
    }
    if (ctx && bgmMasterGain) {
      var now = ctx.currentTime;
      try {
        bgmMasterGain.gain.cancelScheduledValues(now);
        bgmMasterGain.gain.setValueAtTime(Math.max(0.0001, bgmMasterGain.gain.value), now);
        bgmMasterGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.3);
      } catch (e) {}
    }
    notifyListeners();
    return false;
  }

  function toggleBgm() {
    if (bgmPlaying) {
      stopBgm();
      return false;
    }
    return startBgm();
  }

  function isBgmPlaying() {
    return bgmPlaying;
  }

  function getBgmVolume() {
    return bgmVolume;
  }

  function setBgmVolume(val) {
    var num = Number(val);
    if (!isFinite(num)) num = 0.45;
    bgmVolume = Math.min(1, Math.max(0.05, num));
    try {
      global.localStorage.setItem(BGM_VOL_KEY, String(bgmVolume));
    } catch (e) {}
    if (ctx && bgmMasterGain && bgmPlaying) {
      try {
        bgmMasterGain.gain.setTargetAtTime(bgmVolume * 0.42, ctx.currentTime, 0.08);
      } catch (e) {}
    }
    notifyListeners();
    return bgmVolume;
  }

  StoryApp.Audio = {
    isEnabled: isSfxEnabled,
    setEnabled: setSfxEnabled,
    toggle: toggleSfx,
    isSfxEnabled: isSfxEnabled,
    setSfxEnabled: setSfxEnabled,
    toggleSfx: toggleSfx,
    isBgmPlaying: isBgmPlaying,
    startBgm: startBgm,
    stopBgm: stopBgm,
    toggleBgm: toggleBgm,
    getBgmVolume: getBgmVolume,
    setBgmVolume: setBgmVolume,
    onChange: onChange,
    offChange: offChange,
    playPageFlip: playPageFlip,
    playBubblePop: playBubblePop,
    playCorrect: playCorrect,
    playWrong: playWrong,
    playUnlock: playUnlock,
    playFanfare: playFanfare
  };
})(window);
