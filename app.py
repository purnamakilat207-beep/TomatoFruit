import base64
import io
import logging
import os
import threading
import time

import numpy as np
import tensorflow as tf
from flask import Flask, jsonify, render_template, request
from PIL import Image, ImageOps, UnidentifiedImageError
from tensorflow import keras
from werkzeug.exceptions import HTTPException
from werkzeug.utils import secure_filename

import config

os.environ.setdefault("TF_CPP_MIN_LOG_LEVEL", "2")
logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")
log = logging.getLogger("tomatofruit")

app = Flask(__name__)
app.config["MAX_CONTENT_LENGTH"] = config.MAX_UPLOAD_MB * 1024 * 1024

# ---------- Model dimuat SATU KALI saat aplikasi start ----------
if not os.path.exists(config.MODEL_PATH):
    raise SystemExit(f"Model tidak ditemukan: {config.MODEL_PATH}\nLetakkan file .keras di folder models/.")

log.info("Memuat model...")
model = keras.models.load_model(config.MODEL_PATH, compile=False)
base = next(l for l in model.layers if l.name.startswith("mobilenetv2"))
rescale = model.get_layer(config.RESCALE_LAYER)
head = [model.get_layer(n) for n in config.HEAD_LAYERS]
assert model.input_shape == (None, config.IMG_SIZE, config.IMG_SIZE, 3), model.input_shape
assert model.output_shape == (None, 1), model.output_shape
lock = threading.Lock()  # TensorFlow tidak dijamin thread-safe untuk satu model
model(np.zeros((1, config.IMG_SIZE, config.IMG_SIZE, 3), "float32"), training=False)  # warm-up
log.info("Model siap. Input %s, output %s", model.input_shape, model.output_shape)


# ---------- Util ----------
def read_image(file_storage):
    name = secure_filename(file_storage.filename or "")
    ext = name.rsplit(".", 1)[-1].lower() if "." in name else ""
    if ext not in config.ALLOWED_EXT:
        raise ValueError("Format file tidak didukung. Gunakan JPG, PNG, WEBP, atau BMP.")
    data = file_storage.read()  # diproses di memori, tidak disimpan ke disk
    try:
        Image.open(io.BytesIO(data)).verify()
        img = Image.open(io.BytesIO(data))
        img = ImageOps.exif_transpose(img).convert("RGB")  # pastikan RGB & orientasi benar
    except (UnidentifiedImageError, OSError, SyntaxError):
        raise ValueError("File bukan gambar yang valid atau rusak.")
    return name, img


def to_model_input(img):
    # Resize dengan tf.image.resize (sama seperti saat training). Nilai tetap 0-255
    # karena normalisasi sudah dilakukan layer Rescaling DI DALAM model.
    arr = tf.image.resize(np.asarray(img, dtype="float32"), (config.IMG_SIZE, config.IMG_SIZE)).numpy()
    return arr


def jet(v):
    r = np.clip(1.5 - np.abs(4 * v - 3), 0, 1)
    g = np.clip(1.5 - np.abs(4 * v - 2), 0, 1)
    b = np.clip(1.5 - np.abs(4 * v - 1), 0, 1)
    return np.stack([r, g, b], -1)


def grad_cam(arr):
    """Grad-CAM asli pada feature map terakhir MobileNetV2 terhadap output sigmoid."""
    x = rescale(tf.convert_to_tensor(arr[None], tf.float32))
    with tf.GradientTape() as tape:
        fmap = base(x, training=False)
        tape.watch(fmap)
        y = fmap
        for layer in head:
            y = layer(y, training=False)
        score = y[:, 0]
    grads = tape.gradient(score, fmap)
    w = tf.reduce_mean(grads, axis=(1, 2))
    cam = tf.nn.relu(tf.reduce_sum(fmap * w[:, None, None, :], axis=-1))[0].numpy()
    cam = cam / (cam.max() + 1e-8)
    size = config.IMG_SIZE
    cam = np.asarray(Image.fromarray((cam * 255).astype("uint8")).resize((size, size), Image.BICUBIC), "float32") / 255
    heat = jet(cam) * 255
    overlay = np.clip(0.55 * arr + 0.45 * heat, 0, 255).astype("uint8")
    buf = io.BytesIO()
    Image.fromarray(overlay).save(buf, "JPEG", quality=88)
    return base64.b64encode(buf.getvalue()).decode()


def b64_jpeg(arr):
    buf = io.BytesIO()
    Image.fromarray(np.clip(arr, 0, 255).astype("uint8")).save(buf, "JPEG", quality=88)
    return base64.b64encode(buf.getvalue()).decode()


# ---------- Routes ----------
@app.get("/")
def index():
    return render_template("index.html", max_mb=config.MAX_UPLOAD_MB)


@app.get("/api/info")
def info():
    def out_shape(l):
        try:
            return str(tuple(l.output.shape))
        except Exception:
            return "-"
    layers = [{"name": l.name, "type": l.__class__.__name__, "output": out_shape(l)} for l in model.layers]
    return jsonify(
        architecture="MobileNetV2 (transfer learning)",
        input_shape=list(model.input_shape[1:]),
        output_shape=list(model.output_shape[1:]),
        params=int(model.count_params()),
        layers=layers,
        classes={"sigmoid_is": config.POSITIVE_CLASS, "other": config.NEGATIVE_CLASS},
        threshold=config.THRESHOLD,
        mapping_confirmed=config.MAPPING_CONFIRMED,
        max_mb=config.MAX_UPLOAD_MB,
    )


@app.post("/api/predict")
def predict():
    if "image" not in request.files or not request.files["image"].filename:
        return jsonify(error="Belum ada gambar yang dikirim."), 400
    try:
        name, img = read_image(request.files["image"])
    except ValueError as e:
        return jsonify(error=str(e)), 400

    arr = to_model_input(img)
    t0 = time.perf_counter()
    with lock:
        p_sigmoid = float(model(arr[None], training=False).numpy()[0][0])
    ms = (time.perf_counter() - t0) * 1000

    try:
        with lock:
            cam = grad_cam(arr)
    except Exception:
        log.exception("Grad-CAM gagal")
        cam = None

    is_pos = p_sigmoid >= config.THRESHOLD
    label = config.POSITIVE_CLASS if is_pos else config.NEGATIVE_CLASS
    probs = {config.POSITIVE_CLASS: p_sigmoid, config.NEGATIVE_CLASS: 1 - p_sigmoid}
    return jsonify(
        filename=name, label=label, probabilities=probs,
        confidence=probs[label], raw_sigmoid=p_sigmoid, threshold=config.THRESHOLD,
        inference_ms=round(ms, 1), original_size=list(img.size),
        model_input=b64_jpeg(arr), gradcam=cam, mapping_confirmed=config.MAPPING_CONFIRMED,
    )


@app.errorhandler(Exception)
def handle_error(e):
    if isinstance(e, HTTPException):
        msg = {413: f"Ukuran file terlalu besar (maks {config.MAX_UPLOAD_MB} MB).",
               404: "Halaman tidak ditemukan.", 405: "Metode tidak diizinkan."}.get(e.code, e.description)
        return jsonify(error=msg), e.code
    log.exception("Kesalahan server")
    return jsonify(error="Terjadi kesalahan di server. Coba lagi dengan gambar lain."), 500


if __name__ == "__main__":
    ctx = "adhoc" if os.environ.get("TOMATO_HTTPS") == "1" else None
    app.run(host="0.0.0.0", port=int(os.environ.get("PORT", 5000)), ssl_context=ctx, threaded=True, debug=False)
