-- Ürünler panelden yönetilir: bilgiler burada, fotoğraflar R2'de (tassifasi-urunler). Eskiden src/data/products.json içindeydi.
-- stones: taş kısa adları (JSON; ilki ana taş). art: fotoğraf yokken gösterilen çizim. photos: fotoğraf kimlikleri (JSON; ilki kapak).
-- Silinen ürün satırı durur (deleted_at): eski sipariş ve stok hareketleri adını buradan bulur, adresi yeniden kullanılmaz.
ALTER TABLE products ADD COLUMN name TEXT NOT NULL DEFAULT '';
ALTER TABLE products ADD COLUMN category TEXT NOT NULL DEFAULT '';
ALTER TABLE products ADD COLUMN stones TEXT NOT NULL DEFAULT '[]';
ALTER TABLE products ADD COLUMN art TEXT NOT NULL DEFAULT 'yuvarlanmis';
ALTER TABLE products ADD COLUMN size TEXT NOT NULL DEFAULT '';
ALTER TABLE products ADD COLUMN badge TEXT NOT NULL DEFAULT '';
ALTER TABLE products ADD COLUMN note TEXT NOT NULL DEFAULT '';
ALTER TABLE products ADD COLUMN featured INTEGER NOT NULL DEFAULT 0;
ALTER TABLE products ADD COLUMN photos TEXT NOT NULL DEFAULT '[]';
ALTER TABLE products ADD COLUMN sort INTEGER NOT NULL DEFAULT 0;
ALTER TABLE products ADD COLUMN created_at INTEGER NOT NULL DEFAULT 0;
ALTER TABLE products ADD COLUMN updated_at INTEGER NOT NULL DEFAULT 0;
ALTER TABLE products ADD COLUMN deleted_at INTEGER;
ALTER TABLE products DROP COLUMN stock; -- 0002'den beri stok, stock tablosunda

-- Panelde girilmiş fiyat ve "sitede" seçimi korunur
INSERT INTO products (slug, name, category, stones, art, size, badge, note, featured, sort) VALUES
('ametist-ham-kume', 'Ametist Ham Küme', 'ham-taslar', '["ametist"]', 'ham', 'Yaklaşık 5–7 cm', 'Çok sevilen', 'Doğadan çıktığı gibi, işlenmemiş bir ametist kümesi. Başucunuzda ya da meditasyon köşenizde ışığı yakalar.', 1, 1),
('ametist-kule', 'Ametist Kristal Kule', 'kule-ve-kureler', '["ametist"]', 'kule', 'Yaklaşık 7–8 cm', '', 'Altı yüzlü, uçlu formu ile masanızda dikey duran bir ametist kule.', 0, 2),
('ametist-bileklik', 'Ametist Bileklik · 8 mm', 'bileklikler', '["ametist"]', 'bileklik', '8 mm boncuk, esnek ip', '', 'Esnek ipe dizilmiş 8 mm ametist boncuklar. Bilek ölçünüzü sipariş sırasında iletebilirsiniz.', 1, 3),
('pembe-kuvars-kalp', 'Pembe Kuvars Kalp', 'yuvarlanmis-taslar', '["pembe-kuvars"]', 'kalp', 'Yaklaşık 4 cm', 'Hediyelik', 'Avuç içine sığan, pürüzsüz cilalı bir pembe kuvars kalp. Sevdiklerinize en güzel hediye.', 1, 4),
('pembe-kuvars-yuvarlanmis', 'Pembe Kuvars Yuvarlanmış Taş', 'yuvarlanmis-taslar', '["pembe-kuvars"]', 'yuvarlanmis', 'Yaklaşık 2–3 cm', '', 'Cebinizde ya da yastığınızın altında taşıyabileceğiniz küçük, pürüzsüz bir taş.', 0, 5),
('pembe-kuvars-bileklik', 'Pembe Kuvars Bileklik · 8 mm', 'bileklikler', '["pembe-kuvars"]', 'bileklik', '8 mm boncuk, esnek ip', '', 'Yumuşak pembe tonlarıyla her güne eşlik eden bir bileklik.', 1, 6),
('seffaf-kuvars-kule', 'Şeffaf Kuvars Kule', 'kule-ve-kureler', '["seffaf-kuvars"]', 'kule', 'Yaklaşık 8–10 cm', '', 'Berrak bir kaya kristali kule. Işık aldığı yerde ince gökkuşakları yansıtabilir.', 1, 7),
('sitrin-ham', 'Sitrin Ham Parça', 'ham-taslar', '["sitrin"]', 'ham', 'Yaklaşık 3–4 cm', 'Yeni', 'Bal tonlarında, doğal yapısıyla bir sitrin parçası.', 0, 8),
('kaplan-gozu-bileklik', 'Kaplan Gözü Bileklik · 8 mm', 'bileklikler', '["kaplan-gozu"]', 'bileklik', '8 mm boncuk, esnek ip', 'Çok sevilen', 'Işıkta dalgalanan altın çizgileriyle kaplan gözü boncuklar.', 1, 9),
('siyah-turmalin-ham', 'Siyah Turmalin Ham Parça', 'ham-taslar', '["siyah-turmalin"]', 'ham', 'Yaklaşık 4–5 cm', '', 'Boyuna çizgili, doğal siyah turmalin. Evin girişine ya da çalışma masanıza.', 0, 10),
('aventurin-yuvarlanmis', 'Yeşil Aventurin Yuvarlanmış Taş', 'yuvarlanmis-taslar', '["aventurin"]', 'yuvarlanmis', 'Yaklaşık 2–3 cm', '', 'İçindeki minik pırıltılarıyla cebinizde taşıyabileceğiniz bir şans taşı.', 0, 11),
('labradorit-kolye', 'Labradorit Kolye', 'kolyeler', '["labradorit"]', 'kolye', 'Taş yaklaşık 2,5 cm', 'Yeni', 'Işık açısına göre mavi ve altın yansımalar veren tek taş labradorit kolye.', 1, 12),
('ay-tasi-kolye', 'Ay Taşı Kolye', 'kolyeler', '["ay-tasi"]', 'kolye', 'Taş yaklaşık 2 cm', '', 'İçinden süzülen mavimsi ışıltısıyla zarif bir ay taşı kolye.', 0, 13),
('lapis-lazuli-bileklik', 'Lapis Lazuli Bileklik · 6 mm', 'bileklikler', '["lapis-lazuli"]', 'bileklik', '6 mm boncuk, esnek ip', '', 'Altın benekli gece mavisi lapis lazuli boncuklar.', 0, 14),
('akuamarin-yuvarlanmis', 'Akuamarin Yuvarlanmış Taş', 'yuvarlanmis-taslar', '["akuamarin"]', 'yuvarlanmis', 'Yaklaşık 2–3 cm', '', 'Deniz mavisi, pürüzsüz bir akuamarin.', 0, 15),
('karneol-bileklik', 'Karneol Bileklik · 8 mm', 'bileklikler', '["karneol"]', 'bileklik', '8 mm boncuk, esnek ip', '', 'Sıcak turuncu tonlarıyla canlı bir karneol bileklik.', 0, 16),
('hematit-bileklik', 'Hematit Bileklik · 6 mm', 'bileklikler', '["hematit"]', 'bileklik', '6 mm boncuk, esnek ip', '', 'Metalik parlaklığıyla şık ve sade bir hematit bileklik.', 0, 17),
('obsidyen-kure', 'Siyah Obsidyen Küre', 'kule-ve-kureler', '["obsidyen"]', 'kure', 'Çap yaklaşık 5 cm, altlıklı', '', 'Ayna gibi parlak, cilalı bir obsidyen küre. Altlığıyla birlikte gönderilir.', 0, 18),
('labradorit-kure', 'Labradorit Küre', 'kule-ve-kureler', '["labradorit"]', 'kure', 'Çap yaklaşık 6 cm, altlıklı', '', 'Döndükçe mavi ve altın yansımalar veren cilalı bir labradorit küre.', 1, 19),
('amazonit-kolye', 'Amazonit Kolye', 'kolyeler', '["amazonit"]', 'kolye', 'Taş yaklaşık 2,5 cm', '', 'Serin turkuaz tonlarıyla tek taş amazonit kolye.', 0, 20),
('selenit-cubuk', 'Selenit Çubuk', 'kule-ve-kureler', '["selenit"]', 'cubuk', 'Yaklaşık 15 cm', '', 'İpeksi parlaklıkta bir selenit çubuk. Diğer taşlarınızı üzerinde dinlendirebilirsiniz.', 0, 21),
('florit-kule', 'Gökkuşağı Florit Kule', 'kule-ve-kureler', '["florit"]', 'kule', 'Yaklaşık 7–8 cm', '', 'Mor ve yeşil bantlarıyla her açıdan farklı görünen bir florit kule.', 0, 22),
('malahit-yuvarlanmis', 'Malahit Yuvarlanmış Taş', 'yuvarlanmis-taslar', '["malahit"]', 'yuvarlanmis', 'Yaklaşık 2–3 cm', '', 'Halka desenli, cilalı bir malahit.', 0, 23),
('yesim-yuvarlanmis', 'Yeşim Yuvarlanmış Taş', 'yuvarlanmis-taslar', '["yesim"]', 'yuvarlanmis', 'Yaklaşık 2–3 cm', '', 'Sakin yeşil tonlarında, pürüzsüz bir yeşim.', 0, 24),
('kirmizi-jasp-yuvarlanmis', 'Kırmızı Jasp Yuvarlanmış Taş', 'yuvarlanmis-taslar', '["kirmizi-jasp"]', 'yuvarlanmis', 'Yaklaşık 2–3 cm', '', 'Toprak kırmızısı, pürüzsüz bir kırmızı jasp.', 0, 25),
('cakra-seti', '7 Çakra Taş Seti', 'setler', '["kirmizi-jasp", "karneol", "sitrin", "aventurin", "akuamarin", "lapis-lazuli", "ametist"]', 'set', '7 yuvarlanmış taş, kese içinde', 'Hediyelik', 'Yedi çakranın her biri için bir taş: kırmızı jasp, karneol, sitrin, yeşil aventurin, akuamarin, lapis lazuli ve ametist.', 1, 26),
('huzur-seti', 'Huzur Seti', 'setler', '["ametist", "pembe-kuvars", "seffaf-kuvars"]', 'set', '3 yuvarlanmış taş, kese içinde', '', 'Sakin günler için üç taş: ametist, pembe kuvars ve şeffaf kuvars.', 0, 27),
('bolluk-seti', 'Bolluk Seti', 'setler', '["sitrin", "aventurin", "kaplan-gozu"]', 'set', '3 yuvarlanmış taş, kese içinde', '', 'Yeni başlangıçlar için üç taş: sitrin, yeşil aventurin ve kaplan gözü.', 0, 28),
('koruma-seti', 'Koruma Seti', 'setler', '["siyah-turmalin", "obsidyen", "hematit"]', 'set', '3 taş, kese içinde', '', 'Topraklanmak için üç taş: siyah turmalin, siyah obsidyen ve hematit.', 0, 29)
ON CONFLICT (slug) DO UPDATE SET name = excluded.name, category = excluded.category, stones = excluded.stones, art = excluded.art, size = excluded.size, badge = excluded.badge, note = excluded.note, featured = excluded.featured, sort = excluded.sort;
