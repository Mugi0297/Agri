(function () {
  const SESSION_KEY = 'theni_agri_demo_session';
  const SAVED_CROPS_KEY = 'theni_agri_saved_crops';
  const THEME_KEY = 'theni_uzhavu_theme';

  function getTheme() {
    const saved = localStorage.getItem(THEME_KEY);
    return ['emerald', 'forest', 'olive'].includes(saved) ? saved : 'emerald';
  }

  function applyTheme(themeName) {
    const next = ['emerald', 'forest', 'olive'].includes(themeName) ? themeName : 'emerald';
    localStorage.setItem(THEME_KEY, next);
    document.body.classList.remove('theme-forest', 'theme-olive');
    if (next === 'forest') document.body.classList.add('theme-forest');
    if (next === 'olive') document.body.classList.add('theme-olive');
    const sel = document.getElementById('global-theme-select');
    if (sel && sel.value !== next) sel.value = next;
  }

  function ensureVoiceLoaded() {
    if (window.TheniVoice || document.getElementById('theni-voice-script')) return Promise.resolve();
    return new Promise((resolve) => {
      const s = document.createElement('script');
      s.id = 'theni-voice-script';
      s.src = 'js/voice.js';
      s.onload = () => resolve();
      s.onerror = () => resolve();
      document.head.appendChild(s);
    });
  }

  const SIDEBAR_GROUPS = [
    {
      titleKey: 'grp_main',
      items: [
        { href: 'index.html', icon: '🏠', labelKey: 'nav_home' },
        { href: 'farmer-dashboard.html', icon: '👨‍🌾', labelKey: 'nav_farmer_dash' }
      ]
    },
    {
      titleKey: 'grp_assist',
      items: [
        { href: 'crop-recommendation.html', icon: '🌱', labelKey: 'nav_crop_ai' },
        { href: 'disease-detection.html', icon: '🔬', labelKey: 'nav_disease_ai' },
        { href: 'soil-fertilizer.html', icon: '🧪', labelKey: 'nav_soil' },
        { href: 'chatbot.html', icon: '💬', labelKey: 'nav_chatbot' }
      ]
    },
    {
      titleKey: 'grp_info',
      items: [
        { href: 'weather.html', icon: '🌦️', labelKey: 'nav_weather' },
        { href: 'market.html', icon: '📊', labelKey: 'nav_market' },
        { href: 'major-crops.html', icon: '🌾', labelKey: 'nav_major_crops' },
        { href: 'schemes.html', icon: '🏛️', labelKey: 'nav_schemes' },
        { href: 'export-import.html', icon: '🚢', labelKey: 'nav_export_import' }
      ]
    },
    {
      titleKey: 'grp_support',
      items: [
        { href: 'farmer-assistance.html', icon: '🤝', labelKey: 'nav_farmer_assist' },
        { href: 'officer-dashboard.html', icon: '🧑‍🔬', labelKey: 'nav_officer_dash' }
      ]
    },
    {
      titleKey: 'grp_admin',
      items: [{ href: 'admin-dashboard.html', icon: '⚙️', labelKey: 'nav_admin_dash' }]
    }
  ];

  function getSession() {
    try {
      const raw = localStorage.getItem(SESSION_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return parsed && parsed.id ? parsed : null;
    } catch {
      return null;
    }
  }

  function saveSession(user) {
    if (!user) return;
    const safeSession = {
      id: user.id,
      role: user.role,
      name: user.name,
      phone: user.phone || '',
      email: user.email || '',
      locality_id: user.locality_id || 'theni',
      locality_name: user.locality_name || 'Theni',
      soil_type: user.soil_type || 'red_loam',
      farm_size_acres: user.farm_size_acres || 2,
      primary_crops: user.primary_crops || [],
      designation: user.designation || '',
      is_demo: Boolean(user.is_demo),
      session_token: user.session_token || '',
      logged_in_at: new Date().toISOString()
    };
    localStorage.setItem(SESSION_KEY, JSON.stringify(safeSession));
  }

  function clearSession() {
    localStorage.removeItem(SESSION_KEY);
  }

  function getSavedCrops() {
    try {
      return JSON.parse(localStorage.getItem(SAVED_CROPS_KEY) || '[]');
    } catch {
      return [];
    }
  }

  function saveCropRecommendation(item) {
    const existing = getSavedCrops().filter((x) => x.id !== item.id);
    existing.unshift({ ...item, saved_at: new Date().toISOString() });
    localStorage.setItem(SAVED_CROPS_KEY, JSON.stringify(existing.slice(0, 10)));
  }

  function getApiUrl(url) {
    if (!url.startsWith('/api')) return url;
    if (window.location.protocol === 'file:' || (window.location.port && window.location.port !== '3000')) {
      return `http://localhost:3000${url}`;
    }
    return url;
  }

  async function apiFetch(url, options = {}) {
    let res;
    const requestOptions = { ...options, headers: { ...(options.headers || {}) } };
    const session = getSession();
    if (session?.session_token && !requestOptions.headers.Authorization) {
      requestOptions.headers.Authorization = `Bearer ${session.session_token}`;
    }
    try {
      res = await fetch(getApiUrl(url), requestOptions);
    } catch {
      throw new Error(
        window.TheniI18n.getLang() === 'ta'
          ? 'சர்வரைத் தொடர்பு கொள்ள முடியவில்லை (http://localhost:3000). npm start இயக்கவும்.'
          : 'Cannot reach the Express backend (http://localhost:3000). Start the server with "npm start".'
      );
    }
    const data = await res.json().catch(() => ({ ok: false, error: 'Invalid server response' }));
    if (!res.ok) {
      const lang = window.TheniI18n.getLang();
      const msg = (lang === 'ta' && data.error_ta) ? data.error_ta : (data.error || `Request failed (${res.status})`);
      throw new Error(msg);
    }
    return data;
  }

  function showToast(message, duration = 3200) {
    let container = document.getElementById('toast-container');
    if (!container) {
      container = document.createElement('div');
      container.id = 'toast-container';
      container.className = 'toast-container';
      document.body.appendChild(container);
    }
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.textContent = message;
    container.appendChild(toast);
    setTimeout(() => toast.remove(), duration);
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function closeSidebar() {
    document.getElementById('app-sidebar')?.classList.remove('open');
    document.getElementById('sidebar-backdrop')?.classList.remove('open');
  }

  function renderSidebar() {
    const sidebar = document.getElementById('app-sidebar');
    if (!sidebar) return;
    const currentPath = window.location.pathname.split('/').pop() || 'index.html';

    sidebar.className = 'app-sidebar';
    sidebar.innerHTML = `
      <div class="sidebar-brand">
        <a href="index.html" class="brand-link">
          <div class="brand-mark">🌾</div>
          <div>
            <div class="brand-title" data-i18n="brand_title">THENI UZHAVU</div>
            <span class="brand-sub" data-i18n="brand_sub">AI SMART AGRICULTURE</span>
          </div>
        </a>
        <button type="button" class="sidebar-close-btn" id="sidebar-close-btn" aria-label="Close Menu">✕</button>
      </div>
      <div class="sidebar-scroll">
        ${SIDEBAR_GROUPS.map(
          (grp) => `
          <div class="sidebar-group-title" data-i18n="${grp.titleKey}"></div>
          <nav class="sidebar-nav">
            ${grp.items
              .map(
                (item) => `
              <a href="${item.href}" class="sidebar-item ${currentPath === item.href ? 'active' : ''}">
                <span class="sidebar-item-icon">${item.icon}</span>
                <span data-i18n="${item.labelKey}"></span>
              </a>`
              )
              .join('')}
          </nav>`
        ).join('')}
      </div>
      <div class="sidebar-footer-note" data-i18n="sidebar_footer"></div>
    `;

    let backdrop = document.getElementById('sidebar-backdrop');
    if (!backdrop) {
      backdrop = document.createElement('div');
      backdrop.id = 'sidebar-backdrop';
      backdrop.className = 'sidebar-backdrop';
      document.body.appendChild(backdrop);
    }

    document.getElementById('sidebar-close-btn')?.addEventListener('click', closeSidebar);
    backdrop.addEventListener('click', closeSidebar);
  }

  function renderHeader() {
    renderSidebar();
    const topbar = document.getElementById('site-topbar') || document.getElementById('site-header');
    if (!topbar) return;

    const session = getSession();
    let dashboardLink = 'login.html';
    if (session?.role === 'officer') dashboardLink = 'officer-dashboard.html';
    else if (session?.role === 'admin') dashboardLink = 'admin-dashboard.html';
    else if (session?.role === 'farmer') dashboardLink = 'farmer-dashboard.html';

    topbar.className = 'site-topbar';
    topbar.innerHTML = `
      <div class="topbar-left">
        <button type="button" class="mobile-menu-btn" id="mobile-menu-toggle" aria-label="Open Menu">☰</button>
        <span class="district-chip">📍 <span data-i18n="district_chip"></span></span>
      </div>

      <div class="topbar-actions">
        <select id="global-theme-select" class="theme-select-pill" aria-label="Colour Theme">
          <option value="emerald" data-i18n="theme_emerald">🌿 Emerald Harvest</option>
          <option value="forest" data-i18n="theme_forest">🌲 Western Ghats Forest</option>
          <option value="olive" data-i18n="theme_olive">🌾 Paddy Olive</option>
        </select>

        <button type="button" class="btn btn-sm btn-outline" id="global-voice-btn" data-i18n="voice_btn">🎙️ Voice</button>

        <div class="lang-switch-group" role="group" aria-label="Language Switcher">
          <button type="button" class="lang-pill" data-lang="en">English</button>
          <button type="button" class="lang-pill" data-lang="ta">தமிழ்</button>
        </div>

        <button type="button" class="icon-btn" id="notif-bell-btn" aria-label="Notifications">
          🔔<span class="notif-badge" id="notif-count-badge">0</span>
        </button>

        ${
          session
            ? `<a href="${dashboardLink}" class="btn btn-sm btn-outline" title="${escapeHtml(session.name)}">👤 ${escapeHtml(session.name.split(' ')[0])}</a>
               <button type="button" class="btn btn-sm btn-primary" id="global-logout-btn" data-i18n="nav_logout">Logout</button>`
            : `<a href="login.html" class="btn btn-sm btn-primary" data-i18n="nav_login">Farmer Login</a>`
        }
      </div>

      <div class="notif-drawer" id="notif-drawer">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
          <strong style="color:var(--green-900);" data-i18n="notif_title">Theni Advisories & Tips</strong>
          <button type="button" class="btn btn-sm btn-outline" id="notif-close-btn">✕</button>
        </div>
        <div id="notif-drawer-list" style="display:flex;flex-direction:column;gap:10px;"></div>
      </div>

      <div class="voice-drawer" id="voice-drawer">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
          <strong style="color:var(--green-900);" data-i18n="voice_panel_title">Voice Assistant (English & Tamil)</strong>
          <button type="button" class="btn btn-sm btn-outline" id="voice-drawer-close">✕</button>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px;">
          <button type="button" class="btn btn-sm btn-primary" id="gv-read-page" data-i18n="voice_read_page">🔊 Read This Page Aloud</button>
          <button type="button" class="btn btn-sm btn-outline" id="gv-tts-pause" style="display:none;">⏸️</button>
          <button type="button" class="btn btn-sm btn-outline" id="gv-tts-resume" style="display:none;">▶️</button>
          <button type="button" class="btn btn-sm btn-outline" id="gv-tts-stop" style="display:none;">⏹️</button>
        </div>
        <p style="font-size:0.8rem;color:var(--slate-600);margin-bottom:8px;" data-i18n="voice_nav_hint"></p>
        <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px;">
          <button type="button" class="voice-mic-btn" id="gv-mic-start" data-en="🎙️ Speak" data-ta="🎙️ பேசு">🎙️ Speak</button>
          <button type="button" class="btn btn-sm btn-outline" id="gv-mic-stop" style="display:none;" data-en="⏹️ Stop" data-ta="⏹️ நிறுத்து">⏹️ Stop</button>
          <button type="button" class="btn btn-sm btn-outline" id="gv-mic-retry" style="display:none;" data-en="🔄 Retry" data-ta="🔄 மீண்டும்">🔄 Retry</button>
        </div>
        <div id="gv-status" style="font-size:0.78rem;color:var(--slate-600);margin-bottom:8px;"></div>
        <form id="gv-form" style="display:flex;gap:6px;margin-bottom:8px;">
          <input type="text" id="gv-input" class="form-control" style="padding:7px 10px;min-height:36px;font-size:0.85rem;" data-placeholder-en="Speak or type command / question..." data-placeholder-ta="பக்கத்தின் பெயர் அல்லது கேள்வியைப் பேசுங்கள்..." />
          <button type="submit" class="btn btn-sm btn-primary" data-en="Go" data-ta="செல்">Go</button>
        </form>
        <div id="gv-reply" style="font-size:0.82rem;color:var(--slate-700);"></div>
      </div>
    `;

    const themeSel = document.getElementById('global-theme-select');
    if (themeSel) {
      themeSel.value = getTheme();
      themeSel.addEventListener('change', (e) => {
        applyTheme(e.target.value);
        showToast(
          window.TheniI18n.getLang() === 'ta'
            ? 'வண்ணத் தீம் மாற்றப்பட்டது'
            : 'Colour theme updated!'
        );
      });
    }

    topbar.querySelectorAll('.lang-pill[data-lang]').forEach((btn) => {
      btn.addEventListener('click', () => {
        window.TheniI18n.setLang(btn.getAttribute('data-lang'));
      });
    });

    document.getElementById('mobile-menu-toggle')?.addEventListener('click', () => {
      document.getElementById('app-sidebar')?.classList.toggle('open');
      document.getElementById('sidebar-backdrop')?.classList.toggle('open');
    });

    document.getElementById('notif-bell-btn')?.addEventListener('click', () => {
      document.getElementById('voice-drawer')?.classList.remove('open');
      document.getElementById('notif-drawer')?.classList.toggle('open');
    });

    document.getElementById('notif-close-btn')?.addEventListener('click', () => {
      document.getElementById('notif-drawer')?.classList.remove('open');
    });

    document.getElementById('global-voice-btn')?.addEventListener('click', () => {
      document.getElementById('notif-drawer')?.classList.remove('open');
      document.getElementById('voice-drawer')?.classList.toggle('open');
    });

    document.getElementById('voice-drawer-close')?.addEventListener('click', () => {
      document.getElementById('voice-drawer')?.classList.remove('open');
    });

    bindGlobalVoiceControls();

    document.getElementById('global-logout-btn')?.addEventListener('click', () => {
      clearSession();
      showToast(window.TheniI18n.getLang() === 'ta' ? 'வெளியேற்றப்பட்டது' : 'Logged out of demo session.');
      window.location.href = 'index.html';
    });

    loadHeaderNotifications();
  }

  function matchVoiceNavigation(text) {
    const q = text.toLowerCase();
    const routes = [
      { keys: ['weather', 'வானிலை', 'rain', 'மழை'], url: 'weather.html' },
      { keys: ['market', 'price', 'mandi', 'சந்தை', 'விலை'], url: 'market.html' },
      { keys: ['disease', 'leaf', 'நோய்', 'இலை'], url: 'disease-detection.html' },
      { keys: ['recommend', 'crop advice', 'பயிர் பரிந்துரை'], url: 'crop-recommendation.html' },
      { keys: ['major crop', 'banana', 'grape', 'cardamom', 'வாழை', 'திராட்சை', 'ஏலக்காய்', 'முக்கிய பயிர்'], url: 'major-crops.html' },
      { keys: ['soil', 'fertilizer', 'மண்', 'உரம்'], url: 'soil-fertilizer.html' },
      { keys: ['scheme', 'subsidy', 'திட்டம்', 'மானியம்'], url: 'schemes.html' },
      { keys: ['export', 'import', 'apeda', 'ஏற்றுமதி', 'இறக்குமதி'], url: 'export-import.html' },
      { keys: ['dashboard', 'முகப்பு'], url: 'farmer-dashboard.html' },
      { keys: ['officer', 'அலுவலர்'], url: 'officer-dashboard.html' },
      { keys: ['assistant', 'chat', 'உதவியாளர்'], url: 'chatbot.html' },
      { keys: ['assistance', 'help', 'உதவி மையம்'], url: 'farmer-assistance.html' },
      { keys: ['home', 'வீடு'], url: 'index.html' }
    ];
    return routes.find((r) => r.keys.some((k) => q.includes(k)))?.url || null;
  }

  function bindGlobalVoiceControls() {
    const setTtsBtns = (state) => {
      const p = document.getElementById('gv-tts-pause');
      const r = document.getElementById('gv-tts-resume');
      const s = document.getElementById('gv-tts-stop');
      if (!p || !r || !s) return;
      p.style.display = state === 'speaking' ? 'inline-flex' : 'none';
      r.style.display = state === 'paused' ? 'inline-flex' : 'none';
      s.style.display = state === 'speaking' || state === 'paused' ? 'inline-flex' : 'none';
    };

    document.getElementById('gv-read-page')?.addEventListener('click', async () => {
      await ensureVoiceLoaded();
      const lang = window.TheniI18n.getLang();
      const h1 = document.querySelector('main h1')?.textContent?.trim() || '';
      const sub = document.querySelector('main .page-hero p, main .hero p')?.textContent?.trim() || '';
      const guideText = Array.from(document.querySelectorAll('.guide-step-text'))
        .map((el) => el.textContent.trim())
        .join('. ');
      const fullText = [h1, sub, guideText].filter(Boolean).join('. ');
      const replyEl = document.getElementById('gv-reply');

      window.TheniVoice?.speakText(fullText, lang, {
        onStart: () => setTtsBtns('speaking'),
        onPause: () => setTtsBtns('paused'),
        onResume: () => setTtsBtns('speaking'),
        onEnd: () => setTtsBtns('idle'),
        onWarn: (m) => { if (replyEl) replyEl.innerHTML = `<div class="alert alert-warn">${escapeHtml(m)}</div>`; },
        onError: (m) => { if (replyEl) replyEl.innerHTML = `<div class="alert alert-error">${escapeHtml(m)}</div>`; }
      });
    });

    document.getElementById('gv-tts-pause')?.addEventListener('click', () => {
      window.TheniVoice?.pauseSpeaking();
      setTtsBtns('paused');
    });
    document.getElementById('gv-tts-resume')?.addEventListener('click', () => {
      window.TheniVoice?.resumeSpeaking();
      setTtsBtns('speaking');
    });
    document.getElementById('gv-tts-stop')?.addEventListener('click', () => {
      window.TheniVoice?.stopSpeaking();
      setTtsBtns('idle');
    });

    const startMic = async () => {
      await ensureVoiceLoaded();
      const lang = window.TheniI18n.getLang();
      const startBtn = document.getElementById('gv-mic-start');
      const stopBtn = document.getElementById('gv-mic-stop');
      const retryBtn = document.getElementById('gv-mic-retry');
      const statusEl = document.getElementById('gv-status');
      const inputEl = document.getElementById('gv-input');
      const replyEl = document.getElementById('gv-reply');

      if (!window.TheniVoice) return;
      window.TheniVoice.stopSpeaking();
      if (replyEl) replyEl.innerHTML = '';

      window.TheniVoice.startListening(lang, {
        onStart: () => {
          startBtn.classList.add('listening');
          startBtn.style.display = 'none';
          stopBtn.style.display = 'inline-flex';
          retryBtn.style.display = 'none';
          statusEl.textContent = lang === 'ta' ? '🔴 தமிழ் குரலைக் கேட்கிறது...' : '🔴 Listening in English...';
        },
        onResult: ({ finalText, interimText }) => {
          const t = finalText || interimText;
          if (t && inputEl) inputEl.value = t;
        },
        onError: (msg) => {
          if (replyEl) replyEl.innerHTML = `<div class="alert alert-warn">${escapeHtml(msg)}</div>`;
          retryBtn.style.display = 'inline-flex';
        },
        onEnd: () => {
          startBtn.classList.remove('listening');
          startBtn.style.display = 'inline-flex';
          stopBtn.style.display = 'none';
          statusEl.textContent = inputEl?.value
            ? lang === 'ta' ? '✅ உரையாக மாற்றப்பட்டது — "செல்" அழுத்தவும்' : '✅ Ready — click Go'
            : '';
        }
      });
    };

    document.getElementById('gv-mic-start')?.addEventListener('click', startMic);
    document.getElementById('gv-mic-retry')?.addEventListener('click', startMic);
    document.getElementById('gv-mic-stop')?.addEventListener('click', () => window.TheniVoice?.stopListening());

    document.getElementById('gv-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      await ensureVoiceLoaded();
      const lang = window.TheniI18n.getLang();
      const inputEl = document.getElementById('gv-input');
      const replyEl = document.getElementById('gv-reply');
      const text = (inputEl?.value || '').trim();
      if (!text) return;

      const targetUrl = matchVoiceNavigation(text);
      if (targetUrl) {
        window.location.href = targetUrl;
        return;
      }

      replyEl.innerHTML = `<div class="alert alert-info">⏳ ${lang === 'ta' ? 'பதில் தயாராகிறது...' : 'Checking answer...'}</div>`;
      try {
        const res = await apiFetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ message: text, language: /[\u0B80-\u0BFF]/.test(text) ? 'ta' : lang, locality_id: 'theni' })
        });
        const out = res.mode === 'live-ai' ? res.reply : `${lang === 'ta' ? res.message_ta : res.message_en} ${res.referenceSnippet || ''}`;
        replyEl.innerHTML = `<div class="alert alert-success" style="flex-direction:column;gap:6px;"><div>${escapeHtml(out)}</div></div>`;
        window.TheniVoice?.speakText(out, lang, {
          onStart: () => setTtsBtns('speaking'),
          onEnd: () => setTtsBtns('idle')
        });
      } catch (err) {
        replyEl.innerHTML = `<div class="alert alert-error">${escapeHtml(err.message)}</div>`;
      }
    });
  }

  async function loadHeaderNotifications() {
    try {
      const data = await apiFetch('/api/notifications');
      const items = data.notifications || [];
      const badge = document.getElementById('notif-count-badge');
      const listEl = document.getElementById('notif-drawer-list');
      if (badge) badge.textContent = String(items.length);
      if (listEl) {
        if (!items.length) {
          listEl.innerHTML = `<p style="color:var(--slate-500);font-size:0.88rem;" data-i18n="notif_empty"></p>`;
        } else {
          listEl.innerHTML = items
            .slice(0, 5)
            .map(
              (n) => `
            <div style="padding:10px 12px;border-radius:10px;background:var(--green-50);border:1px solid var(--green-100);">
              <div style="display:flex;justify-content:space-between;gap:6px;margin-bottom:4px;">
                <span class="badge badge-green">${escapeHtml(n.type)}</span>
                <span style="font-size:0.74rem;color:var(--slate-500);">${escapeHtml(n.locality)}</span>
              </div>
              <div style="font-weight:700;font-size:0.88rem;color:var(--green-950);margin-bottom:3px;">${escapeHtml(window.TheniI18n.pick(n, 'title'))}</div>
              <div style="font-size:0.82rem;color:var(--slate-700);">${escapeHtml(window.TheniI18n.pick(n, 'message'))}</div>
            </div>`
            )
            .join('');
        }
      }
    } catch (err) {
      const listEl = document.getElementById('notif-drawer-list');
      if (listEl) {
        listEl.innerHTML = `<div class="alert alert-error" style="font-size:0.84rem;">${escapeHtml(err.message || 'Unable to load notifications.')}</div>`;
      }
    }
  }

  function renderFooter() {
    const footer = document.getElementById('site-footer');
    if (!footer) return;
    footer.className = 'site-footer';
    footer.innerHTML = `
      <div class="container">
        <div class="footer-grid">
          <div>
            <h4>🌾 <span data-i18n="brand_title">THENI UZHAVU</span> – <span data-i18n="brand_sub">AI SMART AGRICULTURE</span></h4>
            <p style="font-size:0.86rem;line-height:1.65;" data-i18n="footer_about"></p>
            <p style="font-size:0.76rem;margin-top:10px;color:rgba(255,255,255,0.72);" data-i18n="footer_disclaimer"></p>
          </div>
          <div>
            <h4 data-i18n="grp_assist">Farming Assistance</h4>
            <ul class="footer-links">
              <li><a href="crop-recommendation.html" data-i18n="nav_crop_ai">AI Crop Recommendation</a></li>
              <li><a href="disease-detection.html" data-i18n="nav_disease_ai">Crop Disease Detection</a></li>
              <li><a href="soil-fertilizer.html" data-i18n="nav_soil">Soil & Fertilizer Guidance</a></li>
              <li><a href="chatbot.html" data-i18n="nav_chatbot">AI Agriculture Assistant</a></li>
            </ul>
          </div>
          <div>
            <h4 data-i18n="grp_info">Agriculture Information</h4>
            <ul class="footer-links">
              <li><a href="weather.html" data-i18n="nav_weather">Weather Information</a></li>
              <li><a href="market.html" data-i18n="nav_market">Theni Market Prices</a></li>
              <li><a href="major-crops.html" data-i18n="nav_major_crops">Major Crops in Theni</a></li>
              <li><a href="schemes.html" data-i18n="nav_schemes">Government Schemes</a></li>
              <li><a href="export-import.html" data-i18n="nav_export_import">Export & Import</a></li>
            </ul>
          </div>
          <div>
            <h4 data-i18n="grp_support">Support & Access</h4>
            <ul class="footer-links">
              <li><a href="farmer-dashboard.html" data-i18n="nav_farmer_dash">Farmer Dashboard</a></li>
              <li><a href="farmer-assistance.html" data-i18n="nav_farmer_assist">Farmer Assistance</a></li>
              <li><a href="officer-dashboard.html" data-i18n="nav_officer_dash">Agricultural Officer</a></li>
              <li><a href="login.html" data-i18n="nav_login">Farmer Login</a></li>
            </ul>
          </div>
        </div>
        <div class="footer-bottom">
          <span data-en="© 2026 THENI UZHAVU – AI Smart Agriculture (Theni District, Tamil Nadu)" data-ta="© 2026 தேனி உழவு – AI ஸ்மார்ட் வேளாண்மை (தேனி மாவட்டம், தமிழ்நாடு)"></span>
          <span data-en="Smart Farming. Smarter Theni." data-ta="ஸ்மார்ட் விவசாயம். வளமான தேனி."></span>
        </div>
      </div>
    `;
  }

  function renderFarmerGuide(containerId, guide) {
    const el = document.getElementById(containerId);
    if (!el || !guide) return;
    const lang = window.TheniI18n.getLang();
    const steps = [
      { k: 'guide_what', text: lang === 'ta' ? guide.what_ta : guide.what_en },
      { k: 'guide_why', text: lang === 'ta' ? guide.why_ta : guide.why_en },
      { k: 'guide_how', text: lang === 'ta' ? guide.how_ta : guide.how_en },
      { k: 'guide_result', text: lang === 'ta' ? guide.result_ta : guide.result_en }
    ];
    el.className = 'farmer-guide-strip';
    el.innerHTML = steps
      .map(
        (s) => `
      <div class="guide-step-card">
        <div class="guide-step-label" data-i18n="${s.k}">${window.TheniI18n.t(s.k)}</div>
        <div class="guide-step-text">${escapeHtml(s.text)}</div>
      </div>`
      )
      .join('');
  }

  document.addEventListener('DOMContentLoaded', () => {
    applyTheme(getTheme());
    ensureVoiceLoaded();
    renderHeader();
    renderFooter();
    window.TheniI18n.applyTranslations();
    window.addEventListener('theni:langchange', () => {
      loadHeaderNotifications();
    });
  });

  window.TheniApp = {
    getSession,
    saveSession,
    clearSession,
    getSavedCrops,
    saveCropRecommendation,
    getApiUrl,
    apiFetch,
    showToast,
    escapeHtml,
    renderHeader,
    loadHeaderNotifications,
    renderFarmerGuide
  };
})();
