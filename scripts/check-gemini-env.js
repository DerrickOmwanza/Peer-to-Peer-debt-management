require('dotenv').config();
const k = process.env.GEMINI_API_KEY || '';
console.log('GEMINI_API_KEY present:', k.length > 0);
console.log('Length:', k.length);
console.log('Prefix:', k.substring(0, 6) + '...');
console.log('Starts with AIza:', k.startsWith('AIza'));
console.log('Wrapped in quotes:', (k.startsWith('"') && k.endsWith('"')) || (k.startsWith("'") && k.endsWith("'")));
console.log('Contains spaces:', k.includes(' '));
console.log('Line in .env (masked):');
