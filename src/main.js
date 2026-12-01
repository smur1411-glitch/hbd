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
const wishlistForm = $("#wishlistForm");
const slideTrack = $("#slideTrack");

const slides = [...document.querySelectorAll(".slide")];
const photoChallenges = [
  { id: "solo-1", group: "solo", title: "Senyum paling lebar", hint: "Satu foto manis khusus untuk kamu." },
  { id: "solo-2", group: "solo", title: "Pose andalanmu", hint: "Gaya yang paling menggambarkan dirimu." },
  { id: "solo-3", group: "solo", title: "Kirim cium jauh", hint: "Satu cium jauh untuk kamera." },
  { id: "solo-4", group: "solo", title: "Bintang hari ini", hint: "Foto paling percaya diri untuk ulang tahunmu." },
  { id: "couple-1", group: "couple", title: "Pose hati berdua", hint: "Bikin bentuk hati bersama." },
  { id: "couple-2", group: "couple", title: "Foto candid kita", hint: "Pura-pura ngobrol lalu abadikan tawanya." },
  { id: "couple-3", group: "couple", title: "Pose favorit berdua", hint: "Pose yang paling sering jadi gaya kita." },
  { id: "couple-4", group: "couple", title: "Satu foto paling kita", hint: "Foto penutup yang paling terasa seperti kita." },
];
const reasons = [
  "Karena kamu membuat hari biasa terasa istimewa.",
  "Karena tawamu selalu jadi suara favoritku.",
  "Karena kamu bisa jadi rumah, di mana pun kita berada.",
  "Karena hal receh bareng kamu pun jadi kenangan.",
  "Karena kamu tetap jadi orang favoritku, bahkan saat ngambek.",
  "Karena dunia terasa lebih cerah sejak ada kamu di dalamnya.",
  "Karena kamu adalah kamu. Dan itu sudah lebih dari cukup.",
];
let cameraStream;
let currentSlotId = photoChallenges[0].id;
let albumUrls = [];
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

const letterMessage = "Selamat ulang tahun, sayang. Semoga setiap hal baik yang kamu berikan ke dunia kembali kepadamu berkali-kali lipat. Terima kasih sudah membuat hari-hariku terasa lebih hangat, sudah menjadi tempat bercerita, teman tertawa, dan orang yang selalu ingin kutemui. Aku bangga sama kamu dan semua hal yang sudah kamu lewati. Semoga tahun ini membawa banyak cerita baru yang bisa kita kenang bersama. Apa pun yang terjadi, kamu akan selalu punya aku di sisimu. Aku sayang kamu, hari ini, besok, dan seterusnya.";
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
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (prefersReducedMotion) {
    textElement.textContent = letterMessage;
    cursor.hidden = true;
    return;
  }
  const revealNextCharacter = () => {
    if (characterIndex >= letterMessage.length) {
      cursor.hidden = true;
      return;
    }
    cursor.before(document.createTextNode(letterMessage[characterIndex]));
    const character = letterMessage[characterIndex];
    characterIndex += 1;
    const pause = /[.!?…]/.test(character) ? 650 : /[,;:]/.test(character) ? 360 : 95;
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
      video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 960 } },
      audio: false,
    });
    video.srcObject = cameraStream;
    video.hidden = false;
    $("#cameraPlaceholder").hidden = true;
    $("#startCamera").textContent = "Matikan kamera";
    $("#takePhoto").disabled = false;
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
      canvas.width = Math.round(image.width * scale);
      canvas.height = Math.round(image.height * scale);
      const context = canvas.getContext("2d");
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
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
  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;
  const context = canvas.getContext("2d");
  context.translate(canvas.width, 0);
  context.scale(-1, 1);
  context.drawImage(video, 0, 0);
  animateCameraFlash();
  canvas.toBlob(async (blob) => {
    if (blob) await savePhoto(blob);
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
    await savePhoto(blob);
  } catch (error) {
    showToast(error.message);
  }
});

function openPhotoDatabase() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open("birthday-scrapbook", 1);
    request.onupgradeneeded = () => {
      request.result.createObjectStore("photos", { keyPath: "id" });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function getAllPhotos() {
  const database = await openPhotoDatabase();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction("photos", "readwrite");
    const store = transaction.objectStore("photos");
    const request = store.getAll();
    let photos = [];
    request.onsuccess = () => {
      photos = request.result;
      const usedSlots = new Set(photos.map((photo) => photo.slotId).filter(Boolean));
      const availableSlots = photoChallenges.filter(({ id }) => !usedSlots.has(id));
      photos.filter((photo) => !photo.slotId).forEach((photo, index) => {
        const slot = availableSlots[index];
        if (!slot) return;
        const oldId = photo.id;
        photo.id = slot.id;
        photo.slotId = slot.id;
        photo.pose = photo.pose || slot.title;
        store.delete(oldId);
        store.put(photo);
      });
    };
    request.onerror = () => reject(request.error);
    transaction.oncomplete = () => {
      database.close();
      resolve(photos.sort((a, b) => a.createdAt - b.createdAt));
    };
    transaction.onerror = () => {
      database.close();
      reject(transaction.error);
    };
  });
}

async function savePhoto(blob) {
  try {
    const challenge = photoChallenges.find(({ id }) => id === currentSlotId);
    const database = await openPhotoDatabase();
    await new Promise((resolve, reject) => {
      const transaction = database.transaction("photos", "readwrite");
      transaction.objectStore("photos").put({
        id: currentSlotId,
        slotId: currentSlotId,
        image: blob,
        pose: challenge.title,
        group: challenge.group,
        caption: $("#photoCaption").value.trim(),
        createdAt: Date.now(),
      });
      transaction.oncomplete = resolve;
      transaction.onerror = () => reject(transaction.error);
      transaction.onabort = () => reject(transaction.error);
    });
    database.close();
    $("#photoCaption").value = "";
    await renderAlbum();
    showToast("Momen ini sudah tersimpan di scrapbook.");
  } catch {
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
  $("#soloAlbum").replaceChildren();
  $("#coupleAlbum").replaceChildren();
  try {
    const photos = await getAllPhotos();
    const photoBySlot = new Map(photos.map((photo) => [photo.slotId, photo]));
    const completedCount = photoChallenges.filter(({ id }) => photoBySlot.has(id)).length;
    $("#photoCount").textContent = `${completedCount} dari 8`;
    emptyAlbum.hidden = completedCount > 0;
    photoChallenges.forEach((challenge, index) => {
      const photo = photoBySlot.get(challenge.id);
      const card = document.createElement("article");
      card.className = "memory-slot";
      const selectButton = document.createElement("button");
      selectButton.type = "button";
      selectButton.className = `photo-slot${currentSlotId === challenge.id ? " is-selected" : ""}${photo ? " has-photo" : ""}`;
      selectButton.setAttribute("aria-pressed", String(currentSlotId === challenge.id));
      selectButton.setAttribute("aria-label", `Pilih foto ${index + 1}: ${challenge.title}${photo ? ", foto sudah terpasang" : ", masih kosong"}`);
      if (photo) {
        const image = document.createElement("img");
        const imageUrl = URL.createObjectURL(photo.image);
        albumUrls.push(imageUrl);
        image.src = imageUrl;
        image.alt = photo.caption || challenge.title;
        selectButton.append(image);
      } else {
        const number = document.createElement("span");
        number.className = "slot-number";
        number.textContent = String(index + 1).padStart(2, "0");
        const addIcon = document.createElement("span");
        addIcon.className = "slot-add";
        addIcon.setAttribute("aria-hidden", "true");
        addIcon.textContent = "+";
        selectButton.append(number, addIcon);
      }
      const label = document.createElement("span");
      label.className = "slot-caption";
      label.textContent = photo?.caption || challenge.title;
      selectButton.append(label);
      selectButton.addEventListener("click", () => {
        currentSlotId = challenge.id;
        updateSelectedChallenge();
        void renderAlbum();
      });
      card.append(selectButton);
      if (photo) {
        const removeButton = document.createElement("button");
        removeButton.className = "slot-delete";
        removeButton.type = "button";
        removeButton.setAttribute("aria-label", `Hapus foto ${index + 1}`);
        removeButton.textContent = "×";
        removeButton.addEventListener("click", () => {
          void deletePhoto(photo.id).catch(() => showToast("Foto belum bisa dihapus. Coba lagi."));
        });
        card.append(removeButton);
      }
      $(`#${challenge.group}Album`).append(card);
    });
  } catch {
    showToast("Penyimpanan lokal tidak tersedia di browser ini.");
  }
}

function updateSelectedChallenge() {
  const index = photoChallenges.findIndex(({ id }) => id === currentSlotId);
  const challenge = photoChallenges[index];
  const groupIndex = index % 4;
  $("#poseCategory").textContent = challenge.group === "solo"
    ? `FOTO KAMU · ${groupIndex + 1} DARI 4`
    : `FOTO KITA · ${groupIndex + 1} DARI 4`;
  $("#poseText").textContent = challenge.title;
  $("#poseHint").textContent = challenge.hint;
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
window.addEventListener("beforeunload", stopCamera);
