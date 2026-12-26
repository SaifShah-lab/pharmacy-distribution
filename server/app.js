// All API routes.
import express from 'express';
import swaggerUi from 'swagger-ui-express';
import { hashPassword, requireAuth, signToken, verifyPassword } from './auth.js';
import { openapi } from './openapi.js';
import { isValidQuantity, SHELF_LIMIT, validateCredentials } from './validation.js';

export function createApp({ db, jwtSecret, staticDir }) {
  const app = express();
  app.use(express.json({ limit: '10kb' }));
  app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(openapi));
  app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

  // ----- Accounts -----
  app.post('/api/auth/register', (req, res) => {
    const errors = validateCredentials(req.body);
    if (Object.keys(errors).length > 0) return res.status(400).json({ errors });
    const email = req.body.email.toLowerCase();
    if (db.prepare('SELECT 1 FROM users WHERE email = ?').get(email)) {
      return res.status(409).json({ error: 'Email already registered' });
    }
    const result = db.prepare('INSERT INTO users (email, password_hash) VALUES (?, ?)').run(email, hashPassword(req.body.password));
    res.status(201).json({ token: signToken({ id: result.lastInsertRowid, email }, jwtSecret) });
  });

  app.post('/api/auth/login', (req, res) => {
    const { email, password } = req.body ?? {};
    const user = db.prepare('SELECT * FROM users WHERE email = ?').get(String(email ?? '').toLowerCase());
    if (!user || !verifyPassword(String(password ?? ''), user.password_hash)) {
      return res.status(401).json({ error: 'Wrong email or password' });
    }
    res.json({ token: signToken(user, jwtSecret) });
  });

  // Every route below this line needs a login.
  app.use('/api', requireAuth(jwtSecret));

  // ----- Medicines and pharmacies -----
  app.get('/api/medicines', (req, res) =>
    res.json(db.prepare('SELECT id, name, stock, reorder_level AS reorderLevel, expiry FROM medicines ORDER BY id').all()));

  app.get('/api/pharmacies', (req, res) => res.json(db.prepare('SELECT * FROM pharmacies ORDER BY id').all()));

  app.post('/api/medicines/:id/restock', (req, res) => {
    const quantity = req.body?.quantity;
    if (!isValidQuantity(quantity)) return res.status(400).json({ error: 'Quantity must be a whole number from 1 to 240' });
    const medicine = db.prepare('SELECT * FROM medicines WHERE id = ?').get(req.params.id);
    if (!medicine) return res.status(404).json({ error: 'Medicine not found' });
    if (medicine.stock + quantity > SHELF_LIMIT) return res.status(409).json({ error: `The rack has space for ${SHELF_LIMIT - medicine.stock} more packs` });
    db.prepare('UPDATE medicines SET stock = stock + ? WHERE id = ?').run(quantity, medicine.id);
    res.json({ id: medicine.id, stock: medicine.stock + quantity });
  });

  // ----- Orders -----
  app.get('/api/orders', (req, res) =>
    res.json(db.prepare(`
      SELECT orders.id, medicines.name AS medicine, pharmacies.name AS pharmacy, quantity, status
      FROM orders
      JOIN medicines ON medicines.id = medicine_id
      JOIN pharmacies ON pharmacies.id = pharmacy_id
      ORDER BY orders.id DESC`).all()));

  // A transaction does both steps or neither: take the stock, then save the order.
  const sendOrder = db.transaction((medicineId, pharmacyId, quantity) => {
    db.prepare('UPDATE medicines SET stock = stock - ? WHERE id = ?').run(quantity, medicineId);
    return db.prepare('INSERT INTO orders (medicine_id, pharmacy_id, quantity) VALUES (?, ?, ?)').run(medicineId, pharmacyId, quantity).lastInsertRowid;
  });

  app.post('/api/orders', (req, res) => {
    const { medicineId, pharmacyId, quantity } = req.body ?? {};
    if (!isValidQuantity(quantity)) return res.status(400).json({ error: 'Quantity must be a whole number from 1 to 240' });
    const medicine = db.prepare('SELECT * FROM medicines WHERE id = ?').get(Number(medicineId));
    const pharmacy = db.prepare('SELECT * FROM pharmacies WHERE id = ?').get(Number(pharmacyId));
    if (!medicine || !pharmacy) return res.status(404).json({ error: 'Medicine or pharmacy not found' });
    if (medicine.stock < quantity) return res.status(409).json({ error: `Only ${medicine.stock} packs in stock` });
    const id = sendOrder(medicine.id, pharmacy.id, quantity);
    res.status(201).json({ id, medicine: medicine.name, pharmacy: pharmacy.name, quantity, status: 'on the way' });
  });

  app.patch('/api/orders/:id/deliver', (req, res) => {
    const { changes } = db.prepare("UPDATE orders SET status = 'delivered' WHERE id = ? AND status = 'on the way'").run(req.params.id);
    if (changes === 0) return res.status(404).json({ error: 'No order on the way with this number' });
    res.json({ id: Number(req.params.id), status: 'delivered' });
  });

  // ----- Website files and errors -----
  app.use('/api', (req, res) => res.status(404).json({ error: 'Route not found' }));
  if (staticDir) app.use(express.static(staticDir));
  app.use((err, req, res, next) => {
    if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'Malformed JSON' });
    if (err.type === 'entity.too.large') return res.status(413).json({ error: 'Request body too large' });
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  });
  return app;
}
