(function () {
  const GUIDE = {
    what_en: 'Separate export and import workspaces for Theni farmers and agricultural businesses.',
    what_ta: 'தேனி விவசாயிகள் மற்றும் வேளாண் நிறுவனங்களுக்கான தனித்த ஏற்றுமதி, இறக்குமதி பணியிடங்கள்.',
    why_en: 'Review indicative product and documentation guidance, then submit and track a private enquiry.',
    why_ta: 'பொருள் மற்றும் ஆவண வழிகாட்டுதலைப் பார்த்து, தனிப்பட்ட விசாரணையைச் சமர்ப்பித்து நிலையை அறியலாம்.',
    how_en: 'Choose Export or Import, filter products, open product details, and sign in to submit an enquiry.',
    how_ta: 'ஏற்றுமதி அல்லது இறக்குமதியைத் தேர்ந்தெடுத்து, பொருட்களை வடிகட்டி, விவரங்களைப் பார்த்து உள்நுழைந்து விசாரணை அனுப்பவும்.',
    result_en: 'Enquiries are saved in MySQL with private farmer access and administrator status review.',
    result_ta: 'விசாரணைகள் MySQL-ல் சேமிக்கப்பட்டு, விவசாயி தனிப்பட்ட அணுகலும் நிர்வாகி நிலை ஆய்வும் வழங்கப்படும்.'
  };

  const authorities = [
    { name_en: 'DGFT — IEC and Foreign Trade Policy', name_ta: 'DGFT — IEC மற்றும் வெளிநாட்டு வர்த்தகக் கொள்கை', url: 'https://www.dgft.gov.in/CP/' },
    { name_en: 'APEDA — Agri export registration and guidance', name_ta: 'APEDA — வேளாண் ஏற்றுமதி பதிவு மற்றும் வழிகாட்டுதல்', url: 'https://apeda.gov.in/' },
    { name_en: 'Indian Customs / ICEGATE', name_ta: 'இந்திய சுங்கம் / ICEGATE', url: 'https://www.icegate.gov.in/' },
    { name_en: 'Plant Quarantine (DPPQS)', name_ta: 'தாவரத் தனிமைப்படுத்தல் (DPPQS)', url: 'https://ppqs.gov.in/' },
    { name_en: 'Spices Board India', name_ta: 'இந்திய நறுமணப் பொருட்கள் வாரியம்', url: 'https://www.indianspices.com/' },
    { name_en: 'Coffee Board of India', name_ta: 'இந்திய காபி வாரியம்', url: 'https://coffeeboard.gov.in/' },
    { name_en: 'FSSAI — Food safety requirements', name_ta: 'FSSAI — உணவுப் பாதுகாப்பு விதிகள்', url: 'https://www.fssai.gov.in/' },
    { name_en: 'Department of Agriculture — Plant Quarantine Orders', name_ta: 'வேளாண்மைத் துறை — தாவரத் தனிமைப்படுத்தல் ஆணைகள்', url: 'https://ppqs.gov.in/divisions/plant-quarantine' }
  ];

  let activeTab = 'all';
  let catalogue;
  const t = (en, ta) => window.TheniI18n.getLang() === 'ta' ? ta : en;
  const esc = (value) => window.TheniApp.escapeHtml(value);
  const localized = (item, key) => item[`${key}_${window.TheniI18n.getLang()}`] || item[`${key}_en`] || '';
  const formatStatus = (status) => ({
    received: t('Received', 'பெறப்பட்டது'),
    under_review: t('Under review', 'ஆய்வில் உள்ளது'),
    needs_information: t('More information requested', 'கூடுதல் தகவல் கோரப்பட்டது'),
    accepted: t('Accepted for follow-up', 'தொடர் நடவடிக்கைக்கு ஏற்கப்பட்டது'),
    declined: t('Declined', 'நிராகரிக்கப்பட்டது'),
    closed: t('Closed', 'மூடப்பட்டது')
  })[status] || status;

  function applyTabVisibility() {
    const exportSection = document.getElementById('ei-export-section');
    const importSection = document.getElementById('ei-import-section');
    if (exportSection) exportSection.style.display = activeTab === 'import' ? 'none' : 'block';
    if (importSection) importSection.style.display = activeTab === 'export' ? 'none' : 'block';
  }

  function renderAuthorities() {
    const list = document.getElementById('ei-authorities-list');
    if (!list) return;
    list.innerHTML = authorities.map((authority) => `
      <div class="ei-authority">
        <strong>${esc(localized(authority, 'name'))}</strong>
        <a href="${esc(authority.url)}" target="_blank" rel="noopener noreferrer" class="btn btn-sm btn-outline">${t('Official site ↗', 'அதிகாரப்பூர்வ தளம் ↗')}</a>
      </div>`).join('');
  }

  function renderSteps(id, steps) {
    const node = document.getElementById(id);
    if (!node) return;
    node.innerHTML = (steps || []).map((step) => `
      <div class="ei-step">
        <strong>${Number(step.step)}. ${esc(localized(step, 'title'))}</strong>
        <div>${esc(localized(step, 'detail'))}</div>
      </div>`).join('');
  }

  function renderExportProducts(products) {
    const grid = document.getElementById('ei-export-grid');
    grid.innerHTML = products.length ? products.map((product) => `
      <article class="card card-hover ei-product-card">
        <img src="${esc(product.image || 'images/banana-plantation.jpg')}" alt="${esc(product.name_en)}" class="card-img-top" loading="lazy" />
        <div class="ei-product-tags">
          <span class="badge badge-green">${esc(localized(product, 'category'))}</span>
          <span class="badge badge-slate">📍 ${esc(localized(product, 'theni_hub'))}</span>
        </div>
        <h3>${esc(localized(product, 'name'))}</h3>
        <p>${esc(localized(product, 'suitability'))}</p>
        <div class="alert alert-warn ei-product-warning">⚠️ ${esc(localized(product, 'export_ready_note'))}</div>
        <button type="button" class="btn btn-sm btn-outline ei-detail-button" data-product-type="export" data-product-id="${esc(product.id)}">
          ${t('Product details', 'பொருள் விவரங்கள்')}
        </button>
      </article>`).join('') : `<p class="card">${t('No export products match these filters.', 'இந்த வடிகட்டிகளுக்கு ஏற்ற ஏற்றுமதிப் பொருட்கள் இல்லை.')}</p>`;
  }

  function renderImportProducts(products) {
    const grid = document.getElementById('ei-import-grid');
    grid.innerHTML = products.length ? products.map((product) => `
      <article class="card card-hover ei-product-card">
        <img src="${esc(product.image || 'images/farmers-working.jpg')}" alt="${esc(product.name_en)}" class="card-img-top" loading="lazy" />
        <span class="badge badge-blue ei-category-tag">${esc(localized(product, 'category'))}</span>
        <h3>${esc(localized(product, 'name'))}</h3>
        <p>${esc(localized(product, 'use_theni'))}</p>
        <div class="alert alert-warn ei-product-warning">⚠️ ${esc(localized(product, 'regulatory'))}</div>
        <button type="button" class="btn btn-sm btn-outline ei-detail-button" data-product-type="import" data-product-id="${esc(product.id)}">
          ${t('Product details', 'பொருள் விவரங்கள்')}
        </button>
      </article>`).join('') : `<p class="card">${t('No import products match these filters.', 'இந்த வடிகட்டிகளுக்கு ஏற்ற இறக்குமதிப் பொருட்கள் இல்லை.')}</p>`;
  }

  function countryFlag(country) {
    if (country.flag) return country.flag;
    const name = String(country.country_en || '');
    if (name.includes('United Arab Emirates') || name.includes('UAE')) return '🇦🇪';
    if (name.includes('European Union')) return '🇪🇺';
    if (name.includes('United Kingdom')) return '🇬🇧';
    if (name.includes('United States')) return '🇺🇸';
    if (name.includes('Singapore')) return '🇸🇬';
    if (name.includes('Malaysia')) return '🇲🇾';
    if (name.includes('Japan')) return '🇯🇵';
    if (name.includes('Netherlands')) return '🇳🇱';
    return '🌐';
  }

  function renderExportCountries(countries) {
    document.getElementById('ei-countries-list').innerHTML = (countries || []).map((country) => `
      <article class="ei-country-card">
        <h4>${countryFlag(country)} ${esc(localized(country, 'country'))}</h4>
        <p><strong>${t('Product categories / market information:', 'பொருள் வகைகள் / சந்தைத் தகவல்:')}</strong> ${esc(localized(country, 'key_products'))}</p>
        <p><strong>${t('General market notes (not verified current rules):', 'பொதுச் சந்தைக் குறிப்புகள் (தற்போதைய விதிகள் சரிபார்க்கப்படவில்லை):')}</strong> ${esc(localized(country, 'market_requirements'))}</p>
        <p><strong>${t('General import guidance:', 'பொதுவான இறக்குமதி வழிகாட்டுதல்:')}</strong> ${esc(localized(country, 'requirements'))}</p>
        <div class="ei-links">${(country.official_sources || []).map((url) => `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(new URL(url).hostname)} ↗</a>`).join('')}</div>
        <small>${t('General reference only; confirm current rules with the destination authority and importer.', 'பொதுக் குறிப்பு மட்டுமே; தற்போதைய விதிகளை இலக்கு நாட்டு அதிகாரி மற்றும் இறக்குமதியாளரிடம் உறுதிப்படுத்தவும்.')}</small>
      </article>`).join('') || `<p>${t('No matching destination references.', 'பொருந்தும் இலக்கு நாட்டுக் குறிப்புகள் இல்லை.')}</p>`;
  }

  function renderImportCountries(countries) {
    const node = document.getElementById('ei-import-countries');
    if (!node) return;
    node.innerHTML = (countries || []).map((country) => `
      <article class="ei-country-card">
        <h4>${esc(localized(country, 'country'))}</h4>
        <p><strong>${t('Categories:', 'வகைகள்:')}</strong> ${esc((window.TheniI18n.getLang() === 'ta' ? country.product_categories_ta : country.product_categories || []).join(', '))}</p>
        <p>${esc(localized(country, 'requirements'))}</p>
        <div class="ei-links">${(country.official_sources || []).map((url) => `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(new URL(url).hostname)} ↗</a>`).join('')}</div>
      </article>`).join('') || `<p>${t('No country references match this search.', 'இந்தத் தேடலுக்கு நாடு குறிப்புகள் இல்லை.')}</p>`;
  }

  function renderDetail(type, product) {
    const panel = document.getElementById('ei-detail-panel');
    const isExport = type === 'export';
    const details = isExport ? [
      [t('Description / Theni growing areas', 'விவரம் / தேனி சாகுபடி பகுதிகள்'), localized(product, 'theni_hub')],
      [t('Categories', 'வகைகள்'), localized(product, 'category')],
      [t('Quality requirements (indicative)', 'தரத் தேவைகள் (குறிப்புக்காக)'), localized(product, 'quality_requirements')],
      [t('Packaging', 'பேக்கிங்'), localized(product, 'packaging')],
      [t('Storage requirements (indicative)', 'சேமிப்பு தேவைகள் (குறிப்புக்காக)'), localized(product, 'storage')],
      [t('Export suitability', 'ஏற்றுமதி பொருத்தம்'), localized(product, 'suitability')],
      [t('Registrations / documentation', 'பதிவு / ஆவணங்கள்'), localized(product, 'certifications')],
      [t('Potential destinations (not guaranteed)', 'சாத்தியமான இலக்குகள் (உறுதி இல்லை)'), (product.target_countries || []).join(', ')]
    ] : [
      [t('Description / local use', 'விவரம் / உள்ளூர் பயன்பாடு'), localized(product, 'use_theni')],
      [t('Category', 'வகை'), localized(product, 'category')],
      [t('Potential origin countries (not verified suppliers)', 'சாத்தியமான மூல நாடுகள் (சரிபார்க்கப்பட்ட சப்ளையர்கள் அல்ல)'), (product.source_countries || []).join(', ')],
      [t('Import requirements', 'இறக்குமதி விதிகள்'), localized(product, 'regulatory')],
      [t('Applicable certifications / approvals', 'பொருந்தும் சான்றிதழ்கள் / அனுமதிகள்'), localized(product, 'certifications')],
      [t('Supplier information', 'விநியோகஸ்தர் தகவல்'), t('No supplier is verified or endorsed by this catalogue.', 'இந்தப் பட்டியலில் எந்த விநியோகஸ்தரும் சரிபார்க்கப்படவோ அங்கீகரிக்கப்படவோ இல்லை.')],
      [t('Documentation guidance', 'ஆவண வழிகாட்டுதல்'), t('Check DGFT import policy and obtain product-specific permits before placing an order or shipment.', 'ஆர்டர் அல்லது சரக்கு அனுப்புவதற்கு முன் DGFT இறக்குமதி கொள்கையைச் சரிபார்த்து, பொருள் சார்ந்த அனுமதிகளைப் பெறவும்.')]
    ];
    panel.innerHTML = `
      <div class="ei-detail-header">
        <h2 id="ei-detail-title">${esc(localized(product, 'name'))}</h2>
        <button type="button" class="btn btn-sm btn-outline" id="ei-detail-close" aria-label="${t('Close details', 'விவரங்களை மூடு')}">✕</button>
      </div>
      <img class="ei-detail-image" src="${esc(product.image || '')}" alt="${esc(product.name_en)}" />
      ${details.map(([title, value]) => `<div class="ei-detail-row"><strong>${esc(title)}</strong><p>${esc(value || t('Consult the official authority for product-specific details.', 'பொருள் சார்ந்த விவரங்களுக்கு அதிகாரப்பூர்வ அமைப்பை அணுகவும்.'))}</p></div>`).join('')}
      <button type="button" class="btn btn-primary" id="ei-detail-enquire">${isExport ? t('Start export enquiry', 'ஏற்றுமதி விசாரணையைத் தொடங்கு') : t('Start import enquiry', 'இறக்குமதி விசாரணையைத் தொடங்கு')}</button>`;
    panel.style.display = 'block';
    panel.scrollIntoView({ behavior: 'smooth', block: 'center' });
    document.getElementById('ei-detail-close').addEventListener('click', () => { panel.style.display = 'none'; });
    document.getElementById('ei-detail-enquire').addEventListener('click', () => {
      activeTab = type;
      document.querySelector(`#ei-mode-tabs [data-tab="${type}"]`)?.click();
      const productInput = document.getElementById(isExport ? 'exp-product' : 'imp-product');
      productInput.value = localized(product, 'name');
      document.getElementById(isExport ? 'ei-export-form' : 'ei-import-form').scrollIntoView({ behavior: 'smooth' });
    });
  }

  function renderEnquiryCard(enquiry, type, admin) {
    const context = type === 'export'
      ? `${enquiry.destination_country} · ${enquiry.quantity} ${enquiry.quantity_unit}`
      : `${enquiry.country_of_origin} · ${enquiry.quantity} ${enquiry.quantity_unit}`;
    return `<article class="ei-enquiry-card">
      <div class="ei-enquiry-head"><strong>${esc(enquiry.reference_number)}</strong><span class="badge ${type === 'export' ? 'badge-green' : 'badge-blue'}">${type.toUpperCase()}</span></div>
      <p><strong>${esc(enquiry.product_name)}</strong> · ${esc(context)}</p>
      ${admin ? `<p>${esc(enquiry.business_name)} · ${esc(enquiry.contact)}</p>` : ''}
      <div class="ei-enquiry-foot"><span>${t('Status:', 'நிலை:')} <strong>${esc(formatStatus(enquiry.status))}</strong></span>
        ${admin ? `<label class="ei-status-control"><span class="visually-hidden">${t('Update status', 'நிலையைப் புதுப்பி')}</span>
          <select class="form-control ei-status-select" data-type="${type}" data-reference="${esc(enquiry.reference_number)}">
            ${['received', 'under_review', 'needs_information', 'accepted', 'declined', 'closed'].map((status) => `<option value="${status}" ${status === enquiry.status ? 'selected' : ''}>${esc(formatStatus(status))}</option>`).join('')}
          </select></label>` : ''}
      </div>
    </article>`;
  }

  async function loadEnquiries() {
    const session = window.TheniApp.getSession();
    const mine = document.getElementById('ei-enquiries-list');
    const adminPanel = document.getElementById('ei-admin-panel');
    if (!session?.session_token) {
      if (session) {
        mine.innerHTML = `<p>${t('Your session predates secure enquiry sign-in. Sign out and sign in again to continue.', 'உங்கள் அமர்வு பாதுகாப்பான விசாரணை உள்நுழைவுக்கு முந்தையது. தொடர வெளியேறி மீண்டும் உள்நுழையவும்.')}</p>
          <button type="button" class="btn btn-sm btn-primary" id="ei-reauth">${t('Sign out and sign in', 'வெளியேறி உள்நுழை')}</button>`;
        document.getElementById('ei-reauth').addEventListener('click', () => {
          window.TheniApp.clearSession();
          window.location.href = 'login.html';
        });
      } else {
        mine.innerHTML = `<p>${t('Sign in before submitting or viewing enquiries. Demo sessions may be used for testing; admin demo access is not intended for production.', 'விசாரணையைச் சமர்ப்பிக்க அல்லது பார்க்க உள்நுழையவும். சோதனைக்கு மாதிரி அமர்வுகளைப் பயன்படுத்தலாம்; நிர்வாகி மாதிரி அணுகல் உற்பத்தி பயன்பாட்டிற்கானது அல்ல.')}</p>
          <a href="login.html" class="btn btn-sm btn-primary">${t('Sign in', 'உள்நுழை')}</a>`;
      }
      adminPanel.style.display = 'none';
      return;
    }
    try {
      const [exports, imports] = await Promise.all([
        window.TheniApp.apiFetch('/api/export-import/enquiries/export'),
        window.TheniApp.apiFetch('/api/export-import/enquiries/import')
      ]);
      const entries = [
        ...(exports.enquiries || []).map((enquiry) => ({ enquiry, type: 'export' })),
        ...(imports.enquiries || []).map((enquiry) => ({ enquiry, type: 'import' }))
      ].sort((a, b) => new Date(b.enquiry.created_at) - new Date(a.enquiry.created_at));
      mine.innerHTML = entries.length ? entries.map(({ enquiry, type }) => renderEnquiryCard(enquiry, type, false)).join('')
        : `<p>${t('No enquiries have been submitted from this account.', 'இந்தக் கணக்கிலிருந்து இன்னும் விசாரணைகள் சமர்ப்பிக்கப்படவில்லை.')}</p>`;

      adminPanel.style.display = session.role === 'admin' ? 'block' : 'none';
      if (session.role === 'admin') {
        const [allExports, allImports] = await Promise.all([
          window.TheniApp.apiFetch('/api/export-import/enquiries/export?scope=all'),
          window.TheniApp.apiFetch('/api/export-import/enquiries/import?scope=all')
        ]);
        const allEntries = [
          ...(allExports.enquiries || []).map((enquiry) => ({ enquiry, type: 'export' })),
          ...(allImports.enquiries || []).map((enquiry) => ({ enquiry, type: 'import' }))
        ].sort((a, b) => new Date(b.enquiry.created_at) - new Date(a.enquiry.created_at));
        document.getElementById('ei-admin-enquiries').innerHTML = allEntries.length
          ? allEntries.map(({ enquiry, type }) => renderEnquiryCard(enquiry, type, true)).join('')
          : `<p>${t('No enquiries are awaiting review.', 'ஆய்வுக்காக விசாரணைகள் இல்லை.')}</p>`;
      }
    } catch (error) {
      mine.innerHTML = `<div class="alert alert-error">${esc(error.message)}</div>`;
    }
  }

  async function loadDashboard() {
    const params = new URLSearchParams({
      q: document.getElementById('ei-search').value,
      category: document.getElementById('ei-category').value,
      country: document.getElementById('ei-country').value
    });
    try {
      catalogue = await window.TheniApp.apiFetch(`/api/export-import?${params}`);
      const lang = window.TheniI18n.getLang();
      document.getElementById('ei-disclaimer-banner').innerHTML = `
        <div class="alert alert-info"><span>ℹ️</span><div><strong>${t('Regulatory and enquiry notice:', 'ஒழுங்குமுறை மற்றும் விசாரணை அறிவிப்பு:')}</strong> ${esc(lang === 'ta' ? catalogue.disclaimer_ta : catalogue.disclaimer_en)}</div></div>`;
      renderExportProducts(catalogue.export_products);
      renderImportProducts(catalogue.import_items);
      renderSteps('ei-export-steps', catalogue.export_steps);
      renderSteps('ei-import-steps', catalogue.import_steps);
      renderExportCountries(catalogue.export_countries);
      renderImportCountries(catalogue.import_countries);
      document.getElementById('ei-stats-grid').innerHTML = `
        <div class="stat-card"><div class="stat-label">${t('Export products', 'ஏற்றுமதிப் பொருட்கள்')}</div><div class="stat-value">${catalogue.export_products.length}</div></div>
        <div class="stat-card"><div class="stat-label">${t('Import products', 'இறக்குமதிப் பொருட்கள்')}</div><div class="stat-value">${catalogue.import_items.length}</div></div>
        <div class="stat-card"><div class="stat-label">${t('Export destination profiles', 'ஏற்றுமதி இலக்கு நாட்டுக் குறிப்புகள்')}</div><div class="stat-value">${catalogue.export_countries.length}</div></div>
        <div class="stat-card"><div class="stat-label">${t('Import origin profiles', 'இறக்குமதி மூல நாட்டுக் குறிப்புகள்')}</div><div class="stat-value">${catalogue.import_countries.length}</div></div>`;
    } catch (error) {
      document.getElementById('ei-disclaimer-banner').innerHTML = `<div class="alert alert-error">${esc(error.message)}</div>`;
    }
  }

  function formError(formId, feedbackId, error) {
    const form = document.getElementById(formId);
    const feedback = document.getElementById(feedbackId);
    feedback.className = 'alert alert-error';
    feedback.textContent = error.message;
    feedback.style.display = 'flex';
    form.querySelector('button[type="submit"]').disabled = false;
  }

  async function submitEnquiry(type, form) {
    const isExport = type === 'export';
    const prefix = isExport ? 'exp' : 'imp';
    const feedbackId = `${prefix}-form-feedback`;
    const feedback = document.getElementById(feedbackId);
    const session = window.TheniApp.getSession();
    if (!session?.session_token) {
      feedback.className = 'alert alert-error';
      feedback.textContent = t('Sign in to submit a private enquiry.', 'தனிப்பட்ட விசாரணையைச் சமர்ப்பிக்க உள்நுழையவும்.');
      feedback.style.display = 'flex';
      return;
    }
    const payload = {
      business_name: document.getElementById(`${prefix}-name`).value.trim(),
      contact: document.getElementById(`${prefix}-phone`).value.trim(),
      product_name: document.getElementById(`${prefix}-product`).value.trim(),
      quantity: document.getElementById(`${prefix}-qty`).value,
      quantity_unit: document.getElementById(`${prefix}-unit`).value,
      additional_requirements: document.getElementById(`${prefix}-notes`).value.trim()
    };
    if (isExport) {
      payload.destination_country = document.getElementById('exp-country').value.trim();
      payload.expected_price = document.getElementById('exp-price').value;
      payload.quality_details = document.getElementById('exp-quality').value.trim();
      const selected = (catalogue?.export_products || []).find((item) => item.name_en === payload.product_name || item.name_ta === payload.product_name);
      if (selected) payload.product_id = selected.id;
    } else {
      payload.category = document.getElementById('imp-category').value;
      payload.country_of_origin = document.getElementById('imp-country').value.trim();
      payload.estimated_budget = document.getElementById('imp-budget').value;
    }

    const button = form.querySelector('button[type="submit"]');
    button.disabled = true;
    feedback.style.display = 'none';
    try {
      const result = await window.TheniApp.apiFetch(`/api/export-import/enquiries/${type}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      form.reset();
      feedback.className = 'alert alert-success';
      feedback.innerHTML = `${esc(t('Enquiry saved. Reference:', 'விசாரணை சேமிக்கப்பட்டது. குறிப்பு எண்:'))} <strong>${esc(result.enquiry.reference_number)}</strong> — ${esc(t('Status: Received. This is not an export/import order.', 'நிலை: பெறப்பட்டது. இது ஏற்றுமதி / இறக்குமதி ஆர்டர் அல்ல.'))}`;
      feedback.style.display = 'flex';
      await loadEnquiries();
      window.TheniApp.showToast(t('Enquiry saved successfully.', 'விசாரணை வெற்றிகரமாகச் சேமிக்கப்பட்டது.'));
    } catch (error) {
      formError(isExport ? 'ei-export-form' : 'ei-import-form', feedbackId, error);
    } finally {
      button.disabled = false;
    }
  }

  async function changeStatus(select) {
    try {
      await window.TheniApp.apiFetch(`/api/export-import/enquiries/${select.dataset.type}/${encodeURIComponent(select.dataset.reference)}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: select.value })
      });
      window.TheniApp.showToast(t('Status updated.', 'நிலை புதுப்பிக்கப்பட்டது.'));
      await loadEnquiries();
    } catch (error) {
      window.TheniApp.showToast(error.message);
      await loadEnquiries();
    }
  }

  function refreshAll() {
    window.TheniI18n.applyTranslations();
    window.TheniApp.renderFarmerGuide('ei-guide', GUIDE);
    renderAuthorities();
    loadDashboard();
    loadEnquiries();
    applyTabVisibility();
  }

  document.addEventListener('DOMContentLoaded', () => {
    refreshAll();
    window.addEventListener('theni:langchange', refreshAll);
    document.querySelectorAll('#ei-mode-tabs .pill-btn').forEach((button) => {
      button.addEventListener('click', () => {
        activeTab = button.dataset.tab;
        document.querySelectorAll('#ei-mode-tabs .pill-btn').forEach((tab) => tab.classList.toggle('active', tab === button));
        applyTabVisibility();
      });
    });
    document.getElementById('ei-search').addEventListener('input', loadDashboard);
    document.getElementById('ei-category').addEventListener('change', loadDashboard);
    document.getElementById('ei-country').addEventListener('change', loadDashboard);
    document.getElementById('ei-export-form').addEventListener('submit', (event) => {
      event.preventDefault();
      submitEnquiry('export', event.currentTarget);
    });
    document.getElementById('ei-import-form').addEventListener('submit', (event) => {
      event.preventDefault();
      submitEnquiry('import', event.currentTarget);
    });
    document.getElementById('ei-refresh-enquiries').addEventListener('click', loadEnquiries);
    document.addEventListener('click', (event) => {
      const button = event.target.closest('.ei-detail-button');
      if (!button || !catalogue) return;
      const type = button.dataset.productType;
      const products = type === 'export' ? catalogue.export_products : catalogue.import_items;
      const product = products.find((item) => item.id === button.dataset.productId);
      if (product) renderDetail(type, product);
    });
    document.addEventListener('change', (event) => {
      if (event.target.matches('.ei-status-select')) changeStatus(event.target);
    });
  });
})();
