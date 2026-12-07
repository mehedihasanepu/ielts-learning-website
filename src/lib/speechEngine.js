/**
 * Web Speech API engine for British, American, and Australian English pronunciation.
 * Honestly inspects browser/OS voices without faking unavailable accents.
 */

export const ACCENTS = [
  { id: 'en-GB', label: 'British English', short: 'UK (en-GB)' },
  { id: 'en-US', label: 'American English', short: 'US (en-US)' },
  { id: 'en-AU', label: 'Australian English', short: 'AU (en-AU)' },
];

export function isSpeechSupported() {
  return (
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof SpeechSynthesisUtterance !== 'undefined'
  );
}

/**
 * Inspects available English voices on the current browser/device and maps
 * each requested accent to either a true native voice or an honest fallback.
 */
export function inspectAccentAvailability() {
  if (!isSpeechSupported()) {
    return {
      supported: false,
      uniqueVoiceCount: 0,
      voices: [],
      accents: {
        'en-GB': { available: false, exactMatch: false, voiceName: null, lang: null },
        'en-US': { available: false, exactMatch: false, voiceName: null, lang: null },
        'en-AU': { available: false, exactMatch: false, voiceName: null, lang: null },
      },
    };
  }

  const allVoices = window.speechSynthesis.getVoices() || [];
  const englishVoices = allVoices.filter((v) =>
    (v.lang || '').toLowerCase().startsWith('en')
  );

  const pickBestVoice = (targetLang) => {
    const normalizedTarget = targetLang.toLowerCase();
    // Exact lang match (e.g. en-GB or en_GB)
    const exact = englishVoices.filter((v) =>
      v.lang.replace('_', '-').toLowerCase() === normalizedTarget
    );
    if (exact.length > 0) {
      // Prefer Google/Microsoft/Natural voices if present
      const preferred =
        exact.find((v) => /natural|google|online|neural/i.test(v.name)) ||
        exact[0];
      return {
        available: true,
        exactMatch: true,
        voice: preferred,
        voiceName: preferred.name,
        lang: preferred.lang,
      };
    }

    // Prefix match (e.g. en-GB-Wavenet)
    const prefix = englishVoices.filter((v) =>
      v.lang.replace('_', '-').toLowerCase().startsWith(normalizedTarget)
    );
    if (prefix.length > 0) {
      return {
        available: true,
        exactMatch: true,
        voice: prefix[0],
        voiceName: prefix[0].name,
        lang: prefix[0].lang,
      };
    }

    // Fallback to any English voice if device only has one or limited voices
    if (englishVoices.length > 0) {
      const fallback = englishVoices.find((v) => v.default) || englishVoices[0];
      return {
        available: true,
        exactMatch: false,
        voice: fallback,
        voiceName: fallback.name,
        lang: fallback.lang,
      };
    }

    return {
      available: false,
      exactMatch: false,
      voice: null,
      voiceName: null,
      lang: null,
    };
  };

  const accents = {
    'en-GB': pickBestVoice('en-GB'),
    'en-US': pickBestVoice('en-US'),
    'en-AU': pickBestVoice('en-AU'),
  };

  const uniqueVoiceURIs = new Set(
    Object.values(accents)
      .map((a) => a.voice?.voiceURI || a.voiceName)
      .filter(Boolean)
  );

  return {
    supported: true,
    uniqueVoiceCount: uniqueVoiceURIs.size,
    totalEnglishVoices: englishVoices.length,
    voices: englishVoices.map((v) => ({
      name: v.name,
      lang: v.lang,
      localService: v.localService,
      voiceURI: v.voiceURI,
    })),
    accents,
  };
}

/**
 * Speaks a word or phrase using the selected accent and rate.
 */
export function speakText(text, { accent = 'en-GB', slow = false, rate = 1.0, onStart, onEnd, onError } = {}) {
  if (!isSpeechSupported() || !text) {
    onError?.('Speech synthesis is not supported in this browser.');
    return false;
  }

  try {
    window.speechSynthesis.cancel();
    const inspection = inspectAccentAvailability();
    const match = inspection.accents[accent];

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = match?.exactMatch ? match.lang : accent;
    if (match?.voice) {
      utterance.voice = match.voice;
    }
    utterance.rate = slow ? 0.65 : Math.min(1.2, Math.max(0.5, Number(rate) || 1.0));
    utterance.pitch = 1.0;

    if (onStart) utterance.onstart = onStart;
    if (onEnd) utterance.onend = onEnd;
    if (onError) utterance.onerror = (e) => onError(e?.error || 'Audio playback failed');

    window.speechSynthesis.speak(utterance);
    return true;
  } catch (err) {
    onError?.(err?.message || 'Unable to play pronunciation.');
    return false;
  }
}

export function stopSpeaking() {
  if (isSpeechSupported()) {
    window.speechSynthesis.cancel();
  }
}

/**
 * Inspects available Bengali (bn-BD / bn-IN) voices in the browser, prioritizing
 * natural/online neural voices such as Microsoft Nabaneeta / Pradeep or Google বাংলা.
 */
export function inspectBanglaVoices() {
  if (!isSpeechSupported()) {
    return {
      supported: false,
      available: false,
      voices: [],
      preferredVoice: null,
    };
  }

  const allVoices = window.speechSynthesis.getVoices() || [];
  const bnVoices = allVoices.filter(
    (v) =>
      (v.lang || '').toLowerCase().startsWith('bn') ||
      /bangla|bengali|nabaneeta|pradeep|tanishaa|bashkar/i.test(v.name || '')
  );

  const scoreVoice = (v) => {
    let score = 0;
    const lang = (v.lang || '').replace('_', '-').toLowerCase();
    const name = (v.name || '').toLowerCase();
    if (lang === 'bn-bd') score += 40;
    else if (lang.startsWith('bn')) score += 20;
    if (/natural|online|neural|google/i.test(name)) score += 30;
    if (/nabaneeta|pradeep/i.test(name)) score += 15;
    return score;
  };

  const sorted = [...bnVoices].sort((a, b) => scoreVoice(b) - scoreVoice(a));

  return {
    supported: true,
    available: sorted.length > 0,
    voices: sorted.map((v) => ({
      name: v.name,
      lang: v.lang,
      voiceURI: v.voiceURI,
      isNatural: /natural|online|neural|google/i.test(v.name || ''),
    })),
    preferredVoice: sorted[0]
      ? {
          name: sorted[0].name,
          lang: sorted[0].lang,
          voiceURI: sorted[0].voiceURI,
        }
      : null,
    _rawVoices: sorted,
  };
}

/**
 * Speaks a Bangla sentence using the chosen or highest-quality natural bn-BD voice.
 */
export function speakBangla(
  text,
  { voiceURI = null, slow = false, rate = 0.95, onStart, onEnd, onError } = {}
) {
  if (!isSpeechSupported() || !text) {
    onError?.('Speech synthesis is not supported in this browser.');
    return false;
  }

  const inspection = inspectBanglaVoices();
  if (!inspection.available || !inspection._rawVoices?.length) {
    onError?.(
      'No Bangla voice is installed in this browser. Open in Microsoft Edge for built-in Natural Bangla voices (Nabaneeta / Pradeep), or install a Bengali voice in your OS settings.'
    );
    return false;
  }

  try {
    window.speechSynthesis.cancel();
    const selected =
      (voiceURI &&
        inspection._rawVoices.find((v) => v.voiceURI === voiceURI)) ||
      inspection._rawVoices[0];

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.voice = selected;
    utterance.lang = selected?.lang || 'bn-BD';
    utterance.rate = slow ? 0.72 : Math.min(1.15, Math.max(0.6, Number(rate) || 0.95));
    utterance.pitch = 1.0;

    if (onStart) utterance.onstart = onStart;
    if (onEnd) utterance.onend = onEnd;
    if (onError) utterance.onerror = (e) => onError(e?.error || 'Bangla audio playback failed');

    window.speechSynthesis.speak(utterance);
    return true;
  } catch (err) {
    onError?.(err?.message || 'Unable to play Bangla audio.');
    return false;
  }
}
