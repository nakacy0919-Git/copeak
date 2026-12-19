const crypto = require('node:crypto');
module.exports = function imagineUnlock(req, res) {
  res.setHeader('Cache-Control','no-store, max-age=0');
  res.setHeader('X-Content-Type-Options','nosniff');
  if(req.method !== 'POST') { res.setHeader('Allow','POST'); return res.status(405).json({ok:false}); }
  const expected = process.env.COPEAK_IMAGINE_DEV_PIN || '';
  if(!/^\d{4}$/.test(expected)) return res.status(503).json({ok:false, reason:'not_configured'});
  let body = req.body;
  if(typeof body === 'string') { try { body=JSON.parse(body); } catch { body={}; } }
  const pin=body?.pin;
  if(typeof pin !== 'string' || !/^\d{4}$/.test(pin) || !crypto.timingSafeEqual(Buffer.from(pin),Buffer.from(expected))) return res.status(401).json({ok:false,reason:'invalid_pin'});
  return res.status(200).json({ok:true});
};
