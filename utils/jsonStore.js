const fs = require('fs');
const path = require('path');

const DATA_DIR = path.join(__dirname, '..', 'data');
const referenceData = process.env.VERCEL === '1' ? {
  'crops.json': require('../data/crops.json'),
  'disease-guides.json': require('../data/disease-guides.json'),
  'export-import.json': require('../data/export-import.json'),
  'initial-notifications.json': require('../data/initial-notifications.json'),
  'initial-requests.json': require('../data/initial-requests.json'),
  'localities.json': require('../data/localities.json'),
  'market-reference.json': require('../data/market-reference.json'),
  'schemes.json': require('../data/schemes.json'),
  'soil-fertilizer.json': require('../data/soil-fertilizer.json')
} : null;

/**
 * Safely read and parse a JSON file from the data directory.
 * If runtimeFile exists, read it; otherwise seed from seedFile if provided.
 */
function readJson(filename, seedFilename = null) {
  if (referenceData) return structuredClone(referenceData[filename] ?? referenceData[seedFilename] ?? null);
  const filePath = path.join(DATA_DIR, filename);
  if (!fs.existsSync(filePath)) {
    if (seedFilename) {
      const seedPath = path.join(DATA_DIR, seedFilename);
      if (fs.existsSync(seedPath)) {
        const seedData = fs.readFileSync(seedPath, 'utf8');
        fs.writeFileSync(filePath, seedData, 'utf8');
        return JSON.parse(seedData);
      }
    }
    return null;
  }
  const raw = fs.readFileSync(filePath, 'utf8');
  return JSON.parse(raw);
}

/**
 * Safely write JSON data to a file in the data directory.
 * Uses atomic rename with a direct-write fallback for Windows file-lock resilience.
 */
function writeJson(filename, data) {
  const filePath = path.join(DATA_DIR, filename);
  const payload = JSON.stringify(data, null, 2);
  const tmpPath = `${filePath}.tmp`;
  try {
    fs.writeFileSync(tmpPath, payload, 'utf8');
    fs.renameSync(tmpPath, filePath);
  } catch {
    try {
      if (fs.existsSync(tmpPath)) fs.unlinkSync(tmpPath);
    } catch {}
    fs.writeFileSync(filePath, payload, 'utf8');
  }
  return data;
}

module.exports = {
  DATA_DIR,
  readJson,
  writeJson
};
