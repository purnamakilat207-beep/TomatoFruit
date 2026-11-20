
package com.purnama.tomatofruit

import android.content.Context
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.net.Uri
import org.tensorflow.lite.Interpreter
import java.nio.ByteBuffer
import java.nio.ByteOrder

data class ClassificationResult(
    val label: String,
    val confidence: Float
)

class TomatoClassifier(context: Context) {

    private val interpreter: Interpreter

    init {
        val modelBytes = context.assets.open("tomatofruit.tflite").use {
            it.readBytes()
        }

        val modelBuffer = ByteBuffer.allocateDirect(modelBytes.size)
            .order(ByteOrder.nativeOrder())

        modelBuffer.put(modelBytes)
        modelBuffer.rewind()

        interpreter = Interpreter(modelBuffer)
    }

    fun classify(context: Context, uri: Uri): ClassificationResult {
        val bitmap = context.contentResolver.openInputStream(uri).use {
            requireNotNull(it) { "Gambar tidak dapat dibuka." }
            BitmapFactory.decodeStream(it)
        } ?: throw IllegalArgumentException("Format gambar tidak valid.")

        val resized = Bitmap.createScaledBitmap(bitmap, 128, 128, true)

        val input = ByteBuffer.allocateDirect(128 * 128 * 3 * 4)
            .order(ByteOrder.nativeOrder())

        for (y in 0 until 128) {
            for (x in 0 until 128) {
                val pixel = resized.getPixel(x, y)

                input.putFloat(((pixel shr 16) and 0xFF) / 255f)
                input.putFloat(((pixel shr 8) and 0xFF) / 255f)
                input.putFloat((pixel and 0xFF) / 255f)
            }
        }

        input.rewind()

        val output = Array(1) { FloatArray(1) }
        interpreter.run(input, output)

        val probability = output[0][0].coerceIn(0f, 1f)

        return if (probability >= 0.5f) {
            ClassificationResult(
                label = "DEFECTED",
                confidence = probability * 100f
            )
        } else {
            ClassificationResult(
                label = "CLEAR",
                confidence = (1f - probability) * 100f
            )
        }
    }

    fun close() {
        interpreter.close()
    }
}
