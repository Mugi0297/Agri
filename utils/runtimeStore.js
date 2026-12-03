const { readJson, writeJson } = require('./jsonStore');
const { getPool, isConfigured } = require('./exportImportDb');

const useDatabase = process.env.VERCEL === '1';
let tableReady;

async function getStore() {
  if (!isConfigured()) {
    const error = new Error('Cloud storage requires MYSQL_HOST, MYSQL_USER, and MYSQL_DATABASE.');
    error.status = 503;
    throw error;
  }

  const db = getPool();
  tableReady ||= db.query(`CREATE TABLE IF NOT EXISTS runtime_documents (
    name VARCHAR(80) PRIMARY KEY,
    payload JSON NOT NULL
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`).catch((error) => {
    tableReady = undefined;
    throw error;
  });
  await tableReady;
  return db;
}

function readSeed(seed) {
  return seed ? readJson(seed) : null;
}

async function readRuntime(name, seed) {
  if (!useDatabase) return readJson(name, seed);
  if (!isConfigured()) return readSeed(seed);
  const db = await getStore();
  const [rows] = await db.execute('SELECT payload FROM runtime_documents WHERE name = ?', [name]);
  return rows.length ? rows[0].payload : readSeed(seed);
}

async function updateRuntime(name, seed, update) {
  if (!useDatabase) {
    const data = update(readJson(name, seed));
    if (data !== undefined) writeJson(name, data);
    return;
  }

  const db = await getStore();
  const connection = await db.getConnection();
  try {
    await connection.beginTransaction();
    // Ensure the row exists and acquire its write lock even on the first update.
    await connection.execute(
      'INSERT INTO runtime_documents (name, payload) VALUES (?, ?) ON DUPLICATE KEY UPDATE name = name',
      [name, JSON.stringify(readSeed(seed))]
    );
    const [[row]] = await connection.execute(
      'SELECT payload FROM runtime_documents WHERE name = ? FOR UPDATE',
      [name]
    );
    const data = update(row.payload);
    if (data !== undefined) {
      await connection.execute(
        'UPDATE runtime_documents SET payload = ? WHERE name = ?',
        [JSON.stringify(data), name]
      );
    }
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

module.exports = { readRuntime, updateRuntime };
