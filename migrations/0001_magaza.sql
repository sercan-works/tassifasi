-- Tutarlar kuruş (tam sayı) olarak tutulur.
CREATE TABLE settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
CREATE TABLE bead_prices (stone TEXT NOT NULL, mm INTEGER NOT NULL, kurus INTEGER NOT NULL CHECK (kurus > 0), PRIMARY KEY (stone, mm));
-- stock NULL: sayılmıyor. CHECK, stok yetmeyen siparişin bütün işlemini geri aldırır.
CREATE TABLE products (slug TEXT PRIMARY KEY, kurus INTEGER CHECK (kurus > 0), stock INTEGER CHECK (stock >= 0), hidden INTEGER NOT NULL DEFAULT 0);
CREATE TABLE orders (
  id INTEGER PRIMARY KEY AUTOINCREMENT, token TEXT NOT NULL UNIQUE, request_id TEXT NOT NULL UNIQUE,
  status TEXT NOT NULL DEFAULT 'bekliyor' CHECK (status IN ('bekliyor','odendi','hazirlaniyor','kargoda','teslim','iptal')),
  name TEXT NOT NULL, phone TEXT NOT NULL, email TEXT NOT NULL, city TEXT NOT NULL, district TEXT NOT NULL, address TEXT NOT NULL, note TEXT NOT NULL DEFAULT '',
  subtotal INTEGER NOT NULL, shipping INTEGER NOT NULL, total INTEGER NOT NULL, bank TEXT NOT NULL, contract TEXT NOT NULL,
  carrier TEXT NOT NULL DEFAULT '', tracking TEXT NOT NULL DEFAULT '', admin_note TEXT NOT NULL DEFAULT '', ip_hash TEXT NOT NULL,
  created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL, due_at INTEGER NOT NULL);
CREATE INDEX orders_status ON orders (status, id);
CREATE INDEX orders_ip ON orders (ip_hash, created_at);
CREATE TABLE order_items (id INTEGER PRIMARY KEY, order_id INTEGER NOT NULL REFERENCES orders (id), kind TEXT NOT NULL CHECK (kind IN ('urun','bileklik')), ref TEXT NOT NULL, title TEXT NOT NULL, detail TEXT NOT NULL DEFAULT '', unit INTEGER NOT NULL, qty INTEGER NOT NULL CHECK (qty > 0));
CREATE INDEX order_items_order ON order_items (order_id);
CREATE TABLE sessions (hash TEXT PRIMARY KEY, expires_at INTEGER NOT NULL);
CREATE TABLE login_attempts (ip_hash TEXT NOT NULL, at INTEGER NOT NULL);
CREATE INDEX login_attempts_ip ON login_attempts (ip_hash, at);
