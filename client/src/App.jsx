// The main component. It keeps the data and decides what to show.
import { useState } from 'react';
import { api } from './api.js';
import LoginForm from './LoginForm.jsx';
import MedicinePanel from './MedicinePanel.jsx';
import Overview from './Overview.jsx';
import Warehouse from './Warehouse.jsx';

export default function App() {
  const [token, setToken] = useState(null);           // null = not logged in
  const [medicines, setMedicines] = useState([]);
  const [pharmacies, setPharmacies] = useState([]);
  const [orders, setOrders] = useState([]);
  const [selectedId, setSelectedId] = useState(null); // the rack the user clicked
  const selected = medicines.find((medicine) => medicine.id === selectedId);

  async function login(mode, credentials) {
    const { token: newToken } = await api(`/auth/${mode}`, { method: 'POST', body: credentials });
    setPharmacies(await api('/pharmacies', { token: newToken }));
    await loadData(newToken);
    setToken(newToken);
  }

  async function loadData(currentToken = token) {
    setMedicines(await api('/medicines', { token: currentToken }));
    setOrders(await api('/orders', { token: currentToken }));
  }

  // Sends a change to the server, then loads the new stock and orders.
  async function change(path, method, body) {
    await api(path, { method, body, token });
    await loadData();
  }

  function logout() {
    setToken(null);
    setMedicines([]);
    setOrders([]);
    setSelectedId(null);
  }

  return (
    <div className="layout">
      <Warehouse medicines={medicines} selectedId={selectedId} orderCount={orders.length} onSelect={setSelectedId} />
      <main>
        <header>
          <strong className="brand"><img src="/logo.svg" alt="" />Pharmacy Distribution</strong>
          {token && <button className="link" onClick={logout}>Log out</button>}
        </header>
        {!token && <LoginForm onSubmit={login} />}
        {token && !selected && (
          <Overview medicines={medicines} orders={orders} onSelect={setSelectedId}
            onDeliver={(id) => change(`/orders/${id}/deliver`, 'PATCH')} />
        )}
        {selected && (
          <MedicinePanel key={selected.id} medicine={selected} pharmacies={pharmacies} onBack={() => setSelectedId(null)}
            onSend={(pharmacyId, quantity) => change('/orders', 'POST', { medicineId: selected.id, pharmacyId, quantity })}
            onRestock={(quantity) => change(`/medicines/${selected.id}/restock`, 'POST', { quantity })} />
        )}
      </main>
    </div>
  );
}
