console.log("APP START");
console.log("VERSION 2026-09-04-bugfixes");

const BOT_USERNAME = "IWIshList_bot";

// =========================
// ВАЛИДАЦИЯ (общие хелперы)
// =========================

function isValidPrice(value) {
  if (value === "" || value === null || value === undefined) return true;
  return /^\d+([.,]\d{1,2})?$/.test(value.trim());
}

function isValidUrl(value) {
  if (value === "" || value === null || value === undefined) return true;
  try {
    const u = new URL(value.trim());
    return u.protocol === "http:" || u.protocol === "https:";
  } catch {
    return false;
  }
}

function isValidName(value) {
  const v = value.trim();
  return v.length > 0 && v.length <= 200;
}

function isValidDate(value) {
  if (!value) return true;
  return /^\d{4}-\d{2}-\d{2}$/.test(value);
}

function formatDateRu(isoDate) {
  if (!isoDate) return null;
  const parts = isoDate.split("-");
  if (parts.length !== 3) return isoDate;
  const [y, m, d] = parts;
  return `${d}.${m}.${y}`;
}

function escapeHtml(str) {
  return String(str ?? "").replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[c]));
}

// =========================
// ВАЛЮТЫ (фикс №4)
// =========================

const CURRENCY_SYMBOLS = {
  RUB: "₽",
  USD: "$",
  EUR: "€",
  UAH: "₴",
  KZT: "₸",
  BYN: "Br"
};

function currencySymbol(code) {
  return CURRENCY_SYMBOLS[code] || CURRENCY_SYMBOLS.RUB;
}

// =========================
// ИЗВЛЕЧЕНИЕ ССЫЛКИ ИЗ ВСТАВЛЯЕМОГО ТЕКСТА (фикс №5)
// =========================

function extractUrlFromText(text) {
  if (!text) return null;
  const match = text.match(/https?:\/\/\S+/i);
  return match ? match[0] : null;
}

// =========================
// СЖАТИЕ КАРТИНОК
// =========================

const MAX_IMAGE_INPUT_SIZE = 10 * 1024 * 1024; // 10 МБ

function compressImage(file, maxSize = 300, quality = 0.6) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        let { width, height } = img;

        if (width > height) {
          if (width > maxSize) {
            height = Math.round(height * (maxSize / width));
            width = maxSize;
          }
        } else {
          if (height > maxSize) {
            width = Math.round(width * (maxSize / height));
            height = maxSize;
          }
        }

        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;

        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, width, height);

        resolve(canvas.toDataURL("image/jpeg", quality));
      };
      img.onerror = () => reject(new Error("Не удалось прочитать изображение"));
      img.src = e.target.result;
    };
    reader.onerror = () => reject(new Error("Не удалось прочитать файл"));
    reader.readAsDataURL(file);
  });
}

// =========================
// BOTTOM SHEETS
// =========================

const overlay = document.getElementById("overlay");
const sheetCreate = document.getElementById("sheetCreate");
const sheetGift = document.getElementById("sheetGift");

function openSheet(sheetEl) {
  overlay.classList.add("visible");
  sheetEl.classList.add("open");
  sheetEl.setAttribute("aria-hidden", "false");
}

function closeSheets() {
  overlay.classList.remove("visible");
  [sheetCreate, sheetGift].forEach((s) => {
    s.classList.remove("open");
    s.setAttribute("aria-hidden", "true");
  });
}

overlay.addEventListener("click", closeSheets);

// =========================
// GIFT LIGHTBOX (увеличенная карточка подарка)
// =========================

const lightboxOverlay = document.getElementById("lightboxOverlay");
const lightbox = document.getElementById("lightbox");
const lightboxImage = document.getElementById("lightboxImage");
const lightboxName = document.getElementById("lightboxName");
const lightboxPrice = document.getElementById("lightboxPrice");
const lightboxLink = document.getElementById("lightboxLink");
const lightboxDescription = document.getElementById("lightboxDescription");
const lightboxClose = document.getElementById("lightboxClose");

function openGiftPreview(g) {
  const lightboxImageFallback = document.getElementById("lightboxImageFallback");

  if (g.pic) {
    lightboxImage.src = g.pic;
    lightboxImage.style.display = "block";
    lightboxImageFallback.style.display = "none";
  } else {
    lightboxImage.removeAttribute("src");
    lightboxImage.style.display = "none";
    lightboxImageFallback.style.display = "flex";
  }

  lightboxName.textContent = g.name || "";
  lightboxPrice.textContent = g.price ? `${g.price} ${currencySymbol(g.currency)}` : "";

  if (g.link) {
    lightboxLink.href = g.link;
    lightboxLink.style.display = "inline-flex";
  } else {
    lightboxLink.removeAttribute("href");
    lightboxLink.style.display = "none";
  }

  // поле description добавится позже миграцией — пока просто скрыто, если его нет
  lightboxDescription.textContent = g.description || "";

  lightboxOverlay.classList.add("visible");
  lightbox.classList.add("open");
  lightbox.setAttribute("aria-hidden", "false");
}

function closeLightbox() {
  lightboxOverlay.classList.remove("visible");
  lightbox.classList.remove("open");
  lightbox.setAttribute("aria-hidden", "true");
}

lightboxOverlay.addEventListener("click", closeLightbox);
lightboxClose.addEventListener("click", closeLightbox);

window.addEventListener("DOMContentLoaded", async () => {

  const tg = window.Telegram?.WebApp;
  const notTelegramScreen = document.getElementById("notTelegramScreen");
  const mainContent = document.getElementById("mainContent");
  const fabCreate = document.getElementById("fabCreate");
  const topbar = document.getElementById("topbar");

  const isRunningInTelegram = !!(tg && tg.initData && tg.initData.length > 0);

  if (!isRunningInTelegram) {
    console.error("Not running inside Telegram");
    notTelegramScreen.style.display = "block";
    mainContent.style.display = "none";
    fabCreate.style.display = "none";
    if (topbar) topbar.style.display = "none";
    return;
  }

  tg.ready();
  tg.expand?.();

  const user = tg.initDataUnsafe?.user;

  const urlStartParam = new URLSearchParams(window.location.search).get("startapp")
    || new URLSearchParams(window.location.search).get("tgWebAppStartParam");

  const startParam = tg.initDataUnsafe?.start_param || urlStartParam;

  console.log("USER:", user);
  console.log("START PARAM:", startParam, "(tg:", tg.initDataUnsafe?.start_param, ", url:", urlStartParam, ")");

  const userPillText = document.getElementById("userPillText");

  if (!user) {
    console.error("No Telegram user");
    userPillText.textContent = "нет данных Telegram";
    return;
  }

  userPillText.textContent = user.first_name || user.username || "гость";

  let userId = null;
  let sessionToken = null;
  let currentGiftWishlistId = null;
  let currentGiftsContainer = null;
  let compressedPicData = null;

  let editingWishlistId = null;
  let editingGiftId = null;
  let editingGiftOriginalPic = null;

  // защита от двойного клика (фикс №3)
  let isSubmittingWishlist = false;
  let isSubmittingGift = false;

  const wishlistsList = document.getElementById("wishlistsList");
  const sharedBanner = document.getElementById("sharedBanner");

  // =========================
  // AUTH-ОБЁРТКА ДЛЯ FETCH
  // =========================
  function fetchWithTimeout(url, options = {}) {
    const ms = options.timeout || 20000;
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), ms);
    return fetch(url, Object.assign({}, options, { signal: ctrl.signal }))
      .finally(() => clearTimeout(timer));
  }

  function authFetch(url, options = {}) {
    const headers = Object.assign({}, options.headers || {}, {
      "Authorization": `Bearer ${sessionToken}`
    });
    return fetchWithTimeout(url, Object.assign({}, options, { headers }));
  }

  // =========================
  // AUTH
  // =========================
  async function auth() {
    const res = await fetch("/api/auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ initData: tg.initData })
    });

    const text = await res.text();
    let data;
    try {
      data = JSON.parse(text);
    } catch (e) {
      console.error("NON-JSON RESPONSE:", text);
      throw new Error("Server returned non-JSON");
    }

    if (!data.ok) throw new Error(data.error || "Auth failed");
    if (!data.user_id) throw new Error("No user_id");
    if (!data.token) throw new Error("No token");

    userId = data.user_id;
    sessionToken = data.token;
  }

  // =========================
  // GIFT CARD RENDERING
  // =========================
  function giftCardHtml(g, readOnly) {
    const img = g.pic
      ? `<img src="${escapeHtml(g.pic)}" onerror="this.style.display='none'; this.parentElement.innerHTML='🎁';">`
      : "🎁";

    const price = g.price
      ? `<div class="price-tag">${escapeHtml(g.price)} ${currencySymbol(g.currency)}</div>`
      : "";

    const link = g.link
      ? `<a class="gift-link-chip" href="${escapeHtml(g.link)}" target="_blank" rel="noopener noreferrer">🔗 ссылка</a>`
      : `<span class="gift-link-chip gift-link-chip--empty">🔗 ссылка</span>`;

      const descriptionPreview = g.description
      ? `<div class="gift-description-preview">${escapeHtml(g.description)}</div>`
      : "";

    const removeBtn = readOnly
      ? ""
      : `<button class="gift-remove" data-gift-id="${g.id}" aria-label="Удалить подарок">✕</button>`;

    const editBtn = readOnly
      ? ""
      : `<button class="gift-edit" data-gift-id="${g.id}">✏️ Изменить</button>`;

      let reserveControl;
      if (g.reserved && !g.reserved_by_me) {
        if (readOnly) {
          reserveControl = `<div class="gift-reserved-badge">🔒 забронировано</div>`;
        } else {
          reserveControl = `<button class="gift-reserve owner-cancel" data-gift-id="${g.id}" data-reserved="owner">Снять бронь</button>`;
        }
      } else {
        const label = g.reserved_by_me ? "Отменить бронь" : "Забронировать";
        reserveControl = `<button class="gift-reserve" data-gift-id="${g.id}" data-reserved="${g.reserved_by_me}">${label}</button>`;
      }

        return `
      <div class="gift-card" data-gift-id="${g.id}">
        <div class="gift-thumb-wrap">${img}${price}</div>
        ${removeBtn}
        <div class="gift-name">${escapeHtml(g.name)}</div>
        ${descriptionPreview}
        ${link}
        <div class="gift-actions-row">
          ${editBtn}
          ${reserveControl}
        </div>
      </div>
    `;
  }

  // =========================
  // GIFT SHEET (add / edit)
  // =========================
  function resetGiftSheet() {
    document.getElementById("giftName").value = "";
    document.getElementById("giftLink").value = "";
    document.getElementById("giftPrice").value = "";
    document.getElementById("giftDescription").value = "";
    document.getElementById("giftPicFile").value = "";
    document.getElementById("giftPicPreview").style.display = "none";
    document.getElementById("giftStatus").textContent = "";
    document.getElementById("giftStatus").className = "form-status";
    const giftCurrencyEl = document.getElementById("giftCurrency");
    if (giftCurrencyEl) giftCurrencyEl.value = "RUB";
    compressedPicData = null;
    editingGiftId = null;
    editingGiftOriginalPic = null;
    document.getElementById("sheetGiftTitle").textContent = "Добавить подарок";
    document.getElementById("addGift").textContent = "Добавить в список";
  }

  function openGiftSheetForEdit(gift, wishlistId, container) {
    currentGiftWishlistId = wishlistId;
    currentGiftsContainer = container;
    editingGiftId = gift.id;
    editingGiftOriginalPic = gift.pic || null;
    compressedPicData = null;
  
    document.getElementById("giftName").value = gift.name || "";
    document.getElementById("giftLink").value = gift.link || "";
    document.getElementById("giftPrice").value = gift.price || "";
    document.getElementById("giftDescription").value = gift.description || "";

    const giftCurrencyEl = document.getElementById("giftCurrency");
    if (giftCurrencyEl) giftCurrencyEl.value = gift.currency || "RUB";

    const preview = document.getElementById("giftPicPreview");
    if (gift.pic) {
      preview.src = gift.pic;
      preview.style.display = "block";
    } else {
      preview.style.display = "none";
    }

    document.getElementById("giftPicFile").value = "";
    document.getElementById("giftStatus").textContent = "";
    document.getElementById("giftStatus").className = "form-status";

    document.getElementById("sheetGiftTitle").textContent = "Изменить подарок";
    document.getElementById("addGift").textContent = "Сохранить изменения";

    openSheet(sheetGift);
  }

  // =========================
  // LOAD GIFTS
  // =========================
  async function loadGifts(wishlistId, container, readOnly = false) {
    container.innerHTML = `<div class="gifts-empty">Загрузка подарков…</div>`;

    const res = await authFetch(`/api/gifts?wishlist_id=${wishlistId}`);
    const gifts = await res.json();

    if (!Array.isArray(gifts) || gifts.length === 0) {
      container.innerHTML = `<div class="gifts-empty">Подарков пока нет 🎈</div>`;
      return;
    }

    container.innerHTML = gifts.map((g) => giftCardHtml(g, readOnly)).join("");

    // клик по карточке (кроме кнопок и ссылки) — открыть увеличенный просмотр
    container.querySelectorAll(".gift-card").forEach((cardEl) => {
      cardEl.addEventListener("click", (e) => {
        if (e.target.closest("button, a")) return;
        const giftId = cardEl.dataset.giftId;
        const gift = gifts.find((g) => String(g.id) === String(giftId));
        if (gift) openGiftPreview(gift);
      });
    });

    if (!readOnly) {
      // фикс №2: подтверждение перед удалением подарка
      container.querySelectorAll(".gift-remove").forEach((btn) => {
        btn.onclick = () => {
          const giftId = btn.dataset.giftId;
          tg.showPopup(
            {
              title: "Удалить подарок?",
              message: "Это действие нельзя отменить.",
              buttons: [
                { id: "cancel", type: "cancel" },
                { id: "delete", type: "destructive", text: "Удалить" }
              ]
            },
            async (buttonId) => {
              if (buttonId !== "delete") return;
              try {
                await authFetch(`/api/gifts/${giftId}`, { method: "DELETE" });
                await loadGifts(wishlistId, container, readOnly);
              } catch (e) {
                alert("❌ Сетевая ошибка");
              }
            }
          );
        };
      });

      container.querySelectorAll(".gift-edit").forEach((btn) => {
        btn.onclick = () => {
          const giftId = btn.dataset.giftId;
          const gift = gifts.find((g) => String(g.id) === String(giftId));
          if (gift) openGiftSheetForEdit(gift, wishlistId, container);
        };
      });
    }

    container.querySelectorAll(".gift-reserve").forEach((btn) => {
      const doToggle = async () => {
        const giftId = btn.dataset.giftId;
        const method = btn.dataset.reserved === "false" ? "POST" : "DELETE";
        try {
          const res = await authFetch(`/api/gifts/${giftId}/reserve`, {
            method,
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({})
          });
          const data = await res.json();
          if (data.ok) {
            await loadGifts(wishlistId, container, readOnly);
          } else {
            alert(data.error || "Ошибка");
          }
        } catch (e) {
          alert("❌ Сетевая ошибка");
        }
      };

      btn.onclick = () => {
        if (btn.classList.contains("owner-cancel")) {
          tg.showPopup(
            {
              title: "Снять бронь?",
              message: "Пользователь, который забронировал подарок, увидит, что бронь снята.",
              buttons: [
                { id: "cancel", type: "cancel" },
                { id: "confirm", type: "destructive", text: "Снять бронь" }
              ]
            },
            (buttonId) => {
              if (buttonId === "confirm") doToggle();
            }
          );
        } else {
          doToggle();
        }
      };
    });
  }

  // =========================
  // SHOW SHARED WISHLIST
  // =========================
  async function showSharedWishlist(publicId) {
    sharedBanner.innerHTML = `
      <div class="shared-banner">
        <div class="eyebrow">Вишлист по ссылке</div>
        <h3>Загрузка…</h3>
      </div>
    `;

    try {
      const res = await authFetch(`/api/wishlists/public/${publicId}`);
      if (!res.ok) throw new Error("not found");
      const w = await res.json();
      const dateStr = formatDateRu(w.event_date);
      const isOwner = String(w.owner_id) === String(userId);

      const followBtn = isOwner
        ? ""
        : `<button class="follow-btn" data-wishlist-id="${w.id}" data-following="${w.is_following}">
            ${w.is_following ? "✓ Вы подписаны" : "🔔 Следить за вишлистом"}
          </button>`;

      sharedBanner.innerHTML = `
        <div class="shared-banner">
          <div class="eyebrow">🎁 Вишлист от ${escapeHtml(w.owner_name || "друга")}</div>
          <h3>${escapeHtml(w.title)}</h3>
          ${dateStr ? `<div class="date-line">📅 ${dateStr}</div>` : ""}
          ${followBtn}
          <div class="gifts-grid" id="sharedGiftsGrid"></div>
        </div>
      `;

      const btn = sharedBanner.querySelector(".follow-btn");
      if (btn) {
        btn.onclick = async () => {
          const following = btn.dataset.following === "true";
          const method = following ? "DELETE" : "POST";

          try {
            const res = await authFetch(`/api/wishlists/${w.id}/follow`, {
              method,
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({})
            });
            const data = await res.json();
            if (data.ok) {
              btn.dataset.following = (!following).toString();
              btn.textContent = !following ? "✓ Вы подписаны" : "🔔 Следить за вишлистом";
              await loadFollowedWishlists();
            } else {
              alert(data.error || "Ошибка");
            }
          } catch (e) {
            alert("❌ Сетевая ошибка");
          }
        };
      }

      await loadGifts(w.id, document.getElementById("sharedGiftsGrid"), true);
    } catch (e) {
      console.error("SHARED WISHLIST ERROR:", e);
      sharedBanner.innerHTML = `
        <div class="shared-banner">
          <div class="eyebrow">Не получилось 😕</div>
          <h3>Вишлист не найден или был удалён</h3>
        </div>
      `;
    }
  }

  // =========================
  // LOAD WISHLISTS
  // =========================
  async function loadWishlists() {
    if (!userId) return;

    const res = await authFetch(`/api/wishlists`);
    const data = await res.json();

    if (!Array.isArray(data) || data.length === 0) {
      wishlistsList.innerHTML = `
        <div class="empty-state">
          <span class="glyph">🎁</span>
          <h3>Пока пусто</h3>
          <p>Нажмите «+», чтобы создать первый вишлист</p>
        </div>
      `;
      return;
    }

    wishlistsList.innerHTML = "";

    data.forEach((w) => {
      const dateStr = formatDateRu(w.event_date);

      const card = document.createElement("div");
      card.className = "tag-card";
      card.innerHTML = `
        <div class="tag-card-head">
          <div class="tag-card-title">${escapeHtml(w.title)}</div>
          <div class="tag-date ${dateStr ? "" : "no-date"}">${dateStr ? "📅 " + dateStr : "без даты"}</div>
        </div>
        <div class="tag-card-actions">
          <button class="chip-btn primary toggle-gifts">🎁 Подарки</button>
          <button class="chip-btn edit-wishlist">✏️ Изменить</button>
          <button class="chip-btn share-wishlist">🔗 Поделиться</button>
          <button class="chip-btn danger delete-wishlist">🗑 Удалить</button>
        </div>
        <div class="gifts-panel">
          <button class="add-gift-trigger">+ Добавить подарок</button>
          <div class="gifts-grid"></div>
        </div>
      `;

      wishlistsList.appendChild(card);

      const panel = card.querySelector(".gifts-panel");
      const grid = card.querySelector(".gifts-grid");

      const toggleBtn = card.querySelector(".toggle-gifts");
      toggleBtn.onclick = async () => {
        const isOpen = panel.classList.toggle("open");

        if (isOpen) {
          toggleBtn.style.background = "#fff";
          toggleBtn.style.color = "#8b5cf6";
          toggleBtn.style.border = "1.5px solid #8b5cf6";
          await loadGifts(w.id, grid, false);
        } else {
          toggleBtn.style.background = "";
          toggleBtn.style.color = "";
          toggleBtn.style.border = "";
        }
      };

      card.querySelector(".edit-wishlist").onclick = () => {
        editingWishlistId = w.id;
        document.getElementById("title").value = w.title || "";
        document.getElementById("date").value = w.event_date || "";
        document.getElementById("status").textContent = "";
        document.getElementById("status").className = "form-status";
        document.getElementById("sheetCreateTitle").textContent = "Изменить вишлист";
        document.getElementById("create").textContent = "Сохранить изменения";
        openSheet(sheetCreate);
      };

      card.querySelector(".share-wishlist").onclick = async () => {
        const url = `https://t.me/${BOT_USERNAME}?startapp=wishlist_${w.public_id}`;
        try {
          await navigator.clipboard.writeText(url);
          alert("Ссылка скопирована:\n" + url);
        } catch (e) {
          prompt("Скопируй ссылку вручную:", url);
        }
      };

      card.querySelector(".delete-wishlist").onclick = () => {
        tg.showPopup(
          {
            title: "Удалить вишлист?",
            message: "Это действие нельзя отменить.",
            buttons: [
              { id: "cancel", type: "cancel" },
              { id: "delete", type: "destructive", text: "Удалить" }
            ]
          },
          async (buttonId) => {
            if (buttonId !== "delete") return;
            try {
              const res = await authFetch(`/api/wishlists/${w.id}`, { method: "DELETE" });
              const data = await res.json().catch(() => ({}));
              if (res.ok && data.ok !== false) {
                card.remove();
                if (!wishlistsList.querySelector(".tag-card")) await loadWishlists();
              } else {
                alert("❌ Ошибка удаления");
              }
            } catch (e) {
              alert("❌ Сетевая ошибка");
            }
          }
        );
      };

      card.querySelector(".add-gift-trigger").onclick = () => {
        currentGiftWishlistId = w.id;
        currentGiftsContainer = grid;
        resetGiftSheet();
        openSheet(sheetGift);
      };
    });
  }

  // =========================
  // LOAD FOLLOWED WISHLISTS
  // =========================
  async function loadFollowedWishlists() {
    const followedList = document.getElementById("followedList");
    if (!userId || !followedList) return;

    const res = await authFetch(`/api/wishlists/followed`);
    const data = await res.json();

    if (!Array.isArray(data) || data.length === 0) {
      followedList.innerHTML = "";
      return;
    }

    followedList.innerHTML = `<div class="section-head"><h1>Я слежу за</h1></div>` +
      data.map((w) => {
        const dateStr = formatDateRu(w.event_date);
        return `
        <div class="tag-card followed-card" data-public-id="${w.public_id}">
          <div class="tag-card-head">
            <div class="tag-card-title">${escapeHtml(w.title)} <span class="muted">— ${escapeHtml(w.owner_name || "")}</span></div>
            <div class="tag-date ${dateStr ? "" : "no-date"}">${dateStr ? "📅 " + dateStr : "без даты"}</div>
          </div>
        </div>
      `;
      }).join("");

    followedList.querySelectorAll(".followed-card").forEach((card) => {
      card.onclick = () => {
        showSharedWishlist(card.dataset.publicId);
        sharedBanner.scrollIntoView({ behavior: "smooth" });
      };
    });
  }

  // =========================
  // CREATE / EDIT WISHLIST (sheet)
  // =========================
  document.getElementById("fabCreate").onclick = () => {
    editingWishlistId = null;
    document.getElementById("title").value = "";
    document.getElementById("date").value = "";
    document.getElementById("status").textContent = "";
    document.getElementById("status").className = "form-status";
    document.getElementById("sheetCreateTitle").textContent = "Новый вишлист";
    document.getElementById("create").textContent = "Создать вишлист";
    openSheet(sheetCreate);
  };

  document.getElementById("create").onclick = async () => {
    // фикс №3: защита от повторного клика
    if (isSubmittingWishlist) return;
    isSubmittingWishlist = true;
    const createBtn = document.getElementById("create");
    createBtn.disabled = true;

    try {
      const statusEl = document.getElementById("status");

      if (!userId) {
        statusEl.textContent = "❌ Нет авторизации";
        statusEl.className = "form-status error";
        return;
      }

      const title = document.getElementById("title").value.trim();
      const date = document.getElementById("date").value;

      if (!isValidName(title)) {
        statusEl.textContent = "❌ Введите название (до 200 символов)";
        statusEl.className = "form-status error";
        return;
      }
      if (!isValidDate(date)) {
        statusEl.textContent = "❌ Некорректная дата";
        statusEl.className = "form-status error";
        return;
      }

      statusEl.textContent = "";
      statusEl.className = "form-status";

      try {
        const isEditing = !!editingWishlistId;
        const url = isEditing ? `/api/wishlists/${editingWishlistId}` : "/api/wishlists";
        const method = isEditing ? "PUT" : "POST";
        const body = { title, event_date: date || null };

        const res = await authFetch(url, {
          method,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body)
        });

        const data = await res.json();

        if (data.ok) {
          statusEl.textContent = isEditing ? "✅ Сохранено" : "✅ Создано";
          statusEl.className = "form-status success";
          await loadWishlists();
          setTimeout(closeSheets, 500);
        } else {
          statusEl.textContent = "❌ " + (data.error || "Ошибка");
          statusEl.className = "form-status error";
        }
      } catch (err) {
        statusEl.textContent = "❌ Сетевая ошибка";
        statusEl.className = "form-status error";
      }
    } finally {
      isSubmittingWishlist = false;
      createBtn.disabled = false;
    }
  };

  // =========================
  // ADD / EDIT GIFT (sheet)
  // =========================
  const picFileInput = document.getElementById("giftPicFile");
  const picPreview = document.getElementById("giftPicPreview");
  const giftLinkInput = document.getElementById("giftLink");

  // фикс №5: если в буфере обмена не только ссылка, а ссылка + текст —
  // вставляем в поле только саму ссылку
  if (giftLinkInput) {
    giftLinkInput.addEventListener("paste", (e) => {
      const clipboard = e.clipboardData || window.clipboardData;
      if (!clipboard) return;
      const pastedText = clipboard.getData("text");
      const url = extractUrlFromText(pastedText);
      if (url && url !== pastedText.trim()) {
        e.preventDefault();
        giftLinkInput.value = url;
      }
      // если в буфере ровно одна ссылка без лишнего текста — пусть вставляется как обычно
    });
  }

  picFileInput.onchange = async () => {
    const file = picFileInput.files[0];
    if (!file) return;

    const giftStatus = document.getElementById("giftStatus");

    if (file.size > MAX_IMAGE_INPUT_SIZE) {
      giftStatus.textContent = "❌ Файл слишком большой (макс. 10 МБ)";
      giftStatus.className = "form-status error";
      picFileInput.value = "";
      return;
    }

    try {
      giftStatus.textContent = "⏳ Обработка изображения…";
      giftStatus.className = "form-status";
      compressedPicData = await compressImage(file);
      picPreview.src = compressedPicData;
      picPreview.style.display = "block";
      giftStatus.textContent = "";
    } catch (e) {
      giftStatus.textContent = "❌ Не удалось обработать картинку";
      giftStatus.className = "form-status error";
      compressedPicData = null;
    }
  };

  document.getElementById("addGift").onclick = async () => {
    // фикс №3: защита от двойного клика / двойного добавления подарка
    if (isSubmittingGift) return;
    isSubmittingGift = true;
    const addGiftBtn = document.getElementById("addGift");
    addGiftBtn.disabled = true;

    try {
      const giftStatus = document.getElementById("giftStatus");
      const name = document.getElementById("giftName").value.trim();
      const link = document.getElementById("giftLink").value.trim();
      const price = document.getElementById("giftPrice").value.trim();
      const description = document.getElementById("giftDescription").value.trim();
      const currency = document.getElementById("giftCurrency")?.value || "RUB";

      if (!isValidName(name)) {
        giftStatus.textContent = "❌ Введите название подарка (до 200 символов)";
        giftStatus.className = "form-status error";
        return;
      }
      if (!isValidPrice(price)) {
        giftStatus.textContent = "❌ Цена должна быть числом, например 1500 или 1500.50";
        giftStatus.className = "form-status error";
        return;
      }
      if (!isValidUrl(link)) {
        giftStatus.textContent = "❌ Ссылка должна начинаться с http:// или https://";
        giftStatus.className = "form-status error";
        return;
      }

      giftStatus.textContent = "";
      giftStatus.className = "form-status";

      // при редактировании: если пользователь не выбирал новую картинку,
      // сохраняем ту, что уже была у подарка
      const picToSend = compressedPicData || (editingGiftId ? editingGiftOriginalPic : null);

      try {
        const isEditing = !!editingGiftId;
        const url = isEditing ? `/api/gifts/${editingGiftId}` : "/api/gifts";
        const method = isEditing ? "PUT" : "POST";
        const body = isEditing
          ? {
              name,
              link: link || null,
              pic: picToSend || null,
              price: price ? price.replace(",", ".") : null,
              currency,
              description: description || null
            }
          : {
              wishlist_id: currentGiftWishlistId,
              name,
              link: link || null,
              pic: picToSend || null,
              price: price ? price.replace(",", ".") : null,
              currency,
              description: description || null
            };

        const res = await authFetch(url, {
          method,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body)
        });

        const data = await res.json();

        if (data.ok) {
          giftStatus.textContent = isEditing ? "✅ Сохранено" : "✅ Добавлено";
          giftStatus.className = "form-status success";
          if (currentGiftsContainer) {
            await loadGifts(currentGiftWishlistId, currentGiftsContainer, false);
          }
          setTimeout(closeSheets, 450);
        } else {
          giftStatus.textContent = "❌ " + (data.error || "Ошибка");
          giftStatus.className = "form-status error";
        }
      } catch (err) {
        giftStatus.textContent = "❌ Сетевая ошибка";
        giftStatus.className = "form-status error";
      }
    } finally {
      isSubmittingGift = false;
      addGiftBtn.disabled = false;
    }
  };

  // =========================
   // INIT
  // =========================
  try {
    await auth();
    userPillText.textContent = user.first_name || user.username || "гость";
    await loadWishlists();
    await loadFollowedWishlists();

    window.santa = initSanta({
      authFetch, tg, loadGifts, escapeHtml, formatDateRu, currencySymbol,
      botUsername: BOT_USERNAME
    });
  } catch (e) {
    console.error("AUTH ERROR:", e);
    userPillText.textContent = "нет связи";
    wishlistsList.innerHTML = `
      <div class="empty-state">
        <span class="glyph">⚠️</span>
        <h3>Не удалось загрузить</h3>
        <p>Проверьте соединение. Если включён VPN, попробуйте другой сервер.</p>
        <button class="chip-btn primary" id="retryLoad" style="display:block;float:none;position:static;width:auto;min-width:160px;margin:16px auto 0;">Повторить</button>
      </div>
    `;
    const retry = document.getElementById("retryLoad");
    if (retry) retry.onclick = () => location.reload();
  }

  if (startParam && startParam.startsWith("wishlist_")) {
    const sharedId = startParam.replace("wishlist_", "");
    await showSharedWishlist(sharedId);
  }

  if (startParam && startParam.startsWith("santa_") && window.santa) {
    await window.santa.joinByCode(startParam.replace("santa_", ""));
  }

});