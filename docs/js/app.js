(() => {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const MAX_MB = Number(document.body.dataset.maxMb || 8);
  const THRESHOLD = 0.35;
  const SIZE = 224;
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

  let currentFile = null;   // File/Blob yang akan dianalisis
  let previewURL = null;
  let stream = null;
  let shotBlob = null;
  let busy = false;

  /* ---------- Toast ---------- */
  function toast(msg, type = "info") {
    const t = document.createElement("div");
    t.className = "toast " + (type === "error" ? "error" : "");
    t.textContent = msg;
    $("toasts").appendChild(t);
    setTimeout(() => { t.style.opacity = "0"; t.style.transition = "opacity .3s"; setTimeout(() => t.remove(), 300); }, 3800);
  }

  /* ---------- Reveal & navbar active ---------- */
  const io = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && e.target.classList.add("in")), { threshold: 0.12 });
  document.querySelectorAll(".reveal").forEach((el) => io.observe(el));
  const links = [...document.querySelectorAll(".nav nav a")];
  const spy = new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting) links.forEach((a) => a.classList.toggle("active", a.getAttribute("href") === "#" + e.target.id));
  }), { rootMargin: "-45% 0px -50% 0px" });
  document.querySelectorAll("main section[id]").forEach((s) => spy.observe(s));

  /* ---------- Tab ---------- */
  document.querySelectorAll(".tab").forEach((b) => b.addEventListener("click", () => switchTab(b.dataset.tab)));
  function switchTab(name) {
    document.querySelectorAll(".tab").forEach((b) => b.classList.toggle("active", b.dataset.tab === name));
    $("paneUpload").hidden = name !== "upload" || !!currentFile;
    $("paneCamera").hidden = name !== "camera";
    if (name !== "camera") stopCamera();
    if (name === "camera") $("previewBox").hidden = true; else if (currentFile) $("previewBox").hidden = false;
  }

  /* ---------- Upload ---------- */
  const dz = $("dropzone"), fi = $("fileInput");
  dz.addEventListener("click", () => fi.click());
  dz.addEventListener("keydown", (e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), fi.click()));
  fi.addEventListener("change", () => fi.files[0] && setFile(fi.files[0]));
  ["dragenter", "dragover"].forEach((ev) => dz.addEventListener(ev, (e) => { e.preventDefault(); dz.classList.add("drag"); }));
  ["dragleave", "drop"].forEach((ev) => dz.addEventListener(ev, (e) => { e.preventDefault(); dz.classList.remove("drag"); }));
  dz.addEventListener("drop", (e) => e.dataTransfer.files[0] && setFile(e.dataTransfer.files[0]));

  function setFile(file) {
    if (!file.type.startsWith("image/")) return toast("File harus berupa gambar (JPG, PNG, WEBP).", "error");
    if (file.size > MAX_MB * 1024 * 1024) return toast(`Ukuran file melebihi ${MAX_MB} MB.`, "error");
    currentFile = file;
    if (previewURL) URL.revokeObjectURL(previewURL);
    previewURL = URL.createObjectURL(file);
    const img = $("previewImg");
    img.onload = () => { $("metaInfo").textContent = `${img.naturalWidth} × ${img.naturalHeight} px · ${(file.size / 1024).toFixed(0)} KB`; };
    img.src = previewURL;
    $("metaName").textContent = file.name.startsWith("kamera-") ? "Foto dari kamera" : "Foto yang diunggah";
    $("paneUpload").hidden = true;
    $("paneCamera").hidden = true;
    $("previewBox").hidden = false;
    $("btnAnalyze").disabled = !modelReady;
    toast("Gambar siap dianalisis.");
  }
  function clearFile() {
    currentFile = null; fi.value = "";
    if (previewURL) URL.revokeObjectURL(previewURL);
    previewURL = null;
    $("previewBox").hidden = true;
    $("btnAnalyze").disabled = true;
    const tab = document.querySelector(".tab.active").dataset.tab;
    $("paneUpload").hidden = tab !== "upload";
    $("paneCamera").hidden = tab !== "camera";
  }
  $("btnRemove").addEventListener("click", clearFile);
  $("btnChange").addEventListener("click", () => { clearFile(); if (!$("paneUpload").hidden) fi.click(); });

  /* ---------- Kamera ---------- */
  const video = $("video"), snap = $("snapshot");
  const camBtns = { start: $("camStart"), shot: $("camShot"), retake: $("camRetake"), use: $("camUse"), stop: $("camStop") };
  function camUI(state) { // off | live | shot
    camBtns.start.hidden = state !== "off";
    camBtns.shot.hidden = state !== "live";
    camBtns.retake.hidden = camBtns.use.hidden = state !== "shot";
    camBtns.stop.hidden = state === "off";
    video.hidden = state !== "live";
    snap.hidden = state !== "shot";
    $("camPlaceholder").hidden = state !== "off";
  }
  async function startCamera() {
    if (!navigator.mediaDevices?.getUserMedia || !window.isSecureContext) {
      $("camHint").textContent = "Kamera hanya bisa dipakai lewat HTTPS atau localhost. Gunakan Upload Gambar.";
      return toast("Kamera tidak tersedia di koneksi ini.", "error");
    }
    try {
      stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 }, height: { ideal: 960 } }, audio: false });
      video.srcObject = stream;
      camUI("live");
    } catch (err) {
      const msg = err.name === "NotAllowedError" ? "Izin kamera ditolak. Aktifkan izin kamera di browser."
        : err.name === "NotFoundError" ? "Kamera tidak ditemukan di perangkat ini." : "Kamera tidak dapat dibuka.";
      toast(msg + " Kamu masih bisa memakai Upload Gambar.", "error");
    }
  }
  function stopCamera() {
    if (stream) stream.getTracks().forEach((t) => t.stop());
    stream = null; video.srcObject = null; shotBlob = null;
    camUI("off");
  }
  camBtns.start.addEventListener("click", startCamera);
  camBtns.stop.addEventListener("click", stopCamera);
  camBtns.shot.addEventListener("click", () => {
    const c = document.createElement("canvas");
    c.width = video.videoWidth; c.height = video.videoHeight;
    c.getContext("2d").drawImage(video, 0, 0);
    c.toBlob((b) => { shotBlob = b; snap.src = URL.createObjectURL(b); camUI("shot"); }, "image/jpeg", 0.92);
  });
  camBtns.retake.addEventListener("click", () => { shotBlob = null; camUI("live"); });
  camBtns.use.addEventListener("click", () => {
    if (!shotBlob) return;
    const f = new File([shotBlob], `kamera-${Date.now()}.jpg`, { type: "image/jpeg" });
    stopCamera();
    setFile(f);
  });
  window.addEventListener("pagehide", stopCamera);
  document.addEventListener("visibilitychange", () => document.hidden && stream && stopCamera());

  /* ---------- Model TFJS ---------- */
  let model = null, inputName = "image", camGrad = null, modelReady = false;

  function setStatus(text, isError) {
    const el = $("modelStatus");
    el.textContent = text;
    el.style.color = isError ? "var(--red, #c0392b)" : "";
  }

  async function loadHead() {
    const meta = await (await fetch("model/head.json")).json();
    const buf = await (await fetch("model/head.bin")).arrayBuffer();
    let off = 0;
    const take = (shape) => {
      const n = shape.reduce((a, b) => a * b, 1);
      const t = tf.tensor(new Float32Array(buf, off, n), shape);
      off += n * 4;
      return t;
    };
    const [d1, d2, d3] = meta.map((m) => ({ k: take(m.kernel), b: take(m.bias) }));
    camGrad = tf.grads((a) => {
      let v = a.mean([1, 2]);
      v = v.matMul(d1.k).add(d1.b).relu();
      v = v.matMul(d2.k).add(d2.b).relu();
      v = v.matMul(d3.k).add(d3.b).sigmoid();
      return v.sum();
    });
  }

  async function loadModel() {
    try {
      if (!window.tf) throw new Error("TensorFlow.js tidak termuat.");
      model = await tf.loadGraphModel("model/model.json");
      inputName = model.inputs[0].name;
      const warm = tf.zeros([1, SIZE, SIZE, 3]);
      const outs = model.execute({ [inputName]: warm });
      const list = Array.isArray(outs) ? outs : Object.values(outs);
      const ok = list.some((t) => t.rank === 4) && list.some((t) => t.rank === 2);
      tf.dispose(list); warm.dispose();
      if (!ok) throw new Error("Bentuk output model tidak dikenali.");
      await loadHead();
      modelReady = true;
      $("btnAnalyze").disabled = !currentFile;
      setStatus("Model siap (TensorFlow.js). Prediksi dihitung di perangkatmu, gambar tidak dikirim ke server.");
    } catch (e) {
      console.error(e);
      setStatus("Model gagal dimuat. Periksa koneksi internet lalu muat ulang halaman.", true);
      toast("Model gagal dimuat. Coba muat ulang halaman.", "error");
    }
  }

  /* ---------- Gambar -> 224x224 (bilinear, sama seperti tf.image.resize) ---------- */
  async function fileToInput(file) {
    const url = URL.createObjectURL(file);
    try {
      const img = new Image();
      img.src = url;
      await img.decode();
      const w = img.naturalWidth, h = img.naturalHeight;
      if (!w || !h) throw new Error("Gambar tidak dapat dibaca.");

      const src = document.createElement("canvas");
      src.width = w; src.height = h;
      const sctx = src.getContext("2d", { willReadFrequently: true });
      sctx.drawImage(img, 0, 0);
      const sd = sctx.getImageData(0, 0, w, h).data;

      // Rumus bilinear half-pixel-center, sama dengan tf.image.resize di app.py.
      const axis = (size, out) => {
        const scale = size / out;
        const i0 = new Int32Array(out), i1 = new Int32Array(out), f = new Float32Array(out);
        for (let i = 0; i < out; i++) {
          const p = (i + 0.5) * scale - 0.5;
          const lo = Math.floor(p);
          i0[i] = Math.max(0, lo);
          i1[i] = Math.min(size - 1, Math.ceil(p));
          f[i] = p - lo;
        }
        return { i0, i1, f };
      };
      const ax = axis(w, SIZE), ay = axis(h, SIZE);
      const out = new Float32Array(SIZE * SIZE * 3);
      for (let y = 0; y < SIZE; y++) {
        const r0 = ay.i0[y] * w, r1 = ay.i1[y] * w, fy = ay.f[y];
        for (let x = 0; x < SIZE; x++) {
          const c0 = ax.i0[x], c1 = ax.i1[x], fx = ax.f[x];
          const o = (y * SIZE + x) * 3;
          for (let ch = 0; ch < 3; ch++) {
            const a = sd[(r0 + c0) * 4 + ch], b = sd[(r0 + c1) * 4 + ch];
            const c = sd[(r1 + c0) * 4 + ch], d = sd[(r1 + c1) * 4 + ch];
            out[o + ch] = (a * (1 - fx) + b * fx) * (1 - fy) + (c * (1 - fx) + d * fx) * fy;
          }
        }
      }

      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = SIZE;
      const ctx = canvas.getContext("2d");
      const im = ctx.createImageData(SIZE, SIZE);
      for (let i = 0, j = 0; i < SIZE * SIZE; i++, j += 3) {
        im.data[i * 4] = out[j]; im.data[i * 4 + 1] = out[j + 1]; im.data[i * 4 + 2] = out[j + 2]; im.data[i * 4 + 3] = 255;
      }
      ctx.putImageData(im, 0, 0);
      return { canvas, data: out, width: w, height: h };
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  /* ---------- Grad-CAM ---------- */
  const clamp01 = (v) => Math.max(0, Math.min(1, v));
  function jet(v) {
    return [
      clamp01(1.5 - Math.abs(4 * v - 3)),
      clamp01(1.5 - Math.abs(4 * v - 2)),
      clamp01(1.5 - Math.abs(4 * v - 1)),
    ];
  }

  function overlayCam(cam, baseCanvas) {
    const small = document.createElement("canvas");
    small.width = small.height = 7;
    const sctx = small.getContext("2d");
    const img = sctx.createImageData(7, 7);
    for (let i = 0; i < 49; i++) {
      const [r, g, b] = jet(cam[i] || 0);
      img.data[i * 4] = r * 255; img.data[i * 4 + 1] = g * 255; img.data[i * 4 + 2] = b * 255; img.data[i * 4 + 3] = 255;
    }
    sctx.putImageData(img, 0, 0);

    const heat = document.createElement("canvas");
    heat.width = heat.height = SIZE;
    const hctx = heat.getContext("2d");
    hctx.imageSmoothingEnabled = true;
    hctx.imageSmoothingQuality = "high";
    hctx.drawImage(small, 0, 0, SIZE, SIZE);

    const out = document.createElement("canvas");
    out.width = out.height = SIZE;
    const octx = out.getContext("2d");
    octx.drawImage(baseCanvas, 0, 0);
    octx.globalAlpha = 0.45;
    octx.drawImage(heat, 0, 0);
    return out.toDataURL("image/jpeg", 0.88);
  }

  /* ---------- Inferensi ---------- */
  function infer(input) {
    const t0 = performance.now();
    const outs = model.execute({ [inputName]: input });
    const list = Array.isArray(outs) ? outs : Object.values(outs);
    const feat = list.find((t) => t.rank === 4);
    const prob = list.find((t) => t.rank === 2);
    const p = prob.dataSync()[0];
    const ms = performance.now() - t0;
    let cam = null;
    try {
      cam = tf.tidy(() => {
        const [dA] = camGrad([feat]);
        const alpha = dA.mean([1, 2]);
        const c = tf.sum(tf.relu(alpha.expandDims(1).expandDims(1).mul(feat)), -1).squeeze();
        return Array.from(c.div(c.max().add(1e-8)).dataSync());
      });
    } catch (e) {
      console.error("Grad-CAM gagal", e);
    }
    tf.dispose(list);
    return { p, ms, cam };
  }

  /* ---------- Analisis ---------- */
  const btn = $("btnAnalyze");
  btn.addEventListener("click", analyze);
  let progTimer = null;
  function progress(on, text) {
    $("progress").hidden = $("progressText").hidden = !on;
    clearInterval(progTimer);
    if (!on) return;
    const bar = $("progressBar"); let v = 8; bar.style.width = v + "%"; $("progressText").textContent = text;
    progTimer = setInterval(() => {
      v = Math.min(v + (92 - v) * 0.12, 92); bar.style.width = v + "%";
      $("progressText").textContent = v < 30 ? "Menyiapkan gambar..." : v < 55 ? "Preprocessing (RGB, 224×224)..." : v < 80 ? "Menjalankan model..." : "Menghitung Grad-CAM...";
    }, 250);
  }
  function show(which) {
    $("resEmpty").hidden = which !== "empty";
    $("resSkeleton").hidden = which !== "skeleton";
    $("resResult").hidden = which !== "result";
  }

  async function analyze() {
    if (!currentFile || busy) return;
    if (!modelReady) return toast("Model masih dimuat. Tunggu sebentar.", "error");
    busy = true; btn.disabled = true;
    btn.querySelector(".spinner").hidden = false; btn.querySelector(".lbl").textContent = "Menganalisis...";
    show("skeleton"); progress(true, "Menyiapkan gambar...");
    if (window.innerWidth < 820) $("resultCard").scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "center" });
    try {
      await tf.nextFrame();
      const { canvas, data, width, height } = await fileToInput(currentFile);
      $("progressText").textContent = "Menjalankan model...";
      await tf.nextFrame();
      const input = tf.tensor4d(data, [1, SIZE, SIZE, 3]).div(127.5).sub(1);
      const { p, ms, cam } = infer(input);
      input.dispose();
      const label = p >= THRESHOLD ? "DEFECTED" : "CLEAR";
      const probs = { CLEAR: 1 - p, DEFECTED: p };
      $("progressBar").style.width = "100%";
      render({
        label, probabilities: probs, confidence: probs[label],
        raw_sigmoid: p, threshold: THRESHOLD, inference_ms: Math.round(ms * 10) / 10,
        filename: currentFile.name, original_size: [width, height],
        model_input: canvas.toDataURL("image/jpeg", 0.88),
        gradcam: cam ? overlayCam(cam, canvas) : null,
      });
      toast("Analisis selesai.");
    } catch (e) {
      console.error(e);
      show("empty");
      toast("Gambar tidak dapat diproses. Coba gambar lain (JPG/PNG).", "error");
    } finally {
      setTimeout(() => progress(false), 400);
      busy = false; btn.disabled = !currentFile;
      btn.querySelector(".spinner").hidden = true; btn.querySelector(".lbl").textContent = "Analisis Kualitas Tomat";
    }
  }

  function render(d) {
    const defected = d.label === "DEFECTED";
    const cls = defected ? "defected" : "clear";
    $("resImg").src = previewURL;
    const badge = $("badge"); badge.textContent = d.label; badge.className = "badge " + cls;
    $("resDesc").textContent = defected
      ? "Waduh, model menilai tomat ini DEFECTED — ada cacat seperti busuk, retak, atau bercak."
      : "Tomat ini dinilai CLEAR — tidak ada cacat yang terdeteksi.";
    const pc = (d.probabilities.CLEAR * 100).toFixed(1) + "%", pd = (d.probabilities.DEFECTED * 100).toFixed(1) + "%";
    $("pClear").textContent = pc; $("pDef").textContent = pd;
    $("tInf").textContent = d.inference_ms + " ms";
    show("result");
    const fill = $("confBar"); fill.className = "conf-fill " + cls; fill.style.width = "0";
    $("confText").textContent = "0%";
    const target = d.confidence * 100;
    requestAnimationFrame(() => requestAnimationFrame(() => { fill.style.width = target + "%"; }));
    countUp($("confText"), target);

    // Black box
    $("bbInput").textContent = `${d.filename || "foto"} · ${d.original_size.join("×")} px`;
    const bi = $("bbImg"); bi.src = previewURL; bi.hidden = false;
    $("bbLabel").textContent = d.label; $("bbConf").textContent = `${target.toFixed(1)}% yakin`;
    $("bbV1").textContent = d.label;
    $("bbV2").textContent = d.raw_sigmoid.toFixed(4) + " (P-DEFECTED)";
    $("bbV3").textContent = target.toFixed(1) + "%";
    $("bbV4").textContent = d.inference_ms + " ms";
    $("stepDecision").textContent = `Sigmoid ${d.raw_sigmoid.toFixed(3)} ${d.raw_sigmoid >= d.threshold ? "≥" : "<"} threshold ${d.threshold} → ${d.label}.`;

    // White box
    $("gcOrig").src = d.model_input;
    if (d.gradcam) {
      $("gcHeat").src = d.gradcam;
      $("gcEmpty").hidden = true; $("gcBox").hidden = false;
    } else {
      $("gcEmpty").hidden = false; $("gcBox").hidden = true;
      $("gcEmpty").firstElementChild.textContent = "Grad-CAM tidak dapat dihitung untuk gambar ini.";
    }
    playSteps();
  }
  function countUp(el, to) {
    if (reduceMotion) { el.textContent = to.toFixed(1) + "%"; return; }
    const t0 = performance.now();
    (function f(now) {
      const k = Math.min((now - t0) / 1000, 1);
      el.textContent = (to * (1 - Math.pow(1 - k, 3))).toFixed(1) + "%";
      if (k < 1) requestAnimationFrame(f);
    })(t0);
  }

  /* ---------- White box: langkah interaktif ---------- */
  const steps = [...document.querySelectorAll("#steps li")];
  steps.forEach((li) => li.addEventListener("click", () => li.classList.toggle("on")));
  function playSteps() {
    steps.forEach((s) => s.classList.remove("on"));
    steps.forEach((s, i) => setTimeout(() => s.classList.add("on"), reduceMotion ? 0 : i * 260));
  }

  /* ---------- Info model (statis, dari file .keras) ---------- */
  const LAYERS = [
    ["InputLayer", "input_layer", "(None, 224, 224, 3)"],
    ["Sequential", "sequential", "(None, 224, 224, 3)"],
    ["Rescaling", "rescale", "(None, 224, 224, 3)"],
    ["Functional", "mobilenetv2_1.00_224", "(None, 7, 7, 1280)"],
    ["GlobalAveragePooling2D", "gap", "(None, 1280)"],
    ["Dense", "hidden_layer_1", "(None, 128)"],
    ["Dropout", "drop1", "(None, 128)"],
    ["Dense", "hidden_layer_2", "(None, 64)"],
    ["Dropout", "drop2", "(None, 64)"],
    ["Dense", "output_layer", "(None, 1)"],
  ];
  (function renderInfo() {
    const short = { InputLayer: "Input Layer", Sequential: "Augmentasi (aktif saat training)", Rescaling: "Rescaling [-1, 1]", Functional: "Feature extractor", GlobalAveragePooling2D: "Global Avg Pooling", Dense: "Dense", Dropout: "Dropout" };
    const a = $("arch"); a.innerHTML = "";
    LAYERS.forEach(([type, name, out], i) => {
      const n = document.createElement("div");
      n.className = "node" + (i === LAYERS.length - 1 ? " out" : "");
      const role = i === 0 ? "INPUT" : i === LAYERS.length - 1 ? "OUTPUT" : type === "Dense" || type === "Functional" || type === "GlobalAveragePooling2D" ? "HIDDEN" : "PROSES";
      n.innerHTML = `<small>${role}</small><b>${short[type] || type}</b><small>${name} → ${out.replace("None, ", "")}</small>`;
      a.appendChild(n);
      if (i < LAYERS.length - 1) { const ar = document.createElement("span"); ar.textContent = "→"; ar.style.color = "var(--green)"; a.appendChild(ar); }
    });
    const rows = [
      ["Arsitektur", "MobileNetV2 (transfer learning)"], ["Input", "224 × 224 × 3 (RGB)"], ["Output", "1 neuron · sigmoid"],
      ["Total parameter", (2430273).toLocaleString("id-ID")], ["Sigmoid mewakili", "DEFECTED"], ["Threshold", "0,35"],
      ["Mapping kelas", "Dikonfirmasi dari anotasi dataset"], ["Maks. upload", "8 MB"],
    ];
    $("modelInfo").innerHTML = rows.map(([k, v]) => `<div><small>${k}</small><strong>${v}</strong></div>`).join("");
  })();

  camUI("off");
  loadModel();
})();
