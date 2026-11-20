
package com.purnama.tomatofruit

import android.net.Uri
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.draw.shadow
import androidx.compose.foundation.BorderStroke
import androidx.compose.ui.graphics.RectangleShape
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.lazy.*
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.runtime.saveable.rememberSaveable
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import coil.compose.AsyncImage

import com.purnama.tomatofruit.ui.theme.TomatoFruitTheme

private val Green = Color(0xFF16834A)
private val DarkGreen = Color(0xFF105F36)
private val LightGreen = Color(0xFFEAF6ED)
private val Background = Color(0xFFF7FAF7)
private val DarkText = Color(0xFF183126)
private val Muted = Color(0xFF718078)
private val Border = Color(0xFFE5EEE7)

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        setContent {
            TomatoFruitTheme {
                TomatoFruitApp()
            }
        }
    }
}

@Composable
fun TomatoFruitApp() {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()

    var selectedImage by remember { mutableStateOf<Uri?>(null) }
    var result by remember { mutableStateOf<ClassificationResult?>(null) }
    var isLoading by remember { mutableStateOf(false) }
    var errorMessage by remember { mutableStateOf<String?>(null) }

    val galleryLauncher = rememberLauncherForActivityResult(
        ActivityResultContracts.GetContent()
    ) { uri ->
        if (uri != null) {
            selectedImage = uri
            result = null
            errorMessage = null
        }
    }

    Scaffold(
        containerColor = Background,
        modifier = Modifier.fillMaxSize()
    ) { padding ->
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(padding)
                .verticalScroll(rememberScrollState())
        ) {
            // NAVIGATION
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .background(Color.White)
                    .padding(horizontal = 22.dp, vertical = 18.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.SpaceBetween
            ) {
                Text(
                    "🍅 TomatoFruit",
                    color = Green,
                    fontSize = 21.sp,
                    fontWeight = FontWeight.ExtraBold
                )
                Surface(
                    color = LightGreen,
                    shape = RoundedCornerShape(30.dp)
                ) {
                    Text(
                        "● AI System",
                        color = Green,
                        fontSize = 11.sp,
                        fontWeight = FontWeight.Bold,
                        modifier = Modifier.padding(
                            horizontal = 13.dp,
                            vertical = 8.dp
                        )
                    )
                }
            }

            HorizontalDivider(color = Border)

            // HERO
            Column(
                modifier = Modifier.padding(
                    horizontal = 23.dp,
                    vertical = 32.dp
                )
            ) {
                Text(
                    "AI-POWERED TOMATO CLASSIFICATION",
                    color = Green,
                    fontSize = 10.sp,
                    fontWeight = FontWeight.ExtraBold,
                    letterSpacing = 1.5.sp
                )

                Spacer(Modifier.height(15.dp))

                Text(
                    "Kenali Kondisi Buah Tomat dengan ",
                    color = DarkText,
                    fontSize = 31.sp,
                    lineHeight = 39.sp,
                    fontWeight = FontWeight.ExtraBold
                )
                Text(
                    "Artificial Intelligence.",
                    color = Green,
                    fontSize = 31.sp,
                    lineHeight = 39.sp,
                    fontWeight = FontWeight.ExtraBold
                )

                Spacer(Modifier.height(15.dp))

                Text(
                    "Periksa kondisi buah tomat melalui gambar menggunakan teknologi Convolutional Neural Network.",
                    color = Muted,
                    fontSize = 14.sp,
                    lineHeight = 23.sp
                )

                Spacer(Modifier.height(22.dp))

                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(20.dp))
                        .background(LightGreen)
                        .padding(20.dp),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text("🍅", fontSize = 55.sp)
                    Spacer(Modifier.width(15.dp))
                    Column {
                        Text(
                            "Smart Tomato Analysis",
                            color = DarkGreen,
                            fontWeight = FontWeight.Bold,
                            fontSize = 15.sp
                        )
                        Text(
                            "Powered by CNN Technology",
                            color = Muted,
                            fontSize = 12.sp
                        )
                    }
                }
            }

            // CLASSIFICATION
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .background(Color.White)
                    .padding(horizontal = 20.dp, vertical = 30.dp)
            ) {
                Text(
                    "CLASSIFICATION CENTER",
                    color = Green,
                    fontSize = 10.sp,
                    fontWeight = FontWeight.ExtraBold,
                    letterSpacing = 1.5.sp
                )

                Spacer(Modifier.height(7.dp))

                Text(
                    "Mulai Pemeriksaan",
                    color = DarkText,
                    fontSize = 25.sp,
                    fontWeight = FontWeight.ExtraBold
                )

                Spacer(Modifier.height(7.dp))

                Text(
                    "Pilih foto buah tomat dari perangkat Anda.",
                    color = Muted,
                    fontSize = 13.sp
                )

                Spacer(Modifier.height(20.dp))

                Card(
                    colors = CardDefaults.cardColors(
                        containerColor = Color(0xFFFBFDFB)
                    ),
                    border = BorderStroke(1.dp, Border),
                    shape = RoundedCornerShape(18.dp),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Column(Modifier.padding(20.dp)) {
                        Text("📁", fontSize = 30.sp)
                        Spacer(Modifier.height(9.dp))
                        Text(
                            "Upload Gambar",
                            color = DarkText,
                            fontSize = 18.sp,
                            fontWeight = FontWeight.Bold
                        )
                        Spacer(Modifier.height(5.dp))
                        Text(
                            "Pilih foto buah tomat dari galeri HP Anda.",
                            color = Muted,
                            fontSize = 13.sp
                        )
                        Spacer(Modifier.height(16.dp))

                        Button(
                            onClick = {
                                galleryLauncher.launch("image/*")
                            },
                            enabled = !isLoading,
                            colors = ButtonDefaults.buttonColors(
                                containerColor = Green
                            ),
                            shape = RoundedCornerShape(10.dp),
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Text(
                                "🖼  Pilih Gambar",
                                fontWeight = FontWeight.Bold,
                                modifier = Modifier.padding(5.dp)
                            )
                        }
                    }
                }

                Spacer(Modifier.height(22.dp))

                Text(
                    "Pratinjau Gambar",
                    color = DarkText,
                    fontSize = 17.sp,
                    fontWeight = FontWeight.Bold
                )

                Spacer(Modifier.height(12.dp))

                Box(
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(240.dp)
                        .clip(RoundedCornerShape(16.dp))
                        .background(LightGreen),
                    contentAlignment = Alignment.Center
                ) {
                    if (selectedImage != null) {
                        AsyncImage(
                            model = selectedImage,
                            contentDescription = "Foto tomat",
                            modifier = Modifier.fillMaxSize(),
                            contentScale = ContentScale.Fit
                        )
                    } else {
                        Column(
                            horizontalAlignment = Alignment.CenterHorizontally
                        ) {
                            Text("🍅", fontSize = 48.sp)
                            Spacer(Modifier.height(8.dp))
                            Text(
                                "Belum ada gambar dipilih",
                                color = DarkGreen,
                                fontSize = 14.sp,
                                fontWeight = FontWeight.Medium
                            )
                            Text(
                                "Foto tomat akan tampil di sini",
                                color = Muted,
                                fontSize = 12.sp
                            )
                        }
                    }
                }

                if (selectedImage != null) {
                    Spacer(Modifier.height(10.dp))
                    Text(
                        "✓ Gambar berhasil dipilih",
                        color = Green,
                        fontSize = 13.sp,
                        fontWeight = FontWeight.Bold
                    )
                }

                Spacer(Modifier.height(22.dp))

                Button(
                    onClick = {
                        val imageUri = selectedImage ?: return@Button
                        isLoading = true
                        errorMessage = null
                        result = null

                        scope.launch {
                            try {
                                val prediction = withContext(Dispatchers.Default) {
                                    val classifier = TomatoClassifier(context)
                                    try {
                                        classifier.classify(context, imageUri)
                                    } finally {
                                        classifier.close()
                                    }
                                }
                                result = prediction
                            } catch (e: Exception) {
                                errorMessage = e.localizedMessage
                                    ?: "Terjadi kesalahan saat klasifikasi."
                            } finally {
                                isLoading = false
                            }
                        }
                    },
                    enabled = selectedImage != null && !isLoading,
                    colors = ButtonDefaults.buttonColors(
                        containerColor = Green,
                        disabledContainerColor = Green.copy(alpha = 0.4f)
                    ),
                    shape = RoundedCornerShape(11.dp),
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(54.dp)
                ) {
                    if (isLoading) {
                        CircularProgressIndicator(
                            modifier = Modifier.size(20.dp),
                            color = Color.White,
                            strokeWidth = 2.dp
                        )
                        Spacer(Modifier.width(10.dp))
                        Text("Sedang menganalisis...")
                    } else {
                        Text(
                            "Mulai Klasifikasi →",
                            fontSize = 15.sp,
                            fontWeight = FontWeight.Bold
                        )
                    }
                }

                Spacer(Modifier.height(8.dp))

                Text(
                    "Gambar diproses langsung di perangkat menggunakan model CNN.",
                    color = Muted,
                    fontSize = 11.sp,
                    textAlign = TextAlign.Center,
                    modifier = Modifier.fillMaxWidth()
                )

                Spacer(Modifier.height(28.dp))

                Card(
                    colors = CardDefaults.cardColors(
                        containerColor = Color(0xFFF2FAF4)
                    ),
                    border = BorderStroke(1.dp, Color(0xFFDDEEE2)),
                    shape = RoundedCornerShape(18.dp),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Column(
                        modifier = Modifier.padding(20.dp)
                    ) {
                        Text(
                            "ANALYSIS RESULT",
                            color = Green,
                            fontSize = 10.sp,
                            fontWeight = FontWeight.ExtraBold,
                            letterSpacing = 1.3.sp
                        )
                        Spacer(Modifier.height(8.dp))
                        Text(
                            "Hasil Klasifikasi",
                            color = DarkText,
                            fontSize = 21.sp,
                            fontWeight = FontWeight.Bold
                        )
                        Spacer(Modifier.height(14.dp))

                        when {
                            isLoading -> {
                                Text(
                                    "Model CNN sedang memeriksa gambar...",
                                    color = Muted,
                                    fontSize = 13.sp
                                )
                            }

                            errorMessage != null -> {
                                Text(
                                    "⚠ ${errorMessage}",
                                    color = Color(0xFFB3261E),
                                    fontSize = 13.sp
                                )
                            }

                            result != null -> {
                                val isClear = result!!.label == "CLEAR"
                                Text(
                                    if (isClear) "✓ CLEAR" else "⚠ DEFECTED",
                                    color = if (isClear) Green else Color(0xFFB3261E),
                                    fontSize = 25.sp,
                                    fontWeight = FontWeight.ExtraBold
                                )
                                Spacer(Modifier.height(8.dp))
                                Text(
                                    "Confidence: ${"%.2f".format(java.util.Locale.US, result!!.confidence)}%",
                                    color = DarkText,
                                    fontSize = 16.sp,
                                    fontWeight = FontWeight.Bold
                                )
                                Spacer(Modifier.height(10.dp))
                                LinearProgressIndicator(
                                    progress = { result!!.confidence / 100f },
                                    modifier = Modifier.fillMaxWidth(),
                                    color = if (isClear) Green else Color(0xFFB3261E),
                                    trackColor = Border
                                )
                                Spacer(Modifier.height(12.dp))
                                Text(
                                    "Hasil merupakan prediksi model CNN berdasarkan gambar yang diberikan.",
                                    color = Muted,
                                    fontSize = 12.sp,
                                    lineHeight = 19.sp
                                )
                            }

                            else -> {
                                Text(
                                    "Hasil prediksi dan tingkat keyakinan model akan ditampilkan di sini setelah gambar dianalisis.",
                                    color = Muted,
                                    fontSize = 13.sp,
                                    lineHeight = 21.sp
                                )
                            }
                        }
                    }
                }
            }

            // ABOUT
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 23.dp, vertical = 35.dp),
                horizontalAlignment = Alignment.CenterHorizontally
            ) {
                Text(
                    "ABOUT TOMATOFRUIT",
                    color = Green,
                    fontSize = 10.sp,
                    fontWeight = FontWeight.ExtraBold,
                    letterSpacing = 1.5.sp
                )
                Spacer(Modifier.height(10.dp))
                Text(
                    "Teknologi di Balik Pemeriksaan",
                    color = DarkText,
                    fontSize = 22.sp,
                    fontWeight = FontWeight.ExtraBold,
                    textAlign = TextAlign.Center
                )
                Spacer(Modifier.height(12.dp))
                Text(
                    "TomatoFruit menggunakan Convolutional Neural Network (CNN) untuk mengidentifikasi kondisi buah tomat berdasarkan karakteristik visual gambar.",
                    color = Muted,
                    fontSize = 13.sp,
                    lineHeight = 22.sp,
                    textAlign = TextAlign.Center
                )
                Spacer(Modifier.height(17.dp))
                Text(
                    "Python   •   TensorFlow   •   CNN   •   Android",
                    color = Green,
                    fontSize = 11.sp,
                    fontWeight = FontWeight.Bold,
                    textAlign = TextAlign.Center
                )
            }

            // FOOTER
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .background(Color(0xFFEDF5EF))
                    .padding(24.dp),
                horizontalAlignment = Alignment.CenterHorizontally
            ) {
                Text(
                    "🍅 TomatoFruit",
                    color = Green,
                    fontSize = 19.sp,
                    fontWeight = FontWeight.ExtraBold
                )
                Text(
                    "AI-Based Tomato Condition Classification",
                    color = Muted,
                    fontSize = 12.sp
                )
                Spacer(Modifier.height(5.dp))
                Text(
                    "© 2026 TomatoFruit",
                    color = Muted,
                    fontSize = 10.sp
                )
            }
        }
    }
}
