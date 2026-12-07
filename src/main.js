import "./styles.css";
import { supabase, supabaseConfigured } from "./supabase.js";

const $ = (selector) => document.querySelector(selector);
const cover = $("#surpriseCover");
const audio = $("#backgroundMusic");
const musicToggle = $("#musicToggle");
const musicLabel = $("#musicLabel");
const toastRegion = $("#toastRegion");
const video = $("#cameraVideo");
const canvas = $("#photoCanvas");
const emptyAlbum = $("#emptyAlbum");
const photoCloudNotice = $("#photoCloudNotice");
const wishlistForm = $("#wishlistForm");
const slideTrack = $("#slideTrack");
const photoBucket = "birthday-photos";

const slides = [...document.querySelectorAll(".slide")];
const photoChallenges = [
  { id: "strip-1", title: "Senyum paling lebar", hint: "Empat jepretan landscape untuk strip ini." },
  { id: "strip-2", title: "Pose andalanmu", hint: "Empat gaya favoritmu dalam satu strip." },
  { id: "strip-3", title: "pose imutt", hint: "Empat foto paling imut sayangg." },
  { id: "strip-4", title: "foto mata kita berdua", hint: "Empat jepretan spesial kita berdua." },
];
const shotsPerStrip = 4;
const legacyPhotoSlotIds = ["solo-1", "solo-2", "solo-3", "solo-4", "couple-1", "couple-2", "couple-3", "couple-4"];
const photoSlots = photoChallenges.flatMap((strip) =>
  Array.from({ length: shotsPerStrip }, (_, shotIndex) => ({
    id: `${strip.id}-shot-${shotIndex + 1}`,
    stripId: strip.id,
    shotIndex,
  })),
);
const photoSlotsById = new Map(photoSlots.map((slot) => [slot.id, slot]));
const frameStyles = [
  { id: "berry", label: "Berry", base: "#fff0f4", paper: "#fffaf8", ink: "#925b71", accent: "#d98aa5" },
  { id: "cloud", label: "Cloud", base: "#eaf5ff", paper: "#f8fcff", ink: "#4d718d", accent: "#a9cee8" },
  { id: "teddy", label: "Teddy", base: "#fff0e5", paper: "#fffaf5", ink: "#95664a", accent: "#e0b393" },
  { id: "lemon", label: "Lemon", base: "#fff7d9", paper: "#fffdf3", ink: "#88702e", accent: "#e5ce7e" },
  { id: "frog", label: "Frog", base: "#eaf6ed", paper: "#f8fff8", ink: "#4f7962", accent: "#9bc7a5" },
  { id: "jelly", label: "Jelly", base: "#f2edff", paper: "#fcfaff", ink: "#706094", accent: "#bcb0e4" },
  { id: "cherry", label: "Cherry", base: "#fff0ee", paper: "#fffafa", ink: "#a05151", accent: "#e6aaa6" },
  { id: "ocean", label: "Ocean", base: "#e8f6f1", paper: "#f8fffc", ink: "#4d7b70", accent: "#91c7b8" },
];
const reasons = [
  "Karena kamu membuat hari biasa terasa istimewa.",
  "Karena tawamu selalu jadi suara favoritku.",
  "Karena kamu bisa jadi rumah, di mana pun kita berada.",
  "Karena hal receh bareng kamu pun jadi istimewa.",
  "Karena kamu tetap jadi orang favoritku, bahkan saat ngambek.",
  "Karena dunia terasa lebih cerah sejak ada kamu di dalamnya.",
  "karena setiap aku bertemu kamu seperti recharge energy aku lagi.",
  "Karena kamu orang satu satunya yang bisa manjain aku semenjak awal.",
];
let cameraStream;
let currentStripId = photoChallenges[0].id;
let currentShotIndex = 0;
let currentFrameStyleId = frameStyles[0].id;
let currentBookSheet = 1;
let photoboothState = { id: "main", shots: [], frameStyle: frameStyles[0].id, image: null };
let albumUrls = [];
let boothUrls = [];
let renderedPhotosBySlot = new Map();
let currentSlideIndex = 0;
let typewriterTimer;
let revealedReasonIndex = -1;

function showToast(message) {
  const toast = document.createElement("div");
  toast.className = "toast";
  toast.textContent = message;
  toastRegion.append(toast);
  window.setTimeout(() => toast.remove(), 3600);
}

function setFormMessage(element, message, isError = false) {
  element.textContent = message;
  element.classList.toggle("is-error", isError);
}

function setMusicState(isPlaying) {
  musicToggle.classList.toggle("is-playing", isPlaying);
  musicToggle.setAttribute("aria-label", isPlaying ? "Jeda musik" : "Putar musik");
  musicLabel.textContent = isPlaying ? "Jeda" : "Musik";
}

async function playMusic() {
  if (!audio.src) {
    audio.src = "/music/ulang-tahun.mp3";
    audio.load();
  }
  try {
    await audio.play();
    setMusicState(true);
  } catch {
    setMusicState(false);
    showToast("Tambahkan file public/music/ulang-tahun.mp3 untuk mengisi musik kejutan.");
  }
}

function openSurprise() {
  cover.classList.add("is-opening");
  document.body.classList.remove("cover-open");
  window.setTimeout(() => cover.setAttribute("hidden", ""), 700);
  void playMusic();
  showSlide(0, false);
}

$("#coverOpen").addEventListener("click", openSurprise);
$("#startStory").addEventListener("click", () => showSlide(1));

function showSlide(index, updateHash = true) {
  const nextIndex = Math.max(0, Math.min(slides.length - 1, index));
  currentSlideIndex = nextIndex;
  slideTrack.style.transform = `translate3d(-${(currentSlideIndex * 100) / slides.length}%, 0, 0)`;
  slides.forEach((slide, slideIndex) => {
    const isActive = slideIndex === currentSlideIndex;
    slide.inert = !isActive;
    slide.setAttribute("aria-hidden", String(!isActive));
    if (isActive) {
      slide.scrollTop = 0;
      slide.classList.remove("in");
      void slide.offsetWidth;
      slide.classList.add("in");
    } else {
      slide.classList.remove("in");
    }
  });
  if (slides[currentSlideIndex].id !== "scrapbook" && cameraStream) stopCamera();
  updateSlideControls();
  if (updateHash) history.replaceState(null, "", `#${slides[currentSlideIndex].id}`);
}

function updateSlideControls() {
  $("#previousSlide").disabled = currentSlideIndex === 0;
  $("#nextSlide").disabled = currentSlideIndex === slides.length - 1;
  $("#slideCount").textContent = `${String(currentSlideIndex + 1).padStart(2, "0")} / ${String(slides.length).padStart(2, "0")}`;
  $("#headerSlideTitle").textContent = slides[currentSlideIndex].dataset.title;
  [...$("#slideProgress").children].forEach((dot, dotIndex) => {
    dot.classList.toggle("is-current", dotIndex === currentSlideIndex);
    dot.setAttribute("aria-current", dotIndex === currentSlideIndex ? "step" : "false");
  });
}

function getCurrentSlotId() {
  return `${currentStripId}-shot-${currentShotIndex + 1}`;
}

function getFrameStyle(styleId) {
  return frameStyles.find(({ id }) => id === styleId) || frameStyles[0];
}

function applyFrameStyle(element, style) {
  element.dataset.frameStyle = style.id;
  element.style.setProperty("--frame-base", style.base);
  element.style.setProperty("--frame-paper", style.paper);
  element.style.setProperty("--frame-ink", style.ink);
  element.style.setProperty("--frame-accent", style.accent);
}

function updateFramePicker() {
  [...$("#framePicker").children].forEach((button) => {
    const style = getFrameStyle(button.dataset.frameStyle);
    button.setAttribute("aria-pressed", String(style.id === currentFrameStyleId));
    button.classList.toggle("is-selected", style.id === currentFrameStyleId);
  });
}

function setPhotoCloudNotice(message, isError = false) {
  photoCloudNotice.textContent = message;
  photoCloudNotice.classList.toggle("is-error", isError);
}

function makeCloudAsset(row) {
  const remoteUrl = row.object_path
    ? supabase.storage.from(photoBucket).getPublicUrl(row.object_path).data.publicUrl
    : null;
  return {
    id: row.slot_id,
    slotId: row.slot_id,
    kind: row.asset_kind,
    cloudPath: row.object_path,
    remoteUrl,
    frameStyle: getFrameStyle(row.frame_style).id,
    caption: row.caption || "",
    takenOn: row.taken_on,
    cloud: true,
  };
}

function todayJakarta() {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Jakarta" }).format(new Date());
}

async function getCloudAssets() {
  if (!supabase) return new Map();
  const { data, error } = await supabase
    .from("scrapbook_assets")
    .select("slot_id, asset_kind, object_path, frame_style, caption, taken_on")
    .order("updated_at", { ascending: false })
    .limit(1000);
  if (error) throw error;
  const latestAssets = new Map();
  (data || []).forEach((row) => {
    if (!latestAssets.has(row.slot_id)) latestAssets.set(row.slot_id, makeCloudAsset(row));
  });
  return latestAssets;
}

async function saveCloudAssetMetadata(asset) {
  if (!supabase) return;
  const { error } = await supabase.from("scrapbook_assets").insert({
    slot_id: asset.slotId,
    asset_kind: asset.kind,
    object_path: asset.kind === "deleted" ? null : asset.cloudPath,
    frame_style: getFrameStyle(asset.frameStyle).id,
    caption: (asset.caption || "").slice(0, 80),
    taken_on: asset.takenOn || todayJakarta(),
    updated_at: new Date().toISOString(),
  });
  if (error) throw error;
}

async function uploadCloudAsset({ slotId, kind, image, frameStyle, caption = "", takenOn }) {
  if (!supabase) return null;
  const objectPath = `scrapbook/${slotId}/${crypto.randomUUID()}.jpg`;
  const { error: uploadError } = await supabase.storage.from(photoBucket).upload(objectPath, image, {
    cacheControl: "31536000",
    contentType: "image/jpeg",
    upsert: false,
  });
  if (uploadError) throw uploadError;
  const asset = {
    id: slotId,
    slotId,
    kind,
    cloudPath: objectPath,
    remoteUrl: supabase.storage.from(photoBucket).getPublicUrl(objectPath).data.publicUrl,
    frameStyle: getFrameStyle(frameStyle).id,
    caption: caption.slice(0, 80),
    takenOn: takenOn || todayJakarta(),
    cloud: true,
  };
  await saveCloudAssetMetadata(asset);
  return asset;
}

async function downloadCloudAsset(asset) {
  if (!asset?.remoteUrl) return null;
  const response = await fetch(asset.remoteUrl);
  if (!response.ok) throw new Error("Foto cloud tidak dapat diunduh.");
  return response.blob();
}

async function setBookSheet(sheetNumber) {
  currentBookSheet = Math.max(1, Math.min(2, sheetNumber));
  $("#singlePhotoSheet").hidden = currentBookSheet !== 1;
  $("#photoboothSheet").hidden = currentBookSheet !== 2;
  $("#previousBookSheet").disabled = currentBookSheet === 1;
  $("#nextBookSheet").disabled = currentBookSheet === 2;
  $("#bookSheetLabel").textContent = `LEMBAR ${currentBookSheet} / 2`;
  $("#albumSheetTitle").textContent = currentBookSheet === 1 ? "16 bingkai foto" : "Photobooth 4 foto";
  if (currentBookSheet === 2) {
    photoboothState = await getPhotoboothState();
    currentFrameStyleId = photoboothState.frameStyle;
    await renderPhotobooth();
  } else {
    currentFrameStyleId = renderedPhotosBySlot.get(getCurrentSlotId())?.frameStyle || frameStyles[0].id;
      $("#takePhoto").disabled = !cameraStream;
  }
  updateFramePicker();
  updateSelectedChallenge();
}

$("#previousBookSheet").addEventListener("click", () => void setBookSheet(currentBookSheet - 1));
$("#nextBookSheet").addEventListener("click", () => void setBookSheet(currentBookSheet + 1));

function renderFramePicker() {
  const picker = $("#framePicker");
  frameStyles.forEach((style) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "frame-choice";
    button.dataset.frameStyle = style.id;
    button.setAttribute("aria-label", `Pilih bingkai ${style.label}`);
    button.setAttribute("aria-pressed", String(style.id === currentFrameStyleId));
    applyFrameStyle(button, style);

    const sample = document.createElement("span");
    sample.className = "frame-choice-sample";
    const label = document.createElement("span");
    label.className = "frame-choice-label";
    label.textContent = style.label;
    button.append(sample, label);
    button.addEventListener("click", () => {
      void selectFrameStyle(style);
    });
    picker.append(button);
  });
}

async function saveFrameStyle(slotId, styleId) {
  const photo = renderedPhotosBySlot.get(slotId);
  if (supabase && photo?.cloudPath) {
    await saveCloudAssetMetadata({ ...photo, frameStyle: styleId });
  }
  const database = await openPhotoDatabase();
  await new Promise((resolve, reject) => {
    const transaction = database.transaction("photos", "readwrite");
    const store = transaction.objectStore("photos");
    const request = store.get(slotId);
    request.onsuccess = () => {
      if (request.result) {
        request.result.frameStyle = styleId;
        store.put(request.result);
      }
    };
    transaction.oncomplete = resolve;
    transaction.onerror = () => reject(transaction.error);
    transaction.onabort = () => reject(transaction.error);
  });
  database.close();
}

async function selectFrameStyle(style) {
  currentFrameStyleId = style.id;
  updateFramePicker();
  if (currentBookSheet === 2) {
    try {
      photoboothState = await getPhotoboothState();
      photoboothState.frameStyle = style.id;
      if (photoboothState.shots.length === shotsPerStrip) {
        photoboothState.image = await composePhotoboothStrip(photoboothState.shots, style.id);
      }
      await savePhotoboothState(photoboothState);
      if (supabase && photoboothState.shots.length > 0) {
        const cloudAssets = await getCloudAssets();
        for (let shotIndex = 0; shotIndex < photoboothState.shots.length; shotIndex += 1) {
          const asset = cloudAssets.get(`photobooth-shot-${shotIndex + 1}`);
          if (asset?.kind === "photobooth-shot") {
            await saveCloudAssetMetadata({ ...asset, frameStyle: style.id });
          }
        }
      }
      if (photoboothState.image && supabase) {
        await uploadCloudAsset({
          slotId: "photobooth-strip",
          kind: "photobooth-strip",
          image: photoboothState.image,
          frameStyle: style.id,
        });
      }
      await renderPhotobooth();
    } catch {
      showToast("Bingkai photobooth belum bisa diterapkan. Coba pilih lagi.");
    }
    return;
  }
  const photo = renderedPhotosBySlot.get(getCurrentSlotId());
  if (!photo) return;
  try {
    await saveFrameStyle(photo.id, style.id);
    void renderAlbum();
  } catch {
    showToast("Bingkai belum bisa diterapkan. Coba pilih lagi.");
  }
}

renderFramePicker();

slides.forEach((slide, index) => {
  const dot = document.createElement("button");
  dot.className = "slide-dot";
  dot.type = "button";
  dot.setAttribute("aria-label", `Buka slide ${index + 1}: ${slide.getAttribute("aria-label")}`);
  dot.addEventListener("click", () => showSlide(index));
  $("#slideProgress").append(dot);
});

$("#previousSlide").addEventListener("click", () => showSlide(currentSlideIndex - 1));
$("#nextSlide").addEventListener("click", () => showSlide(currentSlideIndex + 1));
document.addEventListener("keydown", (event) => {
  if (event.altKey || event.ctrlKey || event.metaKey || event.target.matches("input, textarea, select, [contenteditable=true]")) return;
  if (event.key === "ArrowRight") showSlide(currentSlideIndex + 1);
  if (event.key === "ArrowLeft") showSlide(currentSlideIndex - 1);
});

musicToggle.addEventListener("click", async () => {
  if (audio.paused) {
    await playMusic();
  } else {
    audio.pause();
    setMusicState(false);
  }
});
audio.addEventListener("play", () => setMusicState(true));
audio.addEventListener("pause", () => setMusicState(false));
audio.addEventListener("error", () => {
  setMusicState(false);
});

$("#reasonButton").addEventListener("click", () => {
  const choices = reasons.map((reason, index) => ({ reason, index })).filter(({ index }) => index !== revealedReasonIndex);
  const selected = choices[Math.floor(Math.random() * choices.length)];
  revealedReasonIndex = selected.index;
  const reasonText = $("#reasonText");
  reasonText.hidden = false;
  reasonText.classList.remove("reason-reveal");
  void reasonText.offsetWidth;
  reasonText.textContent = selected.reason;
  reasonText.classList.add("reason-reveal");
  $("#reasonVisual").classList.add("is-revealed");
  $("#reasonButton").innerHTML = 'Satu lagi alasan <span aria-hidden="true">→</span>';
});

const letterMessage = "Selamat ulang tahun, sayang. Semoga setiap hal baik yang kamu berikan ke dunia kembali kepadamu berkali-kali lipat. Terima kasih sudah membuat hari-hari aku kerasa lebih hangat, terimakasih juga sudah menjadi tempat cerita bagi aku, rumah bagi aku, dan menjadi orang yang ingin aku perjuangin terus menerus. Aku bangga sama kamu dan semua hal yang sudah kamu lakuin. Semoga tahun ini menjadi tahun yang terbaik bagi kamu. Apa pun yang terjadi, kamu celalu punya aku di sisi kamu. Aku sayang kamu, hari ini, besok, dan seterusnya.";
$("#openLetter").addEventListener("click", () => {
  const letterBody = $("#letterBody");
  const textElement = $("#letterText");
  const cursor = $("#typingCursor");
  $("#openLetter").hidden = true;
  letterBody.hidden = false;
  textElement.replaceChildren(cursor);
  textElement.setAttribute("aria-label", letterMessage);
  cursor.hidden = false;
  window.clearTimeout(typewriterTimer);
  let characterIndex = 0;
  const revealNextCharacter = () => {
    if (characterIndex >= letterMessage.length) {
      cursor.hidden = true;
      return;
    }
    cursor.before(document.createTextNode(letterMessage[characterIndex]));
    const character = letterMessage[characterIndex];
    characterIndex += 1;
    const pause = /[.!?…]/.test(character) ? 240 : /[,;:]/.test(character) ? 120 : 28;
    typewriterTimer = window.setTimeout(revealNextCharacter, pause);
  };
  revealNextCharacter();
});

async function startCamera() {
  if (!navigator.mediaDevices?.getUserMedia) {
    showToast("Kamera tidak tersedia. Coba pilih foto dari perangkat.");
    return;
  }
  try {
    cameraStream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 720 } },
      audio: false,
    });
    video.srcObject = cameraStream;
    video.hidden = false;
    $("#cameraPlaceholder").hidden = true;
    $("#startCamera").textContent = "Matikan kamera";
    if (currentBookSheet === 2) {
      photoboothState = await getPhotoboothState();
      await renderPhotobooth();
    } else {
      $("#takePhoto").disabled = false;
    }
  } catch (error) {
    if (error.name === "NotAllowedError") {
      showToast("Izin kamera belum diberikan. Kamu tetap bisa memilih foto.");
      return;
    }
    if (error.name === "NotFoundError") {
      showToast("Kamera tidak ditemukan. Kamu tetap bisa memilih foto.");
      return;
    }
    showToast("Kamera belum bisa dinyalakan. Coba pilih foto dari perangkat.");
  }
}

function stopCamera() {
  cameraStream?.getTracks().forEach((track) => track.stop());
  cameraStream = undefined;
  video.srcObject = null;
  video.hidden = true;
  $("#cameraPlaceholder").hidden = false;
  $("#startCamera").textContent = "Nyalakan kamera";
  $("#takePhoto").disabled = true;
}

function shouldRotateCamera() {
  return video.videoHeight > video.videoWidth;
}

function updateCameraPreviewOrientation() {
  video.classList.toggle("is-rotated", shouldRotateCamera());
}

video.addEventListener("loadedmetadata", updateCameraPreviewOrientation);
updateCameraPreviewOrientation();

$("#startCamera").addEventListener("click", () => {
  if (cameraStream) {
    stopCamera();
  } else {
    void startCamera();
  }
});

function loadImageBlob(file) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    const imageUrl = URL.createObjectURL(file);
    image.onload = () => {
      const maxSide = 1200;
      const scale = Math.min(1, maxSide / Math.max(image.width, image.height));
      const imageWidth = Math.round(image.width * scale);
      const imageHeight = Math.round(image.height * scale);
      const isPortrait = imageHeight > imageWidth;
      canvas.width = isPortrait ? imageHeight : imageWidth;
      canvas.height = isPortrait ? imageWidth : imageHeight;
      const context = canvas.getContext("2d");
      if (isPortrait) {
        context.translate(canvas.width, 0);
        context.rotate(Math.PI / 2);
      }
      context.drawImage(image, 0, 0, imageWidth, imageHeight);
      canvas.toBlob((blob) => {
        URL.revokeObjectURL(imageUrl);
        if (blob) resolve(blob);
        else reject(new Error("Foto tidak dapat diproses."));
      }, "image/jpeg", 0.82);
    };
    image.onerror = () => {
      URL.revokeObjectURL(imageUrl);
      reject(new Error("File ini bukan gambar yang bisa dibaca."));
    };
    image.src = imageUrl;
  });
}

function animateCameraFlash() {
  const flash = $("#cameraFlash");
  flash.classList.remove("flash");
  void flash.offsetWidth;
  flash.classList.add("flash");
}

$("#takePhoto").addEventListener("click", async () => {
  if (!cameraStream || !video.videoWidth) return;
  const rotate = shouldRotateCamera();
  canvas.width = rotate ? video.videoHeight : video.videoWidth;
  canvas.height = rotate ? video.videoWidth : video.videoHeight;
  const context = canvas.getContext("2d");
  if (rotate) {
    context.setTransform(0, 1, 1, 0, 0, 0);
  } else {
    context.setTransform(-1, 0, 0, 1, canvas.width, 0);
  }
  context.drawImage(video, 0, 0);
  animateCameraFlash();
  canvas.toBlob(async (blob) => {
    if (!blob) return;
    if (currentBookSheet === 2) await savePhotoboothShot(blob);
    else await savePhoto(blob);
  }, "image/jpeg", 0.82);
});

$("#photoUpload").addEventListener("change", async (event) => {
  const [file] = event.target.files ?? [];
  event.target.value = "";
  if (!file) return;
  if (!file.type.startsWith("image/")) {
    showToast("Pilih file gambar untuk scrapbook ya.");
    return;
  }
  try {
    const blob = await loadImageBlob(file);
    if (currentBookSheet === 2) await savePhotoboothShot(blob);
    else await savePhoto(blob);
  } catch (error) {
    showToast(error.message);
  }
});

function openPhotoDatabase() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open("birthday-scrapbook", 2);
    request.onupgradeneeded = () => {
      const database = request.result;
      if (!database.objectStoreNames.contains("photos")) database.createObjectStore("photos", { keyPath: "id" });
      if (!database.objectStoreNames.contains("booth")) database.createObjectStore("booth", { keyPath: "id" });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function getAllPhotos() {
  const database = await openPhotoDatabase();
  const existingPhotos = await new Promise((resolve, reject) => {
    const transaction = database.transaction("photos", "readonly");
    const request = transaction.objectStore("photos").getAll();
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
    transaction.oncomplete = () => database.close();
    transaction.onerror = () => {
      database.close();
      reject(transaction.error);
    };
  });

  const occupiedSlots = new Set();
  const normalizedById = new Map();
  const pendingMigration = [];
  const currentRecords = existingPhotos.map((photo) => ({
    photo,
    slot: photoSlotsById.get(photo.slotId) || photoSlotsById.get(photo.id),
  }));

  for (const record of currentRecords) {
    if (!record.slot || occupiedSlots.has(record.slot.id)) continue;
    occupiedSlots.add(record.slot.id);
    pendingMigration.push(record);
  }

  for (const record of currentRecords) {
    if (record.slot && pendingMigration.includes(record)) continue;
    const oldSlotId = record.photo.slotId || record.photo.id;
    const legacyIndex = legacyPhotoSlotIds.indexOf(oldSlotId);
    let targetSlot = legacyIndex >= 0 ? photoSlots[legacyIndex] : undefined;
    if (!targetSlot || occupiedSlots.has(targetSlot.id)) {
      targetSlot = photoSlots.find((slot) => !occupiedSlots.has(slot.id));
    }
    if (!targetSlot) continue;
    occupiedSlots.add(targetSlot.id);
    pendingMigration.push({ ...record, slot: targetSlot });
  }

  const migratedPhotos = [];
  for (const { photo, slot } of pendingMigration) {
    const slotIndex = photoSlots.findIndex(({ id }) => id === slot.id);
    const frameStyle = frameStyles.some(({ id }) => id === photo.frameStyle)
      ? photo.frameStyle
      : frameStyles[slotIndex % frameStyles.length].id;
    const normalized = {
      ...photo,
      id: slot.id,
      slotId: slot.id,
      stripId: slot.stripId,
      shotIndex: slot.shotIndex,
      frameStyle,
    };
    if (!photo.landscape && photo.image) {
      try {
        normalized.image = await loadImageBlob(photo.image);
        normalized.landscape = true;
      } catch {
        normalized.landscape = false;
      }
    }
    if (photo.id !== normalized.id || photo.slotId !== normalized.slotId || photo.stripId !== normalized.stripId || photo.shotIndex !== normalized.shotIndex || photo.frameStyle !== normalized.frameStyle || photo.landscape !== normalized.landscape) {
      normalizedById.set(photo.id, normalized);
    }
    migratedPhotos.push(normalized);
  }

  if (normalizedById.size > 0) {
    const writeDatabase = await openPhotoDatabase();
    await new Promise((resolve, reject) => {
      const transaction = writeDatabase.transaction("photos", "readwrite");
      const store = transaction.objectStore("photos");
      normalizedById.forEach((photo, oldId) => {
        if (oldId !== photo.id) store.delete(oldId);
        store.put(photo);
      });
      transaction.oncomplete = resolve;
      transaction.onerror = () => reject(transaction.error);
      transaction.onabort = () => reject(transaction.error);
    });
    writeDatabase.close();
  }

  return migratedPhotos.sort((first, second) => first.createdAt - second.createdAt);
}

async function getPhotoboothState() {
  const database = await openPhotoDatabase();
  const storedState = await new Promise((resolve, reject) => {
    const transaction = database.transaction("booth", "readonly");
    const request = transaction.objectStore("booth").get("main");
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
    transaction.oncomplete = () => database.close();
    transaction.onerror = () => {
      database.close();
      reject(transaction.error);
    };
  });
  const state = {
    id: "main",
    shots: Array.isArray(storedState?.shots) ? storedState.shots.slice(0, shotsPerStrip) : [],
    frameStyle: getFrameStyle(storedState?.frameStyle).id,
    image: storedState?.image || null,
  };

  if (!supabase) return state;
  try {
    const cloudAssets = await getCloudAssets();
    const stripAsset = cloudAssets.get("photobooth-strip");
    const firstShotAsset = cloudAssets.get("photobooth-shot-1");
    if (stripAsset?.kind === "deleted" || firstShotAsset?.kind === "deleted") {
      state.shots = [];
      state.image = null;
      return state;
    }
    if (firstShotAsset?.kind === "photobooth-shot") state.frameStyle = firstShotAsset.frameStyle;

    for (let shotIndex = 0; shotIndex < shotsPerStrip; shotIndex += 1) {
      const slotId = `photobooth-shot-${shotIndex + 1}`;
      const cloudShot = cloudAssets.get(slotId);
      if (cloudShot?.kind === "photobooth-shot") {
        state.shots[shotIndex] = await downloadCloudAsset(cloudShot);
      } else if (state.shots[shotIndex]) {
        try {
          await uploadCloudAsset({
            slotId,
            kind: "photobooth-shot",
            image: state.shots[shotIndex],
            frameStyle: state.frameStyle,
          });
        } catch {
          setPhotoCloudNotice("Draft photobooth masih tersimpan di browser, tetapi belum tersinkron.", true);
        }
      }
    }

    if (stripAsset?.kind === "photobooth-strip") {
      state.frameStyle = stripAsset.frameStyle;
      state.image = await downloadCloudAsset(stripAsset);
    } else if (state.shots.length === shotsPerStrip && state.shots.every(Boolean)) {
      state.image = await composePhotoboothStrip(state.shots, state.frameStyle);
      await uploadCloudAsset({
        slotId: "photobooth-strip",
        kind: "photobooth-strip",
        image: state.image,
        frameStyle: state.frameStyle,
      });
    }
    if (state.shots.length === shotsPerStrip && state.shots.every(Boolean) && !state.image) {
      state.image = await composePhotoboothStrip(state.shots, state.frameStyle);
    }
    await savePhotoboothState(state);
  } catch {
    setPhotoCloudNotice("Photobooth belum tersinkron ke Supabase; draft lokal tetap tersedia.", true);
  }
  return state;
}

async function savePhotoboothState(state) {
  const database = await openPhotoDatabase();
  await new Promise((resolve, reject) => {
    const transaction = database.transaction("booth", "readwrite");
    transaction.objectStore("booth").put(state);
    transaction.oncomplete = resolve;
    transaction.onerror = () => reject(transaction.error);
    transaction.onabort = () => reject(transaction.error);
  });
  database.close();
}

function loadImageFromBlob(blob) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    const imageUrl = URL.createObjectURL(blob);
    image.onload = () => {
      URL.revokeObjectURL(imageUrl);
      resolve(image);
    };
    image.onerror = () => {
      URL.revokeObjectURL(imageUrl);
      reject(new Error("Foto photobooth tidak dapat dibaca."));
    };
    image.src = imageUrl;
  });
}

async function composePhotoboothStrip(shots, frameStyleId) {
  const images = await Promise.all(shots.map(loadImageFromBlob));
  const frameStyle = getFrameStyle(frameStyleId);
  const canvasWidth = 960;
  const margin = 28;
  const tileWidth = canvasWidth - margin * 2;
  const tileHeight = Math.round(tileWidth * 9 / 16);
  const topBottom = 30;
  const output = document.createElement("canvas");
  output.width = canvasWidth;
  output.height = topBottom * 2 + tileHeight * shotsPerStrip;
  const context = output.getContext("2d");

  context.fillStyle = frameStyle.base;
  context.fillRect(0, 0, output.width, output.height);
  context.fillStyle = frameStyle.accent;
  for (let x = 9; x < canvasWidth; x += 18) {
    context.beginPath();
    context.arc(x, 12, 2, 0, Math.PI * 2);
    context.arc(x, output.height - 12, 2, 0, Math.PI * 2);
    context.fill();
  }

  images.forEach((image, index) => {
    const top = topBottom + index * tileHeight;
    context.fillStyle = frameStyle.paper;
    context.fillRect(margin, top, tileWidth, tileHeight);
    const scale = Math.min(tileWidth / image.naturalWidth, tileHeight / image.naturalHeight);
    const width = image.naturalWidth * scale;
    const height = image.naturalHeight * scale;
    context.drawImage(image, margin + (tileWidth - width) / 2, top + (tileHeight - height) / 2, width, height);
    context.strokeStyle = "#ffffff";
    context.lineWidth = 3;
    context.strokeRect(margin + 1.5, top + 1.5, tileWidth - 3, tileHeight - 3);
  });

  return new Promise((resolve, reject) => {
    output.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error("Strip photobooth tidak dapat dibuat."));
    }, "image/jpeg", 0.9);
  });
}

async function renderPhotobooth(state = photoboothState) {
  const preview = $("#photoboothPreview");
  boothUrls.forEach((url) => URL.revokeObjectURL(url));
  boothUrls = [];
  preview.replaceChildren();
  applyFrameStyle(preview, getFrameStyle(state.frameStyle));
  $("#photoboothShotCount").textContent = `${state.shots.length} / ${shotsPerStrip}`;

  if (state.image) {
    const image = document.createElement("img");
    const imageUrl = URL.createObjectURL(state.image);
    boothUrls.push(imageUrl);
    image.src = imageUrl;
    image.alt = "Strip photobooth empat foto";
    image.className = "photobooth-final-image";
    preview.append(image);
    $("#resetPhotobooth").disabled = false;
    $("#takePhoto").disabled = true;
    return;
  }

  for (let index = 0; index < shotsPerStrip; index += 1) {
    const shot = document.createElement("div");
    shot.className = `photobooth-preview-shot${state.shots[index] ? " has-photo" : ""}`;
    if (state.shots[index]) {
      const image = document.createElement("img");
      const imageUrl = URL.createObjectURL(state.shots[index]);
      boothUrls.push(imageUrl);
      image.src = imageUrl;
      image.alt = `Jepretan photobooth ${index + 1}`;
      shot.append(image);
    } else {
      const label = document.createElement("span");
      label.textContent = `0${index + 1}`;
      shot.append(label);
    }
    preview.append(shot);
  }
  $("#resetPhotobooth").disabled = state.shots.length === 0;
  $("#takePhoto").disabled = !cameraStream;
}

async function savePhotoboothShot(blob) {
  try {
    const state = await getPhotoboothState();
    if (state.image || state.shots.length >= shotsPerStrip) {
      showToast("Strip sudah lengkap. Ulangi empat foto untuk membuat strip baru.");
      return;
    }
    state.shots.push(blob);
    if (state.shots.length === shotsPerStrip) {
      state.image = await composePhotoboothStrip(state.shots, state.frameStyle);
    }
    await savePhotoboothState(state);
    let cloudSaved = false;
    if (supabase) {
      try {
        await uploadCloudAsset({
          slotId: `photobooth-shot-${state.shots.length}`,
          kind: "photobooth-shot",
          image: blob,
          frameStyle: state.frameStyle,
        });
        if (state.image) {
          await uploadCloudAsset({
            slotId: "photobooth-strip",
            kind: "photobooth-strip",
            image: state.image,
            frameStyle: state.frameStyle,
          });
        }
        cloudSaved = true;
      } catch {
        setPhotoCloudNotice("Draft photobooth tersimpan di browser, tetapi belum tersinkron ke Supabase.", true);
      }
    }
    photoboothState = state;
    await renderPhotobooth(state);
    showToast(state.image
      ? cloudSaved ? "Strip selesai dan tersimpan di Supabase." : "Strip selesai dan tersimpan di browser."
      : cloudSaved ? `Jepretan ${state.shots.length} dari 4 tersimpan di Supabase.` : `Jepretan ${state.shots.length} dari 4 tersimpan di browser.`);
  } catch {
    showToast("Foto photobooth belum bisa disimpan. Coba lagi.");
  }
}

async function resetPhotobooth() {
  const state = { id: "main", shots: [], frameStyle: photoboothState.frameStyle, image: null };
  await savePhotoboothState(state);
  if (supabase) {
    const tombstones = [
      ...Array.from({ length: shotsPerStrip }, (_, index) => ({
        slotId: `photobooth-shot-${index + 1}`,
        kind: "deleted",
        cloudPath: null,
        frameStyle: state.frameStyle,
      })),
      { slotId: "photobooth-strip", kind: "deleted", cloudPath: null, frameStyle: state.frameStyle },
    ];
    await Promise.all(tombstones.map(saveCloudAssetMetadata));
  }
  photoboothState = state;
  await renderPhotobooth(state);
}

$("#resetPhotobooth").addEventListener("click", () => {
  void resetPhotobooth().catch(() => showToast("Strip belum bisa diulang. Coba lagi."));
});

async function savePhoto(blob) {
  try {
    const takenOn = $("photoDate").value || todayjakarta();
    const strip = photoChallenges.find(({ id }) => id === currentStripId);
    const slotId = `${currentStripId}-shot-${currentShotIndex + 1}`;
    const database = await openPhotoDatabase();
    await new Promise((resolve, reject) => {
      const transaction = database.transaction("photos", "readwrite");
      transaction.objectStore("photos").put({
        id: slotId,
        slotId,
        stripId: currentStripId,
        shotIndex: currentShotIndex,
        image: blob,
        landscape: true,
        frameStyle: currentFrameStyleId,
        caption: $("#photoCaption").value.trim(),
        takenOn,
        createdAt: Date.now(),
      });
      transaction.oncomplete = resolve;
      transaction.onerror = () => reject(transaction.error);
      transaction.onabort = () => reject(transaction.error);
    });
    database.close();
    let cloudSaved = false;
    if (supabase) {
      try {
        await uploadCloudAsset({
          slotId,
          kind: "photo",
          image: blob,
          frameStyle: currentFrameStyleId,
          caption: $("#photoCaption").value.trim(),
          takenOn,
        });
        cloudSaved = true;
      } catch {
        setPhotoCloudNotice("Foto ini tersimpan di browser, tetapi upload Supabase gagal.", true);
      }
    }
    $("#photoCaption").value = "";
    const photos = await getAllPhotos();
    const filledSlots = new Set(photos.map((photo) => photo.slotId));
    const savedSlotIndex = photoSlots.findIndex(({ id }) => id === slotId);
    const nextSlot = Array.from({ length: photoSlots.length - 1 }, (_, offset) => photoSlots[(savedSlotIndex + offset + 1) % photoSlots.length])
      .find((slot) => !filledSlots.has(slot.id));
    if (nextSlot) {
      currentStripId = nextSlot.stripId;
      currentShotIndex = nextSlot.shotIndex;
    } else {
      $("#takePhoto").disabled = true;
    }
    updateSelectedChallenge();
    await renderAlbum();
    const nextTitle = nextSlot ? photoChallenges.find(({ id }) => id === currentStripId).title : "semua bingkai sudah terisi";
    showToast(cloudSaved
      ? `Foto tersimpan di Supabase. Berikutnya: ${nextTitle}.`
      : supabase
        ? `Foto tersimpan di browser. Berikutnya: ${nextTitle}; cloud belum tersinkron.`
        : `Foto tersimpan di browser. Berikutnya: ${nextTitle}.`);
  } catch (error) {
    console.error("savePhoto gagal:", error);
    showToast("Foto belum bisa disimpan. Coba lagi atau gunakan foto yang lebih kecil.");
  }
}

async function deletePhoto(id) {
  const database = await openPhotoDatabase();
  await new Promise((resolve, reject) => {
    const transaction = database.transaction("photos", "readwrite");
    transaction.objectStore("photos").delete(id);
    transaction.oncomplete = resolve;
    transaction.onerror = () => reject(transaction.error);
  });
  database.close();
  await renderAlbum();
}

async function renderAlbum() {
  albumUrls.forEach((url) => URL.revokeObjectURL(url));
  albumUrls = [];
  const boothAlbum = $("#boothAlbum");
  boothAlbum.replaceChildren();
  try {
    const photos = await getAllPhotos();
    const photoBySlot = new Map(photos.map((photo) => [photo.slotId, photo]));
    let cloudPhotos = new Map();
    let cloudSyncFailed = false;
    if (supabase) {
      try {
        cloudPhotos = await getCloudAssets();
        for (const photo of photos) {
          if (cloudPhotos.has(photo.slotId)) continue;
          try {
            const cloudPhoto = await uploadCloudAsset({
              slotId: photo.slotId,
              kind: "photo",
              image: photo.image,
              frameStyle: photo.frameStyle,
              caption: photo.caption,
            });
            cloudPhotos.set(photo.slotId, cloudPhoto);
          } catch {
            cloudSyncFailed = true;
          }
        }
        for (const [slotId, cloudPhoto] of cloudPhotos) {
          if (cloudPhoto.kind === "deleted") photoBySlot.delete(slotId);
          else if (cloudPhoto.kind === "photo") photoBySlot.set(slotId, cloudPhoto);
        }
        setPhotoCloudNotice(cloudSyncFailed
          ? "Beberapa foto masih tersimpan di browser dan belum tersinkron ke Supabase."
          : "Supabase tersambung. Foto album tersedia lewat URL publik.");
      } catch {
        cloudSyncFailed = true;
        setPhotoCloudNotice("Supabase belum siap. Jalankan SQL setup di README; foto tetap tersimpan lokal.", true);
      }
    } else {
      setPhotoCloudNotice("Belum tersambung ke Supabase. Foto hanya tersimpan di browser ini.");
    }
    renderedPhotosBySlot = photoBySlot;
    const completedCount = photoSlots.filter(({ id }) => photoBySlot.has(id)).length;
    $("#photoCount").textContent = `${completedCount} dari ${photoSlots.length}`;
    emptyAlbum.hidden = completedCount > 0;
    photoSlots.forEach((slot, slotIndex) => {
      const photo = photoBySlot.get(slot.id);
      const strip = photoChallenges.find(({ id }) => id === slot.stripId);
      const frameStyle = getFrameStyle(photo?.frameStyle || frameStyles[slotIndex % frameStyles.length].id);
      const frame = document.createElement("article");
      frame.className = `frame-card${currentStripId === slot.stripId && currentShotIndex === slot.shotIndex ? " is-current" : ""}`;
      applyFrameStyle(frame, frameStyle);

      const photoButton = document.createElement("button");
      photoButton.type = "button";
      photoButton.className = `frame-photo${photo ? " has-photo" : ""}`;
      photoButton.setAttribute("aria-pressed", String(currentStripId === slot.stripId && currentShotIndex === slot.shotIndex));
      photoButton.setAttribute("aria-label", `Pilih bingkai ${slotIndex + 1}, ${strip.title}${photo ? ", foto terpasang" : ", masih kosong"}`);
      if (photo) {
        const image = document.createElement("img");
        if (photo.remoteUrl) {
          image.src = photo.remoteUrl;
        } else {
          const imageUrl = URL.createObjectURL(photo.image);
          albumUrls.push(imageUrl);
          image.src = imageUrl;
        }
        image.alt = photo.caption || strip.title;
        photoButton.append(image);
      } else {
        const placeholder = document.createElement("span");
        placeholder.className = "frame-placeholder";
        placeholder.textContent = "+";
        photoButton.append(placeholder);
      }
      photoButton.addEventListener("click", () => {
        currentStripId = slot.stripId;
        currentShotIndex = slot.shotIndex;
        currentFrameStyleId = photo?.frameStyle || frameStyle.id;
        updateSelectedChallenge();
        updateFramePicker();
        void renderAlbum();
      });
      frame.append(photoButton);

      const details = document.createElement("div");
      details.className = "frame-card-details";
      const title = document.createElement("p");
      title.className = "frame-card-title";
      title.textContent = strip.title;
      details.append(title);
      if (photo?.caption) {
        const caption = document.createElement("p");
        caption.className = "frame-card-caption";
        caption.textContent = photo.caption;
        details.append(caption);
      }
      frame.append(details);

      if (photo && !photo.cloud) {
        const removeButton = document.createElement("button");
        removeButton.className = "frame-card-delete";
        removeButton.type = "button";
        removeButton.setAttribute("aria-label", `Hapus foto dari bingkai ${slotIndex + 1}`);
        removeButton.textContent = "×";
        removeButton.addEventListener("click", () => {
          void deletePhoto(photo.id).catch(() => showToast("Foto belum bisa dihapus. Coba lagi."));
        });
        frame.append(removeButton);
      }
      boothAlbum.append(frame);
    });
  } catch {
    showToast("Penyimpanan lokal tidak tersedia di browser ini.");
  }
}

function updateSelectedChallenge() {
  const stripIndex = photoChallenges.findIndex(({ id }) => id === currentStripId);
  const strip = photoChallenges[stripIndex];
  $("#poseCategory").textContent = `POSE ${stripIndex + 1} · FOTO ${currentShotIndex + 1} DARI 4`;
  $("#poseText").textContent = strip.title;
  $("#poseHint").textContent = strip.hint;
}

wishlistForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!supabase) {
    setFormMessage($("#wishMessage"), "Wishlist belum terhubung ke Supabase.", true);
    return;
  }
  const submitButton = $("#wishSubmit");
  submitButton.disabled = true;
  const payload = {
    item: $("#wishItem").value.trim(),
    priority: $("#wishPriority").value,
    link: $("#wishLink").value.trim() || null,
    note: $("#wishNote").value.trim() || null,
  };
  const { error } = await supabase.from("wishlists").insert(payload);
  submitButton.disabled = false;
  if (error) {
    setFormMessage($("#wishMessage"), "Wish belum tersimpan. Periksa koneksi dan pengaturan Supabase, lalu coba lagi.", true);
    return;
  }
  wishlistForm.reset();
  setFormMessage($("#wishMessage"), "Tersimpan! Wish-mu sudah masuk ke buku rahasia kita. ♡");
});

if (!supabaseConfigured) {
  $("#supabaseNotice").hidden = false;
  wishlistForm.querySelectorAll("input, select, textarea, button").forEach((field) => {
    field.disabled = true;
  });
}

document.body.classList.add("cover-open");
slides.forEach((slide, index) => {
  slide.inert = index !== currentSlideIndex;
  slide.setAttribute("aria-hidden", String(index !== currentSlideIndex));
});
showSlide(0, false);
updateSelectedChallenge();
void renderAlbum();
$("#photoDate").value = todayJakarta();
window.addEventListener("beforeunload", stopCamera);
