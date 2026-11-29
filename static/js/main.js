(() => {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const MAX_MB = Number(document.body.dataset.maxMb || 8);
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

  let currentFile = null;   // File/Blob yang akan dianalisis
  let previewURL = null;
  let stream = null;
  let shotBlob = null;
  let busy = false;
  let threshold = 0.5;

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
    $("btnAnalyze").disabled = false;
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
      $("camHint").textContent = "Kamera hanya bisa dipakai lewat HTTPS atau localhost. Gunakan Upload Gambar, atau jalankan server dengan TOMATO_HTTPS=1.";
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
      $("progressText").textContent = v < 30 ? "Mengunggah gambar..." : v < 60 ? "Preprocessing (RGB, 224×224)..." : "Menjalankan model & Grad-CAM...";
    }, 250);
  }
  function show(which) {
    $("resEmpty").hidden = which !== "empty";
    $("resSkeleton").hidden = which !== "skeleton";
    $("resResult").hidden = which !== "result";
  }
  async function analyze() {
    if (!currentFile || busy) return;
    busy = true; btn.disabled = true;
    btn.querySelector(".spinner").hidden = false; btn.querySelector(".lbl").textContent = "Menganalisis...";
    show("skeleton"); progress(true, "Mengunggah gambar...");
    if (window.innerWidth < 820) $("resultCard").scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "center" });
    try {
      const fd = new FormData();
      fd.append("image", currentFile, currentFile.name || "foto.jpg");
      const res = await fetch("/api/predict", { method: "POST", body: fd });
      const data = await res.json().catch(() => ({ error: "Respons server tidak valid." }));
      if (!res.ok) throw new Error(data.error || "Analisis gagal.");
      $("progressBar").style.width = "100%";
      render(data);
      toast("Analisis selesai.");
    } catch (e) {
      show("empty");
      toast(e.message || "Tidak dapat terhubung ke server.", "error");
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
    $("warnMap").hidden = d.mapping_confirmed;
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
    $("gcOrig").src = "data:image/jpeg;base64," + d.model_input;
    if (d.gradcam) {
      $("gcHeat").src = "data:image/jpeg;base64," + d.gradcam;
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

  /* ---------- Info model ---------- */
  fetch("/api/info").then((r) => r.json()).then((m) => {
    threshold = m.threshold;
    const a = $("arch"); a.innerHTML = "";
    const short = { InputLayer: "Input Layer", Sequential: "Augmentasi (aktif saat training)", Rescaling: "Rescaling [-1, 1]", Functional: "Feature extractor", GlobalAveragePooling2D: "Global Avg Pooling", Dense: "Dense", Dropout: "Dropout" };
    m.layers.forEach((l, i) => {
      const n = document.createElement("div");
      n.className = "node" + (i === m.layers.length - 1 ? " out" : "");
      const role = i === 0 ? "INPUT" : i === m.layers.length - 1 ? "OUTPUT" : l.type === "Dense" || l.type === "Functional" || l.type === "GlobalAveragePooling2D" ? "HIDDEN" : "PROSES";
      n.innerHTML = `<small>${role}</small><b>${short[l.type] || l.type}</b><small>${l.name} → ${l.output.replace(/None, /, "")}</small>`;
      a.appendChild(n);
      if (i < m.layers.length - 1) { const ar = document.createElement("span"); ar.textContent = "→"; ar.style.color = "var(--green)"; a.appendChild(ar); }
    });
    const rows = [
      ["Arsitektur", m.architecture], ["Input", m.input_shape.join(" × ") + " (RGB)"], ["Output", m.output_shape.join("") + " neuron · sigmoid"],
      ["Total parameter", m.params.toLocaleString("id-ID")], ["Sigmoid mewakili", m.classes.sigmoid_is], ["Threshold", m.threshold],
      ["Mapping kelas", m.mapping_confirmed ? "Dikonfirmasi (config.py)" : "BELUM dikonfirmasi"], ["Maks. upload", m.max_mb + " MB"],
    ];
    $("modelInfo").innerHTML = rows.map(([k, v]) => `<div><small>${k}</small><strong>${v}</strong></div>`).join("");
  }).catch(() => { $("modelInfo").innerHTML = "<div><small>Info model tidak dapat dimuat.</small></div>"; });

  camUI("off");
})();
