(function () {
  const GUIDE = {
    what_en: 'Direct helpdesk connecting you with Theni Block Agricultural Officers.',
    what_ta: 'தேனி வட்டார வேளாண் அலுவலர்களுடன் உங்களை இணைக்கும் நேரடி உதவி மையம்.',
    why_en: 'Get verified local advice on pests, soil testing, or subsidy verification.',
    why_ta: 'பூச்சி கட்டுப்பாடு, மண் பரிசோதனை அல்லது மானிய சரிபார்ப்புக்கு நம்பகமான உதவி பெறலாம்.',
    how_en: 'Choose your Theni taluk, describe your field issue, and click Submit.',
    how_ta: 'உங்கள் தேனி பகுதியைத் தேர்ந்தெடுத்து, பிரச்சனையை எழுதி சமர்ப்பிக்கவும்.',
    result_en: 'Track live officer replies right here and on your Farmer Dashboard.',
    result_ta: 'அலுவலரின் பதிலையும் நிலையையும் இங்கேயே உடனுக்குடன் பார்க்கலாம்.'
  };

  function getActiveUser() {
    return (
      window.TheniApp.getSession() || {
        id: 'farmer-demo-1',
        name: 'Karthikeyan M.',
        locality_id: 'cumbum'
      }
    );
  }

  async function loadLocalitiesAndOffices() {
    const select = document.getElementById('req-locality');
    const officesGrid = document.getElementById('theni-offices-grid');
    const user = getActiveUser();
    const lang = window.TheniI18n.getLang();
    try {
      const data = await window.TheniApp.apiFetch('/api/localities');
      const locs = data.localities || [];
      if (select) {
        const prev = select.value;
        select.innerHTML = locs
          .map(
            (l) =>
              `<option value="${l.id}" ${(prev || user.locality_id) === l.id ? 'selected' : ''}>${
                lang === 'ta' ? l.name_ta : l.name_en
              }</option>`
          )
          .join('');
      }
      if (officesGrid) {
        officesGrid.innerHTML = locs
          .map(
            (l) => `
            <div style="padding:12px;border:1px solid var(--slate-200);border-radius:10px;background:var(--green-50);">
              <strong style="color:var(--green-950);font-size:0.92rem;">📍 ${window.TheniApp.escapeHtml(lang === 'ta' ? l.name_ta : l.name_en)}</strong>
              <div style="font-size:0.82rem;color:var(--slate-700);margin-top:4px;">${window.TheniApp.escapeHtml(lang === 'ta' ? l.agri_office_ta : l.agri_office_en)}</div>
            </div>`
          )
          .join('');
      }
    } catch (err) {
      if (officesGrid) {
        officesGrid.innerHTML = `<div class="alert alert-error" style="grid-column:1/-1;">${window.TheniApp.escapeHtml(err.message)}</div>`;
      }
    }
  }

  async function loadRequests() {
    const container = document.getElementById('assist-requests-list');
    if (!container) return;
    const user = getActiveUser();
    const lang = window.TheniI18n.getLang();
    try {
      const data = await window.TheniApp.apiFetch(`/api/requests?farmer_id=${encodeURIComponent(user.id)}`);
      const items = data.requests || [];
      if (!items.length) {
        container.innerHTML = `<p style="color:var(--slate-500);font-size:0.9rem;">${
          lang === 'ta' ? 'இதுவரை கோரிக்கைகள் சமர்ப்பிக்கப்படவில்லை.' : 'No assistance requests submitted yet.'
        }</p>`;
        return;
      }
      container.innerHTML = items
        .map((r) => {
          const badgeCls =
            r.status === 'resolved' ? 'badge-green' : r.status === 'in_review' ? 'badge-blue' : 'badge-amber';
          const statusTxt = window.TheniI18n.t(`status_${r.status}`, r.status);
          return `
            <div style="padding:12px;border:1px solid var(--slate-200);border-radius:10px;background:#fafdfb;">
              <div style="display:flex;justify-content:space-between;gap:8px;margin-bottom:5px;">
                <strong style="font-size:0.92rem;">${window.TheniApp.escapeHtml(r.subject)}</strong>
                <span class="badge ${badgeCls}">${statusTxt}</span>
              </div>
              <div style="font-size:0.8rem;color:var(--slate-600);margin-bottom:5px;">
                📍 ${window.TheniApp.escapeHtml(r.locality_name)} • 🌱 ${window.TheniApp.escapeHtml(r.crop)} • 🆔 ${r.id}
              </div>
              <p style="font-size:0.85rem;color:var(--slate-700);">${window.TheniApp.escapeHtml(r.description)}</p>
              ${
                r.officer_response
                  ? `<div class="alert alert-success" style="margin-top:8px;padding:9px 12px;font-size:0.83rem;">
                      <div><strong>${window.TheniApp.escapeHtml(r.officer_name || (lang === 'ta' ? 'வேளாண் அலுவலர்' : 'Agri Officer'))}:</strong> ${window.TheniApp.escapeHtml(r.officer_response)}</div>
                    </div>`
                  : ''
              }
            </div>`;
        })
        .join('');
    } catch {
      container.innerHTML = `<p style="color:var(--red-600);">Unable to load requests.</p>`;
    }
  }

  function refreshAll() {
    window.TheniApp.renderFarmerGuide('assist-guide', GUIDE);
    const nameInput = document.getElementById('req-name');
    if (nameInput && !nameInput.value) {
      nameInput.value = getActiveUser().name;
    }
    loadLocalitiesAndOffices();
    loadRequests();
  }

  document.addEventListener('DOMContentLoaded', () => {
    refreshAll();
    window.addEventListener('theni:langchange', refreshAll);

    document.getElementById('assistance-request-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const lang = window.TheniI18n.getLang();
      const fb = document.getElementById('assist-feedback');
      const user = getActiveUser();
      const payload = {
        farmer_id: user.id,
        farmer_name: document.getElementById('req-name').value.trim() || user.name,
        locality_id: document.getElementById('req-locality').value,
        crop: document.getElementById('req-crop').value.trim(),
        category: document.getElementById('req-category').value,
        priority: document.getElementById('req-priority').value,
        subject: document.getElementById('req-subject').value.trim(),
        description: document.getElementById('req-desc').value.trim()
      };
      try {
        await window.TheniApp.apiFetch('/api/requests', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        fb.className = 'alert alert-success';
        fb.textContent = lang === 'ta' ? 'கோரிக்கை தேனி வேளாண் அலுவலருக்கு அனுப்பப்பட்டது!' : 'Request submitted to Theni Agricultural Officer!';
        fb.style.display = 'flex';
        e.target.reset();
        document.getElementById('req-name').value = user.name;
        loadRequests();
      } catch (err) {
        fb.className = 'alert alert-error';
        fb.textContent = err.message;
        fb.style.display = 'flex';
      }
    });
  });
})();
