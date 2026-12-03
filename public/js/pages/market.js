(function () {
  const GUIDE = {
    what_en: 'Lists mandi rates across Theni, Bodi, Cumbum, Periyakulam, Uthamapalayam, and Andipatti.',
    what_ta: 'தேனி, போடி, கம்பம், பெரியகுளம், உத்தமபாளையம் மற்றும் ஆண்டிபட்டி சந்தை விலைகளைக் காட்டும்.',
    why_en: 'Compare fair price ranges before transporting produce to regulated markets or Uzhavar Sandhai.',
    why_ta: 'விளைபொருட்களை சந்தைக்குக் கொண்டு செல்லும் முன் விலை நிலவரத்தை ஒப்பிட்டுப் பார்க்க உதவும்.',
    how_en: 'Click a market filter pill or type a commodity name in Tamil or English.',
    how_ta: 'சந்தைப் பகுதியையோ அல்லது பயிர் பெயரையோ தமிழ்/ஆங்கிலத்தில் தேர்ந்தெடுக்கவும்.',
    result_en: 'Min, Modal, and Max price range with clear Live vs Demo Reference badge and date.',
    result_ta: 'குறைந்த, சராசரி மற்றும் அதிகபட்ச விலைகளும், நேரடி/மாதிரி நிலையும் காட்டப்படும்.'
  };

  let activeMarket = 'all';

  async function loadMarkets() {
    const search = document.getElementById('market-search')?.value || '';
    const lang = window.TheniI18n.getLang();
    const banner = document.getElementById('market-source-banner');
    const pills = document.getElementById('market-filter-pills');
    const tbody = document.getElementById('market-tbody');

    try {
      const data = await window.TheniApp.apiFetch(
        `/api/market-prices?market=${encodeURIComponent(activeMarket)}&search=${encodeURIComponent(search)}`
      );

      if (data.source === 'live') {
        banner.innerHTML = `<div class="alert alert-success"><span>📡</span><div><strong>${window.TheniApp.escapeHtml(data.provider)}</strong></div></div>`;
      } else {
        banner.innerHTML = `
          <div class="alert alert-warn">
            <span>ℹ️</span>
            <div>
              <strong>${lang === 'ta' ? 'மாதிரி குறிப்பு விலைகள் (நேரடி விலை அல்ல)' : 'Demo Reference Mandi Rates (NOT Live Real-Time Prices)'}</strong><br/>
              <span>${window.TheniApp.escapeHtml(lang === 'ta' ? data.disclaimer_ta : data.disclaimer_en)}</span>
              <div style="font-size:0.79rem;margin-top:4px;opacity:0.85;">${lang === 'ta' ? 'குறிப்பு தேதி' : 'Reference Date'}: ${window.TheniApp.escapeHtml(data.reference_date || '')}</div>
            </div>
          </div>`;
      }

      if (pills && !pills.dataset.built) {
        pills.innerHTML = (data.markets || [])
          .map(
            (m) =>
              `<button type="button" class="pill-btn ${m.id === activeMarket ? 'active' : ''}" data-mkt="${m.id}">
                ${window.TheniApp.escapeHtml(lang === 'ta' ? m.name_ta : m.name_en)}
              </button>`
          )
          .join('');
        pills.dataset.built = '1';
        pills.querySelectorAll('.pill-btn').forEach((btn) => {
          btn.addEventListener('click', () => {
            activeMarket = btn.getAttribute('data-mkt');
            pills.querySelectorAll('.pill-btn').forEach((b) => b.classList.remove('active'));
            btn.classList.add('active');
            loadMarkets();
          });
        });
      }

      const rates = data.rates || [];
      if (!rates.length) {
        tbody.innerHTML = `<tr><td colspan="7" style="text-align:center;color:var(--slate-500);">${lang === 'ta' ? 'பொருந்தும் விலைகள் இல்லை.' : 'No commodities match your filter.'}</td></tr>`;
        return;
      }

      const badgeText = data.source === 'live' ? window.TheniI18n.t('badge_live') : window.TheniI18n.t('badge_demo_ref');
      const refDate = data.reference_date || '';

      tbody.innerHTML = rates
        .map(
          (r) => `
          <tr>
            <td>
              <div style="display:flex;align-items:center;gap:10px;">
                <img src="${window.TheniApp.escapeHtml(r.image || 'images/hero-theni-valley.jpg')}" alt="${window.TheniApp.escapeHtml(r.commodity_en)}" class="thumb-img" loading="lazy" />
                <strong>${window.TheniApp.escapeHtml(lang === 'ta' ? r.commodity_ta : r.commodity_en)}</strong>
              </div>
            </td>
            <td>${window.TheniApp.escapeHtml(lang === 'ta' ? r.market_ta : r.market_en)}</td>
            <td>${window.TheniApp.escapeHtml(lang === 'ta' ? (r.unit_ta || r.unit) : (r.unit_en || r.unit))}</td>
            <td>₹${r.min_price}</td>
            <td><strong style="color:var(--green-800);">₹${r.modal_price}</strong></td>
            <td>₹${r.max_price}</td>
            <td>
              <span class="badge ${data.source === 'live' ? 'badge-green' : 'badge-amber'}">${badgeText}</span>
              <div style="font-size:0.72rem;color:var(--slate-500);margin-top:3px;">${window.TheniApp.escapeHtml(r.arrival_date || refDate)}</div>
            </td>
          </tr>`
        )
        .join('');
    } catch (err) {
      banner.innerHTML = `<div class="alert alert-error">${window.TheniApp.escapeHtml(err.message)}</div>`;
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    window.TheniApp.renderFarmerGuide('market-guide', GUIDE);
    loadMarkets();
    document.getElementById('market-search')?.addEventListener('input', loadMarkets);
    window.addEventListener('theni:langchange', () => {
      window.TheniApp.renderFarmerGuide('market-guide', GUIDE);
      const pills = document.getElementById('market-filter-pills');
      if (pills) pills.dataset.built = '';
      loadMarkets();
    });
  });
})();
