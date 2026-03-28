# Implementation Plan: Dashboard Manajemen Bencana Jakarta

**Dokumen Rujukan**: PRD Dashboard Manajemen Bencana Jakarta v1.0
**Estimasi Waktu Pengembangan**: 10 Minggu

---

## Fase 1: Inisialisasi Proyek & Arsitektur Dasar (Minggu 1-2)
Fokus pada infrastruktur dasar agar semua komponen dapat saling terhubung dan memiliki tempat menyimpan data spasial.

**Backend & Database:**
- Membangun dan mengkonfigurasi server **Node.js** (NestJS atau Express.js).
- Menyediakan instance **PostgreSQL** dan mengaktifkan ekstensi **PostGIS** untuk kebutuhan spasial (koordinat peta).
- Merancang relasi entitas/tabel awal (ERD): `users`, `locations` (titik pintu air, posko pengungsian), `reports` (pelaporan warga/petugas), dan `sensor_logs`.
- Menyiapkan infrastruktur dasar IoT, dengan _setup_ **MQTT Broker** (misal: Mosquitto) untuk menerima aliran data dari berbagai sensor di lapangan.

**Frontend:**
- Menginisiasi repositori antarmuka (UI) menggunakan **Next.js** dan menautkannya dengan **TailwindCSS**.
- Mendelegasikan _state management_ menggunakan **Zustand** atau **Redux Toolkit**.
- Menyiapkan sistem _Routing_ dasar untuk memisahkan Halaman Publik dengan Halaman internal Operator/Admin.

---

## Fase 2: Autentikasi & Core Data Services (Minggu 3-4)
Fokus pada akses pengguna dan fungsionalitas CRUD terkait objek kebencanaan.

**Sistem Akses:**
- Mengimplementasikan Autentikasi JWT (JSON Web Tokens).
- Mensetup Role-Based Access Control (RBAC) bagi 4 aktor utama: **Super Admin**, **Operator**, **Petugas Lapangan**, dan **Publik (Guest)**.

**API & Formulir Laporan (Manual Entry):**
- Membangun antarmuka formulir pelaporan bencana.
- Menambahkan kapabilitas Geotagging otomatis dari _browser/mobile_ petugas ke dalam formulir.
- Menyediakan _endpoint_ API untuk menelan (ingest) foto laporan yang kemudian disimpan pada Cloud Storage (contoh: AWS S3) beserta koordinat asal _upload_.

---

## Fase 3: Pemetaan WebGIS & Visualisasi Dashboard (Minggu 5-6)
Fokus pada komponen paling vital: peta _real-time_ dan panel analitik.

**Integrasi Peta Interaktif:**
- Menanamkan **Mapbox GL JS** / **Leaflet** ke dalam antarmuka aplikasi.
- Membaca data spasial dari API (_GeoJSON format_) dan menggambarkannya (render) sebagai *marker* Pintu Air, genangan banjir aktif, wilayah per stasiun cuaca, dan Posko di atas peta.
- Menambahkan *layer interactivity*, dimana klik pada _marker_ akan memunculkan *pop-up detail* (tinggi air, jumlah pengungsi, status verifikasi).

**Dashboard Analitik:**
- Membangun _widget_ ringkasan eksekutif berupa: indikator agregasi (Total titk banjir aktif hari ini), dan grafik tinggi/debit air berdimensi waktu.
- Membuat tabel antrian (_queue table_) *Reports* dari lapangan agar segera diverifikasi oleh peran Operator.

---

## Fase 4: Integrasi Penuh IoT & Sistem Peringatan Dini (Minggu 7-8)
Fokus pada otomatisasi berbasis sensor dan Early Warning System (EWS).

**Pipa Data IoT (IoT Pipeline):**
- Menghubungkan Backend ke MQTT Broker secara langsung sehingga platform memiliki wawasan _real-time_ terhadap data yang masuk dari sensor Pintu Air/Curah Hujan.
- Mengkonfigurasi **WebSockets (Socket.io)** agar setiap lonjakan tinggi air yang diteruskan backend bisa langsung mengubah _state_ elemen peta di layar pengguna tanpa harus menekan tombol '*Refresh*'.

**Sistem Peringatan (EWS Engine):**
- Membuat _rule-engine_ (Threshold Logic): Jika data _Tinggi Muka Air (TMA)_ melampaui batas "Siaga 2", memicu _Event Trigger_ di server.
- Mewujudkan notifikasi via *Platform Bot* (Integrasi WhatsApp Broadcast API / Telegram), mem-broadcast notifikasi kepada peran _Operator_ dan _Petugas_ khusus di kluster sekitar ambang batas waspada.
- Merubah warna indikator pintu air otomatis yang berada di *WebGIS* dari Hijau menjadi Merah/Kuning saat data melampaui batas bahaya otomatis dari _trigger_ backend.

---

## Fase 5: UAT, Optimasi, & Deployment (Minggu 9-10)
Fokus ke daya tahan, uji kualitas produk, dan _go-live_.

**Pengujian (Testing):**
- *End-To-End (E2E) UI Testing* memakai peranti spesifik (Cypress) pada modul Pelaporan dan Peta Spasial.
- *Load Testing*: Menembak server MQTT dan HTTP dengan _dummy payloads_ hingga 10,000 requests / menit untuk menyimulasikan kejadian cuaca ekstrim yang memicu laporan dan interupsi pergerakan IoT bersamaan.

**Deployment (Peluncuran Ke Cloud):**
- Konfigurasi klaster *Cloud/VPS* (Dockerisasi _database_, backend, dan mqtt agent).
- Konfigurasi CI/CD melalui GitLab/Github Actions agar deployment berjalan otomatis.
- Menyelaraskan *Load Balancer* agar platform bisa mendistribusikan lalu-lintas _traffic_ berlebihan saat puncak musim penghujan (*High Traffic Read* Publik).
- Final _hand-over_ dokumentasi sistem ke Tim TI Pemprov / BPBD.
