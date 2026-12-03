(function () {
  const LANG_KEY = 'theni_uzhavu_lang';

  const DICT = {
    en: {
      brand_title: 'THENI UZHAVU',
      brand_sub: 'AI SMART AGRICULTURE',
      district_chip: 'Exclusively for Theni District, Tamil Nadu',
      sidebar_footer: 'Theni • Periyakulam • Bodi • Cumbum • Uthamapalayam • Andipatti',

      grp_main: 'Main Menu',
      grp_assist: 'Farming Assistance',
      grp_info: 'Agriculture Information',
      grp_support: 'Support',
      grp_admin: 'Administration',

      nav_home: 'Home',
      nav_farmer_dash: 'Farmer Dashboard',
      nav_crop_ai: 'AI Crop Recommendation',
      nav_disease_ai: 'Crop Disease Detection',
      nav_soil: 'Soil & Fertilizer Guidance',
      nav_chatbot: 'AI Agriculture Assistant',
      nav_weather: 'Weather Information',
      nav_market: 'Theni Market Prices',
      nav_major_crops: 'Major Crops in Theni',
      nav_schemes: 'Government Schemes',
      nav_export_import: 'Export & Import',
      nav_farmer_assist: 'Farmer Assistance',
      nav_officer_dash: 'Agricultural Officer',
      nav_admin_dash: 'Admin Dashboard',

      nav_login: 'Farmer Login',
      nav_logout: 'Logout',
      notif_title: 'Theni Advisories & Farming Tips',
      notif_empty: 'No advisories available right now.',
      voice_btn: '🎙️ Voice',
      voice_panel_title: 'Voice Assistant (English & Tamil)',
      voice_read_page: '🔊 Read This Page Aloud',
      voice_nav_hint: 'Say a module name (e.g. "Weather", "Banana", "Market", "Schemes") or ask a farming question:',
      theme_emerald: '🌿 Emerald Harvest',
      theme_forest: '🌲 Western Ghats Forest',
      theme_olive: '🌾 Paddy Olive',

      hero_brand: 'THENI UZHAVU • AI SMART AGRICULTURE',
      hero_title: 'THENI UZHAVU',
      hero_tagline: 'Smart Farming. Smarter Theni.',
      hero_desc: 'An intelligent farming platform helping Theni District farmers with crop recommendations, disease assistance, weather updates and agricultural guidance.',
      hero_cta_explore: 'Explore Farming Solutions',
      hero_cta_login: 'Farmer Login',

      guide_what: '1. What This Does',
      guide_why: '2. Why You Need It',
      guide_how: '3. How To Use It',
      guide_result: '4. Result You Receive',

      common_locality: 'Theni Locality / Taluk',
      common_soil: 'Soil Type',
      common_season: 'Cropping Season',
      common_water: 'Water Availability',
      common_submit: 'Submit',
      common_loading: 'Loading...',
      common_save: 'Save',
      common_search: 'Search',

      status_pending: 'Pending',
      status_in_review: 'In Review',
      status_resolved: 'Resolved',
      badge_live: 'LIVE',
      badge_demo_ref: 'DEMO REFERENCE',

      footer_about: 'THENI UZHAVU – AI Smart Agriculture supports farmers and agricultural officers across Theni, Periyakulam, Bodinayakanur, Cumbum, Uthamapalayam, and Andipatti.',
      footer_disclaimer: 'Session & Data Notice: Browser localStorage stores the signed demo session and language preference only (passwords are never stored in localStorage). Most server reference records use JSON; Export & Import enquiries require MySQL.'
    },
    ta: {
      brand_title: 'தேனி உழவு',
      brand_sub: 'AI ஸ்மார்ட் வேளாண்மை',
      district_chip: 'தேனி மாவட்டத்திற்கான பிரத்யேக தளம்',
      sidebar_footer: 'தேனி • பெரியகுளம் • போடி • கம்பம் • உத்தமபாளையம் • ஆண்டிபட்டி',

      grp_main: 'முதன்மை மெனு',
      grp_assist: 'விவசாய உதவி',
      grp_info: 'வேளாண் தகவல்கள்',
      grp_support: 'ஆதரவு',
      grp_admin: 'நிர்வாகம்',

      nav_home: 'முகப்பு',
      nav_farmer_dash: 'விவசாயி முகப்பு',
      nav_crop_ai: 'AI பயிர் பரிந்துரை',
      nav_disease_ai: 'பயிர் நோய் கண்டறிதல்',
      nav_soil: 'மண் & உர வழிகாட்டி',
      nav_chatbot: 'AI வேளாண் உதவியாளர்',
      nav_weather: 'வானிலை தகவல்',
      nav_market: 'தேனி சந்தை விலைகள்',
      nav_major_crops: 'தேனி முக்கிய பயிர்கள்',
      nav_schemes: 'அரசு திட்டங்கள்',
      nav_export_import: 'ஏற்றுமதி & இறக்குமதி',
      nav_farmer_assist: 'விவசாயி உதவி மையம்',
      nav_officer_dash: 'வேளாண் அலுவலர்',
      nav_admin_dash: 'நிர்வாகி முகப்பு',

      nav_login: 'விவசாயி உள்நுழைவு',
      nav_logout: 'வெளியேறு',
      notif_title: 'தேனி வேளாண் அறிவிப்புகள் & குறிப்புகள்',
      notif_empty: 'தற்போது அறிவிப்புகள் இல்லை.',
      voice_btn: '🎙️ குரல் உதவி',
      voice_panel_title: 'குரல் உதவியாளர் (தமிழ் & ஆங்கிலம்)',
      voice_read_page: '🔊 இந்தப் பக்கத்தைக் குரலில் கேட்க',
      voice_nav_hint: 'பக்கத்தின் பெயரைப் பேசுங்கள் (எ.கா. "வானிலை", "வாழை", "சந்தை", "திட்டங்கள்") அல்லது கேள்வி கேளுங்கள்:',
      theme_emerald: '🌿 மரகதப் பசுமை',
      theme_forest: '🌲 மலைக் காடு பசுமை',
      theme_olive: '🌾 நெல் வயல் பசுமை',

      hero_brand: 'தேனி உழவு • AI ஸ்மார்ட் வேளாண்மை',
      hero_title: 'தேனி உழவு',
      hero_tagline: 'ஸ்மார்ட் விவசாயம். வளமான தேனி.',
      hero_desc: 'தேனி மாவட்ட விவசாயிகளுக்கு பயிர் பரிந்துரை, பயிர் நோய் உதவி, வானிலை தகவல்கள் மற்றும் வேளாண் வழிகாட்டுதலை எளிமையாக வழங்கும் ஸ்மார்ட் தளம்.',
      hero_cta_explore: 'விவசாய தீர்வுகளைப் பார்க்க',
      hero_cta_login: 'விவசாயி உள்நுழைவு',

      guide_what: '1. இது என்ன செய்கிறது',
      guide_why: '2. ஏன் தேவை',
      guide_how: '3. எப்படி பயன்படுத்துவது',
      guide_result: '4. கிடைக்கும் பலன்',

      common_locality: 'தேனி பகுதி / வட்டாரம்',
      common_soil: 'மண் வகை',
      common_season: 'சாகுபடிப் பருவம்',
      common_water: 'பாசன நீர் வசதி',
      common_submit: 'சமர்ப்பி',
      common_loading: 'ஏற்றப்படுகிறது...',
      common_save: 'சேமி',
      common_search: 'தேடு',

      status_pending: 'நிலுவையில்',
      status_in_review: 'ஆய்வில் உள்ளது',
      status_resolved: 'தீர்க்கப்பட்டது',
      badge_live: 'நேரடி',
      badge_demo_ref: 'மாதிரி குறிப்பு',

      footer_about: 'தேனி உழவு – தேனி, பெரியகுளம், போடிநாயக்கனூர், கம்பம், உத்தமபாளையம் மற்றும் ஆண்டிபட்டி விவசாயிகள் மற்றும் வேளாண் அலுவலர்களுக்கான தளம்.',
      footer_disclaimer: 'அமர்வு & தரவுத் தகவல்: உலாவியின் localStorage-ல் கையொப்பமிட்ட மாதிரி அமர்வு மற்றும் மொழி விருப்பம் மட்டுமே சேமிக்கப்படும் (கடவுச்சொல் சேமிக்கப்படாது). பிற சர்வர் குறிப்புகள் JSON-ல்; ஏற்றுமதி / இறக்குமதி விசாரணைகளுக்கு MySQL தேவை.'
    }
  };

  function getLang() {
    const saved = localStorage.getItem(LANG_KEY) || localStorage.getItem('theni_agri_lang');
    return saved === 'ta' ? 'ta' : 'en';
  }

  function setLang(lang) {
    const next = lang === 'ta' ? 'ta' : 'en';
    localStorage.setItem(LANG_KEY, next);
    localStorage.setItem('theni_agri_lang', next);
    document.documentElement.lang = next;
    applyTranslations();
    window.dispatchEvent(new CustomEvent('theni:langchange', { detail: { lang: next } }));
  }

  function toggleLang() {
    setLang(getLang() === 'en' ? 'ta' : 'en');
  }

  function t(key, fallback = '') {
    const lang = getLang();
    return (DICT[lang] && DICT[lang][key]) || DICT.en[key] || fallback || key;
  }

  function pick(obj, baseField) {
    if (!obj) return '';
    const lang = getLang();
    return obj[`${baseField}_${lang}`] || obj[`${baseField}_en`] || '';
  }

  function applyTranslations() {
    const lang = getLang();
    document.documentElement.lang = lang;

    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const key = el.getAttribute('data-i18n');
      if (DICT[lang]?.[key]) {
        el.textContent = DICT[lang][key];
      }
    });

    document.querySelectorAll('[data-en][data-ta]').forEach((el) => {
      el.textContent = lang === 'ta' ? el.getAttribute('data-ta') : el.getAttribute('data-en');
    });

    document.querySelectorAll('[data-placeholder-en][data-placeholder-ta]').forEach((el) => {
      el.placeholder = lang === 'ta' ? el.getAttribute('data-placeholder-ta') : el.getAttribute('data-placeholder-en');
    });

    document.querySelectorAll('.lang-pill[data-lang]').forEach((btn) => {
      btn.classList.toggle('active', btn.getAttribute('data-lang') === lang);
    });
  }

  window.TheniI18n = {
    getLang,
    setLang,
    toggleLang,
    t,
    pick,
    applyTranslations
  };
})();
