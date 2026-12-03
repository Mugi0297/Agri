(function () {
  const GUIDE = {
    what_en: 'Natural-language AI agriculture assistant with Tamil & English voice input and spoken answers.',
    what_ta: 'தமிழ் & ஆங்கில குரல் உள்ளீடு மற்றும் குரல் பதிலுடன் கூடிய AI வேளாண் உதவியாளர்.',
    why_en: 'Ask any question naturally — crops, yellow leaves, irrigation, schemes, or exports.',
    why_ta: 'பயிர் சாகுபடி, இலை மஞ்சளாதல், பாசனம், திட்டங்கள் மற்றும் ஏற்றுமதி குறித்து இயல்பாகக் கேட்கலாம்.',
    how_en: 'Click "Speak Question" (edit text if needed) or type your question, then press Send.',
    how_ta: '"பேசி கேட்க" பொத்தானை அழுத்திப் பேசவும் அல்லது தட்டச்சு செய்து அனுப்பவும்.',
    result_en: 'Step-by-step farming guidance plus optional spoken audio in Tamil or English.',
    result_ta: 'படிப்படியான வேளாண் வழிகாட்டலும் தமிழ்/ஆங்கில குரல் பதிலும் கிடைக்கும்.'
  };

  const SUGGESTIONS = [
    {
      en_label: '🍌 How to cultivate banana?',
      ta_label: '🍌 வாழை சாகுபடி முறை',
      q_en: 'How to cultivate banana in Theni District step by step?',
      q_ta: 'தேனி மாவட்டத்தில் வாழை சாகுபடி செய்வது எப்படி?'
    },
    {
      en_label: '🍂 Why are leaves turning yellow?',
      ta_label: '🍂 இலைகள் மஞ்சளாவது ஏன்?',
      q_en: 'Why are my plant leaves turning yellow and what should I check?',
      q_ta: 'என் பயிர் இலைகள் மஞ்சளாக மாறுவது ஏன்? என்ன செய்ய வேண்டும்?'
    },
    {
      en_label: '🚢 Export agri products',
      ta_label: '🚢 வேளாண் ஏற்றுமதி ஆவணங்கள்',
      q_en: 'How can a Theni farmer export bananas or grapes and what documents are required?',
      q_ta: 'தேனி விவசாயிகள் வாழை அல்லது திராட்சை ஏற்றுமதி செய்ய என்ன ஆவணங்கள் தேவை?'
    },
    {
      en_label: '🏛️ Govt schemes for farmers',
      ta_label: '🏛️ விவசாயிகள் அரசு திட்டங்கள்',
      q_en: 'Which government subsidy schemes are available for farmers in Theni?',
      q_ta: 'தேனி மாவட்ட விவசாயிகளுக்கு என்ன அரசு மானியத் திட்டங்கள் உள்ளன?'
    }
  ];

  let isSending = false;
  let chatHistory = [];
  let hasRecognisedOnce = false;

  function showVoiceAlert(msg, isError = false) {
    const box = document.getElementById('voice-alert-box');
    if (!box) return;
    if (!msg) {
      box.style.display = 'none';
      box.textContent = '';
      return;
    }
    box.className = `alert ${isError ? 'alert-error' : 'alert-warn'}`;
    box.textContent = msg;
    box.style.display = 'flex';
  }

  function updateTtsButtons(state) {
    const pauseBtn = document.getElementById('tts-pause-btn');
    const resumeBtn = document.getElementById('tts-resume-btn');
    const stopBtn = document.getElementById('tts-stop-btn');
    if (!pauseBtn || !resumeBtn || !stopBtn) return;

    if (state === 'speaking') {
      pauseBtn.style.display = 'inline-flex';
      resumeBtn.style.display = 'none';
      stopBtn.style.display = 'inline-flex';
    } else if (state === 'paused') {
      pauseBtn.style.display = 'none';
      resumeBtn.style.display = 'inline-flex';
      stopBtn.style.display = 'inline-flex';
    } else {
      pauseBtn.style.display = 'none';
      resumeBtn.style.display = 'none';
      stopBtn.style.display = 'none';
    }
  }

  function speakBotReply(text, lang) {
    if (!window.TheniVoice) return;
    window.TheniVoice.speakText(text, lang, {
      onStart: () => updateTtsButtons('speaking'),
      onPause: () => updateTtsButtons('paused'),
      onResume: () => updateTtsButtons('speaking'),
      onEnd: () => updateTtsButtons('idle'),
      onWarn: (msg) => showVoiceAlert(msg, false),
      onError: (msg) => showVoiceAlert(msg, true)
    });
  }

  function appendMessage(text, sender, options = {}) {
    const box = document.getElementById('chat-messages');
    const lang = options.lang || window.TheniI18n.getLang();
    const div = document.createElement('div');
    div.className = `chat-msg ${sender === 'user' ? 'chat-msg-user' : 'chat-msg-bot'}`;

    const body = document.createElement('div');
    body.textContent = text;
    div.appendChild(body);

    if (options.meta) {
      const m = document.createElement('div');
      m.style.cssText = 'font-size:0.72rem;opacity:0.74;margin-top:6px;font-weight:600;';
      m.textContent = options.meta;
      div.appendChild(m);
    }

    if (sender === 'bot' && options.speakable) {
      const speakBtn = document.createElement('button');
      speakBtn.type = 'button';
      speakBtn.className = 'speak-btn';
      speakBtn.textContent = lang === 'ta' ? '🔊 குரலில் கேட்க' : '🔊 Listen';
      speakBtn.addEventListener('click', () => speakBotReply(text, lang));
      div.appendChild(speakBtn);
    }

    box.appendChild(div);
    box.scrollTop = box.scrollHeight;
    return div;
  }

  function appendUnavailableNotice(message, referenceSnippet, lang) {
    const box = document.getElementById('chat-messages');
    const div = document.createElement('div');
    div.className = 'chat-msg chat-msg-bot';
    div.innerHTML = `
      <div style="font-weight:700;color:var(--amber-700);margin-bottom:6px;">
        ⚠️ ${lang === 'ta' ? 'ஆன்லைன் AI சேவை தற்போது கிடைக்கவில்லை' : 'Online AI Assistant Temporarily Unavailable'}
      </div>
      <div style="margin-bottom:${referenceSnippet ? '10px' : '0'};">${window.TheniApp.escapeHtml(message)}</div>
      ${
        referenceSnippet
          ? `<div style="padding:10px 12px;background:var(--green-50);border:1px solid var(--green-100);border-radius:8px;font-size:0.86rem;">
              <div style="font-weight:700;color:var(--green-800);margin-bottom:4px;">${lang === 'ta' ? 'கல்வி குறிப்பு (AI பதில் அல்ல)' : 'Educational Reference (Not AI Output)'}</div>
              <div>${window.TheniApp.escapeHtml(referenceSnippet)}</div>
            </div>`
          : ''
      }
    `;
    const speakText = referenceSnippet ? `${message} ${referenceSnippet}` : message;
    const speakBtn = document.createElement('button');
    speakBtn.type = 'button';
    speakBtn.className = 'speak-btn';
    speakBtn.textContent = lang === 'ta' ? '🔊 குரலில் கேட்க' : '🔊 Listen';
    speakBtn.addEventListener('click', () => speakBotReply(speakText, lang));
    div.appendChild(speakBtn);

    box.appendChild(div);
    box.scrollTop = box.scrollHeight;
  }

  function renderSuggestions() {
    const wrap = document.getElementById('chat-suggested-pills');
    if (!wrap) return;
    const lang = window.TheniI18n.getLang();
    wrap.innerHTML = SUGGESTIONS.map(
      (s) =>
        `<button type="button" class="pill-btn chat-quick-btn" data-q="${window.TheniApp.escapeHtml(
          lang === 'ta' ? s.q_ta : s.q_en
        )}">${lang === 'ta' ? s.ta_label : s.en_label}</button>`
    ).join('');

    wrap.querySelectorAll('.chat-quick-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (!isSending) sendQuery(btn.getAttribute('data-q'));
      });
    });
  }

  function addWelcomeIfEmpty() {
    const box = document.getElementById('chat-messages');
    const lang = window.TheniI18n.getLang();
    if (box && box.children.length === 0) {
      appendMessage(
        lang === 'ta'
          ? 'வணக்கம்! நான் தேனி உழவு AI வேளாண் உதவியாளர். பயிர் சாகுபடி, உரம், இலை மஞ்சளாதல், பூச்சி கட்டுப்பாடு, அரசு திட்டங்கள் மற்றும் ஏற்றுமதி குறித்து தமிழில் அல்லது ஆங்கிலத்தில் கேளுங்கள்.'
          : 'Vanakkam! I am the THENI UZHAVU AI Agriculture Assistant. Ask naturally about crops, banana or grape cultivation, yellow leaves, fertilizers, pests, irrigation, exports, or government schemes.',
        'bot',
        { speakable: true, lang }
      );
    }
  }

  function checkVoiceSupportBanner() {
    const lang = window.TheniI18n.getLang();
    const statusText = document.getElementById('voice-status-text');
    const startBtn = document.getElementById('voice-start-btn');
    if (!window.TheniVoice) return;

    if (!window.TheniVoice.hasSpeechRecognition()) {
      if (startBtn) startBtn.disabled = false;
      if (statusText) {
        statusText.textContent =
          lang === 'ta'
            ? 'குரல் உள்ளீடு இந்த உலாவியில் இல்லை (தட்டச்சு செய்யலாம்)'
            : 'Voice input unavailable in this browser (type below)';
      }
    } else if (statusText && !statusText.dataset.listening) {
      statusText.textContent =
        lang === 'ta' ? '🎙️ தமிழ் குரல் தயார்' : '🎙️ English Voice Ready';
    }
  }

  async function initChat() {
    const locSelect = document.getElementById('chat-locality');
    const banner = document.getElementById('chat-mode-banner');
    const lang = window.TheniI18n.getLang();
    window.TheniApp.renderFarmerGuide('chatbot-guide', GUIDE);
    renderSuggestions();
    addWelcomeIfEmpty();
    checkVoiceSupportBanner();

    try {
      const [locRes, statusRes] = await Promise.all([
        window.TheniApp.apiFetch('/api/localities'),
        window.TheniApp.apiFetch('/api/ai-status')
      ]);
      const prev = locSelect.value;
      locSelect.innerHTML = (locRes.localities || [])
        .map((l) => `<option value="${l.id}">${lang === 'ta' ? l.name_ta : l.name_en}</option>`)
        .join('');
      if (prev && locSelect.querySelector(`option[value="${prev}"]`)) locSelect.value = prev;

      const cb = statusRes.services.chatbot;
      banner.innerHTML =
        cb.status === 'active'
          ? `<div class="alert alert-success"><span>🤖</span><div><strong>${window.TheniApp.escapeHtml(lang === 'ta' ? cb.label_ta : cb.label_en)}</strong></div></div>`
          : `<div class="alert alert-warn"><span>ℹ️</span><div><strong>${window.TheniApp.escapeHtml(lang === 'ta' ? cb.label_ta : cb.label_en)}</strong></div></div>`;
    } catch (err) {
      banner.innerHTML = `<div class="alert alert-error"><span>⚠️</span><div>${window.TheniApp.escapeHtml(err.message)}</div></div>`;
    }
  }

  function showChatError(msg) {
    const errEl = document.getElementById('chat-error');
    if (!errEl) return;
    if (!msg) {
      errEl.style.display = 'none';
      errEl.textContent = '';
    } else {
      errEl.textContent = msg;
      errEl.style.display = 'flex';
    }
  }

  async function sendQuery(rawText) {
    if (isSending) return;
    const lang = window.TheniI18n.getLang();
    const text = String(rawText || '').trim();
    if (!text) {
      showChatError(lang === 'ta' ? 'தயவுசெய்து உங்கள் கேள்வியை உள்ளிடவும்.' : 'Please type or speak a question before sending.');
      return;
    }

    showChatError('');
    window.TheniVoice?.stopSpeaking();
    isSending = true;
    const btn = document.getElementById('chat-send-btn');
    const input = document.getElementById('chat-input');
    btn.disabled = true;
    input.disabled = true;

    appendMessage(text, 'user');
    const typingEl = appendMessage(lang === 'ta' ? '⏳ பதிலைத் தயாரிக்கிறது...' : '⏳ Preparing answer...', 'bot');

    const replyLang = /[\u0B80-\u0BFF]/.test(text) ? 'ta' : lang;
    const locality_id = document.getElementById('chat-locality')?.value || 'theni';
    const autoSpeak = Boolean(document.getElementById('voice-autospeak-toggle')?.checked);

    try {
      const res = await window.TheniApp.apiFetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: text,
          language: replyLang,
          locality_id,
          history: chatHistory
        })
      });

      typingEl.remove();

      if (res.mode === 'live-ai' && res.reply) {
        appendMessage(res.reply, 'bot', {
          meta: res.provider || '',
          speakable: true,
          lang: replyLang
        });
        chatHistory.push({ role: 'user', text }, { role: 'model', text: res.reply });
        if (chatHistory.length > 12) chatHistory = chatHistory.slice(-12);
        if (autoSpeak) speakBotReply(res.reply, replyLang);
      } else {
        const msg = replyLang === 'ta' ? res.message_ta : res.message_en;
        appendUnavailableNotice(msg, res.referenceSnippet || '', replyLang);
        if (autoSpeak) speakBotReply(msg, replyLang);
      }
    } catch (err) {
      typingEl.remove();
      showChatError(err.message);
    } finally {
      isSending = false;
      btn.disabled = false;
      input.disabled = false;
      input.focus();
    }
  }

  function startVoiceCapture() {
    if (!window.TheniVoice) return;
    const lang = window.TheniI18n.getLang();
    const startBtn = document.getElementById('voice-start-btn');
    const stopBtn = document.getElementById('voice-stop-btn');
    const retryBtn = document.getElementById('voice-retry-btn');
    const statusText = document.getElementById('voice-status-text');
    const input = document.getElementById('chat-input');

    showVoiceAlert('');
    window.TheniVoice.stopSpeaking();

    window.TheniVoice.startListening(lang, {
      onStart: () => {
        startBtn.classList.add('listening');
        startBtn.style.display = 'none';
        stopBtn.style.display = 'inline-flex';
        retryBtn.style.display = 'none';
        statusText.dataset.listening = '1';
        statusText.textContent = lang === 'ta' ? '🔴 தமிழ் குரலைக் கேட்கிறது...' : '🔴 Listening in English...';
      },
      onResult: ({ finalText, interimText }) => {
        const combined = finalText || interimText;
        if (combined) {
          input.value = combined;
          hasRecognisedOnce = true;
        }
      },
      onError: (msg) => {
        showVoiceAlert(msg, true);
        retryBtn.style.display = 'inline-flex';
      },
      onEnd: () => {
        startBtn.classList.remove('listening');
        startBtn.style.display = 'inline-flex';
        stopBtn.style.display = 'none';
        delete statusText.dataset.listening;
        if (hasRecognisedOnce && input.value.trim()) {
          retryBtn.style.display = 'inline-flex';
          statusText.textContent =
            lang === 'ta'
              ? '✅ குரல் உரையாக மாற்றப்பட்டது — தேவைப்பட்டால் திருத்தி "அனுப்பு" அழுத்தவும்'
              : '✅ Speech converted to text — edit if needed and click Send';
          input.focus();
        } else {
          checkVoiceSupportBanner();
        }
      }
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    initChat();
    window.addEventListener('theni:langchange', () => {
      window.TheniVoice?.stopSpeaking();
      window.TheniVoice?.stopListening();
      initChat();
    });

    document.getElementById('voice-start-btn')?.addEventListener('click', startVoiceCapture);
    document.getElementById('voice-retry-btn')?.addEventListener('click', startVoiceCapture);
    document.getElementById('voice-stop-btn')?.addEventListener('click', () => {
      window.TheniVoice?.stopListening();
    });

    document.getElementById('tts-pause-btn')?.addEventListener('click', () => {
      window.TheniVoice?.pauseSpeaking();
      updateTtsButtons('paused');
    });
    document.getElementById('tts-resume-btn')?.addEventListener('click', () => {
      window.TheniVoice?.resumeSpeaking();
      updateTtsButtons('speaking');
    });
    document.getElementById('tts-stop-btn')?.addEventListener('click', () => {
      window.TheniVoice?.stopSpeaking();
      updateTtsButtons('idle');
    });

    document.getElementById('chat-clear-btn')?.addEventListener('click', () => {
      chatHistory = [];
      window.TheniVoice?.stopSpeaking();
      document.getElementById('chat-messages').innerHTML = '';
      showChatError('');
      addWelcomeIfEmpty();
    });

    document.getElementById('chat-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      if (isSending) return;
      const input = document.getElementById('chat-input');
      const val = input.value;
      if (!val.trim()) {
        const lang = window.TheniI18n.getLang();
        showChatError(lang === 'ta' ? 'தயவுசெய்து உங்கள் கேள்வியை உள்ளிடவும்.' : 'Please type or speak a question before sending.');
        return;
      }
      input.value = '';
      sendQuery(val);
    });
  });
})();
