// Studio Neural Voice Narrator (PT-BR & EN) + Grinch Character Voice Cues.
// Decodes the embedded single-file AAC voice sprites into Web Audio AudioBuffers
// for zero-latency playback, warm natural human storytelling (zero robotic TTS!),
// and live AnalyserNode voice amplitude driving Grinch animation sync.

export const VOICE_SPEED = {
  kids:   0.95, // warm, clear, slightly unhurried for 3-4yo phonological awareness
  tweens: 1.00,
  adults: 1.03,
};

function base64DataUrlToArrayBuffer(dataUrl) {
  const idx = dataUrl.indexOf(',');
  const b64 = idx >= 0 ? dataUrl.slice(idx + 1) : dataUrl;
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes.buffer;
}

export function createNarrator({ i18n, sound, onSpeakingChange = () => {} }) {
  let speaking = false;
  let lastKey = null;
  let lastText = '';
  let currentMode = 'kids';
  let activeSource = null;
  let endTimer = null;
  let analyser = null;
  let fftBuf = null;
  let voiceGain = null;

  // Decoded AudioBuffer cache per language ('pt' | 'en').
  const buffers = {};
  const decoding = {};

  function getManifest() {
    return (typeof window !== 'undefined' && window.__VOICE_MANIFEST) || null;
  }

  function getVoiceData() {
    return (typeof window !== 'undefined' && window.__VOICE_DATA) || null;
  }

  function ensureGraph() {
    const ctx = sound.resume();
    if (!ctx) return null;
    if (!voiceGain) {
      voiceGain = ctx.createGain();
      voiceGain.gain.value = 1.65; // crisp storybook presence over gentle background score
      analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      analyser.smoothingTimeConstant = 0.65;
      fftBuf = new Uint8Array(analyser.frequencyBinCount);
      voiceGain.connect(analyser);
      analyser.connect(sound.out());
    }
    return ctx;
  }

  async function loadLangBuffer(lang) {
    if (buffers[lang]) return buffers[lang];
    if (decoding[lang]) return decoding[lang];
    const data = getVoiceData();
    const src = data && data[lang];
    if (!src) return null;
    const ctx = ensureGraph();
    if (!ctx) return null;

    decoding[lang] = (async () => {
      try {
        const ab = base64DataUrlToArrayBuffer(src);
        const decoded = await ctx.decodeAudioData(ab);
        buffers[lang] = decoded;
        return decoded;
      } catch {
        return null;
      } finally {
        delete decoding[lang];
      }
    })();
    return decoding[lang];
  }

  function setSpeaking(flag) {
    if (speaking === flag) return;
    speaking = flag;
    onSpeakingChange(flag);
  }

  function stop() {
    if (endTimer) {
      clearTimeout(endTimer);
      endTimer = null;
    }
    if (activeSource) {
      try {
        activeSource.onended = null;
        activeSource.stop();
        activeSource.disconnect();
      } catch { /* already stopped */ }
      activeSource = null;
    }
    setSpeaking(false);
  }

  let playSeq = 0;

  async function speakKey(key, { mode = currentMode, remember = true, fallbackText = '' } = {}) {
    currentMode = mode;
    if (remember && key) {
      lastKey = key;
      lastText = fallbackText || '';
    }
    stop();
    if (sound && !sound.on) return false;

    const manifest = getManifest();
    const lang = i18n.lang === 'pt' ? 'pt' : 'en';
    const cue = manifest && manifest[lang] && manifest[lang][key];
    if (!cue) return false;

    const mySeq = ++playSeq;
    const ctx = ensureGraph();
    if (!ctx) return false;
    if (ctx.state === 'suspended') {
      try { await ctx.resume(); } catch { /* ignore */ }
    }

    const buf = await loadLangBuffer(lang);
    if (!buf || mySeq !== playSeq || (sound && !sound.on)) return false;

    const [offset, dur] = cue;
    const speed = VOICE_SPEED[mode] || 1.0;

    try {
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.playbackRate.value = speed;
      src.connect(voiceGain);
      activeSource = src;
      setSpeaking(true);

      src.onended = () => {
        if (activeSource === src) {
          activeSource = null;
          setSpeaking(false);
        }
      };

      const safeDur = Math.max(0.08, Math.min(dur + 0.06, buf.duration - offset));
      src.start(0, Math.max(0, offset), safeDur);

      endTimer = setTimeout(() => {
        if (activeSource === src) {
          activeSource = null;
          setSpeaking(false);
        }
      }, Math.ceil((safeDur / speed) * 1000) + 180);
      return true;
    } catch {
      setSpeaking(false);
      return false;
    }
  }

  /** Plays a short signature Grinch vocal cue (chuckle, grumble, crunch-yum) without overwriting the active rhyme replay key. */
  function playGrinchCue(cueKey) {
    return speakKey(cueKey, { mode: currentMode, remember: false });
  }

  /** Replays the currently displayed rhyme in the active language! */
  function replay() {
    if (lastKey) return speakKey(lastKey, { mode: currentMode, remember: false, fallbackText: lastText });
    return false;
  }

  /** Pre-warms the active language's neural audio buffer on first user tap so every line starts at 0 ms! */
  function warmUp() {
    const lang = i18n.lang === 'pt' ? 'pt' : 'en';
    loadLangBuffer(lang);
  }

  /** Live normalized voice amplitude [0..1] for syllable-synced Grinch movement! */
  function getAmplitude() {
    if (!speaking || !analyser || !fftBuf) return 0;
    analyser.getByteTimeDomainData(fftBuf);
    let sum = 0;
    for (let i = 0; i < fftBuf.length; i++) {
      const v = (fftBuf[i] - 128) / 128;
      sum += v * v;
    }
    return Math.min(1, Math.sqrt(sum / fftBuf.length) * 4.5);
  }

  return {
    speakKey,
    playGrinchCue,
    replay,
    stop,
    warmUp,
    getAmplitude,
    setMode(m) { currentMode = m; },
    get speaking() { return speaking; },
    get lastKey() { return lastKey; },
  };
}
