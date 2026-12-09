const fs = require('fs');
const path = require('path');
const { Client } = require('pg');
require('dotenv').config({ path: path.resolve(__dirname, '.env') });

async function setupDatabase() {
  const dbName = process.env.DB_NAME;
  if (!dbName || !/^[a-zA-Z0-9_]+$/.test(dbName)) {
    throw new Error('DB_NAME di backend/.env tidak valid atau kosong.');
  }

  const baseConfig = {
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT) || 5432,
  };

  // 1. Pastikan database target sudah dibuat
  const adminClient = new Client({ ...baseConfig, database: 'postgres' });
  await adminClient.connect();
  try {
    const exists = await adminClient.query('SELECT 1 FROM pg_database WHERE datname = $1', [dbName]);
    if (exists.rows.length === 0) {
      await adminClient.query(`CREATE DATABASE "${dbName}"`);
      console.log(`Database "${dbName}" berhasil dibuat.`);
    } else {
      console.log(`Database "${dbName}" sudah ada.`);
    }
  } finally {
    await adminClient.end();
  }

  // 2. Jalankan SQL schema & seed dari database/3KA17.sql
  const sqlPath = path.resolve(__dirname, '../database/3KA17.sql');
  const sql = fs.readFileSync(sqlPath, 'utf8');

  const appClient = new Client({ ...baseConfig, database: dbName });
  await appClient.connect();
  try {
    await appClient.query(sql);
    console.log(`Skema dan data awal dari database/3KA17.sql berhasil dijalankan ke "${dbName}".`);
  } finally {
    await appClient.end();
  }
}

setupDatabase().catch((err) => {
  console.error('Gagal setup database:', err.message);
  process.exit(1);
});
