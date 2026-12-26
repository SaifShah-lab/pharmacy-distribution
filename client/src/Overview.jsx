// The list of medicines and the list of orders.
import { isLow } from './stock.js';

export default function Overview({ medicines, orders, onSelect, onDeliver }) {
  return (
    <>
      <h1>Stock</h1>
      <p>Click a rack or a name to open it.</p>
      <ul className="rows">
        {medicines.map((medicine) => (
          <li key={medicine.id}>
            <button className="row" onClick={() => onSelect(medicine.id)}>
              <span>{medicine.name}</span>{' '}
              <span className={isLow(medicine) ? 'low' : ''}>{medicine.stock} packs{isLow(medicine) && ', low'}</span>
            </button>
          </li>
        ))}
      </ul>
      <h2>Orders</h2>
      {orders.length === 0 && <p>No orders yet. Open a medicine to send one.</p>}
      <ul className="rows">
        {orders.map((order) => (
          <li key={order.id} className="order">
            <div>{order.quantity} × {order.medicine}<small>{order.pharmacy}, {order.status}</small></div>
            {order.status === 'on the way' && <button className="second" onClick={() => onDeliver(order.id)}>Mark delivered</button>}
          </li>
        ))}
      </ul>
    </>
  );
}
