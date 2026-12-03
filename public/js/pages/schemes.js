(function () {
  const GUIDE = {
    what_en: 'Lists Central and Tamil Nadu subsidy, insurance, and solar pump schemes for Theni.',
    what_ta: 'தேனி விவசாயிகளுக்கான மத்திய மற்றும் தமிழ்நாடு மானிய, காப்பீட்டுத் திட்டங்களைக் காட்டும்.',
    why_en: 'Helps you claim up to 100% drip irrigation subsidies and crop loss protection.',
    why_ta: '100% சொட்டு நீர் மானியம் மற்றும் பயிர் காப்பீட்டுப் பலன்களைப் பெற உதவுகிறது.',
    how_en: 'Filter by category, verify the required documents list, and click Official Portal.',
    how_ta: 'பிரிவைத் தேர்ந்தெடுத்து, தேவையான ஆவணங்களைச் சரிபார்த்து இணையதளத்தைத் திறக்கவும்.',
    result_en: 'Clear eligibility checklist, required documents, and Theni application office.',
    result_ta: 'தகுதி விவரம், தேவையான ஆவணங்கள் மற்றும் தேனி விண்ணப்ப அலுவலகம் கிடைக்கும்.'
  };

  let activeCat = 'all';

  async function loadSchemes() {
    const grid = document.getElementById('schemes-grid');
    if (!grid) return;
    const lang = window.TheniI18n.getLang();
    try {
      const data = await window.TheniApp.apiFetch(`/api/schemes?category=${encodeURIComponent(activeCat)}`);
      const schemes = data.schemes || [];
      if (!schemes.length) {
        grid.innerHTML = `<div class="card"><p>${lang === 'ta' ? 'இந்தப் பிரிவில் திட்டங்கள் இல்லை.' : 'No schemes found in this category.'}</p></div>`;
        return;
      }

      grid.innerHTML = schemes
        .map(
          (s) => `
          <div class="card card-hover" style="display:flex;flex-direction:column;justify-content:space-between;gap:12px;">
            <div>
              <span class="badge badge-green" style="margin-bottom:8px;">${window.TheniApp.escapeHtml(lang === 'ta' ? (s.category_ta || s.category) : s.category)}</span>
              <h3 style="color:var(--green-950);margin-bottom:8px;">${window.TheniApp.escapeHtml(lang === 'ta' ? s.name_ta : s.name_en)}</h3>
              <div class="alert alert-success" style="padding:10px 12px;margin-bottom:10px;font-size:0.86rem;">
                <div><strong>💰 ${lang === 'ta' ? 'மானியம் / பலன்' : 'Benefits'}:</strong> ${window.TheniApp.escapeHtml(lang === 'ta' ? s.subsidy_ta : s.subsidy_en)}</div>
              </div>
              <p style="font-size:0.86rem;color:var(--slate-700);margin-bottom:6px;">
                <strong>📍 ${lang === 'ta' ? 'தேனி பொருத்தம்' : 'Theni Relevance'}:</strong> ${window.TheniApp.escapeHtml(lang === 'ta' ? s.relevance_theni_ta : s.relevance_theni_en)}
              </p>
              <p style="font-size:0.85rem;color:var(--slate-600);margin-bottom:6px;">
                <strong>✅ ${lang === 'ta' ? 'தகுதி' : 'Eligibility'}:</strong> ${window.TheniApp.escapeHtml(lang === 'ta' ? s.eligibility_ta : s.eligibility_en)}
              </p>
              <p style="font-size:0.85rem;color:var(--slate-700);margin-bottom:6px;">
                <strong>📄 ${lang === 'ta' ? 'தேவையான ஆவணங்கள்' : 'Documents'}:</strong> ${window.TheniApp.escapeHtml(lang === 'ta' ? (s.documents_ta || 'ஆதார், சிட்டா, அடங்கல்') : (s.documents_en || 'Aadhaar, Chitta, Adangal, Bank Passbook'))}
              </p>
              <p style="font-size:0.84rem;color:var(--green-800);">
                <strong>🏛️ ${lang === 'ta' ? 'விண்ணப்பிக்கும் இடம்' : 'Apply At'}:</strong> ${window.TheniApp.escapeHtml(lang === 'ta' ? s.apply_where_ta : s.apply_where_en)}
              </p>
            </div>
            <div style="display:flex;gap:10px;flex-wrap:wrap;">
              <a href="${window.TheniApp.escapeHtml(s.official_url)}" target="_blank" rel="noopener noreferrer" class="btn btn-sm btn-outline">
                ${lang === 'ta' ? 'அதிகாரப்பூர்வ தளம் ↗' : 'Official Portal ↗'}
              </a>
              <a href="farmer-assistance.html" class="btn btn-sm btn-primary">
                ${lang === 'ta' ? 'அலுவலர் உதவி கோருக' : 'Request Officer Guidance'}
              </a>
            </div>
          </div>`
        )
        .join('');
    } catch (err) {
      grid.innerHTML = `<div class="alert alert-error">${window.TheniApp.escapeHtml(err.message)}</div>`;
    }
  }

  function refreshAll() {
    window.TheniApp.renderFarmerGuide('schemes-guide', GUIDE);
    loadSchemes();
  }

  document.addEventListener('DOMContentLoaded', () => {
    refreshAll();
    window.addEventListener('theni:langchange', refreshAll);

    document.querySelectorAll('#scheme-category-pills .pill-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeCat = btn.getAttribute('data-cat');
        document.querySelectorAll('#scheme-category-pills .pill-btn').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        loadSchemes();
      });
    });
  });
})();
