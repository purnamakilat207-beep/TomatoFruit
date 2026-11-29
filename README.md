# 🍅 TomatoFruit

**TomatoFruit** adalah aplikasi web berbasis *Artificial Intelligence* untuk mengklasifikasikan kondisi buah tomat dari sebuah foto ke dalam dua kelas:

- **CLEAR** — buah tomat dalam kondisi baik, tidak menunjukkan kerusakan.
- **DEFECTED** — buah tomat menunjukkan kerusakan atau cacat.

Model menggunakan **Convolutional Neural Network (CNN)** dengan **transfer learning MobileNetV2**. Ada dua versi aplikasi:

- **Demo online** — situs statis di GitHub Pages yang menjalankan model langsung di browser dengan **TensorFlow.js**. Bisa dibuka tanpa server dan tanpa menjalankan laptop.
- **Versi Flask** — aplikasi Python lengkap di repository ini untuk dijalankan secara lokal atau lewat Docker.

Keduanya menyediakan unggah gambar, kamera langsung, persentase kelas, dan **Grad-CAM**.

## 🌐 Demo Online

**https://purnamakilat207-beep.github.io/TomatoFruit/**

Semua perhitungan terjadi di browser pengunjung; gambar tidak dikirim ke server. Grad-CAM dihitung dari gradien output sigmoid terhadap feature map terakhir MobileNetV2, sama seperti versi Flask.

## ✨ Fitur

- Unggah gambar (JPG, PNG, WEBP, BMP) dengan pratinjau dan validasi format/ukuran.
- Ambil foto langsung dari kamera browser.
- Hasil prediksi **CLEAR / DEFECTED** beserta persentase kedua kelas.
- **Grad-CAM** untuk memvisualisasikan area gambar yang paling memengaruhi prediksi.
- Halaman penjelasan model: alur black box, white box, arsitektur, dan batasan model.
- Tampilan responsif untuk laptop dan ponsel.
- Demo online tanpa server (TensorFlow.js di GitHub Pages).

## 📊 Hasil Model

Evaluasi dilakukan pada **92 sisi buah** dari **23 buah tomat** yang tidak dipakai saat training (split per buah, seed 42).

| Metrik | Nilai |
|---|---|
| Akurasi (sisi) | **88,04%** (81/92) |
| 95% CI cluster bootstrap | 81,52% – 93,48% |
| ROC-AUC | 0,9565 |
| Precision DEFECTED | 0,9348 |
| Recall DEFECTED | 0,8431 |
| F1-score DEFECTED | 0,8866 |
| F1-score macro | 0,8801 |
| Akurasi tingkat buah | **82,61%** (19/23) |

Confusion matrix pada data uji (threshold 0,35): TP 43, FN 8, FP 3, TN 38.

![Confusion matrix dan akurasi per sisi kamera](assets/confusion-matrix.png)

Threshold **0,35** dipilih dari data validasi (bukan data uji) dengan F1-score kelas DEFECTED tertinggi, lalu dikunci dan dipakai sekali pada data uji.

## 🧠 Model

| Komponen | Keterangan |
|---|---|
| Arsitektur | MobileNetV2 (pretrained ImageNet) + Global Average Pooling + Dense 128 + Dense 64 + Sigmoid |
| Input | 224 × 224 × 3 (RGB) |
| Output | 1 nilai sigmoid = P(DEFECTED) |
| Parameter | 2.430.273 (9,27 MB) |
| Normalisasi | Layer `Rescaling` di dalam model (0–255 → −1…1); pada demo TensorFlow.js normalisasi yang sama diterapkan di JavaScript |
| Training | 2 tahap: feature extraction (MobileNetV2 dibekukan), lalu fine-tuning 40 layer terakhir |
| Augmentasi | Flip, rotasi, zoom, kontras, brightness |
| File model | `models/tomato_clear_defected_v2.keras` |

**Dataset:** Tomato Fruit Diseases Dataset (Kaggle). Total 1.448 gambar, tetapi hanya folder **Unsegmented** yang dipakai agar buah yang sama tidak dihitung dua kali. Setelah dicocokkan dengan berkas anotasi, tersisa **612 sisi dari 153 buah** (272 CLEAR, 340 DEFECTED). Pembagian data dilakukan **per buah**: 107 buah training, 23 validasi, 23 uji.

![Contoh Grad-CAM](assets/gradcam.png)

## 🖥️ Tampilan Aplikasi

![Halaman utama TomatoFruit](assets/screenshot.png)

## 🛠️ Struktur Repository

```text
TomatoFruit/
├── app.py                        # Aplikasi Flask (route, prediksi, Grad-CAM)
├── config.py                     # Path model, threshold, mapping label
├── models/
│   └── tomato_clear_defected_v2.keras
├── templates/
│   └── index.html                # Halaman web versi Flask
├── static/
│   ├── css/style.css
│   └── js/main.js
├── docs/                         # Demo online (GitHub Pages)
│   ├── index.html
│   ├── css/style.css
│   ├── js/app.js                 # Inferensi + Grad-CAM di browser
│   ├── js/tf.min.js              # TensorFlow.js
│   └── model/                    # Model hasil konversi (graph model)
├── assets/                       # Gambar untuk README
├── Dockerfile                    # Opsional: jalankan lewat Docker
├── requirements.txt              # Dependensi lokal
├── requirements-docker.txt       # Dependensi container
└── README.md
```

## 🚀 Menjalankan Secara Lokal

1. Clone repository:

   ```bash
   git clone https://github.com/purnamakilat207-beep/TomatoFruit.git
   cd TomatoFruit
   ```

2. Buat dan aktifkan virtual environment:

   ```bash
   python -m venv .venv
   source .venv/bin/activate        # Windows: .venv\Scripts\activate
   ```

3. Instal dependensi:

   ```bash
   pip install -r requirements.txt
   ```

4. Jalankan aplikasi:

   ```bash
   python app.py
   ```

5. Buka `http://localhost:5000`.

Kamera browser memerlukan **HTTPS atau localhost**. Untuk mencoba dari HP di jaringan yang sama, jalankan dengan HTTPS lokal:

```bash
TOMATO_HTTPS=1 python app.py
```

## 🐳 Menjalankan dengan Docker

```bash
docker build -t tomatofruit .
docker run --rm -p 7860:7860 tomatofruit
```

Buka `http://localhost:7860`.

## ☁️ Deploy

**Demo online (GitHub Pages).** Folder `docs/` berisi situs statis yang memuat model hasil konversi TensorFlow.js. GitHub Pages menyajikan folder itu dari branch `main`; tidak perlu server Python. Untuk memperbarui demo, cukup ganti isi `docs/`.

**Docker (opsional).** Versi Flask juga bisa dijalankan lewat Docker di mesin sendiri atau platform yang mendukung container:

```bash
docker build -t tomatofruit .
docker run --rm -p 7860:7860 tomatofruit
```

Buka `http://localhost:7860`.

## 🧪 Pengujian

| Jenis | Hasil |
|---|---|
| Black-box (fitur web) | 18/18 skenario lolos |
| White-box (fungsi internal) | 26/26 pengujian lolos |
| Uji foto nyata lewat web | 8/10 benar (2 DEFECTED terbaca CLEAR) |
| Uji demo browser (10 foto) | 10/10 label sama dengan versi Python; selisih probabilitas ≤ 0,0002 |

## ⚠️ Keterbatasan

- Model hanya mengenal dua kelas. Foto selain tomat tetap dipaksa menjadi CLEAR atau DEFECTED, bahkan dengan skor tinggi.
- Data terbatas pada satu kondisi pemotretan dan latar sederhana.
- Jumlah buah uji masih kecil (23 buah), sehingga selang kepercayaan masih lebar.
- Hasil merupakan prediksi model machine learning, bukan jaminan mutu pangan.

## 👥 Tim — Kelompok 8

- Purnama Fatmawansyah Triputra Kilat
- Fitria Rizki Oktavia
- Mirawati

Proyek Computer Vision — Kecerdasan Buatan.
