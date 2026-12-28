// Bilingual rhyming voice narrator built on the browser's offline Web Speech API.
// Tuned per developmental age tier (slower & warmer for 3-4yo phonological awareness).
// Gracefully degrades to silent lip-sync timer when SpeechSynthesis is absent.

export const VOICE_PROFILE = {
  kids:   { rate: 0.86, pitch: 1.12 },
  tweens: { rate: 0.98, pitch: 1.04 },
  adults: { rate: 1.04, pitch: 0.96 },
};

export function createNarrator({ i18n, sound, onSpeakingChange = () => {} }) {
  let speaking = false;
  let lastText = '';
  let currentMode = 'kids';
  let voices = [];
  let fallbackTimer = null;

  const hasSpeech = () =>
    typeof window !== 'undefined' &&
    typeof window.speechSynthesis !== 'undefined' &&
    typeof window.SpeechSynthesisUtterance !== 'undefined';

  function refreshVoices() {
    if (!hasSpeech()) return;
    try {
      voices = window.speechSynthesis.getVoices() || [];
    } catch {
      voices = [];
    }
  }

  if (hasSpeech()) {
    refreshVoices();
    try {
      window.speechSynthesis.addEventListener?.('voiceschanged', refreshVoices);
    } catch {
      /* older Safari exposes onvoiceschanged only */
      try { window.speechSynthesis.onvoiceschanged = refreshVoices; } catch {}
    }
  }

  function pickVoice(lang) {
    if (!voices.length) refreshVoices();
    const target = lang === 'pt' ? 'pt-br' : 'en-us';
    const prefix = lang === 'pt' ? 'pt' : 'en';
    const scored = voices
      .filter((v) => (v.lang || '').toLowerCase().startsWith(prefix))
      .map((v) => {
        const l = (v.lang || '').toLowerCase();
        const name = (v.name || '').toLowerCase();
        let score = 0;
        if (l === target) score += 20;
        if (v.localService) score += 8;
        if (/luciana|fernanda|felipe|samantha|daniel|karen|moira|tessa|enhanced|natural|google/i.test(name)) score += 12;
        return { v, score };
      })
      .sort((a, b) => b.score - a.score);
    return scored[0]?.v || null;
  }

  function setSpeaking(flag) {
    if (speaking === flag) return;
    speaking = flag;
    onSpeakingChange(flag);
  }

  function stop() {
    if (fallbackTimer) {
      clearTimeout(fallbackTimer);
      fallbackTimer = null;
    }
    if (hasSpeech()) {
      try { window.speechSynthesis.cancel(); } catch {}
    }
    setSpeaking(false);
  }

  function speak(text, { mode = currentMode, remember = true } = {}) {
    if (!text) return;
    currentMode = mode;
    if (remember) lastText = text;
    stop();

    // Respect the shared slopkit mute toggle.
    if (sound && !sound.on) return;

    // Strip pure emoji symbols so screen readers don't read "sparkles" mid-rhyme.
    const clean = String(text)
      .replace(/[⭐☀️❄️🌲❤️🎁💎🔔🐾✨🧦🧸🧭🎩🔊⚖️🪵]/g, '')
      .replace(/\n+/g, ', ')
      .replace(/\s+/g, ' ')
      .trim();
    if (!clean) return;

    const profile = VOICE_PROFILE[mode] || VOICE_PROFILE.kids;

    if (!hasSpeech()) {
      // Simulate brief expressive lip-sync window even without OS speech voices.
      setSpeaking(true);
      fallbackTimer = setTimeout(() => setSpeaking(false), Math.min(4500, Math.max(1200, clean.length * 42)));
      return;
    }

    try {
      const utter = new window.SpeechSynthesisUtterance(clean);
      const lang = i18n.lang === 'pt' ? 'pt-BR' : 'en-US';
      utter.lang = lang;
      utter.rate = profile.rate;
      utter.pitch = profile.pitch;
      utter.volume = 0.95;
      const voice = pickVoice(i18n.lang);
      if (voice) utter.voice = voice;

      utter.onstart = () => setSpeaking(true);
      utter.onend = () => setSpeaking(false);
      utter.onerror = () => setSpeaking(false);

      setSpeaking(true);
      window.speechSynthesis.speak(utter);

      // Guard against Safari/Android occasionally dropping `onend`.
      const safetyMs = Math.max(4000, Math.round((clean.length / (11 * profile.rate)) * 1000) + 3500);
      fallbackTimer = setTimeout(() => setSpeaking(false), safetyMs);
    } catch {
      setSpeaking(false);
    }
  }

  function replay() {
    if (lastText) speak(lastText, { mode: currentMode, remember: false });
  }

  function setMode(mode) {
    currentMode = mode;
  }

  return {
    speak,
    replay,
    stop,
    setMode,
    get speaking() { return speaking; },
    get lastText() { return lastText; },
  };
}
