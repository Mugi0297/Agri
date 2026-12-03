(function () {
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  const hasSpeechSynthesis = 'speechSynthesis' in window && typeof window.SpeechSynthesisUtterance !== 'undefined';

  let recognition = null;
  let isListening = false;
  let currentUtterance = null;
  let availableVoices = [];

  function refreshVoices() {
    if (!hasSpeechSynthesis) return [];
    availableVoices = window.speechSynthesis.getVoices() || [];
    return availableVoices;
  }

  if (hasSpeechSynthesis) {
    refreshVoices();
    if (typeof window.speechSynthesis.onvoiceschanged !== 'undefined') {
      window.speechSynthesis.onvoiceschanged = refreshVoices;
    }
  }

  function hasSpeechRecognition() {
    return Boolean(SpeechRecognition);
  }

  function hasTamilTtsVoice() {
    const voices = refreshVoices();
    return voices.some((v) => v.lang && v.lang.toLowerCase().startsWith('ta'));
  }

  function pickVoice(lang) {
    const voices = refreshVoices();
    const prefix = lang === 'ta' ? 'ta' : 'en';
    return (
      voices.find((v) => v.lang && v.lang.toLowerCase() === (lang === 'ta' ? 'ta-in' : 'en-in')) ||
      voices.find((v) => v.lang && v.lang.toLowerCase().startsWith(prefix)) ||
      null
    );
  }

  function sanitizeForSpeech(rawText) {
    return String(rawText || '')
      .replace(/```[\s\S]*?```/g, ' ')
      .replace(/`([^`]*)`/g, '$1')
      .replace(/https?:\/\/\S+/g, '')
      .replace(/[*#_~>|•📚🌱🔬💧🍇🌿🍌⚠️⏳🤖📘🎙️🔊📍📄🏛️✅❌]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function stopSpeaking() {
    if (!hasSpeechSynthesis) return;
    window.speechSynthesis.cancel();
    currentUtterance = null;
  }

  function pauseSpeaking() {
    if (!hasSpeechSynthesis) return;
    if (window.speechSynthesis.speaking && !window.speechSynthesis.paused) {
      window.speechSynthesis.pause();
    }
  }

  function resumeSpeaking() {
    if (!hasSpeechSynthesis) return;
    if (window.speechSynthesis.paused) {
      window.speechSynthesis.resume();
    }
  }

  function speakText(rawText, lang, callbacks = {}) {
    if (!hasSpeechSynthesis) {
      callbacks.onError?.(
        lang === 'ta'
          ? 'இந்த உலாவியில் குரல் வாசிப்பு (Text-to-Speech) ஆதரிக்கப்படவில்லை.'
          : 'Text-to-Speech is not supported in this browser.'
      );
      return false;
    }

    const clean = sanitizeForSpeech(rawText);
    if (!clean) return false;

    // Prevent duplicate audio by cancelling prior speech
    stopSpeaking();

    const voice = pickVoice(lang);
    if (lang === 'ta' && !voice && refreshVoices().length > 0) {
      callbacks.onWarn?.(
        'உங்கள் சாதனத்தில் தமிழ் குரல் (Tamil TTS voice) நிறுவப்படவில்லை; உலாவியின் இயல்புநிலை குரலில் வாசிக்கப்படுகிறது.'
      );
    }

    const utter = new SpeechSynthesisUtterance(clean);
    utter.lang = lang === 'ta' ? 'ta-IN' : 'en-IN';
    if (voice) utter.voice = voice;
    utter.rate = 0.96;
    utter.pitch = 1.0;

    utter.onstart = () => callbacks.onStart?.();
    utter.onpause = () => callbacks.onPause?.();
    utter.onresume = () => callbacks.onResume?.();
    utter.onend = () => {
      currentUtterance = null;
      callbacks.onEnd?.();
    };
    utter.onerror = (e) => {
      currentUtterance = null;
      if (e.error !== 'interrupted' && e.error !== 'canceled') {
        callbacks.onError?.(
          lang === 'ta' ? 'குரல் வாசிப்பில் பிழை ஏற்பட்டது.' : `Speech playback error: ${e.error}`
        );
      }
      callbacks.onEnd?.();
    };

    currentUtterance = utter;
    window.speechSynthesis.speak(utter);
    return true;
  }

  function mapRecognitionError(code, lang) {
    const map = {
      'not-allowed': {
        en: 'Microphone permission denied. Please allow microphone access in your browser address bar and click Retry.',
        ta: 'மைக்ரோஃபோன் அனுமதி மறுக்கப்பட்டது. உலாவியில் மைக்ரோஃபோன் அனுமதியை இயக்கி மீண்டும் முயற்சிக்கவும்.'
      },
      'service-not-allowed': {
        en: 'Speech recognition service is blocked in this browser. You can type your question below.',
        ta: 'இந்த உலாவியில் குரல் அங்கீகார சேவை முடக்கப்பட்டுள்ளது. கீழே தட்டச்சு செய்யலாம்.'
      },
      'audio-capture': {
        en: 'No microphone was detected on this device. Please connect a mic or type your question.',
        ta: 'சாதனத்தில் மைக்ரோஃபோன் கண்டறியப்படவில்லை. உங்கள் கேள்வியை தட்டச்சு செய்யவும்.'
      },
      'no-speech': {
        en: 'No speech detected. Please speak clearly near the microphone and click Retry.',
        ta: 'குரல் கேட்கவில்லை. மைக்ரோஃபோனுக்கு அருகில் தெளிவாகப் பேசி மீண்டும் முயற்சிக்கவும்.'
      },
      'language-not-supported': {
        en: 'Tamil/English speech recognition is not supported by this browser. Please type your question below.',
        ta: 'இந்த உலாவியில் தமிழ் குரல் அங்கீகாரம் ஆதரிக்கப்படவில்லை. தயவுசெய்து தட்டச்சு செய்யவும்.'
      },
      network: {
        en: 'Speech recognition requires an active internet connection in this browser.',
        ta: 'குரல் உள்ளீட்டிற்கு இணைய இணைப்பு தேவை.'
      }
    };
    return map[code]?.[lang] || (lang === 'ta' ? `குரல் உள்ளீட்டுப் பிழை (${code}). தட்டச்சு செய்யவும்.` : `Voice input error (${code}). Please type your question.`);
  }

  function startListening(lang, callbacks = {}) {
    if (!SpeechRecognition) {
      callbacks.onError?.(
        lang === 'ta'
          ? 'இந்த உலாவியில் குரல் உள்ளீடு (Speech Recognition) ஆதரிக்கப்படவில்லை. Chrome அல்லது Edge உலாவியைப் பயன்படுத்தவும் அல்லது கீழே தட்டச்சு செய்யவும்.'
          : 'Voice input is not supported in this browser. Please use Chrome/Edge or type your question in the box below.'
      );
      return false;
    }

    stopListening();

    try {
      recognition = new SpeechRecognition();
      recognition.lang = lang === 'ta' ? 'ta-IN' : 'en-IN';
      recognition.interimResults = true;
      recognition.continuous = false;
      recognition.maxAlternatives = 1;

      recognition.onstart = () => {
        isListening = true;
        callbacks.onStart?.();
      };

      recognition.onresult = (event) => {
        let finalTranscript = '';
        let interimTranscript = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const t = event.results[i][0]?.transcript || '';
          if (event.results[i].isFinal) finalTranscript += t;
          else interimTranscript += t;
        }
        callbacks.onResult?.({
          finalText: finalTranscript.trim(),
          interimText: interimTranscript.trim()
        });
      };

      recognition.onerror = (event) => {
        isListening = false;
        callbacks.onError?.(mapRecognitionError(event.error, lang));
        callbacks.onEnd?.();
      };

      recognition.onend = () => {
        isListening = false;
        callbacks.onEnd?.();
      };

      recognition.start();
      return true;
    } catch (err) {
      isListening = false;
      callbacks.onError?.(err.message);
      callbacks.onEnd?.();
      return false;
    }
  }

  function stopListening() {
    if (recognition && isListening) {
      try {
        recognition.stop();
      } catch {}
    }
    isListening = false;
  }

  window.TheniVoice = {
    hasSpeechRecognition,
    hasSpeechSynthesis: () => hasSpeechSynthesis,
    hasTamilTtsVoice,
    startListening,
    stopListening,
    speakText,
    pauseSpeaking,
    resumeSpeaking,
    stopSpeaking,
    sanitizeForSpeech
  };
})();
