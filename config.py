"""Konfigurasi TomatoFruit. Ubah di sini jika mapping label / threshold berbeda."""
import os

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
MODEL_PATH = os.path.join(BASE_DIR, "models", "tomato_clear_defected_v2.keras")

IMG_SIZE = 224
MAX_UPLOAD_MB = 8
ALLOWED_EXT = {"jpg", "jpeg", "png", "webp", "bmp"}

# Mapping label sesuai notebook training:
#   label = 1 jika DEFECTED, 0 jika CLEAR  ->  output sigmoid = P(DEFECTED)
# Jika di notebook kamu urutannya berbeda, ubah dua baris ini.
POSITIVE_CLASS = "DEFECTED"   # kelas yang diwakili oleh output sigmoid
NEGATIVE_CLASS = "CLEAR"

# Prediksi = POSITIVE_CLASS jika sigmoid >= THRESHOLD.
# 0.35 = threshold hasil pencarian F1 pada data validasi di notebook
# (sel "Penentuan Threshold"), bukan angka tebakan.
# Akurasi test pada threshold ini: 88.04% (81/92 sisi, TP=43 FN=8 FP=3 TN=38).
THRESHOLD = 0.35

# Mapping dari nama folder dataset ke kelas dibuat dengan kata kunci di notebook.
# Set False jika kamu belum memastikan pemetaan itu benar; web akan menampilkan peringatan.
MAPPING_CONFIRMED = True

# Layer di model (nama sesuai file .keras)
RESCALE_LAYER = "rescale"
HEAD_LAYERS = ["gap", "hidden_layer_1", "drop1", "hidden_layer_2", "drop2", "output_layer"]
