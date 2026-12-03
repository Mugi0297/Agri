const express = require('express');
const multer = require('multer');
const { readJson } = require('../utils/jsonStore');
const { readRuntime } = require('../utils/runtimeStore');
const asyncRoute = require('../utils/asyncRoute');

const router = express.Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 4 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowed = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowed.includes(file.mimetype)) {
      return cb(new Error('Only JPG, PNG, and WEBP crop leaf images are supported.'));
    }
    cb(null, true);
  }
});

function getGeminiKey() {
  const key = (process.env.GEMINI_API_KEY || '').trim();
  if (!key || key === 'your_gemini_api_key_here') return '';
  return key;
}

async function callGemini(contents, systemInstruction = '', options = {}) {
  const apiKey = getGeminiKey();
  if (!apiKey) {
    const err = new Error('AI_KEY_MISSING');
    err.code = 'AI_KEY_MISSING';
    throw err;
  }

  const model = options.model || 'gemini-2.5-flash';
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;
  const body = {
    contents,
    generationConfig: {
      temperature: options.temperature ?? 0.25,
      maxOutputTokens: options.maxOutputTokens ?? 1024
    }
  };
  if (options.responseMimeType) {
    body.generationConfig.responseMimeType = options.responseMimeType;
  }
  if (systemInstruction) {
    body.systemInstruction = { parts: [{ text: systemInstruction }] };
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 20000);

  try {
    const resp = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: controller.signal
    });

    if (!resp.ok) {
      const errText = await resp.text().catch(() => '');
      const err = new Error(`AI_HTTP_${resp.status}`);
      if (resp.status === 401 || resp.status === 403) err.code = 'AI_KEY_INVALID';
      else if (resp.status === 429) err.code = 'AI_RATE_LIMIT';
      else err.code = 'AI_HTTP_ERROR';
      err.detail = errText.slice(0, 200);
      throw err;
    }

    const json = await resp.json();
    const candidate = json?.candidates?.[0];
    if (!candidate || candidate.finishReason === 'SAFETY') {
      const err = new Error('AI_BLOCKED_OR_EMPTY');
      err.code = 'AI_EMPTY_RESPONSE';
      throw err;
    }

    const parts = candidate.content?.parts || [];
    const text = parts.map((p) => p.text || '').join('').trim();
    if (!text) {
      const err = new Error('AI_EMPTY_RESPONSE');
      err.code = 'AI_EMPTY_RESPONSE';
      throw err;
    }
    return text;
  } finally {
    clearTimeout(timeout);
  }
}

function extractJsonObject(rawText) {
  const cleaned = String(rawText || '').replace(/```json|```/gi, '').trim();
  try {
    return JSON.parse(cleaned);
  } catch {
    const match = cleaned.match(/\{[\s\S]*\}/);
    if (!match) return null;
    try {
      return JSON.parse(match[0]);
    } catch {
      return null;
    }
  }
}

router.get('/ai-status', (_req, res) => {
  const geminiConfigured = Boolean(getGeminiKey());
  const marketConfigured = Boolean((process.env.DATA_GOV_API_KEY || '').trim());
  res.json({
    ok: true,
    services: {
      crop_recommendation: {
        status: 'active',
        mode: 'agronomic-engine',
        label_en: 'Theni District Crop Recommendation Engine Active',
        label_ta: 'தேனி மாவட்டப் பயிர் பரிந்துரை அமைப்பு செயல்பாட்டில் உள்ளது'
      },
      disease_detection: {
        status: geminiConfigured ? 'active' : 'unavailable',
        mode: geminiConfigured ? 'gemini-vision' : 'reference-library',
        label_en: geminiConfigured
          ? 'Online AI Leaf Analysis Ready'
          : 'Online AI detection is temporarily unavailable. Reference Library Mode is active.',
        label_ta: geminiConfigured
          ? 'ஆன்லைன் AI இலைப் பகுப்பாய்வு தயாராக உள்ளது'
          : 'ஆன்லைன் AI நோய் கண்டறிதல் தற்போது கிடைக்கவில்லை. கல்வி குறிப்பு நூலகம் செயல்பாட்டில் உள்ளது.'
      },
      chatbot: {
        status: geminiConfigured ? 'active' : 'unavailable',
        mode: geminiConfigured ? 'gemini-llm' : 'unavailable',
        label_en: geminiConfigured
          ? 'Online AI Agriculture Assistant Connected'
          : 'Online AI Agriculture Assistant is temporarily unavailable.',
        label_ta: geminiConfigured
          ? 'ஆன்லைன் AI வேளாண் உதவியாளர் இணைக்கப்பட்டுள்ளது'
          : 'ஆன்லைன் AI வேளாண் உதவியாளர் தற்போது கிடைக்கவில்லை.'
      },
      market_live: {
        status: marketConfigured ? 'configured' : 'demo-reference',
        mode: marketConfigured ? 'agmarknet' : 'demo-reference'
      }
    }
  });
});

router.post('/recommend-crop', (req, res) => {
  const { locality_id, soil_type, season, water_availability, farm_acres, category } = req.body || {};

  const localities = readJson('localities.json') || [];
  let crops = readJson('crops.json') || [];

  const locality = localities.find((l) => l.id === locality_id);
  if (!locality) {
    return res.status(400).json({
      ok: false,
      error: 'Please select a valid locality inside Theni District.',
      error_ta: 'தேனி மாவட்டத்திற்குள் உள்ள சரியான பகுதியைத் தேர்ந்தெடுக்கவும்.'
    });
  }

  const validSoils = ['red_loam', 'alluvial', 'black_cotton', 'forest_laterite', 'sandy_loam'];
  const validSeasons = ['kuruvai', 'samba', 'summer', 'perennial'];
  const validWater = ['low', 'medium', 'high'];
  const validCategories = ['all', 'fruits', 'plantation', 'food', 'vegetables', 'other'];

  if (!validSoils.includes(soil_type)) {
    return res.status(400).json({ ok: false, error: 'Invalid soil type selected.', error_ta: 'தவறான மண் வகை.' });
  }
  if (!validSeasons.includes(season)) {
    return res.status(400).json({ ok: false, error: 'Invalid cropping season selected.', error_ta: 'தவறான பருவம்.' });
  }
  if (!validWater.includes(water_availability)) {
    return res.status(400).json({ ok: false, error: 'Invalid water availability selected.', error_ta: 'தவறான நீர் வசதி.' });
  }

  const selectedCat = validCategories.includes(category) ? category : 'all';
  if (selectedCat !== 'all') {
    crops = crops.filter((c) => c.category_key === selectedCat);
  }

  const scored = crops
    .map((crop) => {
      let score = 0;
      const reasonsEn = [];
      const reasonsTa = [];

      if (crop.best_zones.includes(locality.zone)) {
        score += 35;
        reasonsEn.push(`Thrives in ${locality.name_en} agro-climatic zone`);
        reasonsTa.push(`${locality.name_ta} தட்பவெப்ப மண்டலத்திற்கு மிகவும் ஏற்றது`);
      } else {
        score += 8;
      }

      if (crop.soils.includes(soil_type)) {
        score += 30;
        reasonsEn.push('Strong soil compatibility');
        reasonsTa.push('தேர்ந்தெடுத்த மண் வகையுடன் நன்கு பொருந்துகிறது');
      } else {
        score += 5;
      }

      if (crop.water_needs.includes(water_availability)) {
        score += 20;
        reasonsEn.push('Matches available irrigation water');
        reasonsTa.push('உங்கள் பாசன நீர் வசதிக்குப் பொருத்தமானது');
      } else if (water_availability === 'high' && crop.water_needs.includes('medium')) {
        score += 14;
      } else {
        score += 2;
      }

      if (crop.seasons.includes(season)) {
        score += 15;
        reasonsEn.push('Ideal for chosen season');
        reasonsTa.push('தேர்ந்தெடுத்த சாகுபடிப் பருவத்திற்கு ஏற்றது');
      } else if (crop.seasons.includes('perennial')) {
        score += 10;
      } else {
        score += 2;
      }

      if (locality.major_crops.includes(crop.id)) {
        score = Math.min(99, score + 5);
      }

      return {
        ...crop,
        suitability_score: score,
        reasons_en: reasonsEn,
        reasons_ta: reasonsTa
      };
    })
    .filter((c) => c.suitability_score >= 45)
    .sort((a, b) => b.suitability_score - a.suitability_score)
    .slice(0, 6);

  return res.json({
    ok: true,
    engine: 'TNAU / Theni District Agronomic Scoring Engine',
    estimate_note_en: 'Suitability scores and yields are agronomic estimates, not guaranteed harvests. Confirm with a Soil Health Card and local Agricultural Officer.',
    estimate_note_ta: 'பொருத்த மதிப்பீடுகள் மற்றும் மகசூல் தோராயக் கணிப்புகளே (உத்தரவாதம் அல்ல). மண் பரிசோதனை மற்றும் வேளாண் அலுவலரிடம் உறுதிப்படுத்தவும்.',
    inputs: {
      locality: { id: locality.id, name_en: locality.name_en, name_ta: locality.name_ta },
      soil_type,
      season,
      water_availability,
      category: selectedCat,
      farm_acres: Number(farm_acres) > 0 ? Number(farm_acres) : 1
    },
    recommendations: scored
  });
});

router.post('/disease-detect', (req, res) => {
  upload.single('image')(req, res, async (uploadErr) => {
    if (uploadErr) {
      return res.status(400).json({
        ok: false,
        error: uploadErr.message,
        error_ta: 'படம் 4 MB-க்குள் JPG, PNG அல்லது WEBP வடிவத்தில் இருக்க வேண்டும்.'
      });
    }
    if (!req.file) {
      return res.status(400).json({
        ok: false,
        error: 'Please select or capture a crop leaf image.',
        error_ta: 'தயவுசெய்து பயிர் இலையின் புகைப்படத்தைத் தேர்ந்தெடுக்கவும்.'
      });
    }

    const cropHint = String(req.body?.crop || 'Unknown crop').trim();
    const localityId = String(req.body?.locality_id || 'theni').trim();

    const localities = readJson('localities.json') || [];
    const locality = localities.find((l) => l.id === localityId) || localities[0];
    const guides = readJson('disease-guides.json') || [];
    const matchingGuides = guides.filter((g) =>
      cropHint === 'all' || !cropHint || cropHint === 'Other'
        ? true
        : g.crop_en.toLowerCase().includes(cropHint.toLowerCase()) ||
          cropHint.toLowerCase().includes(g.crop_en.toLowerCase())
    );

    const imageMeta = {
      originalName: req.file.originalname,
      mimeType: req.file.mimetype,
      sizeKB: Math.max(1, Math.round(req.file.size / 1024))
    };

    try {
      if (!getGeminiKey()) {
        return res.json({
          ok: true,
          mode: 'unavailable',
          message_en:
            'Online AI leaf diagnosis is temporarily unavailable right now. Your photo was not diagnosed by AI. Below are educational reference guides from Theni District for your selected crop.',
          message_ta:
            'ஆன்லைன் AI நோய் கண்டறிதல் சேவை தற்போது கிடைக்கவில்லை. உங்கள் படத்திற்குப் போலியான AI கணிப்பு உருவாக்கப்படவில்லை. கீழே உள்ள தேனி மாவட்டக் கல்வி குறிப்பு வழிகாட்டியைப் பார்க்கவும்.',
          imageMeta,
          locality: { name_en: locality.name_en, name_ta: locality.name_ta },
          referenceGuides: matchingGuides.length ? matchingGuides : guides.slice(0, 3)
        });
      }

      const imageBase64 = req.file.buffer.toString('base64');
      const prompt =
        `You are an expert agricultural plant pathologist helping farmers in ${locality.name_en}, Theni District, Tamil Nadu. ` +
        `Inspect the uploaded image carefully (farmer crop hint: "${cropHint}"). ` +
        `Return ONLY a valid JSON object with these exact keys:\n` +
        `{\n` +
        `  "is_plant_image": boolean,\n` +
        `  "is_healthy": boolean,\n` +
        `  "crop_en": string,\n` +
        `  "crop_ta": string,\n` +
        `  "disease_name_en": string,\n` +
        `  "disease_name_ta": string,\n` +
        `  "confidence_reliable": boolean,\n` +
        `  "confidence_score": number | null,\n` +
        `  "symptoms_en": string,\n` +
        `  "symptoms_ta": string,\n` +
        `  "causes_en": string,\n` +
        `  "causes_ta": string,\n` +
        `  "treatment_en": string,\n` +
        `  "treatment_ta": string,\n` +
        `  "prevention_en": string,\n` +
        `  "prevention_ta": string\n` +
        `}\n` +
        `Rules: If the image is not a plant/leaf or is too blurry, set is_plant_image=false, confidence_reliable=false, confidence_score=null, and explain clearly in both English and simple Tamil. Never invent a disease if the leaf looks healthy (set is_healthy=true). Only set confidence_reliable=true and a 0-100 confidence_score when visual evidence is clear.`;

      const rawText = await callGemini(
        [
          {
            role: 'user',
            parts: [
              { text: prompt },
              { inlineData: { mimeType: req.file.mimetype, data: imageBase64 } }
            ]
          }
        ],
        '',
        { responseMimeType: 'application/json', temperature: 0.2 }
      );

      const parsed = extractJsonObject(rawText);
      if (!parsed || typeof parsed.is_plant_image !== 'boolean' || !parsed.disease_name_en) {
        throw new Error('INVALID_AI_VISION_SCHEMA');
      }

      return res.json({
        ok: true,
        mode: 'live-ai',
        provider: 'AI Vision Diagnosis',
        locality: { name_en: locality.name_en, name_ta: locality.name_ta },
        imageMeta,
        analysis: parsed
      });
    } catch (err) {
      console.error('Disease detection AI unavailable:', err.code || err.message);
      return res.json({
        ok: true,
        mode: 'unavailable',
        message_en:
          'Online AI leaf diagnosis could not be completed right now. No fake prediction was generated. You can review the educational Reference Library below or send this issue to a Theni Agricultural Officer.',
        message_ta:
          'ஆன்லைன் AI இலைப் பகுப்பாய்வைத் தற்போது முடிக்க முடியவில்லை. போலியான கணிப்பு எதுவும் காட்டப்படவில்லை. கீழே உள்ள கல்வி வழிகாட்டியைப் பார்க்கவும் அல்லது வேளாண் அலுவலரிடம் கேளுங்கள்.',
        imageMeta,
        locality: { name_en: locality.name_en, name_ta: locality.name_ta },
        referenceGuides: matchingGuides.length ? matchingGuides : guides.slice(0, 3)
      });
    }
  });
});

async function findEducationalReference(message, lang, locality) {
  const q = message.toLowerCase();
  const mentionsExport = /\b(export|exporting|exporter|apeda|iec|export market|exports from india)\b/.test(q) ||
    /ஏற்றுமதி|ஏற்றுமதி|ஏற்றுமதிக்கு|ஏற்றுமதியில்/.test(q);
  const mentionsImport = /\b(import procedure|importing|import machinery|import fertilizer|import seeds|import requirements)\b/.test(q) ||
    /இறக்குமதி நடைமுறை|இறக்குமதி விதி|இறக்குமதி செய்ய|இறக்குமதி தேவைகள்/.test(q);
  if (mentionsExport || mentionsImport) {
    const wantsIec = /\biec\b|importer.exporter code|import.export code/.test(q) || /ஐஇசி|இறக்குமதி ஏற்றுமதி குறியீடு/.test(q);
    const wantsApeda = /\bapeda\b/.test(q) || /ஆபெடா/.test(q);
    const asksMarkets = /which countries|countries import|destination countr|export market|நாடுகள்.*இறக்குமதி|இலக்கு நாடுகள்/.test(q);
    if (lang === 'ta') {
      if (wantsIec) return 'IEC (Importer Exporter Code) என்பது இந்தியாவில் இறக்குமதி/ஏற்றுமதி செய்யப் பயன்படும் DGFT குறியீடு; சட்டத்தில் விலக்கு உள்ளதா என்பதைப் பொறுத்து விதிகள் மாறலாம். DGFT தளத்தில் தற்போதைய தகுதி, விண்ணப்பம் மற்றும் KYC தேவைகளைச் சரிபார்க்கவும்: https://www.dgft.gov.in/CP/ .';
      if (wantsApeda) return 'APEDA, குறிப்பிட்ட வேளாண் மற்றும் பதப்படுத்தப்பட்ட உணவுப் பொருட்களின் ஏற்றுமதிக்கு உரிய அமைப்பு. பொருள் APEDA வரம்பில் உள்ளதா, RCMC பதிவு தேவையா, தற்போதைய நடைமுறை என்ன என்பதை APEDA அதிகாரப்பூர்வ தளத்தில் சரிபார்க்கவும்: https://apeda.gov.in/ . பதிவு அல்லது சந்தை அணுகல் தானாக உறுதி செய்யப்படாது.';
      if (asksMarkets) return 'இந்தியாவிலிருந்து வேளாண் பொருட்கள் பல நாடுகளுக்கு ஏற்றுமதி செய்யப்படுகின்றன; ஆனால் தேனி மாவட்டப் பொருளுக்கு குறிப்பிட்ட நாடு அல்லது வாங்குபவர் உறுதி செய்யப்படவில்லை. நாட்டின் சந்தை அணுகல், இறக்குமதி அனுமதி மற்றும் தாவர சுகாதார விதிகள் பொருள்/பிறப்பிடம்/நேர்த்தியைப் பொறுத்து மாறும். APEDA, DGFT மற்றும் இலக்கு நாட்டு அதிகாரியிடம் சரிபார்க்கவும்: https://apeda.gov.in/ · https://www.dgft.gov.in/CP/ · https://ppqs.gov.in/ .';
      if (mentionsImport) return 'இறக்குமதிக்கு முன்: (1) DGFT ITC(HS) இறக்குமதி கொள்கை மற்றும் பொருள் கட்டுப்பாட்டைச் சரிபார்க்கவும்; (2) விதை/தாவரம், உரம், பூச்சிக்கொல்லி போன்றவற்றுக்கு முன்கூட்டிய அனுமதி/பதிவு தேவையா உறுதிப்படுத்தவும்; (3) வணிக விலைப்பட்டியல், பேக்கிங் பட்டியல், தோற்றச் சான்று மற்றும் தேவைப்பட்டால் தாவர சுகாதார ஆவணங்களைப் பெறவும்; (4) ICEGATE-ல் Bill of Entry மற்றும் சுங்க அனுமதியை முடிக்கவும். கட்டுப்பாடுள்ள பொருட்கள் சுதந்திரமாக இறக்குமதி செய்யக்கூடியவை அல்ல. https://www.dgft.gov.in/CP/ · https://www.icegate.gov.in/ · https://ppqs.gov.in/ .';
      return 'ஏற்றுமதிக்கு முன் இலக்கு நாட்டின் அனுமதி, தரம்/பூச்சிக்கொல்லி எச்ச வரம்பு, பேக்கிங் மற்றும் குளிர்சங்கிலியை அந்த நாட்டின் அதிகாரி மற்றும் இறக்குமதியாளரிடம் உறுதிப்படுத்தவும். IEC-க்கு DGFT; பொருள் சார்ந்த APEDA/வாரியப் பதிவு பொருந்தினால் பெறவும்; வணிக விலைப்பட்டியல், பேக்கிங் பட்டியல், தேவைப்பட்டால் தோற்றச் சான்று மற்றும் தாவர சுகாதாரச் சான்று தயாரிக்கவும்; ICEGATE வழியாக Shipping Bill தாக்கல் செய்து போக்குவரத்து ஆவணத்தைப் பெறவும். பயிர் தானாக ஏற்றுமதிக்குத் தயாராகிவிடாது. https://www.dgft.gov.in/CP/ · https://apeda.gov.in/ · https://www.icegate.gov.in/ · https://ppqs.gov.in/ .';
    }
    if (wantsIec) return 'The Importer Exporter Code (IEC) is the DGFT-issued code used for import/export business in India, subject to applicable exemptions and current policy. Check DGFT’s current eligibility, application and KYC requirements: https://www.dgft.gov.in/CP/.';
    if (wantsApeda) return 'APEDA is the relevant authority for specified agricultural and processed-food exports. Check whether your exact product is covered, whether APEDA RCMC registration applies, and the current application process at https://apeda.gov.in/. Registration does not guarantee market access or an export order.';
    if (asksMarkets) return 'India exports agricultural products to multiple markets, but no destination or buyer is confirmed for a particular Theni product. Market access, import permits and plant-health rules depend on the exact commodity, origin and treatment. Check APEDA, DGFT and the destination authority: https://apeda.gov.in/ · https://www.dgft.gov.in/CP/ · https://ppqs.gov.in/.';
    if (mentionsImport) return 'Before importing: (1) check the DGFT ITC(HS) import policy and whether the exact product is restricted; (2) confirm any advance permit/registration for seeds or plants, fertilizers, pesticides or other regulated goods; (3) obtain the commercial invoice, packing list, origin evidence and phytosanitary documents where required; (4) file the Bill of Entry and complete customs clearance through ICEGATE. Regulated goods are not freely importable. https://www.dgft.gov.in/CP/ · https://www.icegate.gov.in/ · https://ppqs.gov.in/.';
    return 'Before exporting, confirm destination admissibility, quality/residue limits, packaging and cold-chain needs with the destination authority and importer. Obtain an IEC through DGFT; check whether APEDA or a commodity-board registration applies; prepare the commercial invoice, packing list, origin evidence and phytosanitary certificate where required; file the Shipping Bill through ICEGATE and arrange the transport document. A crop is not automatically export-ready. https://www.dgft.gov.in/CP/ · https://apeda.gov.in/ · https://www.icegate.gov.in/ · https://ppqs.gov.in/.';
  }

  const crops = readJson('crops.json') || [];
  const schemes = await readRuntime('runtime-schemes.json', 'schemes.json') || [];
  const guides = readJson('disease-guides.json') || [];

  const matchedCrop = crops.find(
    (c) =>
      q.includes(c.id.replace('_', ' ')) ||
      q.includes(c.name_en.toLowerCase().split(' ')[0]) ||
      q.includes(c.name_ta.split(' ')[0])
  );
  if (matchedCrop) {
    return lang === 'ta'
      ? `📚 கல்வி குறிப்பு (${matchedCrop.name_ta}): ${matchedCrop.notes_ta}\n• உர அளவு: ${matchedCrop.npk_kg_acre}\n• பொதுவான நோய்கள்: ${matchedCrop.diseases_ta || '-'}`
      : `📚 Reference Note (${matchedCrop.name_en}): ${matchedCrop.notes_en}\n• NPK Dosage: ${matchedCrop.npk_kg_acre}\n• Common Diseases: ${matchedCrop.diseases_en || '-'}`;
  }

  const matchedDisease = guides.find(
    (d) =>
      q.includes('disease') ||
      q.includes('leaf') ||
      q.includes('spot') ||
      q.includes('mildew') ||
      q.includes('rot') ||
      q.includes('நோய்') ||
      q.includes('இலை') ||
      q.includes('அழுகல்')
  );
  if (matchedDisease) {
    return lang === 'ta'
      ? `📚 கல்வி குறிப்பு (${matchedDisease.disease_ta}): ${matchedDisease.symptoms_ta}\n• இயற்கை தீர்வு: ${matchedDisease.organic_control_ta}`
      : `📚 Reference Note (${matchedDisease.disease_en}): ${matchedDisease.symptoms_en}\n• Organic Control: ${matchedDisease.organic_control_en}`;
  }

  if (
    q.includes('scheme') ||
    q.includes('subsidy') ||
    q.includes('drip') ||
    q.includes('insurance') ||
    q.includes('திட்டம்') ||
    q.includes('மானியம்') ||
    q.includes('காப்பீடு')
  ) {
    const s = schemes[0];
    if (s) {
      return lang === 'ta'
        ? `📚 கல்வி குறிப்பு (${s.name_ta}): ${s.subsidy_ta}`
        : `📚 Reference Note (${s.name_en}): ${s.subsidy_en}`;
    }
  }

  if (
    q.includes('cumbum') ||
    q.includes('bodi') ||
    q.includes('periyakulam') ||
    q.includes('andipatti') ||
    q.includes('theni') ||
    q.includes('கம்பம்') ||
    q.includes('போடி') ||
    q.includes('பெரியகுளம்') ||
    q.includes('ஆண்டிபட்டி') ||
    q.includes('தேனி')
  ) {
    return lang === 'ta'
      ? `📚 பகுதி தகவல் (${locality.name_ta}): நீர் ஆதாரம் - ${locality.water_sources_ta}. அலுவலகம் - ${locality.agri_office_ta}`
      : `📚 Locality Note (${locality.name_en}): Water - ${locality.water_sources_en}. Office - ${locality.agri_office_en}`;
  }

  return '';
}

router.post('/chat', asyncRoute(async (req, res) => {
  const { message, language, locality_id, history } = req.body || {};
  const lang = language === 'ta' ? 'ta' : 'en';

  if (!message || !String(message).trim()) {
    return res.status(400).json({
      ok: false,
      error: 'Please enter a farming question before sending.',
      error_ta: 'தயவுசெய்து உங்கள் விவசாயக் கேள்வியை உள்ளிடவும்.'
    });
  }

  const cleanMsg = String(message).trim().slice(0, 1000);
  const localities = readJson('localities.json') || [];
  const locality = localities.find((l) => l.id === locality_id) || localities[0];

  if (!getGeminiKey()) {
    return res.json({
      ok: true,
      mode: 'unavailable',
      message_en:
        'Online AI Agriculture Assistant is temporarily unavailable. Please use the Major Crops, Soil & Fertilizer, or Farmer Assistance pages — or check the educational note below.',
      message_ta:
        'ஆன்லைன் AI வேளாண் உதவியாளர் தற்போது கிடைக்கவில்லை. தேனி முக்கிய பயிர்கள், மண் & உரம் அல்லது விவசாயி உதவி மையத்தைப் பயன்படுத்தவும்.',
      referenceSnippet: await findEducationalReference(cleanMsg, lang, locality)
    });
  }

  try {
    const systemPrompt =
      `You are the THENI UZHAVU AI Agriculture Assistant exclusively supporting farmers in Theni District, Tamil Nadu ` +
      `(Theni, Periyakulam, Bodinayakanur, Cumbum, Uthamapalayam, Andipatti, Chinnamanur, Veerapandi, Megamalai, Kadamalaikundu). ` +
      `Selected farmer locality: ${locality.name_en} (${locality.water_sources_en}). ` +
      `Capabilities & Rules:\n` +
      `1. Answer natural-language questions on crop selection, banana/grape/cardamom/mango/paddy cultivation, yellow leaves/deficiencies, fertilizers, pest & disease control, irrigation, Indian agricultural export/import basics (referring to APEDA, DGFT, Spices Board, Indian Customs), and Tamil Nadu government schemes.\n` +
      `2. Give clear, step-by-step guidance in simple language ordinary farmers can follow.\n` +
      `3. Ask brief clarifying questions when critical farm details (crop, soil, locality, symptoms) are missing.\n` +
      `4. Distinguish general AI guidance from verified official data; never invent government subsidies, live market prices, live weather, or export regulations.\n` +
      `5. For export/import questions, explain that IEC is obtained through DGFT; APEDA RCMC is product/applicability dependent; commercial invoice, packing list, origin evidence, customs declarations, and transport documents depend on the shipment; plant/food imports and exports require exact destination/product checks. Never state that a crop is export-ready or an input freely importable without verification.\n` +
      `6. Give official starting references only when relevant: https://www.dgft.gov.in/CP/, https://apeda.gov.in/, https://www.icegate.gov.in/, https://ppqs.gov.in/, https://www.indianspices.com/, https://coffeeboard.gov.in/, and https://www.fssai.gov.in/. Tell users to verify current product- and destination-specific rules with the competent authority; do not infer a permit from a general checklist.\n` +
      `7. Remind farmers to confirm chemical dosages or major decisions with a local Theni Agricultural Officer.\n` +
      `8. If a question is unrelated to agriculture or farmer support, politely explain your scope and guide them back to farming help.\n` +
      `Reply naturally in ${lang === 'ta' ? 'simple, natural Tamil (தமிழ்)' : 'simple, clear English'}.`;

    const safeHistory = Array.isArray(history)
      ? history
          .slice(-6)
          .filter((h) => h && (h.role === 'user' || h.role === 'model') && typeof h.text === 'string' && h.text.trim())
          .map((h) => ({ role: h.role, parts: [{ text: h.text.trim().slice(0, 800) }] }))
      : [];

    const contents = [...safeHistory, { role: 'user', parts: [{ text: cleanMsg }] }];
    const aiReply = await callGemini(contents, systemPrompt, { temperature: 0.35, maxOutputTokens: 900 });

    return res.json({
      ok: true,
      mode: 'live-ai',
      provider: lang === 'ta' ? 'AI வேளாண் உதவியாளர்' : 'AI Agriculture Assistant',
      reply: aiReply
    });
  } catch (err) {
    console.error('Chatbot AI unavailable:', err.code || err.message);
    return res.json({
      ok: true,
      mode: 'unavailable',
      message_en:
        'Online AI Agriculture Assistant could not respond right now. Please try again shortly or submit your question to a Theni Agricultural Officer.',
      message_ta:
        'ஆன்லைன் AI வேளாண் உதவியாளரால் இப்போது பதிலளிக்க முடியவில்லை. சிறிது நேரம் கழித்து முயற்சிக்கவும் அல்லது வேளாண் அலுவலரிடம் கேளுங்கள்.',
      referenceSnippet: await findEducationalReference(cleanMsg, lang, locality)
    });
  }
}));

module.exports = router;
