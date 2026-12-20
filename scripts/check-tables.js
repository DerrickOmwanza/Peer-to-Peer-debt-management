const pool = require('../src/config/database');

(async () => {
  try {
    const r = await pool.query(
      "SELECT table_name FROM information_schema.tables WHERE table_schema='public' ORDER BY table_name"
    );
    console.log('Tables in Neon DB:');
    r.rows.forEach((t) => console.log(' -', t.table_name));

    // Check columns of borrower_risk_scores if it exists
    const exists = r.rows.some((t) => t.table_name === 'borrower_risk_scores');
    if (exists) {
      const cols = await pool.query(
        "SELECT column_name, data_type FROM information_schema.columns WHERE table_name='borrower_risk_scores' ORDER BY ordinal_position"
      );
      console.log('\nborrower_risk_scores columns:');
      cols.rows.forEach((c) => console.log(' -', c.column_name, '(' + c.data_type + ')'));
    } else {
      console.log('\nMISSING TABLE: borrower_risk_scores');
    }
  } catch (e) {
    console.error('ERR:', e.message);
  } finally {
    await pool.end();
  }
})();
