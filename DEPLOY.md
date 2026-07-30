# nekadartaniyorsun.com.tr Deploy Notlari

Bu oyun statik HTML dosyasi degil; online oda sistemi icin Node.js + Socket.io sunucusu calismali.

Gereken Node.js surumu: Node 20.19+ veya Node 22/24.

## 1. DNS

Domain panelinde asagidaki kayitlardan birini kullan:

```text
A     @      SUNUCU_IP_ADRESI
A     www    SUNUCU_IP_ADRESI
```

Cloudflare kullaniyorsan WebSocket destegi acik kalmali.

## 2. VPS uzerinde klasik kurulum

Sunucuya dosyalari yukle ve proje klasorunde calistir:

```bash
npm ci
npm run build
cp .env.example .env
npm start
```

Arka planda surekli calistirmak icin PM2 kullanabilirsin:

```bash
npm install -g pm2
pm2 start server/index.js --name nekadartaniyorsun
pm2 save
pm2 startup
```

Nginx reverse proxy icin `deploy/nginx-nekadartaniyorsun.conf` dosyasini kullan. SSL icin:

```bash
sudo certbot --nginx -d nekadartaniyorsun.com.tr -d www.nekadartaniyorsun.com.tr
```

## 3. Mevcut Atify VPS uzerinde kurulum

Atify VPS'inde Caddy zaten 80/443 portlarini yonetiyor. Bu yuzden oyunu ayni Docker agina baglayip Caddyfile'a yeni site blogu eklemek en temiz yoldur.

Oyun klasoru icin onerilen hedef:

```text
/opt/nekadartaniyorsun
```

Oyunu baslat:

```bash
docker compose -f deploy/docker-compose.atify-vps.yml up -d --build
```

Atify Caddyfile'ina `deploy/Caddyfile-atify-vps-snippet.caddy` icerigini ekle:

```text
/opt/atify/deploy/Caddyfile
```

Sonra Caddy container'ini yenile:

```bash
docker exec atify-prod-caddy caddy reload --config /etc/caddy/Caddyfile
```

## 4. Docker ile bagimsiz kurulum

```bash
docker compose up -d --build
```

Sonra Nginx veya hosting panelinde `127.0.0.1:3001` adresine proxy ver.

## 5. Node destekli hosting

Build komutu:

```bash
npm ci && npm run build
```

Start komutu:

```bash
npm start
```

Environment variables:

```text
NODE_ENV=production
HOST=0.0.0.0
PORT=3001
SITE_URL=https://nekadartaniyorsun.com.tr
ALLOWED_ORIGINS=https://nekadartaniyorsun.com.tr,https://www.nekadartaniyorsun.com.tr
```

## 6. Kontrol

Deploy sonrasi:

```text
https://nekadartaniyorsun.com.tr/api/health
```

`ok: true` gorunuyorsa sunucu calisiyor demektir.

## 7. Bekleyen deploy notu (2026-07-26)

Yerelde su degisiklikler yapildi ama henuz prod'a (89.47.113.106) yuklenmedi:

- `server/questions.json`: 290 sorudan 134'e indirildi (serbest metin sorular ve "Sacma Komik" kategorisi kaldirildi; ayrica "Ben/O" karsilastirmali 5 soru da yapisal olarak eslesemedigi icin silindi).
- `src/main.jsx`: serbest metin cevap giris kutusu kaldirildi (artik tum sorular coktan secmeli).
- `server/index.js`: `round:next` artik iki oyuncu da tikladiginda bir sonraki soruya geciyor (`room.ready`), tek tikla gecmiyor.
- `src/styles.css`: eslesme aninda yesil, yanlis eslesmede kirmizi vurgu eklendi (`.reveal.matched/.missed`, `.matchedButton/.missedButton`).

Deploy adimlari (DEPLOY.md #3'teki Atify VPS akisi):

```bash
ssh atify@89.47.113.106
cd /opt/nekadartaniyorsun   # veya kurulu oldugu dizin
git pull   # veya degisen dosyalari elle kopyala
docker compose -f deploy/docker-compose.atify-vps.yml up -d --build
docker exec atify-prod-caddy caddy reload --config /etc/caddy/Caddyfile
curl https://nekadartaniyorsun.com.tr/api/health
```

Not: SSH kullanici adi `root`, `deploy`, `ubuntu` degil, `atify`. Birden fazla yanlis kullanici adiyla ust uste denemek sunucudaki fail2ban benzeri korumayi tetikleyip IP'yi gecici banliyor - tek seferde doğru kullanici adiyla baglanmak gerekiyor.
