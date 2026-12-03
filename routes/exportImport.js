const crypto = require('crypto');
const express = require('express');
const asyncRoute = require('../utils/asyncRoute');
const { initialize, readCatalogue } = require('../utils/exportImportDb');
const { requireSession, requireAdmin } = require('../utils/sessionAuth');

const router = express.Router();
const statuses = new Set(['received', 'under_review', 'needs_information', 'accepted', 'declined', 'closed']);
const importCategories = new Set(['machinery', 'irrigation', 'inputs', 'seeds', 'crop-protection', 'technology']);
const errorTranslations = {
  'Business or farmer name must be at least 2 characters.': 'விவசாயி அல்லது நிறுவனப் பெயர் குறைந்தது 2 எழுத்துகள் இருக்க வேண்டும்.',
  'Enter a valid phone number or email address.': 'சரியான தொலைபேசி எண் அல்லது மின்னஞ்சல் முகவரியை உள்ளிடவும்.',
  'Quantity must be a positive number.': 'அளவு பூஜ்ஜியத்தை விட அதிகமான எண்ணாக இருக்க வேண்டும்.',
  'Quantity must be a positive number within the supported range.': 'அளவு ஆதரிக்கப்படும் வரம்புக்குள் உள்ள பூஜ்ஜியத்தை விட அதிகமான எண்ணாக இருக்க வேண்டும்.',
  'Quantity unit is required.': 'அளவின் அலகு அவசியம்.',
  'Product, destination country, and quality details are required.': 'பொருள், இலக்கு நாடு மற்றும் தர விவரங்கள் அவசியம்.',
  'Select a listed product or enter its name.': 'பட்டியலிலுள்ள பொருளைத் தேர்ந்தெடுக்கவும் அல்லது அதன் பெயரை உள்ளிடவும்.',
  'Expected price must be a non-negative number.': 'எதிர்பார்க்கும் விலை எதிர்மறை எண்ணாக இருக்கக் கூடாது.',
  'Product, category, and country of origin are required.': 'பொருள், வகை மற்றும் பிறப்பிடம் நாடு அவசியம்.',
  'Estimated budget must be a non-negative number.': 'உத்தேச செலவு எதிர்மறை எண்ணாக இருக்கக் கூடாது.',
  'Choose a valid enquiry status.': 'சரியான விசாரணை நிலையைத் தேர்ந்தெடுக்கவும்.',
  'Choose a valid import product category.': 'சரியான இறக்குமதிப் பொருள் வகையைத் தேர்ந்தெடுக்கவும்.',
  'Unknown enquiry type.': 'அறியப்படாத விசாரணை வகை.',
  'Enquiry not found.': 'விசாரணை கிடைக்கவில்லை.'
};

function sendError(res, status, message) {
  return res.status(status).json({ ok: false, error: message, error_ta: errorTranslations[message] || message });
}
const tableByType = {
  export: { enquiries: 'export_enquiries', products: 'export_products' },
  import: { enquiries: 'import_enquiries', products: 'import_products' }
};

function cleanText(value, maxLength) {
  return typeof value === 'string' ? value.trim().slice(0, maxLength) : '';
}

function parseAmount(value, { required = false } = {}) {
  if ((value === '' || value === null || value === undefined) && !required) return null;
  const amount = Number(value);
  return Number.isFinite(amount) && amount >= 0 ? amount : NaN;
}

function validateCommon(body) {
  const businessName = cleanText(body.business_name, 180);
  const contact = cleanText(body.contact, 180);
  const quantity = parseAmount(body.quantity, { required: true });
  const quantityUnit = cleanText(body.quantity_unit, 30);
  const phoneDigits = contact.replace(/\D/g, '');
  const validPhone = /^[+()\d\s.-]+$/.test(contact) && phoneDigits.length >= 7 && phoneDigits.length <= 15;
  const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact);
  if (businessName.length < 2) return { error: 'Business or farmer name must be at least 2 characters.' };
  if (!validPhone && !validEmail) {
    return { error: 'Enter a valid phone number or email address.' };
  }
  if (!Number.isFinite(quantity) || quantity <= 0 || quantity > 99999999999.999) return { error: 'Quantity must be a positive number within the supported range.' };
  if (!quantityUnit) return { error: 'Quantity unit is required.' };
  return { businessName, contact, quantity, quantityUnit };
}

async function loadEnquiry(db, type, referenceNumber, user) {
  const table = tableByType[type].enquiries;
  const ownerClause = user.role === 'admin' ? '' : ' AND owner_id = ?';
  const params = user.role === 'admin' ? [referenceNumber] : [referenceNumber, user.id];
  const [rows] = await db.execute(`SELECT * FROM ${table} WHERE reference_number = ?${ownerClause}`, params);
  if (!rows.length) return null;
  const [history] = await db.execute(
    `SELECT old_status, new_status, note, changed_by, created_at
     FROM enquiry_status_history WHERE enquiry_type = ? AND reference_number = ? ORDER BY created_at ASC`,
    [type, referenceNumber]
  );
  return { ...rows[0], status_history: history };
}

router.get('/', asyncRoute(async (req, res) => {
  const db = await initialize();
  const [exportProducts] = await db.query('SELECT payload FROM export_products ORDER BY name_en');
  const [importProducts] = await db.query('SELECT payload FROM import_products ORDER BY name_en');
  const [exportCountries] = await db.query('SELECT payload FROM export_countries ORDER BY country_en');
  const [importCountries] = await db.query('SELECT payload FROM import_countries ORDER BY country_en');
  const [exportSteps] = await db.query('SELECT payload FROM export_documents ORDER BY step_number');
  const [importSteps] = await db.query('SELECT payload FROM import_documents ORDER BY step_number');
  const data = readCatalogue();
  const search = cleanText(req.query.q, 120).toLocaleLowerCase();
  const category = cleanText(req.query.category, 80).toLocaleLowerCase();
  const country = cleanText(req.query.country, 120).toLocaleLowerCase();
  const filterProducts = (rows, countriesField) => rows
    .map((row) => row.payload)
    .filter((product) => category === '' || category === 'all' || product.category.toLowerCase() === category)
    .filter((product) => !country || country === 'all' || (product[countriesField] || []).some((name) => name.toLowerCase().includes(country)))
    .filter((product) => !search || JSON.stringify(product).toLocaleLowerCase().includes(search));
  const filterCountries = (rows) => rows.map((row) => row.payload)
    .filter((item) => !search || JSON.stringify(item).toLocaleLowerCase().includes(search))
    .filter((item) => !country || country === 'all' || JSON.stringify(item).toLocaleLowerCase().includes(country));
  res.json({
    ok: true,
    disclaimer_en: 'Market and product information is general guidance, not confirmation of current admissibility or export readiness. Requirements can change and depend on the exact product, origin, destination, treatment, and shipment. Verify with the official authority links before contracting or shipping. Enquiries are requests for follow-up, not confirmed orders.',
    disclaimer_ta: 'சந்தை மற்றும் பொருள் தகவல்கள் பொதுவான வழிகாட்டுதலே; தற்போதைய அனுமதி அல்லது ஏற்றுமதி தயார்நிலைக்கான உறுதி அல்ல. பொருள், பிறப்பிடம், இலக்கு நாடு மற்றும் சரக்கைப் பொறுத்து விதிகள் மாறலாம். ஒப்பந்தம் அல்லது அனுப்புதலுக்கு முன் அதிகாரப்பூர்வ இணைப்புகளில் சரிபார்க்கவும். விசாரணை என்பது ஆர்டர் உறுதி அல்ல.',
    export_products: filterProducts(exportProducts, 'target_countries'),
    export_countries: filterCountries(exportCountries),
    export_steps: exportSteps.map((row) => row.payload),
    import_items: filterProducts(importProducts, 'source_countries'),
    import_countries: filterCountries(importCountries),
    import_steps: importSteps.map((row) => row.payload),
    authorities: data.authorities || [],
    faqs: data.faqs || []
  });
}));

router.get('/enquiries/:type', requireSession, asyncRoute(async (req, res) => {
  const type = req.params.type;
  if (!tableByType[type]) return sendError(res, 404, 'Unknown enquiry type.');
  const db = await initialize();
  const adminView = req.authUser.role === 'admin' && req.query.scope === 'all';
  const table = tableByType[type].enquiries;
  const [rows] = adminView
    ? await db.query(`SELECT * FROM ${table} ORDER BY created_at DESC LIMIT 200`)
    : await db.execute(`SELECT * FROM ${table} WHERE owner_id = ? ORDER BY created_at DESC LIMIT 100`, [req.authUser.id]);
  res.json({ ok: true, enquiries: rows });
}));

router.get('/enquiries/:type/:referenceNumber', requireSession, asyncRoute(async (req, res) => {
  const type = req.params.type;
  if (!tableByType[type]) return sendError(res, 404, 'Unknown enquiry type.');
  const db = await initialize();
  const enquiry = await loadEnquiry(db, type, cleanText(req.params.referenceNumber, 32), req.authUser);
  if (!enquiry) return sendError(res, 404, 'Enquiry not found.');
  res.json({ ok: true, enquiry });
}));

router.post('/enquiries/:type', requireSession, asyncRoute(async (req, res) => {
  const type = req.params.type;
  if (!tableByType[type]) return sendError(res, 404, 'Unknown enquiry type.');
  const body = req.body || {};
  const common = validateCommon(body);
  if (common.error) return sendError(res, 400, common.error);

  const db = await initialize();
  const referenceNumber = `${type === 'export' ? 'EXP' : 'IMP'}-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
  const businessName = common.businessName;
  const contact = common.contact;
  const { quantity, quantityUnit } = common;
  let insertSql;
  let insertValues;

  if (type === 'export') {
    const productId = cleanText(body.product_id, 80) || null;
    const [productRows] = productId
      ? await db.execute('SELECT payload FROM export_products WHERE id = ?', [productId])
      : [[]];
    const productName = cleanText(body.product_name, 180) || (productRows[0] && productRows[0].payload.name_en) || '';
    const destination = cleanText(body.destination_country, 120);
    const quality = cleanText(body.quality_details, 3000);
    const price = parseAmount(body.expected_price);
    if (productName.length < 2 || destination.length < 2 || quality.length < 2) {
      return sendError(res, 400, 'Product, destination country, and quality details are required.');
    }
    if (productId && !productRows.length) return sendError(res, 400, 'Select a listed product or enter its name.');
    if (Number.isNaN(price) || price > 999999999999.99) return sendError(res, 400, 'Expected price must be a non-negative number.');
    insertSql = `INSERT INTO export_enquiries
       (reference_number, owner_id, business_name, contact, product_id, product_name, quantity, quantity_unit,
        destination_country, expected_price, quality_details, additional_requirements)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`;
    insertValues = [referenceNumber, req.authUser.id, businessName, contact, productId, productName, quantity, quantityUnit,
      destination, price, quality, cleanText(body.additional_requirements, 3000)];
  } else {
    const productName = cleanText(body.product_name, 180);
    const category = cleanText(body.category, 80);
    const country = cleanText(body.country_of_origin, 120);
    const budget = parseAmount(body.estimated_budget);
    if (productName.length < 2 || category.length < 2 || country.length < 2) {
      return sendError(res, 400, 'Product, category, and country of origin are required.');
    }
    if (!importCategories.has(category)) return sendError(res, 400, 'Choose a valid import product category.');
    if (Number.isNaN(budget) || budget > 999999999999.99) return sendError(res, 400, 'Estimated budget must be a non-negative number.');
    insertSql = `INSERT INTO import_enquiries
       (reference_number, owner_id, business_name, contact, product_name, category, quantity, quantity_unit,
        country_of_origin, estimated_budget, additional_requirements)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`;
    insertValues = [referenceNumber, req.authUser.id, businessName, contact, productName, category, quantity, quantityUnit,
      country, budget, cleanText(body.additional_requirements, 3000)];
  }

  const table = tableByType[type].enquiries;
  const connection = await db.getConnection();
  let enquiry;
  let transactionStarted = false;
  try {
    await connection.beginTransaction();
    transactionStarted = true;
    const [inserted] = await connection.execute(insertSql, insertValues);
    await connection.execute(
      `INSERT INTO enquiry_status_history (enquiry_type, enquiry_id, reference_number, old_status, new_status, changed_by, note)
       VALUES (?, ?, ?, NULL, 'received', ?, 'Enquiry submitted')`,
      [type, inserted.insertId, referenceNumber, req.authUser.id]
    );
    const [rows] = await connection.execute(`SELECT * FROM ${table} WHERE id = ?`, [inserted.insertId]);
    enquiry = rows[0];
    await connection.commit();
    transactionStarted = false;
  } catch (error) {
    if (transactionStarted) await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
  res.status(201).json({
    ok: true,
    enquiry,
    message: 'Enquiry received for review. This is not a confirmed order.'
  });
}));

router.patch('/enquiries/:type/:referenceNumber/status', requireSession, requireAdmin, asyncRoute(async (req, res) => {
  const type = req.params.type;
  if (!tableByType[type]) return sendError(res, 404, 'Unknown enquiry type.');
  const status = cleanText(req.body?.status, 32);
  const note = cleanText(req.body?.note, 500);
  if (!statuses.has(status)) return sendError(res, 400, 'Choose a valid enquiry status.');

  const db = await initialize();
  const table = tableByType[type].enquiries;
  const referenceNumber = cleanText(req.params.referenceNumber, 32);
  const connection = await db.getConnection();
  let transactionStarted = false;
  try {
    await connection.beginTransaction();
    transactionStarted = true;
    const [rows] = await connection.execute(`SELECT id, status FROM ${table} WHERE reference_number = ? FOR UPDATE`, [referenceNumber]);
    if (!rows.length) {
      await connection.rollback();
      transactionStarted = false;
      return sendError(res, 404, 'Enquiry not found.');
    }
    const current = rows[0];
    await connection.execute(`UPDATE ${table} SET status = ? WHERE id = ?`, [status, current.id]);
    await connection.execute(
      `INSERT INTO enquiry_status_history (enquiry_type, enquiry_id, reference_number, old_status, new_status, changed_by, note)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [type, current.id, referenceNumber, current.status, status, req.authUser.id, note || null]
    );
    await connection.commit();
    transactionStarted = false;
  } catch (error) {
    if (transactionStarted) await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
  const enquiry = await loadEnquiry(db, type, referenceNumber, req.authUser);
  res.json({ ok: true, enquiry, message: 'Enquiry status updated.' });
}));

router.get('/status-codes', (_req, res) => {
  res.json({ ok: true, statuses: [...statuses] });
});

module.exports = router;
