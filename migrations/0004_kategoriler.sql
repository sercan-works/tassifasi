-- Kategoriler panelden yönetilir. Eskiden src/data/taxonomy.json içindeydi.
-- line: ana sayfadaki kısa açıklama. art: bu kategoriye eklenen yeni ürünün çizimi (fotoğraf yokken).
CREATE TABLE categories (
  slug TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  line TEXT NOT NULL DEFAULT '',
  art TEXT NOT NULL,
  sort INTEGER NOT NULL DEFAULT 0
);
INSERT INTO categories (slug, name, line, art, sort) VALUES
('ham-taslar', 'Ham Taşlar', 'Doğanın elinden çıktığı gibi, işlenmemiş kristaller ve kümeler.', 'ham', 1),
('yuvarlanmis-taslar', 'Yuvarlanmış Taşlar', 'Cebinizde, yastığınızın altında taşıyabileceğiniz pürüzsüz taşlar.', 'yuvarlanmis', 2),
('bileklikler', 'Bileklikler', 'Doğal taş boncuklarla, her gün yanınızda.', 'bileklik', 3),
('kolyeler', 'Kolyeler', 'Kalbe yakın taşınan tek taş kolyeler.', 'kolye', 4),
('kule-ve-kureler', 'Kule & Küreler', 'Meditasyon köşenize ve çalışma masanıza.', 'kule', 5),
('setler', 'Setler & Hediyeler', 'Bir niyet etrafında bir araya gelmiş taşlar.', 'set', 6);
