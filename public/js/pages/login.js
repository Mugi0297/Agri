(function () {
  const GUIDE = {
    what_en: 'Register your Theni farm profile or sign in to access personalized dashboards.',
    what_ta: 'உங்கள் தேனி பண்ணை சுயவிவரத்தைப் பதிவு செய்ய அல்லது உள்நுழைய உதவுகிறது.',
    why_en: 'Saves your taluk, soil type, and assistance tickets in one personal workspace.',
    why_ta: 'உங்கள் வட்டாரம், மண் வகை மற்றும் உதவி கோரிக்கைகளை ஒரே இடத்தில் சேமிக்கிறது.',
    how_en: 'Click any 1-click Demo button, sign in, or fill out the New Farmer form.',
    how_ta: 'மாதிரி உள்நுழைவு பொத்தானை அழுத்தவும் அல்லது புதிய விவசாயி படிவத்தை நிரப்பவும்.',
    result_en: 'Instant access to Farmer, Agricultural Officer, or Admin dashboard.',
    result_ta: 'விவசாயி, வேளாண் அலுவலர் அல்லது நிர்வாகி முகப்பு உடனடியாகத் திறக்கும்.'
  };

  function dashboardUrlForRole(role) {
    if (role === 'officer') return 'officer-dashboard.html';
    if (role === 'admin') return 'admin-dashboard.html';
    return 'farmer-dashboard.html';
  }

  function redirectByRole(role) {
    window.location.href = dashboardUrlForRole(role);
  }

  function normalizePhone(raw) {
    let digits = String(raw || '').replace(/[^\d]/g, '');
    if (digits.length === 12 && digits.startsWith('91')) digits = digits.slice(2);
    else if (digits.length === 11 && digits.startsWith('0')) digits = digits.slice(1);
    return digits;
  }

  function renderActiveSessionBanner() {
    const banner = document.getElementById('active-session-banner');
    if (!banner) return;
    const session = window.TheniApp.getSession();
    if (!session) {
      banner.style.display = 'none';
      return;
    }
    const lang = window.TheniI18n.getLang();
    const dashUrl = dashboardUrlForRole(session.role);
    banner.style.display = 'block';
    banner.innerHTML = `
      <div class="alert alert-success" style="justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;">
        <div>
          <strong>${lang === 'ta' ? 'தற்போது உள்நுழைந்துள்ளீர்கள்:' : 'Currently signed in:'}</strong>
          ${window.TheniApp.escapeHtml(session.name)}
          <span class="badge badge-green" style="margin-left:6px;">${window.TheniApp.escapeHtml(session.role.toUpperCase())}</span>
          <span style="margin-left:6px;">📍 ${window.TheniApp.escapeHtml(session.locality_name || 'Theni')}</span>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <a href="${dashUrl}" class="btn btn-sm btn-primary">${lang === 'ta' ? 'முகப்பிற்குச் செல்ல' : 'Go to Dashboard →'}</a>
          <button type="button" id="banner-logout-btn" class="btn btn-sm btn-outline">${lang === 'ta' ? 'வெளியேறு' : 'Sign Out'}</button>
        </div>
      </div>`;

    document.getElementById('banner-logout-btn')?.addEventListener('click', () => {
      window.TheniApp.clearSession();
      window.TheniApp.renderHeader();
      window.TheniI18n.applyTranslations();
      renderActiveSessionBanner();
      window.TheniApp.showToast(lang === 'ta' ? 'வெளியேற்றப்பட்டது' : 'Signed out.');
    });
  }

  async function loadLocalities() {
    const select = document.getElementById('reg-locality');
    if (!select) return;
    const prevValue = select.value;
    try {
      const data = await window.TheniApp.apiFetch('/api/localities');
      const lang = window.TheniI18n.getLang();
      select.innerHTML = (data.localities || [])
        .map((l) => `<option value="${l.id}">${lang === 'ta' ? l.name_ta : l.name_en}</option>`)
        .join('');
      if (prevValue && select.querySelector(`option[value="${prevValue}"]`)) {
        select.value = prevValue;
      }
    } catch {
      select.innerHTML = `<option value="theni">Theni (Allinagaram)</option>`;
    }
  }

  async function loadDemoAccounts() {
    const grid = document.getElementById('demo-accounts-grid');
    if (!grid) return;
    const lang = window.TheniI18n.getLang();
    try {
      const data = await window.TheniApp.apiFetch('/api/auth/demo-accounts');
      const roleLabels = {
        farmer: lang === 'ta' ? 'விவசாயி' : 'FARMER',
        officer: lang === 'ta' ? 'அலுவலர்' : 'OFFICER',
        admin: lang === 'ta' ? 'நிர்வாகி' : 'ADMIN'
      };
      grid.innerHTML = (data.accounts || [])
        .map((acc) => {
          const roleBadge =
            acc.role === 'admin' ? 'badge-red' : acc.role === 'officer' ? 'badge-blue' : 'badge-green';
          return `
            <div class="card" style="padding:15px;display:flex;flex-direction:column;justify-content:space-between;gap:10px;">
              <div>
                <span class="badge ${roleBadge}" style="margin-bottom:8px;">${roleLabels[acc.role] || acc.role.toUpperCase()}</span>
                <h4 style="font-size:0.96rem;color:var(--green-950);">${window.TheniApp.escapeHtml(acc.name)}</h4>
                <p style="font-size:0.81rem;color:var(--slate-600);margin-top:3px;">📍 ${window.TheniApp.escapeHtml(acc.locality_name)}</p>
                <p style="font-size:0.77rem;color:var(--slate-500);margin-top:3px;">📱 ${window.TheniApp.escapeHtml(acc.phone)}</p>
              </div>
              <div style="display:flex;gap:6px;flex-wrap:wrap;">
                <button type="button" class="btn btn-sm btn-primary demo-login-btn" data-id="${acc.id}" style="flex:1;">
                  ${lang === 'ta' ? 'உள்நுழைவு' : 'Sign In'} →
                </button>
                <button type="button" class="btn btn-sm btn-outline demo-fill-btn" data-phone="${window.TheniApp.escapeHtml(acc.phone)}">
                  ${lang === 'ta' ? 'நிரப்பு' : 'Fill'}
                </button>
              </div>
            </div>`;
        })
        .join('');

      grid.querySelectorAll('.demo-login-btn').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const id = btn.getAttribute('data-id');
          btn.disabled = true;
          try {
            const res = await window.TheniApp.apiFetch('/api/auth/demo-login', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ id })
            });
            window.TheniApp.saveSession(res.user);
            window.TheniApp.showToast(
              lang === 'ta' ? `${res.user.name} ஆக உள்நுழைந்தீர்கள்` : `Signed in as ${res.user.name}`
            );
            redirectByRole(res.user.role);
          } catch (err) {
            window.TheniApp.showToast(err.message);
            btn.disabled = false;
          }
        });
      });

      grid.querySelectorAll('.demo-fill-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          document.getElementById('login-identifier').value = btn.getAttribute('data-phone');
          document.getElementById('login-password').value = 'Theni@2026';
          document.getElementById('login-identifier').focus();
          window.TheniApp.showToast(
            lang === 'ta' ? 'மாதிரி விவரங்கள் நிரப்பப்பட்டன. உள்நுழைக அழுத்தவும்.' : 'Demo credentials filled. Click Sign In.'
          );
        });
      });
    } catch (err) {
      grid.innerHTML = `<div class="alert alert-error" style="grid-column:1/-1;">${window.TheniApp.escapeHtml(err.message)}</div>`;
    }
  }

  function refreshAll() {
    window.TheniApp.renderFarmerGuide('login-guide', GUIDE);
    renderActiveSessionBanner();
    loadLocalities();
    loadDemoAccounts();
  }

  document.addEventListener('DOMContentLoaded', () => {
    refreshAll();
    window.addEventListener('theni:langchange', refreshAll);

    document.querySelectorAll('.toggle-pw-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const input = document.getElementById(btn.getAttribute('data-target'));
        if (!input) return;
        input.type = input.type === 'password' ? 'text' : 'password';
        btn.textContent = input.type === 'password' ? '👁️' : '🙈';
      });
    });

    document.getElementById('login-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const lang = window.TheniI18n.getLang();
      const errBox = document.getElementById('login-error');
      const okBox = document.getElementById('login-success');
      const btn = document.getElementById('login-submit-btn');
      errBox.style.display = 'none';
      okBox.style.display = 'none';

      const identifier = document.getElementById('login-identifier').value.trim();
      const password = document.getElementById('login-password').value;

      if (!identifier || !password) {
        errBox.textContent =
          lang === 'ta'
            ? 'கைபேசி எண்/மின்னஞ்சல் மற்றும் கடவுச்சொல்லை உள்ளிடவும்.'
            : 'Please enter both mobile number/email and password.';
        errBox.style.display = 'flex';
        return;
      }

      btn.disabled = true;
      btn.textContent = lang === 'ta' ? 'உள்நுழைகிறது...' : 'Signing in...';

      try {
        const res = await window.TheniApp.apiFetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ identifier, password })
        });
        window.TheniApp.saveSession(res.user);
        okBox.textContent =
          lang === 'ta'
            ? `நல்வரவு, ${res.user.name}! முகப்பிற்குச் செல்கிறது...`
            : `Welcome back, ${res.user.name}! Redirecting to dashboard...`;
        okBox.style.display = 'flex';
        setTimeout(() => redirectByRole(res.user.role), 350);
      } catch (err) {
        errBox.textContent = err.message;
        errBox.style.display = 'flex';
        btn.disabled = false;
        btn.textContent = lang === 'ta' ? 'உள்நுழைக' : 'Sign In';
      }
    });

    document.getElementById('register-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const lang = window.TheniI18n.getLang();
      const errBox = document.getElementById('register-error');
      const okBox = document.getElementById('register-success');
      const btn = document.getElementById('register-submit-btn');
      errBox.style.display = 'none';
      okBox.style.display = 'none';

      const name = document.getElementById('reg-name').value.trim();
      const cleanPhone = normalizePhone(document.getElementById('reg-phone').value.trim());
      const email = document.getElementById('reg-email').value.trim();
      const password = document.getElementById('reg-password').value;
      const locality_id = document.getElementById('reg-locality').value || 'theni';

      if (name.length < 2) {
        errBox.textContent =
          lang === 'ta' ? 'முழு பெயர் குறைந்தது 2 எழுத்துகள் இருக்க வேண்டும்.' : 'Please enter your full name (at least 2 characters).';
        errBox.style.display = 'flex';
        return;
      }
      if (!/^\d{10}$/.test(cleanPhone)) {
        errBox.textContent =
          lang === 'ta' ? 'சரியான 10 இலக்க கைபேசி எண்ணை உள்ளிடவும் (எ.கா. 9876543210).' : 'Please enter a valid 10-digit mobile number (e.g. 9876543210).';
        errBox.style.display = 'flex';
        return;
      }
      if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        errBox.textContent =
          lang === 'ta' ? 'சரியான மின்னஞ்சல் முகவரியை உள்ளிடவும்.' : 'Please enter a valid email address or leave email blank.';
        errBox.style.display = 'flex';
        return;
      }
      if (password.length < 6) {
        errBox.textContent =
          lang === 'ta' ? 'கடவுச்சொல் குறைந்தது 6 எழுத்துகள் இருக்க வேண்டும்.' : 'Password must be at least 6 characters long.';
        errBox.style.display = 'flex';
        return;
      }

      const payload = {
        name,
        phone: cleanPhone,
        locality_id,
        soil_type: document.getElementById('reg-soil').value,
        farm_size_acres: document.getElementById('reg-acres').value,
        primary_crops: document.getElementById('reg-crops').value,
        email,
        password
      };

      btn.disabled = true;
      btn.textContent = lang === 'ta' ? 'பதிவு செய்கிறது...' : 'Registering...';

      try {
        const res = await window.TheniApp.apiFetch('/api/auth/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        window.TheniApp.saveSession(res.user);
        okBox.textContent =
          lang === 'ta'
            ? `${res.user.name} கணக்கு பதிவு செய்யப்பட்டது! முகப்பிற்குச் செல்கிறது...`
            : `Account registered for ${res.user.name}! Redirecting...`;
        okBox.style.display = 'flex';
        setTimeout(() => redirectByRole(res.user.role), 400);
      } catch (err) {
        errBox.textContent = err.message;
        errBox.style.display = 'flex';
        btn.disabled = false;
        btn.textContent = lang === 'ta' ? 'விவசாயி கணக்கை பதிவு செய்க' : 'Register Theni Farmer Account';
      }
    });
  });
})();
