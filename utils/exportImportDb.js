const mysql = require('mysql2/promise');
const { readJson } = require('./jsonStore');

let pool;
let initialized;

function isConfigured() {
  return Boolean(process.env.MYSQL_HOST && process.env.MYSQL_USER && process.env.MYSQL_DATABASE);
}

function getPool() {
  if (!isConfigured()) {
    const error = new Error('Export & Import enquiries require MYSQL_HOST, MYSQL_USER, and MYSQL_DATABASE configuration.');
    error.status = 503;
    error.error_ta = '???????? / ????????? ?????????????? MySQL ??????? ????.';
    throw error;
  }
  if (!pool) {
    pool = mysql.createPool({
      host: process.env.MYSQL_HOST,
      port: Number(process.env.MYSQL_PORT || 3306),
      user: process.env.MYSQL_USER,
      password: process.env.MYSQL_PASSWORD || '',
      database: process.env.MYSQL_DATABASE,
      ssl: process.env.MYSQL_SSL === 'true'
        ? { ca: process.env.MYSQL_SSL_CA?.replace(/\\n/g, '\n') }
        : undefined,
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0,
      charset: 'utf8mb4'
    });
  }
  return pool;
}

const schema = [
  `CREATE TABLE IF NOT EXISTS export_products (
    id VARCHAR(80) PRIMARY KEY, category VARCHAR(80) NOT NULL, name_en VARCHAR(255) NOT NULL,
    name_ta VARCHAR(255) NOT NULL, payload JSON NOT NULL, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_export_product_category (category)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
  `CREATE TABLE IF NOT EXISTS import_products (
    id VARCHAR(80) PRIMARY KEY, category VARCHAR(80) NOT NULL, name_en VARCHAR(255) NOT NULL,
    name_ta VARCHAR(255) NOT NULL, payload JSON NOT NULL, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_import_product_category (category)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
  `CREATE TABLE IF NOT EXISTS export_countries (
    id VARCHAR(100) PRIMARY KEY, country_en VARCHAR(255) NOT NULL, country_ta VARCHAR(255) NOT NULL,
    payload JSON NOT NULL
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
  `CREATE TABLE IF NOT EXISTS import_countries (
    id VARCHAR(100) PRIMARY KEY, country_en VARCHAR(255) NOT NULL, country_ta VARCHAR(255) NOT NULL,
    payload JSON NOT NULL
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
  `CREATE TABLE IF NOT EXISTS export_documents (
    id VARCHAR(80) PRIMARY KEY, step_number INT NOT NULL, title_en VARCHAR(255) NOT NULL,
    title_ta VARCHAR(255) NOT NULL, payload JSON NOT NULL
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
  `CREATE TABLE IF NOT EXISTS import_documents (
    id VARCHAR(80) PRIMARY KEY, step_number INT NOT NULL, title_en VARCHAR(255) NOT NULL,
    title_ta VARCHAR(255) NOT NULL, payload JSON NOT NULL
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
  `CREATE TABLE IF NOT EXISTS export_enquiries (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY, reference_number VARCHAR(32) NOT NULL UNIQUE,
    owner_id VARCHAR(100) NOT NULL, business_name VARCHAR(180) NOT NULL, contact VARCHAR(180) NOT NULL,
    product_id VARCHAR(80), product_name VARCHAR(180) NOT NULL, quantity DECIMAL(14,3) NOT NULL,
    quantity_unit VARCHAR(30) NOT NULL, destination_country VARCHAR(120) NOT NULL,
    expected_price DECIMAL(14,2), quality_details TEXT NOT NULL, additional_requirements TEXT,
    status VARCHAR(32) NOT NULL DEFAULT 'received', created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_export_owner_created (owner_id, created_at), INDEX idx_export_status (status),
    CONSTRAINT fk_export_enquiry_product FOREIGN KEY (product_id) REFERENCES export_products(id) ON DELETE SET NULL
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
  `CREATE TABLE IF NOT EXISTS import_enquiries (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY, reference_number VARCHAR(32) NOT NULL UNIQUE,
    owner_id VARCHAR(100) NOT NULL, business_name VARCHAR(180) NOT NULL, contact VARCHAR(180) NOT NULL,
    product_name VARCHAR(180) NOT NULL, category VARCHAR(80) NOT NULL, quantity DECIMAL(14,3) NOT NULL,
    quantity_unit VARCHAR(30) NOT NULL, country_of_origin VARCHAR(120) NOT NULL,
    estimated_budget DECIMAL(14,2), additional_requirements TEXT,
    status VARCHAR(32) NOT NULL DEFAULT 'received', created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_import_owner_created (owner_id, created_at), INDEX idx_import_status (status)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
  `CREATE TABLE IF NOT EXISTS enquiry_status_history (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY, enquiry_type ENUM('export','import') NOT NULL,
    enquiry_id BIGINT UNSIGNED NOT NULL, reference_number VARCHAR(32) NOT NULL,
    old_status VARCHAR(32), new_status VARCHAR(32) NOT NULL, changed_by VARCHAR(100) NOT NULL,
    note VARCHAR(500), created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_enquiry_history_ref (enquiry_type, reference_number, created_at),
    INDEX idx_enquiry_history_id (enquiry_type, enquiry_id)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`
];

function readCatalogue() {
  return readJson('export-import.json');
}

async function seedRows(db, table, rows, key, fields) {
  const sql = `INSERT INTO ${table} (${fields.join(', ')}) VALUES (${fields.map(() => '?').join(', ')})
    ON DUPLICATE KEY UPDATE ${fields.slice(1).map((field) => `${field}=VALUES(${field})`).join(', ')}`;
  for (const row of rows) {
    const payload = JSON.stringify(row);
    await db.execute(sql, fields.map((field) => {
      if (field === key) return row.id;
      if (field === 'payload') return payload;
      if (field === 'step_number') return row.step;
      return row[field];
    }));
  }
}

function safeCountryId(name) {
  return `origin-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
}

function exportCountryProfiles(data) {
  const groupedProducts = (index) => (data.export_countries[index] || {});
  const gulf = groupedProducts(0);
  const europe = groupedProducts(1);
  const asia = groupedProducts(2);
  const america = groupedProducts(3);
  return [
    { id: 'market-uae', country_en: 'United Arab Emirates', country_ta: 'ஐக்கிய அரபு அமீரகம்', flag: '🇦🇪', aliases: ['UAE'], source: 'https://u.ae/en/information-and-services/business/food-safety', base: gulf },
    { id: 'market-saudi', country_en: 'Saudi Arabia', country_ta: 'சவூதி அரேபியா', flag: '🇸🇦', aliases: ['Saudi'], source: 'https://www.sfda.gov.sa/en', base: gulf },
    { id: 'market-qatar', country_en: 'Qatar', country_ta: 'கத்தார்', flag: '🇶🇦', aliases: [], source: 'https://www.moph.gov.qa/english/Pages/default.aspx', base: gulf },
    { id: 'market-oman', country_en: 'Oman', country_ta: 'ஓமன்', flag: '🇴🇲', aliases: [], source: 'https://www.moh.gov.om/en/', base: gulf },
    { id: 'market-united-kingdom', country_en: 'United Kingdom', country_ta: 'ஐக்கிய இராச்சியம்', flag: '🇬🇧', aliases: ['UK'], source: 'https://www.gov.uk/guidance/import-plants-and-plant-products-from-non-eu-countries', base: europe },
    { id: 'market-netherlands', country_en: 'Netherlands', country_ta: 'நெதர்லாந்து', flag: '🇳🇱', aliases: ['EU'], source: 'https://trade.ec.europa.eu/access-to-markets/en/home', base: europe },
    { id: 'market-singapore', country_en: 'Singapore', country_ta: 'சிங்கப்பூர்', flag: '🇸🇬', aliases: [], source: 'https://www.sfa.gov.sg/food-import-export/bringing-food-into-singapore-and-exporting', base: asia },
    { id: 'market-malaysia', country_en: 'Malaysia', country_ta: 'மலேசியா', flag: '🇲🇾', aliases: [], source: 'https://www.maqis.gov.my/', base: asia },
    { id: 'market-united-states', country_en: 'United States', country_ta: 'அமெரிக்கா', flag: '🇺🇸', aliases: ['USA'], source: 'https://www.aphis.usda.gov/plant-imports', base: america },
    { id: 'market-japan', country_en: 'Japan', country_ta: 'ஜப்பான்', flag: '🇯🇵', aliases: [], source: 'https://www.maff.go.jp/aqs/english/', base: america }
  ].map((country) => ({
    ...country,
    market_information_en: country.base.key_products_en,
    market_information_ta: country.base.key_products_ta,
    key_products_en: country.base.key_products_en,
    key_products_ta: country.base.key_products_ta,
    market_requirements_en: country.base.requirements_en,
    market_requirements_ta: country.base.requirements_ta,
    requirements_en: 'General market context only. This is not a verified current import requirement. Confirm the exact commodity, origin, treatment, food-safety and plant-health rules with the destination authority and importer before shipment.',
    requirements_ta: 'பொதுவான சந்தைத் தகவல் மட்டுமே; தற்போதைய இறக்குமதி விதிகள் சரிபார்க்கப்பட்டவை அல்ல. அனுப்புவதற்கு முன் குறிப்பிட்ட பொருள், பிறப்பிடம், நேர்த்தி, உணவுப் பாதுகாப்பு மற்றும் தாவர சுகாதார விதிகளை இலக்கு நாட்டு அதிகாரி மற்றும் இறக்குமதியாளரிடம் உறுதிப்படுத்தவும்.',
    official_sources: [country.source, 'https://www.apeda.gov.in/', 'https://ppqs.gov.in/']
  }));
}

async function initialize() {
  const db = getPool();
  if (!initialized) {
    initialized = (async () => {
      for (const statement of schema) await db.query(statement);
      const data = readCatalogue();
      const exportProducts = (data.export_products || []).map((product) => ({
        ...product,
        quality_requirements_en: `${product.export_ready_note_en} Confirm destination-specific grades, testing, residue limits, traceability and admissibility with the competent authority before shipment.`,
        quality_requirements_ta: `${product.export_ready_note_ta} அனுப்புவதற்கு முன் இலக்கு நாட்டின் தரம், பரிசோதனை, எச்ச வரம்பு, தடமறிதல் மற்றும் அனுமதியை அதிகாரிகளிடம் உறுதிப்படுத்தவும்.`,
        storage_en: ['fruits', 'vegetables'].includes(product.category)
          ? 'Use a crop-appropriate clean cold chain where required; temperature and humidity must be confirmed for the variety, treatment and destination.'
          : 'Store clean and dry, protected from moisture, heat, light, odours and pests. Confirm allowable moisture and conditions for the product and buyer.',
        storage_ta: ['fruits', 'vegetables'].includes(product.category)
          ? 'தேவையானபோது பயிருக்கு ஏற்ற சுத்தமான குளிர்சங்கிலியைப் பயன்படுத்தவும்; ரகம், நேர்த்தி மற்றும் இலக்கு நாட்டுக்கான வெப்பநிலை/ஈரப்பதத்தை உறுதிப்படுத்தவும்.'
          : 'ஈரம், வெப்பம், வெளிச்சம், மணம் மற்றும் பூச்சிகளிலிருந்து பாதுகாத்து சுத்தமாகவும் உலர்வாகவும் சேமிக்கவும். பொருள் மற்றும் வாங்குபவருக்கான ஈரப்பத வரம்பை உறுதிப்படுத்தவும்.',
        description_en: `${product.name_en}. Theni growing/collection areas: ${product.theni_hub_en || 'Theni District'}.`,
        description_ta: `${product.name_ta}. தேனி சாகுபடி / சேகரிப்பு பகுதிகள்: ${product.theni_hub_ta || 'தேனி மாவட்டம்'}.`,
        certifications_en: product.authority_en || 'Applicable registrations and certificates depend on product and destination; verify with APEDA, the relevant commodity board, DPPQS, and destination authority.',
        certifications_ta: product.authority_ta || 'பொருள் மற்றும் நாட்டைப் பொறுத்து சான்றிதழ்கள் மாறும்; APEDA, தொடர்புடைய வாரியம், DPPQS மற்றும் இலக்கு நாட்டு அதிகாரியிடம் சரிபார்க்கவும்.',
        suitability_en: 'Potentially suitable for evaluation; not confirmed export-ready.',
        suitability_ta: 'மதிப்பீடு செய்யக்கூடிய வாய்ப்பு உள்ளது; ஏற்றுமதிக்குத் தயாராக உள்ளது என உறுதி செய்யப்படவில்லை.'
      }));
      await seedRows(db, 'export_products', exportProducts, 'id', ['id', 'category', 'name_en', 'name_ta', 'payload']);
      const importProducts = (data.import_items || []).map((product) => ({
        ...product,
        certifications_en: product.regulatory_en,
        certifications_ta: product.regulatory_ta
      }));
      await seedRows(db, 'import_products', importProducts, 'id', ['id', 'category', 'name_en', 'name_ta', 'payload']);
      await seedRows(db, 'export_countries', exportCountryProfiles(data), 'id', ['id', 'country_en', 'country_ta', 'payload']);

      const importCountries = [...new Set((data.import_items || []).flatMap((item) => item.source_countries || []))]
        .map((country) => ({
          id: safeCountryId(country),
          country_en: country,
          country_ta: ({
            Jordan: 'ஜோர்டான்', Belgium: 'பெல்ஜியம்', Norway: 'நார்வே', China: 'சீனா', Israel: 'இஸ்ரேல்',
            Netherlands: 'நெதர்லாந்து', Thailand: 'தாய்லாந்து', Taiwan: 'தைவான்', Japan: 'ஜப்பான்',
            Germany: 'ஜெர்மனி', France: 'பிரான்ஸ்', Italy: 'இத்தாலி', Spain: 'ஸ்பெயின்',
            UnitedStates: 'அமெரிக்கா', SouthKorea: 'தென் கொரியா'
          })[country.replace(/\s/g, '')] || country,
          product_categories: [...new Set((data.import_items || []).filter((item) => item.source_countries?.includes(country)).map((item) => item.category_en))],
          product_categories_ta: [...new Set((data.import_items || []).filter((item) => item.source_countries?.includes(country)).map((item) => item.category_ta))],
          requirements_en: 'Indicative country of origin only. Verify supplier credentials, Indian import policy, product permits and current customs requirements before ordering.',
          requirements_ta: 'குறிப்புக்கான மூல நாடு மட்டுமே. ஆர்டர் செய்வதற்கு முன் சப்ளையர், இந்திய இறக்குமதி கொள்கை மற்றும் அனுமதிகளைச் சரிபார்க்கவும்.',
          official_sources: ['https://www.dgft.gov.in/', 'https://www.icegate.gov.in/', 'https://ppqs.gov.in/']
        }));
      await seedRows(db, 'import_countries', importCountries, 'id', ['id', 'country_en', 'country_ta', 'payload']);

      for (const [table, steps] of [['export_documents', data.export_steps || []], ['import_documents', data.import_steps || []]]) {
        await seedRows(db, table, steps.map((step) => ({
          ...step, id: `${table === 'export_documents' ? 'exp' : 'imp'}-step-${step.step}`,
          title_en: step.title_en, title_ta: step.title_ta
        })), 'id', ['id', 'step_number', 'title_en', 'title_ta', 'payload']);
      }
    })().catch((error) => {
      initialized = null;
      throw error;
    });
  }
  await initialized;
  return db;
}

module.exports = { getPool, initialize, isConfigured, readCatalogue };
