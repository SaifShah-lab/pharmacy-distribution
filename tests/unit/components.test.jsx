// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import LoginForm from '../../client/src/LoginForm.jsx';
import MedicinePanel from '../../client/src/MedicinePanel.jsx';
import Overview from '../../client/src/Overview.jsx';

afterEach(cleanup);
const medicine = { id: 4, name: 'Omeprazole 20 mg', stock: 40, reorderLevel: 50, expiry: '2027-09-30' };
const pharmacies = [{ id: 1, name: 'City Pharmacy' }, { id: 2, name: 'Care Pharmacy' }];
const click = (name) => userEvent.click(screen.getByRole('button', { name }));

describe('LoginForm', () => {
  it.each([['Log in', 'login'], ['Create account', 'register']])('"%s" submits in %s mode', async (button, mode) => {
    const onSubmit = vi.fn();
    render(<LoginForm onSubmit={onSubmit} />);
    await userEvent.type(screen.getByLabelText('Email'), 'a@b.co');
    await userEvent.type(screen.getByLabelText('Password'), 'Passw0rd!');
    await click(button);
    expect(onSubmit).toHaveBeenCalledWith(mode, { email: 'a@b.co', password: 'Passw0rd!' });
  });
});

describe('MedicinePanel', () => {
  it('sends the chosen pharmacy and quantity', async () => {
    const onSend = vi.fn();
    render(<MedicinePanel medicine={medicine} pharmacies={pharmacies} onSend={onSend} />);
    expect(screen.getByText(/Low stock/)).toBeInTheDocument();
    await userEvent.selectOptions(screen.getByLabelText('Pharmacy'), 'Care Pharmacy');
    await userEvent.clear(screen.getByLabelText('Packs to send'));
    await userEvent.type(screen.getByLabelText('Packs to send'), '15');
    await click('Send order');
    expect(onSend).toHaveBeenCalledWith(2, 15);
    expect(await screen.findByRole('status')).toHaveTextContent('Order sent.');
  });
  it('adds stock', async () => {
    const onRestock = vi.fn();
    render(<MedicinePanel medicine={medicine} pharmacies={pharmacies} onRestock={onRestock} />);
    await click('Add stock');
    expect(onRestock).toHaveBeenCalledWith(20);
  });
  it('shows an error from the server', async () => {
    render(<MedicinePanel medicine={medicine} pharmacies={pharmacies} onSend={vi.fn().mockRejectedValue(new Error('Only 40 packs in stock'))} />);
    await click('Send order');
    expect(await screen.findByRole('alert')).toHaveTextContent('Only 40 packs in stock');
  });
});

describe('Overview', () => {
  it('opens a medicine and marks an order as delivered', async () => {
    const onSelect = vi.fn(); const onDeliver = vi.fn();
    const order = { id: 7, medicine: medicine.name, pharmacy: 'City Pharmacy', quantity: 20, status: 'on the way' };
    render(<Overview medicines={[medicine]} orders={[order]} onSelect={onSelect} onDeliver={onDeliver} />);
    await click(/40 packs, low/);
    await click('Mark delivered');
    expect(onSelect).toHaveBeenCalledWith(4);
    expect(onDeliver).toHaveBeenCalledWith(7);
  });
  it('shows a message when there are no orders', () => {
    render(<Overview medicines={[medicine]} orders={[]} />);
    expect(screen.getByText(/No orders yet/)).toBeInTheDocument();
  });
});
