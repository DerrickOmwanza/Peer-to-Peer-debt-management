const fs = require('fs');
const path = require('path');
const pool = require('../src/config/database');

(async () => {
  const migrationsDir = path.join(__dirname, '../src/migrations');
  const files = fs.readdirSync(migrationsDir).filter((f) => f.endsWith('.sql')).sort();
  console.log(`Applying ${files.length} migration(s) to Neon...\n`);

  for (const file of files) {
    const sql = fs.readFileSync(path.join(migrationsDir, file), 'utf8');
    try {
      await pool.query(sql);
      console.log(`OK  ${file}`);
    } catch (e) {
      console.error(`ERR ${file}: ${e.message}`);
    }
  }

  // Verify
  const r = await pool.query(
    "SELECT table_name FROM information_schema.tables WHERE table_schema='public' ORDER BY table_name"
  );
  console.log('\nTables now in Neon DB:');
  r.rows.forEach((t) => console.log(' -', t.table_name));

  await pool.end();
})();
