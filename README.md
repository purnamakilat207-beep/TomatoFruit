# 🍅 TomatoFruit

**TomatoFruit** adalah proyek aplikasi berbasis *Artificial Intelligence* (AI) yang dikembangkan untuk membantu mengenali kondisi buah tomat melalui gambar.

Proyek ini menggunakan metode **Convolutional Neural Network (CNN)** untuk melakukan klasifikasi gambar buah tomat ke dalam dua kategori, yaitu:

- **Clear:** Buah tomat dalam kondisi baik atau tidak menunjukkan kerusakan.
- **Defected:** Buah tomat menunjukkan adanya kerusakan atau cacat.

Proyek ini dikembangkan sebagai bagian dari pembelajaran dan penerapan teknologi Machine Learning dalam pengolahan citra digital.

## 🎯 Tujuan Proyek

TomatoFruit dibuat untuk:
- Menerapkan teknologi CNN dalam klasifikasi gambar.
- Membantu mengenali kondisi buah tomat melalui foto.
- Mengembangkan sistem yang dapat digunakan melalui web dan aplikasi Android.
- Menjadi media pembelajaran dalam penerapan kecerdasan buatan.

## 🖥️ Versi Web

Versi web memungkinkan pengguna memilih gambar tomat melalui browser untuk mendapatkan hasil klasifikasi.

**Teknologi yang digunakan:**
- Python
- Flask
- TensorFlow / Keras
- HTML dan CSS

## 📱 Versi Android

Versi Android dikembangkan menggunakan Kotlin dan Jetpack Compose.

Saat ini aplikasi Android masih dalam tahap pengembangan awal. Fitur yang tersedia adalah:
- Menampilkan halaman utama aplikasi.
- Memilih gambar tomat dari galeri.
- Menampilkan gambar yang telah dipilih.

**Catatan:** Fitur klasifikasi menggunakan model CNN dan kamera masih dalam tahap pengembangan. APK yang tersedia saat ini merupakan versi pengujian tampilan aplikasi.

## 📥 Download Aplikasi Android

Untuk mencoba aplikasi Android:

1. Buka folder `app-release` pada repository ini.
2. Pilih file `TomatoFruit-v0.1.0-debug.apk`.
3. Klik tombol **Download raw file**.
4. Buka file APK melalui HP Android.
5. Jika diminta, izinkan pemasangan aplikasi dari sumber tersebut.

> APK ini merupakan versi pengujian. Android mungkin menampilkan peringatan karena aplikasi belum didistribusikan melalui Play Store.

## 🧠 Model CNN

Model klasifikasi dikembangkan menggunakan dataset gambar buah tomat.

Informasi model:
- Input gambar: 128 × 128 piksel.
- Format gambar: RGB.
- Metode: Convolutional Neural Network (CNN).
- Jumlah kelas: 2 (Clear dan Defected).
- Akurasi pengujian model CNN1: 85,87%.

Hasil tersebut merupakan hasil evaluasi pada dataset pengujian, bukan jaminan bahwa semua gambar tomat akan diklasifikasikan dengan benar.

## 🛠️ Struktur Repository

```text
TomatoFruit/
├── android/          # Source code aplikasi Android
├── app-release/      # File APK untuk pengujian
├── static/           # File CSS dan aset web
├── templates/        # Tampilan halaman web
├── app.py            # Program utama web
├── cnn1_tomat.keras  # Model CNN
├── requirements.txt  # Dependensi Python
└── README.md         # Dokumentasi proyek
```

## 🚀 Menjalankan Versi Web

1. Clone repository:

   ```bash
   git clone https://github.com/purnamakilat207-beep/TomatoFruit.git
   ```

2. Masuk ke folder proyek:

   ```bash
   cd TomatoFruit
   ```

3. Buat virtual environment:

   ```bash
   python -m venv .venv
   ```

4. Aktifkan virtual environment, lalu instal dependensi:

   ```bash
   pip install -r requirements.txt
   ```

5. Jalankan aplikasi:

   ```bash
   python app.py
   ```

6. Buka browser dan akses:

   ```text
   http://127.0.0.1:5000
   ```

## 📌 Status Pengembangan

| Bagian | Status |
|---|---|
| Model CNN | Selesai dilatih |
| Aplikasi web | Tersedia |
| Kerangka aplikasi Android | Tersedia |
| Pemilihan gambar Android | Tersedia |
| Integrasi CNN ke Android | Dalam pengembangan |
| Kamera Android | Dalam pengembangan |

## 👥 Kontribusi dan Masukan

Proyek ini masih terus dikembangkan. Jika menemukan masalah, memiliki saran, atau ingin memberikan masukan, silakan gunakan fitur **Issues** pada repository GitHub ini.

Setiap masukan akan sangat membantu proses pengembangan TomatoFruit.

---

**TomatoFruit — Mengenali Kondisi Tomat dengan Bantuan Kecerdasan Buatan.** 🍅
