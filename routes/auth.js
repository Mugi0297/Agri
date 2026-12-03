const express = require('express');
const { randomUUID } = require('crypto');
const { readJson } = require('../utils/jsonStore');
const { readRuntime, updateRuntime } = require('../utils/runtimeStore');
const asyncRoute = require('../utils/asyncRoute');
const { hashPassword, verifyPassword, sanitizeUser } = require('../utils/authHelper');
const { issueSessionToken, requireSessionConfiguration } = require('../utils/sessionAuth');

const router = express.Router();
const USERS_FILE = 'runtime-users.json';

function normalizePhone(raw) {
  let digits = String(raw || '').replace(/[^\d]/g, '');
  if (digits.length === 12 && digits.startsWith('91')) {
    digits = digits.slice(2);
  } else if (digits.length === 11 && digits.startsWith('0')) {
    digits = digits.slice(1);
  }
  return digits;
}

function provisionUsers(users) {
  requireSessionConfiguration();
  const adminInitialPassword = process.env.ADMIN_INITIAL_PASSWORD || '';
  const officerInitialPassword = process.env.OFFICER_INITIAL_PASSWORD || '';
  if (process.env.NODE_ENV === 'production' && adminInitialPassword.length < 12) {
    const error = new Error('Production requires ADMIN_INITIAL_PASSWORD with at least 12 characters.');
    error.status = 503;
    throw error;
  }

  if (!Array.isArray(users) || !users.length) users = demoUsers();
  for (const [role, password] of [['admin', adminInitialPassword], ['officer', officerInitialPassword]]) {
    const user = users.find((account) => account.role === role && account.is_demo);
    if (user && password && (process.env.NODE_ENV !== 'production' || password.length >= 12)) {
      user.passwordHash = hashPassword(password);
      user.is_demo = false;
    }
  }
  return users;
}

async function ensureUsersSeeded() {
  requireSessionConfiguration();
  const users = await readRuntime(USERS_FILE);
  const needsProvisioning = (user) => user.is_demo && (
    (user.role === 'admin' && process.env.ADMIN_INITIAL_PASSWORD) ||
    (user.role === 'officer' && process.env.OFFICER_INITIAL_PASSWORD)
  );
  if (users?.length && !users.some(needsProvisioning)) return users;

  let provisioned;
  await updateRuntime(USERS_FILE, null, (current) => {
    provisioned = provisionUsers(current);
    return provisioned;
  });
  return provisioned;
}

function demoAllowed(user) {
  return user.is_demo && (process.env.NODE_ENV !== 'production' || user.role === 'farmer');
}

function demoUsers() {
  const defaultHash = hashPassword('Theni@2026');
  return [
    {
      id: 'farmer-demo-1',
      role: 'farmer',
      name: 'Karthikeyan M.',
      phone: '9842100101',
      email: 'karthik@theniagri.demo',
      locality_id: 'cumbum',
      locality_name: 'Cumbum',
      soil_type: 'alluvial',
      farm_size_acres: 3.5,
      primary_crops: ['Panneer Grapes', 'Banana'],
      is_demo: true,
      created_at: '2026-11-01T09:00:00+05:30',
      passwordHash: defaultHash
    },
    {
      id: 'farmer-demo-2',
      role: 'farmer',
      name: 'Selvi P.',
      phone: '9842100102',
      email: 'selvi@theniagri.demo',
      locality_id: 'bodinayakanur',
      locality_name: 'Bodinayakanur',
      soil_type: 'forest_laterite',
      farm_size_acres: 2.5,
      primary_crops: ['Cardamom', 'Black Pepper'],
      is_demo: true,
      created_at: '2026-11-05T10:30:00+05:30',
      passwordHash: defaultHash
    },
    {
      id: 'officer-demo-1',
      role: 'officer',
      name: 'Dr. Aravindhan S.',
      phone: '9443100202',
      email: 'officer@theniagri.demo',
      locality_id: 'periyakulam',
      locality_name: 'Periyakulam & Theni Block',
      designation: 'Assistant Director of Agriculture (Extension)',
      is_demo: true,
      created_at: '2026-10-15T09:00:00+05:30',
      passwordHash: defaultHash
    },
    {
      id: 'admin-demo-1',
      role: 'admin',
      name: 'Theni Agri Portal Admin',
      phone: '9442100303',
      email: 'admin@theniagri.demo',
      locality_id: 'theni',
      locality_name: 'Theni Collectorate Hub',
      designation: 'District Agriculture Data Administrator',
      is_demo: true,
      created_at: '2026-10-01T09:00:00+05:30',
      passwordHash: defaultHash
    }
  ];
}

router.get('/demo-accounts', asyncRoute(async (_req, res) => {
  const users = await ensureUsersSeeded();
  const demos = users.filter(demoAllowed).map(sanitizeUser);
  res.json({
    ok: true,
    accounts: demos
  });
}));

router.post('/demo-login', asyncRoute(async (req, res) => {
  const { id, role } = req.body || {};
  const users = await ensureUsersSeeded();
  const matched = users.find((u) => demoAllowed(u) && ((id && u.id === id) || (role && u.role === role)));
  if (!matched) {
    return res.status(404).json({
      ok: false,
      error: 'Demo account not found.',
      error_ta: 'மாதிரி கணக்கு கிடைக்கவில்லை.'
    });
  }
  return res.json({
    ok: true,
    sessionMode: 'demo-localStorage',
    user: { ...sanitizeUser(matched), session_token: issueSessionToken(matched) }
  });
}));

router.post('/login', asyncRoute(async (req, res) => {
  const { identifier, password } = req.body || {};
  if (!identifier || !password) {
    return res.status(400).json({
      ok: false,
      error: 'Phone/email and password are required.',
      error_ta: 'கைபேசி எண்/மின்னஞ்சல் மற்றும் கடவுச்சொல் அவசியம்.'
    });
  }
  const cleanId = String(identifier).trim().toLowerCase();
  const cleanPhone = normalizePhone(identifier);
  const users = await ensureUsersSeeded();
  const user = users.find(
    (u) =>
      (u.email && u.email.toLowerCase() === cleanId) ||
      (u.phone && (u.phone === cleanId || (cleanPhone.length === 10 && u.phone === cleanPhone)))
  );
  if (!user || (user.is_demo && !demoAllowed(user)) || !verifyPassword(password, user.passwordHash)) {
    return res.status(401).json({
      ok: false,
      error: 'Invalid phone/email or password.',
      error_ta: 'தவறான கைபேசி எண்/மின்னஞ்சல் அல்லது கடவுச்சொல்.'
    });
  }
  return res.json({
    ok: true,
    sessionMode: 'demo-localStorage',
    user: { ...sanitizeUser(user), session_token: issueSessionToken(user) }
  });
}));

router.post('/register', asyncRoute(async (req, res) => {
  requireSessionConfiguration();
  const {
    name,
    phone,
    email,
    locality_id,
    soil_type,
    farm_size_acres,
    primary_crops,
    password
  } = req.body || {};

  if (!name || String(name).trim().length < 2) {
    return res.status(400).json({
      ok: false,
      error: 'Full name must be at least 2 characters.',
      error_ta: 'முழு பெயர் குறைந்தது 2 எழுத்துகள் இருக்க வேண்டும்.'
    });
  }
  const cleanPhone = normalizePhone(phone);
  if (!/^\d{10}$/.test(cleanPhone)) {
    return res.status(400).json({
      ok: false,
      error: 'Enter a valid 10-digit mobile number (e.g. 9842100105).',
      error_ta: 'சரியான 10 இலக்க கைபேசி எண்ணை உள்ளிடவும்.'
    });
  }
  if (!password || String(password).length < 6) {
    return res.status(400).json({
      ok: false,
      error: 'Password must be at least 6 characters.',
      error_ta: 'கடவுச்சொல் குறைந்தது 6 எழுத்துகள் இருக்க வேண்டும்.'
    });
  }

  const localities = readJson('localities.json') || [];
  const locality = localities.find((l) => l.id === locality_id);
  if (!locality) {
    return res.status(400).json({
      ok: false,
      error: 'Registration is restricted exclusively to verified localities within Theni District.',
      error_ta: 'தேனி மாவட்டத்தில் உள்ள பகுதிகளுக்கு மட்டுமே பதிவு செய்ய முடியும்.'
    });
  }

  const cleanEmail = email ? String(email).trim().toLowerCase() : '';
  if (cleanEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    return res.status(400).json({
      ok: false,
      error: 'Invalid email address format.',
      error_ta: 'தவறான மின்னஞ்சல் வடிவம்.'
    });
  }

  const acresNum = Number(farm_size_acres);
  const cropsList = Array.isArray(primary_crops)
    ? primary_crops
    : String(primary_crops || '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

  const newUser = {
    id: `farmer-${randomUUID()}`,
    role: 'farmer',
    name: String(name).trim(),
    phone: cleanPhone,
    email: cleanEmail,
    locality_id: locality.id,
    locality_name: locality.name_en,
    soil_type: soil_type || locality.dominant_soils[0] || 'red_loam',
    farm_size_acres: Number.isFinite(acresNum) && acresNum > 0 ? Math.min(acresNum, 500) : 2.0,
    primary_crops: cropsList.length ? cropsList : ['Banana'],
    is_demo: false,
    created_at: new Date().toISOString(),
    passwordHash: hashPassword(password)
  };

  let created = false;
  await updateRuntime(USERS_FILE, null, (current) => {
    const users = provisionUsers(current);
    const duplicate = users.some(
      (u) => u.phone === cleanPhone || (cleanEmail && u.email && u.email.toLowerCase() === cleanEmail)
    );
    if (duplicate) return;
    users.push(newUser);
    created = true;
    return users;
  });

  if (!created) {
    return res.status(409).json({
      ok: false,
      error: 'An account with this mobile number or email already exists. Please sign in instead.',
      error_ta: 'இந்த கைபேசி எண் அல்லது மின்னஞ்சல் ஏற்கனவே பதிவு செய்யப்பட்டுள்ளது.'
    });
  }

  return res.status(201).json({
    ok: true,
    sessionMode: 'demo-localStorage',
    user: { ...sanitizeUser(newUser), session_token: issueSessionToken(newUser) }
  });
}));

module.exports = { router, ensureUsersSeeded };
