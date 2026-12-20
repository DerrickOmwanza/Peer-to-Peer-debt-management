require('dotenv').config();
const axios = require('axios');

(async () => {
  const key = process.env.GEMINI_API_KEY;
  console.log('Testing key ' + key.substring(0, 6) + '... against Gemini API...\n');
  try {
    const res = await axios.post(
      'https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=' + key,
      { contents: [{ parts: [{ text: 'Reply with exactly: OK' }] }] },
      { timeout: 20000, headers: { 'Content-Type': 'application/json' } }
    );
    const text = res.data?.candidates?.[0]?.content?.parts?.[0]?.text;
    console.log('RESULT: KEY IS VALID');
    console.log('Gemini replied:', JSON.stringify(text));
  } catch (e) {
    console.log('RESULT: KEY REJECTED');
    const status = e.response?.status;
    const msg = e.response?.data?.error?.message || e.message;
    console.log('HTTP status:', status);
    console.log('Google says:', String(msg).substring(0, 300));
  }
})();
