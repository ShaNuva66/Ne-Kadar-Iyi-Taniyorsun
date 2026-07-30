# Ne Kadar Iyi Taniyorsun?

Iki kisilik online tarayici oyunu. Bir oyuncu oda olusturur, davet linkini gonderir, ikinci oyuncu katilinca sorular baslar. Iki oyuncu cevap verdiginde cevaplar ayni anda acilir.

![Oda olusturma ekrani](docs/images/oda-olusturma.webp)

## Ozellikler

- Paylasilabilir kodla oda olusturma ve katilma
- Socket.IO ile iki oyuncuya es zamanli durum aktarimi
- Cevaplar tamamlanana kadar karsilikli gizlilik
- 134 soruluk coktan secmeli soru havuzu
- Masaustu ve mobil tarayicilara uyumlu arayuz
- Docker, Caddy ve Nginx yayin dosyalari

![Canli soru ekrani](docs/images/canli-soru.webp)

## Calistirma

```bash
npm.cmd install
npm.cmd run build
npm.cmd start
```

Oyun:

```text
http://localhost:3001
```

Yerel agdaki baska cihazlardan oynamak icin bilgisayarin yerel IP adresiyle ac:

```text
http://BILGISAYAR_IP_ADRESI:3001
```

## Gelistirme

```bash
npm.cmd run dev
```

Sunucu `3001`, Vite gelistirme arayuzu varsayilan olarak `5173` portunda calisir.

## Icerik

Soru havuzu `server/questions.json` dosyasindadir. Su anda 134 soru vardir; hepsi coktan secmeli (serbest metin cevap yoktur).

## Teknolojiler

- React ve Vite
- Node.js ve Express
- Socket.IO
