from flask import Flask, render_template, request
from werkzeug.utils import secure_filename
import tensorflow as tf
import numpy as np
from PIL import Image
import os

app = Flask(__name__)
app.config["MAX_CONTENT_LENGTH"] = 10 * 1024 * 1024

UPLOAD_FOLDER = "static/uploads"
os.makedirs(UPLOAD_FOLDER, exist_ok=True)

model = tf.keras.models.load_model("cnn1_tomat.keras")

@app.route("/", methods=["GET", "POST"])
def index():
    prediction = None
    confidence = None
    image_file = None
    error = None

    if request.method == "POST":
        file = request.files.get("gambar")

        if not file or file.filename == "":
            error = "Silakan pilih gambar terlebih dahulu."
        else:
            try:
                filename = secure_filename(file.filename)
                image = Image.open(file.stream).convert("RGB")
                image = image.resize((128, 128))

                image_file = filename
                image.save(os.path.join(UPLOAD_FOLDER, filename))

                array = np.array(image, dtype=np.float32) / 255.0
                array = np.expand_dims(array, axis=0)

                result = float(model.predict(array, verbose=0)[0][0])

                if result >= 0.5:
                    prediction = "Defective"
                    confidence = result * 100
                else:
                    prediction = "Non-Defective"
                    confidence = (1 - result) * 100

            except Exception:
                error = "Gambar tidak dapat diproses. Silakan coba gambar lain."

    return render_template("index.html", prediction=prediction, confidence=confidence, image_file=image_file, error=error)

if __name__ == "__main__":
    app.run(debug=True)
