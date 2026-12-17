const express = require('express');
const fs = require('fs');
const app = express();
app.use(express.json({ limit: '10kb' }));
app.use(express.static('public'));
const DB = 'merchants.json';
const load = () => (fs.existsSync(DB) ? JSON.parse(fs.readFileSync(DB)) : []);
const save = d => fs.writeFileSync(DB, JSON.stringify(d, null, 2));
const has = (a, b) => String(a || '').toLowerCase().includes(String(b || '').toLowerCase());
const clip = (v, n) => String(v || '').trim().slice(0, n);
const admin = (req, res, next) => {
  const p = process.env.ADMIN_PASSWORD;
  if (!p || req.get('x-admin') !== p) return res.status(401).json({ error: 'unauthorized' });
  next();
};
app.get('/api/merchants', (req, res) => {
  const { country, city, category } = req.query;
  res.json(load().filter(m => m.approved && has(m.country, country) && has(m.city, city) && has(m.category, category)));
});
app.post('/api/merchants', (req, res) => {
  const b = req.body || {};
  const m = { id: Date.now().toString(36), name: clip(b.name, 80), category: clip(b.category, 40), country: clip(b.country, 40), city: clip(b.city, 40), phone: clip(b.phone, 30), description: clip(b.description, 300), approved: false };
  if (!m.name || !m.country || !m.city) return res.status(400).json({ error: 'missing' });
  const d = load(); d.push(m); save(d); res.json({ ok: true });
});
app.get('/api/admin/pending', admin, (req, res) => res.json(load().filter(m => !m.approved)));
app.post('/api/admin/approve/:id', admin, (req, res) => {
  const d = load(); const m = d.find(x => x.id === req.params.id);
  if (!m) return res.status(404).end();
  m.approved = true; save(d); res.json({ ok: true });
});
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`http://localhost:${PORT}`));
