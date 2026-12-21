/**
 * Fixes CSS imports broken during the UI modernization:
 * 1. './index.css' from src/pages & src/components -> '../index.css'
 * 2. Restores each page's specific stylesheet import that was dropped
 */
const fs = require('fs');
const path = require('path');

const srcDir = path.join(__dirname, '..', 'web', 'src');

// file (relative to src) -> its specific stylesheet (in same folder)
const mapping = {
  'pages/Login.js': 'Auth.css',
  'pages/Register.js': 'Auth.css',
  'pages/Dashboard.js': 'Dashboard.css',
  'pages/RequestLoan.js': 'Pages.css',
  'pages/MyLoans.js': 'MyLoans.css',
  'pages/Transactions.js': 'Transactions.css',
  'pages/Wallet.js': 'Wallet.css',
  'pages/RiskScore.js': 'RiskScore.css',
  'pages/Disputes.js': 'Disputes.css',
  'components/AdminDashboard.jsx': 'AdminDashboard.css',
};

for (const [rel, cssFile] of Object.entries(mapping)) {
  const file = path.join(srcDir, rel);
  let content = fs.readFileSync(file, 'utf8');
  const changes = [];

  // 1. Fix the index.css relative path
  if (content.includes("import './index.css';")) {
    content = content.replace("import './index.css';", "import '../index.css';");
    changes.push("'./index.css' -> '../index.css'");
  }

  // 2. Restore the specific stylesheet import (right after the index.css import)
  const specificImport = `import './${cssFile}';`;
  if (!content.includes(specificImport)) {
    content = content.replace(
      "import '../index.css';",
      `import '../index.css';\n${specificImport}`
    );
    changes.push(`restored ${specificImport}`);
  }

  if (changes.length) {
    fs.writeFileSync(file, content, 'utf8');
    console.log(`FIXED ${rel}: ${changes.join(', ')}`);
  } else {
    console.log(`OK    ${rel} (already correct)`);
  }
}
console.log('\nDone.');
