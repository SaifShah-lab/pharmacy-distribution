import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../server/app.js';
import { signToken } from '../../server/auth.js';
import { createDb } from '../../server/db.js';

const jwtSecret = 'test-secret';
let app, db, auth;
beforeEach(async () => { // a fresh database and a logged-in user for every test
  db = createDb();
  app = createApp({ db, jwtSecret });
  const res = await request(app).post('/api/auth/register').send({ email: 'ali@example.com', password: 'Passw0rd!' });
  auth = { Authorization: `Bearer ${res.body.token}` };
});
const stockOf = (id) => db.prepare('SELECT stock FROM medicines WHERE id = ?').get(id).stock;
const orderCount = () => db.prepare('SELECT count(*) n FROM orders').get().n;
const send = (body) => request(app).post('/api/orders').set(auth).send({ medicineId: 1, pharmacyId: 1, quantity: 20, ...body });
const restock = (id, quantity) => request(app).post(`/api/medicines/${id}/restock`).set(auth).send({ quantity });

describe('accounts', () => {
  it('stores only a password hash', () => {
    expect(db.prepare('SELECT password_hash FROM users').get().password_hash).not.toContain('Passw0rd!');
  });
  it('rejects invalid and duplicate accounts', async () => {
    const register = (email, password) => request(app).post('/api/auth/register').send({ email, password });
    expect((await register('x', '1')).status).toBe(400);
    expect((await register('ALI@example.com', 'Passw0rd!')).status).toBe(409);
  });
  it('logs in with the right password only', async () => {
    const login = (password) => request(app).post('/api/auth/login').send({ email: 'ali@example.com', password });
    expect((await login('Passw0rd!')).body.token).toBeTruthy();
    expect((await login('wrong-password')).status).toBe(401);
  });
  it('returns 401 for missing, forged and expired tokens', async () => {
    const user = { id: 1, email: 'a@b.co' };
    for (const token of [null, signToken(user, 'other-secret'), signToken(user, jwtSecret, -1)]) {
      const res = await request(app).get('/api/medicines').set(token ? { Authorization: `Bearer ${token}` } : {});
      expect(res.status).toBe(401);
    }
  });
});

describe('orders', () => {
  it('reduces the stock and saves the order', async () => {
    expect((await send()).status).toBe(201);
    expect(stockOf(1)).toBe(180);
    const { body } = await request(app).get('/api/orders').set(auth);
    expect(body).toEqual([{ id: 1, medicine: 'Paracetamol 500 mg', pharmacy: 'City Pharmacy', quantity: 20, status: 'on the way' }]);
  });
  it('allows the last pack but never more than the stock', async () => {
    expect((await send({ medicineId: 4, quantity: 41 })).body.error).toBe('Only 40 packs in stock');
    expect(stockOf(4)).toBe(40);
    expect(orderCount()).toBe(0);
    expect((await send({ medicineId: 4, quantity: 40 })).status).toBe(201);
    expect(stockOf(4)).toBe(0);
  });
  it('rejects bad quantities and unknown medicines or pharmacies', async () => {
    expect((await send({ quantity: 0 })).status).toBe(400);
    expect((await send({ quantity: 1.5 })).status).toBe(400);
    expect((await send({ medicineId: 99 })).status).toBe(404);
    expect((await send({ pharmacyId: 99 })).status).toBe(404);
    expect(stockOf(1)).toBe(200);
  });
  it('can be delivered only once', async () => {
    await send();
    const deliver = () => request(app).patch('/api/orders/1/deliver').set(auth);
    expect((await deliver()).body.status).toBe('delivered');
    expect((await deliver()).status).toBe(404);
  });
});

describe('restocking', () => {
  it('fills a rack up to its limit of 240 packs', async () => {
    expect((await restock(1, 41)).status).toBe(409);
    expect((await restock(1, 40)).body.stock).toBe(240);
    expect(stockOf(1)).toBe(240);
  });
  it('rejects a bad quantity and an unknown medicine', async () => {
    expect((await restock(1, -5)).status).toBe(400);
    expect((await restock(99, 5)).status).toBe(404);
  });
});

describe('general behaviour', () => {
  it('lists six medicines and three pharmacies', async () => {
    expect((await request(app).get('/api/medicines').set(auth)).body).toHaveLength(6);
    expect((await request(app).get('/api/pharmacies').set(auth)).body).toHaveLength(3);
  });
  it('handles unknown routes, malformed JSON and large bodies', async () => {
    expect((await request(app).get('/api/nope').set(auth)).status).toBe(404);
    const post = (body) => request(app).post('/api/auth/login').set('Content-Type', 'application/json').send(body);
    expect((await post('{bad')).status).toBe(400);
    expect((await post(JSON.stringify({ email: 'x'.repeat(11_000) }))).status).toBe(413);
  });
});
