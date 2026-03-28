# Product Requirements Document (PRD)

## Dashboard Manajemen Bencana Kota Jakarta

**Status Dokumen**: Draft v1.0
**Target Audiens**: Tim Pengembang, UI/UX Designer, Stakeholder (BPBD/Pemprov DKI)

---

### 1. Pendahuluan
**1.1. Latar Belakang**
Kota Jakarta memiliki kerentanan tinggi terhadap bencana alam, terutama banjir musiman. Dibutuhkan sebuah sistem pemantauan yang terpusat dan real-time untuk mempercepat pengambilan keputusan, meminimalisir korban jiwa, dan mengoptimalkan distribusi bantuan.

**1.2. Tujuan (Objective)**
Membangun sebuah platform *Web Dashboard* yang interaktif untuk memantau, melaporkan, dan mengelola status kebencanaan di Jakarta. Sistem ini akan menggabungkan data dari sensor IoT (otomatis) secara real-time dengan laporan dari petugas lapangan atau masyarakat (manual).

---

### 2. Ruang Lingkup (Scope)
Dashboard ini difokuskan pada:
1. Pemantauan kondisi tata air (banjir, pintu air, curah hujan).
2. Pemantauan bencana sekunder (tanah longsor, kebakaran, pohon tumbang).
3. Penerimaan data dari dua jalur: Mesin (IoT) dan Manusia (Aplikasi/Web).
4. Pemetaan lokasi bencana, jalur evakuasi, dan persebaran posko bantuan.

---

### 3. User Personas & Roles (Peran Pengguna)
1. **Super Admin (Pusdalops BPBD)**
   * Memiliki akses penuh terhadap struktur data, manajemen pengguna, konfigurasi ambang batas bahaya (threshold IoT), dan pengaturan operasional posko.
2. **Operator / Dispatcher**
   * Memverifikasi laporan bencana yang masuk dari lapangan.
   * Melakukan pembaruan (update) status penanganan dan pergerakan logistik.
   * Menyiarkan pesan peringatan dini (EWS).
3. **Petugas Lapangan / Relawan**
   * Mengirimkan laporan (input manual) kondisi faktual dari lokasi kejadian.
   * Mengupdate kebutuhan mendesak di titik pengungsian/bencana.
4. **Publik / Warga (Dashboard Publik)**
   * Melihat peta titik rawan/kejadian secara real-time (Read-only).
   * Menerima notifikasi darurat.
   * Mencari rute evakuasi dan lokasi posko terdekat.

---

### 4. Fitur Utama (Key Features)

#### 4.1. Jalur Ingesti Data (Data Entry)
* **Integrasi IoT (Otomatis)**:
  * Membaca dan menampilkan aliran data dari AWS (Automatic Weather Station) terkait curah hujan.
  * Membaca Telemetri dari sensor TMA (Tinggi Muka Air) di pintu-pintu air utama Jakarta (Ciliwung, Manggarai, Katulampa, dll).
  * Status Siaga (1, 2, 3, 4) akan diperbarui otomatis berdasarkan pembacaan data sensor.
* **Manual Data Entry (Pelaporan)**:
  * Form Pelaporan Bencana (Jenis bencana, Waktu kejadian, Koordinat GPS/Pin Point Lokasi).
  * Unggah media pendukung (Foto/Video pendek).
  * Input kondisi dampak: Estimasi ketinggian air (misal: 50 cm), jumlah warga terdampak, dan kerusakan fasilitas umum.

#### 4.2. Pemetaan & Visualisasi Interaktif (WebGIS)
* Peta spasial interaktif wilayah Jakarta (dibagi per Kotamadya/Kecamatan/Kelurahan).
* **Layer Peringatan**: Polygon berwarna yang mengindikasikan tingkat keparahan (Merah: Kritis, Kuning: Waspada, Hijau: Aman).
* **Point of Interest (POI)**: Menampilkan lokasi titik banjir, Pintu Air utama, Posko Pengungsian, Rumah Sakit Rujukan, dan Dapur Umum darurat.
* CCTV Integrasi (jika tersedia) untuk klik dan lihat visual streaming dari titik rawan banjir.

#### 4.3. Early Warning System (Sistem Peringatan Dini)
* Deteksi anomali pada sensor IoT, jika TMA naik melewati batas wajar, bunyikan *alert* di dashboard Operator.
* Modul integrasi pengiriman SMS / WhatsApp Broadcast ke RT/RW di wilayah terdampak jika status menjadi 'Siaga 1'.

#### 4.4. Manajemen Logistik & Sumber Daya
* Sistem *inventory* sederhana untuk melacak ketersediaan (Perahu karet, Pompa Air mobile, Tenda Darurat, Logistik makanan, Medis).
* Distribusi alokasi peralatan antar posko.

#### 4.5. Analitik & Pelaporan (Dashboard Ringkasan)
* Grafik tren ketinggian muka air dari waktu ke waktu (time-series).
* Indikator Utama (KPI): Total titik banjir aktif saat ini, Total pengungsi, Status Posko.
* Ekspor laporan kejadian harian/mingguan (PDF/Excel) untuk laporan eksekutif Gubernur.

---

### 5. Persyaratan Fungsional (Functional Requirements)
1. **[FR-01]** Sistem harus mampu memunculkan *pop-up marker* baru di peta secara langsung (tanpa perlu reresh layar) apabila ada laporan manual yang diverifikasi / sensor baru yang masuk ke status waspada.
2. **[FR-02]** Formulir input manual wajib menangkap *Lat/Long* secara atomatis menggunakan GPS perangkat pengguna.
3. **[FR-03]** Sistem backend harus memiliki antarmuka API REST / MQTT untuk mengkonsumsi *payload* dari jaringan sensor IoT pihak ketiga.
4. **[FR-04]** Data yang diinput manual memiliki "Status Verifikasi" (Pending, Valid, Rejected). Publik hanya melihat data "Valid".

---

### 6. Persyaratan Non-Fungsional (Non-Functional Requirements)
1. **Kapasitas & Performa**: Aplikasi frontend harus dapat dirender (First Contentful Paint) dibawah 2 detik meskipun memuat banyak marker spasial. Peta harus mulus ketika di-pan/zoom.
2. **Ketersediaan (Uptime)**: 99.9%, aplikasi kebencanaan tidak boleh down di kala cuaca buruk. Diperlukan server *redundant*.
3. **Aksesibilitas & Reponsif**: Antarmuka Operator Dashboard untuk desktop/layar lebar (command center), dan antarmuka Petugas Lapangan untuk layar *smartphone* (Mobile-friendly Web App).
4. **Keamanan**: Komunikasi API terenkripsi (HTTPS/WSS). Akses Admin/Operator harus menggunakan Autentikasi kuat (Token JWT).

---

### 7. Rekomendasi Tumpukan Teknologi (Tech Stack Suggestions)
* **Frontend**: Next.js (React.js), TailwindCSS (untuk UI styling cepat), Mapbox GL JS / Leaflet.js (untuk rendering Peta resolusi tinggi), Zustand/Redux (State Management).
* **Backend**: Node.js (Express/NestJS) atau Golang (jika butuh konkurensi data sensor sangat tinggi).
* **Database Relasional & Spasial**: PostgreSQL + Ekstensi PostGIS (wajib untuk kueri berbasis lokasi seperti `ST_DWithin`).
* **Real-time Engine**: WebSockets (Socket.io) dan MQTT Broker.
* **Hosting / Cloud**: AWS, Google Cloud, atau VM lokal BPBD.
