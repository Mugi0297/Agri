(function () {
  const GUIDE = {
    what_en: 'Central panel to add schemes, update demo reference prices, and manage notifications.',
    what_ta: 'அரசு திட்டங்கள், குறிப்பு சந்தை விலைகள் மற்றும் அறிவிப்புகளை நிர்வகிக்கும் மையப் பகுதி.',
    why_en: 'Keeps Theni District agricultural data accurate and up to date.',
    why_ta: 'தேனி மாவட்ட வேளாண் தகவல்கள் எப்போதும் சரியாகவும் புதுப்பிக்கப்பட்டதாகவும் இருக்கும்.',
    how_en: 'Edit reference prices, delete old alerts, or submit the Add Scheme form.',
    how_ta: 'விலைகளைத் திருத்தவும், பழைய அறிவிப்புகளை நீக்கவும் அல்லது புதிய திட்டத்தைச் சேர்க்கவும்.',
    result_en: 'Changes save to server JSON files and reflect immediately across all pages.',
    result_ta: 'மாற்றங்கள் சர்வர் JSON கோப்பில் சேமிக்கப்பட்டு அனைத்து பக்கங்களிலும் உடனடியாகத் தெரியும்.'
  };

  function renderAdminBadge() {
    const el = document.getElementById('admin-role-badge');
    if (!el) return;
    const lang = window.TheniI18n.getLang();
    const s = window.TheniApp.getSession();
    if (s && s.role === 'admin') {
      el.innerHTML = `<span class="badge badge-green">${lang === 'ta' ? 'நிர்வாகி' : 'Admin'}: ${window.TheniApp.escapeHtml(s.name)}</span>`;
    } else {
      el.innerHTML = `<button type="button" id="quick-admin-demo" class="btn btn-gold btn-sm">${lang === 'ta' ? 'மாதிரி நிர்வாகியாக உள்நுழைக' : 'Sign in as Demo Admin'}</button>`;
      document.getElementById('quick-admin-demo')?.addEventListener('click', async () => {
        try {
          const res = await window.TheniApp.apiFetch('/api/auth/demo-login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ role: 'admin' })
          });
          window.TheniApp.saveSession(res.user);
          window.TheniApp.renderHeader();
          window.TheniI18n.applyTranslations();
          renderAdminBadge();
          window.TheniApp.showToast(lang === 'ta' ? `${res.user.name} ஆக உள்நுழைந்தீர்கள்` : `Signed in as ${res.user.name}`);
        } catch (err) {
          window.TheniApp.showToast(err.message);
        }
      });
    }
  }

  async function loadOverview() {
    const lang = window.TheniI18n.getLang();
    try {
      const data = await window.TheniApp.apiFetch('/api/admin/overview');
      const s = data.stats;
      document.getElementById('admin-stats-grid').innerHTML = `
        <div class="stat-card"><div class="stat-label">${lang === 'ta' ? 'பதிவு செய்த கணக்குகள்' : 'Registered Accounts'}</div><div class="stat-value">${s.total_users}</div></div>
        <div class="stat-card"><div class="stat-label">${lang === 'ta' ? 'உதவி கோரிக்கைகள் (நிலுவை)' : 'Assistance Requests (Pending)'}</div><div class="stat-value">${s.total_requests} (${s.pending_requests})</div></div>
        <div class="stat-card"><div class="stat-label">${lang === 'ta' ? 'அரசு திட்டங்கள்' : 'Active Govt. Schemes'}</div><div class="stat-value">${s.schemes_count}</div></div>
        <div class="stat-card"><div class="stat-label">${lang === 'ta' ? 'தேனி பகுதிகள் / பயிர்கள்' : 'Theni Localities / Crops'}</div><div class="stat-value">${s.localities_count} / ${s.crops_count}</div></div>
      `;

      const roleText = {
        farmer: lang === 'ta' ? 'விவசாயி' : 'FARMER',
        officer: lang === 'ta' ? 'அலுவலர்' : 'OFFICER',
        admin: lang === 'ta' ? 'நிர்வாகி' : 'ADMIN'
      };

      document.getElementById('admin-users-tbody').innerHTML = (data.users || [])
        .map(
          (u) => `
          <tr>
            <td><strong>${window.TheniApp.escapeHtml(u.name)}</strong></td>
            <td><span class="badge ${u.role === 'admin' ? 'badge-red' : u.role === 'officer' ? 'badge-blue' : 'badge-green'}">${roleText[u.role] || u.role.toUpperCase()}</span></td>
            <td>${window.TheniApp.escapeHtml(u.locality_name)}</td>
            <td>${window.TheniApp.escapeHtml(u.phone)}</td>
            <td>${u.is_demo ? (lang === 'ta' ? 'மாதிரி' : 'Demo') : (lang === 'ta' ? 'பதிவு செய்தவர்' : 'Registered')}</td>
          </tr>`
        )
        .join('');
    } catch (err) {
      document.getElementById('admin-stats-grid').innerHTML = `<div class="alert alert-error" style="grid-column:1/-1;">${window.TheniApp.escapeHtml(err.message)}</div>`;
    }
  }

  async function loadNotifications() {
    const list = document.getElementById('admin-notifications-list');
    if (!list) return;
    const lang = window.TheniI18n.getLang();
    try {
      const data = await window.TheniApp.apiFetch('/api/notifications');
      const items = data.notifications || [];
      if (!items.length) {
        list.innerHTML = `<p style="color:var(--slate-500);">${lang === 'ta' ? 'அறிவிப்புகள் இல்லை.' : 'No notifications.'}</p>`;
        return;
      }
      list.innerHTML = items
        .map(
          (n) => `
          <div style="padding:10px 12px;border:1px solid var(--slate-200);border-radius:10px;display:flex;justify-content:space-between;align-items:flex-start;gap:10px;">
            <div>
              <span class="badge badge-green">${window.TheniApp.escapeHtml(n.type)}</span>
              <span style="font-size:0.78rem;color:var(--slate-500);margin-left:6px;">${window.TheniApp.escapeHtml(n.locality)}</span>
              <div style="font-weight:700;font-size:0.9rem;margin-top:4px;">${window.TheniApp.escapeHtml(window.TheniI18n.pick(n, 'title'))}</div>
              <div style="font-size:0.82rem;color:var(--slate-600);">${window.TheniApp.escapeHtml(window.TheniI18n.pick(n, 'message'))}</div>
            </div>
            <button type="button" class="btn btn-sm btn-danger del-notif-btn" data-id="${n.id}">${lang === 'ta' ? 'நீக்கு' : 'Delete'}</button>
          </div>`
        )
        .join('');

      list.querySelectorAll('.del-notif-btn').forEach((btn) => {
        btn.addEventListener('click', async () => {
          try {
            await window.TheniApp.apiFetch(`/api/admin/notifications/${btn.getAttribute('data-id')}`, {
              method: 'DELETE'
            });
            window.TheniApp.showToast(lang === 'ta' ? 'அறிவிப்பு நீக்கப்பட்டது' : 'Notification deleted.');
            window.TheniApp.loadHeaderNotifications();
            loadNotifications();
            loadOverview();
          } catch (err) {
            window.TheniApp.showToast(err.message);
          }
        });
      });
    } catch (err) {
      list.innerHTML = `<div class="alert alert-error">${window.TheniApp.escapeHtml(err.message)}</div>`;
    }
  }

  async function loadMarketEditor() {
    const tbody = document.getElementById('admin-market-tbody');
    if (!tbody) return;
    const lang = window.TheniI18n.getLang();
    try {
      const data = await window.TheniApp.apiFetch('/api/market-prices');
      const rates = (data.rates || []).slice(0, 8);
      tbody.innerHTML = rates
        .map(
          (r) => `
          <tr>
            <td>${window.TheniApp.escapeHtml(lang === 'ta' ? r.market_ta : r.market_en)}</td>
            <td><strong>${window.TheniApp.escapeHtml(lang === 'ta' ? r.commodity_ta : r.commodity_en)}</strong> <small>(${window.TheniApp.escapeHtml(lang === 'ta' ? (r.unit_ta || r.unit) : (r.unit_en || r.unit))})</small></td>
            <td><input type="number" class="form-control mkt-min" data-id="${r.id}" value="${r.min_price}" style="width:90px;padding:6px 8px;" /></td>
            <td><input type="number" class="form-control mkt-modal" data-id="${r.id}" value="${r.modal_price}" style="width:90px;padding:6px 8px;" /></td>
            <td><input type="number" class="form-control mkt-max" data-id="${r.id}" value="${r.max_price}" style="width:90px;padding:6px 8px;" /></td>
            <td><button type="button" class="btn btn-sm btn-outline mkt-save-btn" data-id="${r.id}">${lang === 'ta' ? 'புதுப்பி' : 'Update'}</button></td>
          </tr>`
        )
        .join('');

      tbody.querySelectorAll('.mkt-save-btn').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const id = btn.getAttribute('data-id');
          const min_price = tbody.querySelector(`.mkt-min[data-id="${id}"]`).value;
          const modal_price = tbody.querySelector(`.mkt-modal[data-id="${id}"]`).value;
          const max_price = tbody.querySelector(`.mkt-max[data-id="${id}"]`).value;
          try {
            await window.TheniApp.apiFetch(`/api/admin/market-reference/${id}`, {
              method: 'PATCH',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ min_price, modal_price, max_price })
            });
            window.TheniApp.showToast(lang === 'ta' ? 'குறிப்பு விலை புதுப்பிக்கப்பட்டது!' : 'Reference rate updated!');
          } catch (err) {
            window.TheniApp.showToast(err.message);
          }
        });
      });
    } catch (err) {
      tbody.innerHTML = `<tr><td colspan="6"><div class="alert alert-error">${window.TheniApp.escapeHtml(err.message)}</div></td></tr>`;
    }
  }

  function refreshAll() {
    window.TheniApp.renderFarmerGuide('admin-guide', GUIDE);
    renderAdminBadge();
    loadOverview();
    loadNotifications();
    loadMarketEditor();
  }

  document.addEventListener('DOMContentLoaded', () => {
    refreshAll();
    window.addEventListener('theni:langchange', refreshAll);

    document.getElementById('admin-scheme-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const lang = window.TheniI18n.getLang();
      const payload = {
        category: document.getElementById('sch-cat').value,
        apply_where_en: document.getElementById('sch-office').value.trim(),
        name_en: document.getElementById('sch-name-en').value.trim(),
        name_ta: document.getElementById('sch-name-ta').value.trim(),
        subsidy_en: document.getElementById('sch-subsidy-en').value.trim(),
        relevance_theni_en: document.getElementById('sch-rel-en').value.trim()
      };
      try {
        await window.TheniApp.apiFetch('/api/admin/schemes', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        window.TheniApp.showToast(lang === 'ta' ? 'புதிய திட்டம் சேர்க்கப்பட்டது!' : 'New scheme published to Schemes page!');
        e.target.reset();
        loadOverview();
      } catch (err) {
        window.TheniApp.showToast(err.message);
      }
    });
  });
})();
