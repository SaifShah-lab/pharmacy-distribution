// @vitest-environment jsdom
// Runs the React app against the real API and an in-memory database.
import '@testing-library/jest-dom/vitest';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import App from '../../client/src/App.jsx';
import { createApp } from '../../server/app.js';
import { createDb } from '../../server/db.js';

// This test environment cannot draw 3D, so the warehouse is mocked here. Playwright tests the real one.
vi.mock('../../client/src/Warehouse.jsx', () => ({ default: () => null }));

let server, db;
beforeEach(async () => {
  db = createDb();
  server = createApp({ db, jwtSecret: 'test-secret' }).listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  const realFetch = globalThis.fetch;
  vi.stubGlobal('fetch', (path, options) => realFetch(`http://localhost:${server.address().port}${path}`, options));
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); server.closeAllConnections(); server.close(); });
const click = async (name) => userEvent.click(await screen.findByRole('button', { name }));

async function fillLogin() {
  render(<App />);
  await userEvent.type(screen.getByLabelText('Email'), 'ali@example.com');
  await userEvent.type(screen.getByLabelText('Password'), 'Passw0rd!');
}

it('registers, sends an order, restocks, delivers and logs out', async () => {
  await fillLogin();
  await click('Create account');
  await click(/Ibuprofen/);
  await click('Send order');
  await screen.findByText('Order sent.');
  expect(db.prepare('SELECT stock FROM medicines WHERE id = 3').get().stock).toBe(140);
  await click('Add stock');
  await screen.findByText('Stock added.');
  await click('Back to all stock');
  expect(screen.getByRole('button', { name: /Ibuprofen 400 mg 160 packs/ })).toBeInTheDocument();
  await click('Mark delivered');
  expect(await screen.findByText('City Pharmacy, delivered')).toBeInTheDocument();
  await click('Log out');
  expect(screen.getByRole('button', { name: 'Log in' })).toBeInTheDocument();
});
it('shows the API error after a failed login', async () => {
  await fillLogin();
  await click('Log in');
  expect(await screen.findByRole('alert')).toHaveTextContent('Wrong email or password');
});
