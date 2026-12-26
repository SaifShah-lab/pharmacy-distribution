// Creates the database tables and adds sample data the first time.
import Database from 'better-sqlite3';

const MEDICINES = [ // name, packs in stock, reorder level, expiry date
  ['Paracetamol 500 mg', 200, 60, '2028-03-31'],
  ['Amoxicillin 250 mg', 120, 60, '2027-11-30'],
  ['Ibuprofen 400 mg', 160, 50, '2028-06-30'],
  ['Omeprazole 20 mg', 40, 50, '2027-09-30'],
  ['Cetirizine 10 mg', 180, 40, '2028-01-31'],
  ['Metformin 500 mg', 90, 60, '2027-12-31'],
];
const PHARMACIES = ['City Pharmacy', 'Care Pharmacy', 'Green Pharmacy'];

export function createDb(file = ':memory:') {
  const db = new Database(file);
  db.pragma('foreign_keys = ON');
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY, email TEXT NOT NULL UNIQUE, password_hash TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS medicines (
      id INTEGER PRIMARY KEY, name TEXT NOT NULL, stock INTEGER NOT NULL CHECK (stock >= 0),
      reorder_level INTEGER NOT NULL, expiry TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS pharmacies (id INTEGER PRIMARY KEY, name TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY,
      medicine_id INTEGER NOT NULL REFERENCES medicines(id),
      pharmacy_id INTEGER NOT NULL REFERENCES pharmacies(id),
      quantity INTEGER NOT NULL, status TEXT NOT NULL DEFAULT 'on the way');`);

  if (db.prepare('SELECT count(*) AS n FROM medicines').get().n === 0) {
    const medicine = db.prepare('INSERT INTO medicines (name, stock, reorder_level, expiry) VALUES (?, ?, ?, ?)');
    const pharmacy = db.prepare('INSERT INTO pharmacies (name) VALUES (?)');
    MEDICINES.forEach((row) => medicine.run(...row));
    PHARMACIES.forEach((name) => pharmacy.run(name));
  }
  return db;
}
