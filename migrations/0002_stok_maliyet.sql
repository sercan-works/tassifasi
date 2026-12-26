-- Stok, mal alımı ve maliyet. Tutarlar kuruştur.
-- key: urun:<slug> | boncuk:<taş>:<kesim>:<mm> | metal:<renk>. Satırı olmayan kalemin stoğu sayılmaz.
-- value: eldeki malın toplam maliyeti (hareketli ağırlıklı ortalama = value / qty). unit_cost: son bilinen birim maliyet, stok bitince de kalır.
-- CHECK'ler, stok yetmeyen satışın bütün işlemini geri aldırır.
CREATE TABLE stock (key TEXT PRIMARY KEY, qty INTEGER NOT NULL CHECK (qty >= 0), value INTEGER NOT NULL CHECK (value >= 0), unit_cost REAL NOT NULL DEFAULT 0, threshold INTEGER NOT NULL DEFAULT 0 CHECK (threshold >= 0), updated_at INTEGER NOT NULL, CHECK (qty > 0 OR value = 0));
CREATE TABLE purchases (id INTEGER PRIMARY KEY AUTOINCREMENT, request_id TEXT NOT NULL UNIQUE, supplier TEXT NOT NULL DEFAULT '', day TEXT NOT NULL, goods INTEGER NOT NULL, extra INTEGER NOT NULL DEFAULT 0, total INTEGER NOT NULL, note TEXT NOT NULL DEFAULT '', created_at INTEGER NOT NULL, cancelled_at INTEGER);
-- packs × per = qty (ör. 3 dizi × 48 boncuk). amount: satırın alış tutarı; cost: ek masraf payı eklenmiş hâli.
CREATE TABLE purchase_lines (id INTEGER PRIMARY KEY, purchase_id INTEGER NOT NULL REFERENCES purchases (id), key TEXT NOT NULL, packs INTEGER NOT NULL, per INTEGER NOT NULL, qty INTEGER NOT NULL CHECK (qty > 0), amount INTEGER NOT NULL CHECK (amount >= 0), cost INTEGER NOT NULL CHECK (cost >= 0));
CREATE INDEX purchase_lines_purchase ON purchase_lines (purchase_id);
-- Her stok değişikliği bir satırdır; silinmez.
CREATE TABLE stock_moves (id INTEGER PRIMARY KEY AUTOINCREMENT, key TEXT NOT NULL, delta INTEGER NOT NULL, value INTEGER NOT NULL, reason TEXT NOT NULL CHECK (reason IN ('acilis','alis','alis_iptal','satis','iade','fire','sayim')), order_id INTEGER, line INTEGER, purchase_id INTEGER, note TEXT NOT NULL DEFAULT '', created_at INTEGER NOT NULL);
CREATE INDEX stock_moves_key ON stock_moves (key, id);
CREATE INDEX stock_moves_order ON stock_moves (order_id);
CREATE INDEX stock_moves_purchase ON stock_moves (purchase_id);

ALTER TABLE orders ADD COLUMN channel TEXT NOT NULL DEFAULT 'site';
ALTER TABLE orders ADD COLUMN paid_at INTEGER;
UPDATE orders SET paid_at = updated_at WHERE status NOT IN ('bekliyor', 'iptal');
CREATE INDEX orders_paid ON orders (paid_at);

-- order_items: tek boncuk satışı, satır numarası ve satır maliyeti (NULL: maliyeti bilinmiyor) eklendi
CREATE TABLE order_items_yeni (id INTEGER PRIMARY KEY, order_id INTEGER NOT NULL REFERENCES orders (id), line INTEGER, kind TEXT NOT NULL CHECK (kind IN ('urun','bileklik','boncuk')), ref TEXT NOT NULL, title TEXT NOT NULL, detail TEXT NOT NULL DEFAULT '', unit INTEGER NOT NULL, qty INTEGER NOT NULL CHECK (qty > 0), cost INTEGER);
INSERT INTO order_items_yeni (id, order_id, kind, ref, title, detail, unit, qty) SELECT id, order_id, kind, ref, title, detail, unit, qty FROM order_items;
DROP TABLE order_items;
ALTER TABLE order_items_yeni RENAME TO order_items;
CREATE INDEX order_items_order ON order_items (order_id);
-- products.stock artık kullanılmaz (stok tablosu geçerlidir); eski Worker yayındayken bozulmasın diye sütun duruyor.
