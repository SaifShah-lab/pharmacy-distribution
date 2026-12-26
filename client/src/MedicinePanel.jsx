// Details of one medicine, with forms to send it or add stock.
import { useState } from 'react';
import { isLow } from './stock.js';

export default function MedicinePanel({ medicine, pharmacies, onSend, onRestock, onBack }) {
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  // Runs an action and shows a success or an error message.
  async function run(event, action, success) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setMessage('');
    setError('');
    try {
      await action(form);
      setMessage(success);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <>
      <button className="link" onClick={onBack}>Back to all stock</button>
      <h1>{medicine.name}</h1>
      <p className="stock"><b>{medicine.stock}</b> packs in stock</p>
      {isLow(medicine) && <p className="low">Low stock. Reorder level is {medicine.reorderLevel} packs.</p>}
      <p>Expires on {medicine.expiry}</p>
      {message && <p role="status">{message}</p>}
      {error && <p role="alert">{error}</p>}

      <form onSubmit={(e) => run(e, (form) => onSend(Number(form.get('pharmacy')), Number(form.get('quantity'))), 'Order sent.')}>
        <h2>Send to a pharmacy</h2>
        <label>Pharmacy
          <select name="pharmacy">{pharmacies.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
        </label>
        <label>Packs to send<input name="quantity" type="number" min="1" defaultValue="20" /></label>
        <button>Send order</button>
      </form>

      <form onSubmit={(e) => run(e, (form) => onRestock(Number(form.get('quantity'))), 'Stock added.')}>
        <h2>Add stock</h2>
        <label>Packs to add<input name="quantity" type="number" min="1" defaultValue="20" /></label>
        <button className="second">Add stock</button>
      </form>
    </>
  );
}
