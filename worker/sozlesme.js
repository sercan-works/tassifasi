// Ön bilgilendirme ve mesafeli satış sözleşmesi metni. Sipariş anındaki hâli siparişle birlikte saklanır.
import { tl } from "../src/assets/js/fiyat.js";

export function sozlesme(s, m, sepet, tarih) {
  const ozel = sepet.kalemler.some((k) => k.kind === "bileklik"), hazir = sepet.kalemler.some((k) => k.kind === "urun");
  const satirlar = sepet.kalemler.map((k) => `- ${k.title}${k.detail ? ` (${k.detail})` : ""}: ${k.qty} × ${tl(k.unit)} = ${tl(k.qty * k.unit)}`).join("\n");
  return `ÖN BİLGİLENDİRME FORMU VE MESAFELİ SATIŞ SÖZLEŞMESİ
Tarih: ${new Date(tarih).toLocaleString("tr-TR", { timeZone: "Europe/Istanbul" })}

1. SATICI
${s.satici_ad}
Adres: ${s.satici_adres}
Telefon: ${s.satici_tel}
E-posta: ${s.satici_eposta}${s.satici_vergi ? `\nVergi bilgisi: ${s.satici_vergi}` : ""}

2. ALICI
${m.ad || "(siparişte yazdığınız ad soyad)"}
Teslimat adresi: ${m.adres ? `${m.adres}, ${m.ilce} / ${m.il}` : "(siparişte yazdığınız adres)"}
Telefon: ${m.tel || "-"}   E-posta: ${m.eposta || "-"}

3. ÜRÜNLER VE BEDEL
${satirlar}
Ara toplam: ${tl(sepet.ara)}
Kargo: ${sepet.kargo ? tl(sepet.kargo) : "Ücretsiz"}
Toplam (varsa vergiler dâhil): ${tl(sepet.toplam)}

4. ÖDEME
Ödeme havale/EFT ile yapılır. Bedel ${s.odeme_gun} gün içinde hesaba geçmezse satıcı siparişi iptal edebilir.

5. TESLİMAT
Ürünler, ödemenin hesaba geçmesinden sonra en geç ${s.kargo_gun} iş günü içinde kargoya verilir ve her durumda yasal azami süre olan 30 gün içinde teslim edilir. Teslim sırasında hasarlı görünen paketi teslim almayıp kargo görevlisine tutanak tutturun.

6. CAYMA HAKKI
${hazir ? `Hazır ürünlerde teslimden itibaren 14 gün içinde gerekçe göstermeden cayabilirsiniz. Cayma bildirimini yukarıdaki e-posta ya da telefona iletmeniz yeterlidir. Ürünü bildirimden itibaren 10 gün içinde geri gönderirsiniz; ödediğiniz bedel, bildirimin satıcıya ulaşmasından itibaren 14 gün içinde iade edilir. İade kargo bedeli satıcıya aittir.\n` : ""}${ozel ? `Atölyede bilek ölçünüze ve seçtiğiniz taşlara göre hazırlanan bileklikler, tüketicinin istekleri doğrultusunda kişiye özel hazırlanan mal olduğundan cayma hakkının istisnasıdır (Mesafeli Sözleşmeler Yönetmeliği m. 15). Ayıplı ya da siparişe uymayan ürünlerde yasal haklarınız saklıdır.` : ""}

7. ÜRÜN NİTELİĞİ
Doğal taşların renk ve deseni görselden farklı olabilir. Taş anlamları geleneksel inanışlara dayanır; ürünler tıbbi amaç taşımaz.

8. UYUŞMAZLIK
Şikâyet ve itirazlarınızı yukarıdaki iletişim bilgilerine iletebilirsiniz. Uyuşmazlıklarda, Ticaret Bakanlığı'nın her yıl belirlediği parasal sınırlara göre yerleşim yerinizdeki Tüketici Hakem Heyeti ya da Tüketici Mahkemesi yetkilidir.`;
}
