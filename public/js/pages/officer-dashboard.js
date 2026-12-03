(function () {
  const GUIDE = {
    what_en: 'Allows Agricultural Officers to answer farmer requests and publish block advisories.',
    what_ta: 'வேளாண் அலுவலர்கள் விவசாயிகளின் கோரிக்கைகளுக்கு பதில் அளிக்கவும் ஆலோசனை வெளியிடவும் உதவும்.',
    why_en: 'Connects field extension staff directly with farmers in every Theni taluk.',
    why_ta: 'தேனி மாவட்டத்தின் அனைத்து வட்டார விவசாயிகளுக்கும் விரைவான கள உதவி கிடைக்கும்.',
    how_en: 'Filter requests by taluk/status, write a remedy, and click Save Response.',
    how_ta: 'பகுதி/நிலை அடிப்படையில் வடிகட்டி, தீர்வை எழுதி சேமிக்கவும்.',
    result_en: 'Farmers immediately see updated ticket status and official advisories.',
    result_ta: 'விவசாயிகள் தங்கள் முகப்பில் உடனடியாக பதிலைப் பார்க்க முடியும்.'
  };

  function getOfficerName() {
    const s = window.TheniApp.getSession();
    if (s && (s.role === 'officer' || s.role === 'admin')) return s.name;
    return 'Dr. Aravindhan S. (ADA Theni - Demo)';
  }

  function renderOfficerBadge() {
    const el = document.getElementById('officer-role-badge');
    if (!el) return;
    const lang = window.TheniI18n.getLang();
    const s = window.TheniApp.getSession();
    if (s && s.role === 'officer') {
      el.innerHTML = `<span class="badge badge-green">${lang === 'ta' ? 'அலுவலர்' : 'Officer'}: ${window.TheniApp.escapeHtml(s.name)}</span>`;
    } else {
      el.innerHTML = `<button type="button" id="quick-officer-demo" class="btn btn-gold btn-sm">${lang === 'ta' ? 'மாதிரி அலுவலராக உள்நுழைக' : 'Sign in as Demo Officer'}</button>`;
      document.getElementById('quick-officer-demo')?.addEventListener('click', async () => {
        try {
          const res = await window.TheniApp.apiFetch('/api/auth/demo-login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ role: 'officer' })
          });
          window.TheniApp.saveSession(res.user);
          window.TheniApp.renderHeader();
          window.TheniI18n.applyTranslations();
          renderOfficerBadge();
          window.TheniApp.showToast(lang === 'ta' ? `${res.user.name} ஆக உள்நுழைந்தீர்கள்` : `Signed in as ${res.user.name}`);
        } catch (err) {
          window.TheniApp.showToast(err.message);
        }
      });
    }
  }

  async function loadLocalitiesFilter() {
    const select = document.getElementById('off-filter-locality');
    if (!select) return;
    const prev = select.value || 'all';
    const lang = window.TheniI18n.getLang();
    try {
      const data = await window.TheniApp.apiFetch('/api/localities');
      select.innerHTML =
        `<option value="all">${lang === 'ta' ? 'அனைத்து தேனி பகுதிகள்' : 'All Theni Blocks'}</option>` +
        (data.localities || [])
          .map((l) => `<option value="${l.id}">${lang === 'ta' ? l.name_ta : l.name_en}</option>`)
          .join('');
      select.value = prev;
    } catch {
      select.innerHTML = `<option value="all">${lang === 'ta' ? 'அனைத்து தேனி பகுதிகள்' : 'All Theni Blocks'}</option>`;
    }
  }

  async function loadRequests() {
    const container = document.getElementById('officer-requests-container');
    if (!container) return;
    const lang = window.TheniI18n.getLang();
    const loc = document.getElementById('off-filter-locality')?.value || 'all';
    const status = document.getElementById('off-filter-status')?.value || 'all';

    try {
      const allData = await window.TheniApp.apiFetch('/api/requests');
      const all = allData.requests || [];
      document.getElementById('off-stat-total').textContent = String(all.length);
      document.getElementById('off-stat-pending').textContent = String(all.filter((r) => r.status === 'pending').length);
      document.getElementById('off-stat-review').textContent = String(all.filter((r) => r.status === 'in_review').length);
      document.getElementById('off-stat-resolved').textContent = String(all.filter((r) => r.status === 'resolved').length);

      const data = await window.TheniApp.apiFetch(
        `/api/requests?locality_id=${encodeURIComponent(loc)}&status=${encodeURIComponent(status)}`
      );
      const items = data.requests || [];
      if (!items.length) {
        container.innerHTML = `<p style="color:var(--slate-500);">${lang === 'ta' ? 'தேர்ந்தெடுத்த பிரிவில் கோரிக்கைகள் இல்லை.' : 'No matching requests for selected filter.'}</p>`;
        return;
      }

      const statusLabel = (st) => window.TheniI18n.t(`status_${st}`, st);

      container.innerHTML = items
        .map((r) => {
          const badgeCls =
            r.status === 'resolved' ? 'badge-green' : r.status === 'in_review' ? 'badge-blue' : 'badge-amber';
          return `
            <div style="border:1px solid var(--slate-200);border-radius:12px;padding:14px;background:#fafdfb;">
              <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;margin-bottom:6px;">
                <div>
                  <strong>${window.TheniApp.escapeHtml(r.subject)}</strong>
                  <div style="font-size:0.8rem;color:var(--slate-600);">
                    👨‍🌾 ${window.TheniApp.escapeHtml(r.farmer_name)} • 📍 ${window.TheniApp.escapeHtml(r.locality_name)} • 🌱 ${window.TheniApp.escapeHtml(r.crop)}
                  </div>
                </div>
                <span class="badge ${badgeCls}">${statusLabel(r.status)}</span>
              </div>
              <p style="font-size:0.86rem;color:var(--slate-700);margin-bottom:10px;">${window.TheniApp.escapeHtml(r.description)}</p>
              <div class="grid grid-2" style="gap:8px;margin-bottom:8px;">
                <select class="form-control req-status-select" data-id="${r.id}" style="padding:7px 10px;font-size:0.85rem;">
                  <option value="pending" ${r.status === 'pending' ? 'selected' : ''}>${statusLabel('pending')}</option>
                  <option value="in_review" ${r.status === 'in_review' ? 'selected' : ''}>${statusLabel('in_review')}</option>
                  <option value="resolved" ${r.status === 'resolved' ? 'selected' : ''}>${statusLabel('resolved')}</option>
                </select>
                <button type="button" class="btn btn-sm btn-primary req-save-btn" data-id="${r.id}">${lang === 'ta' ? 'பதிலைச் சேமி' : 'Save Response'}</button>
              </div>
              <textarea class="form-control req-response-input" data-id="${r.id}" rows="2" placeholder="${lang === 'ta' ? 'பரிந்துரை அல்லது கள ஆய்வு நேரத்தை எழுதவும்...' : 'Write technical recommendation or field visit slot...'}">${window.TheniApp.escapeHtml(r.officer_response || '')}</textarea>
            </div>`;
        })
        .join('');

      container.querySelectorAll('.req-save-btn').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const id = btn.getAttribute('data-id');
          const statusVal = container.querySelector(`.req-status-select[data-id="${id}"]`).value;
          const respVal = container.querySelector(`.req-response-input[data-id="${id}"]`).value;
          try {
            await window.TheniApp.apiFetch(`/api/requests/${id}`, {
              method: 'PATCH',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                status: statusVal,
                officer_response: respVal,
                officer_name: getOfficerName()
              })
            });
            window.TheniApp.showToast(lang === 'ta' ? `${id} புதுப்பிக்கப்பட்டது` : `Updated request ${id}`);
            loadRequests();
          } catch (err) {
            window.TheniApp.showToast(err.message);
          }
        });
      });
    } catch (err) {
      container.innerHTML = `<div class="alert alert-error">${window.TheniApp.escapeHtml(err.message)}</div>`;
    }
  }

  function refreshAll() {
    window.TheniApp.renderFarmerGuide('officer-guide', GUIDE);
    renderOfficerBadge();
    loadLocalitiesFilter();
    loadRequests();
  }

  document.addEventListener('DOMContentLoaded', () => {
    refreshAll();
    window.addEventListener('theni:langchange', refreshAll);

    document.getElementById('off-filter-locality')?.addEventListener('change', loadRequests);
    document.getElementById('off-filter-status')?.addEventListener('change', loadRequests);

    document.getElementById('officer-advisory-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const lang = window.TheniI18n.getLang();
      const payload = {
        type: document.getElementById('adv-type').value,
        locality: document.getElementById('adv-locality').value.trim(),
        title_en: document.getElementById('adv-title-en').value.trim(),
        title_ta: document.getElementById('adv-title-ta').value.trim(),
        message_en: document.getElementById('adv-msg-en').value.trim(),
        message_ta: document.getElementById('adv-msg-ta').value.trim(),
        author: getOfficerName()
      };
      try {
        await window.TheniApp.apiFetch('/api/admin/notifications', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        window.TheniApp.showToast(lang === 'ta' ? 'அறிவிப்பு வெளியிடப்பட்டது!' : 'Advisory broadcast to all Theni farmers!');
        window.TheniApp.loadHeaderNotifications();
        e.target.reset();
      } catch (err) {
        window.TheniApp.showToast(err.message);
      }
    });
  });
})();
