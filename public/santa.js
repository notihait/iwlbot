// =========================
// ТАЙНЫЙ САНТА + СЕЗОННЫЙ БАННЕР (мини-апп)
// Подключается ДО app.js. Инициализируется из app.js: window.initSanta({...})
// =========================
(function () {
  const CURRENCIES = ["RUB", "USD", "EUR", "UAH", "KZT", "BYN"];

  const ERRORS = {
    "event not found": "Игра не найдена. Проверь код.",
    "already drawn": "Жеребьёвка уже проведена.",
    "forbidden": "Это может сделать только создатель игры.",
    "need at least 3 participants": "Для жеребьёвки нужно минимум 3 участника.",
    "not drawn yet": "Жеребьёвка ещё не проведена.",
    "title required": "Введи название игры.",
    "title too long": "Название слишком длинное.",
    "exchange_date must be YYYY-MM-DD": "Неверный формат даты.",
    "owner cannot leave": "Создатель не может выйти из игры — можно только удалить её.",
    "not a participant": "Ты не участник этой игры."
  };

  const SANTA_ICON = `
    <svg width="28" height="28" viewBox="0 0 32 32" aria-hidden="true">
      <rect x="9" y="16" width="14" height="9" rx="4" fill="#fde2c8"/>
      <path d="M7 19 C7 28 11 30.5 16 30.5 C21 30.5 25 28 25 19 C23 22.3 20 23 16 23 C12 23 9 22.3 7 19 Z"
            fill="#fff" stroke="#dc2626" stroke-width="1.4" stroke-linejoin="round"/>
      <path d="M7 14 C7 8 11 4 17 4 C20 4 23 5.5 25 8 L25 14 Z" fill="#dc2626"/>
      <rect x="5" y="13" width="22" height="4.5" rx="2.25" fill="#fff" stroke="#dc2626" stroke-width="1.4"/>
      <circle cx="26" cy="7.5" r="2.6" fill="#fff" stroke="#dc2626" stroke-width="1.4"/>
      <circle cx="13.2" cy="20" r="0.9" fill="#1f2937"/>
      <circle cx="18.8" cy="20" r="0.9" fill="#1f2937"/>
      <circle cx="16" cy="21.4" r="1.2" fill="#f87171"/>
    </svg>`;

  const CSS = `
    .santa-fab { position: fixed; right: 22px; bottom: 96px; width: 44px; height: 44px; border-radius: 50%;
      border: 2px solid #dc2626; background: #fff; display: flex; align-items: center; justify-content: center;
      box-shadow: 0 4px 14px rgba(220,38,38,.3); cursor: pointer; padding: 0; z-index: 40; }
    .santa-fab:active { transform: scale(.94); }

    .santa-banner { position: relative; display: flex; align-items: center; gap: 12px; margin: 0 0 16px;
      padding: 14px 16px; border-radius: 18px; color: #fff; overflow: hidden;
      background:
        radial-gradient(circle at 12% 30%, rgba(255,255,255,.25) 0 2px, transparent 3px),
        radial-gradient(circle at 70% 20%, rgba(255,255,255,.2) 0 2px, transparent 3px),
        radial-gradient(circle at 88% 75%, rgba(255,255,255,.25) 0 2px, transparent 3px),
        radial-gradient(circle at 40% 85%, rgba(255,255,255,.18) 0 2px, transparent 3px),
        linear-gradient(135deg, #b91c1c 0%, #8b5cf6 100%); }
    .santa-banner-text { flex: 1; min-width: 0; }
    .santa-banner-title { font-weight: 700; font-size: 16px; line-height: 1.25; }
    .santa-banner-sub { font-size: 13px; opacity: .92; margin-top: 3px; line-height: 1.3; }
    .santa-banner-cta { flex-shrink: 0; border: 0; border-radius: 12px; padding: 9px 12px; font-size: 14px;
      font-weight: 600; background: #fff; color: #b91c1c; cursor: pointer; }
    .santa-banner-close { position: absolute; top: 6px; right: 8px; border: 0; background: transparent;
      color: rgba(255,255,255,.85); font-size: 15px; width: 28px; height: 28px; cursor: pointer; }

    .santa-badge { display: inline-block; font-size: 12px; padding: 2px 8px; border-radius: 10px; background: #ede9fe; color: #6d28d9; }
    .santa-badge.drawn { background: #dcfce7; color: #166534; }
    .santa-modal { position: fixed; inset: 0; z-index: 500; display: none; }
    .santa-modal.open { display: block; }
    .santa-backdrop { position: absolute; inset: 0; background: rgba(0,0,0,.45); }
    .santa-panel { position: absolute; left: 0; right: 0; bottom: 0; max-height: 92vh; overflow-y: auto;
      background: #fff; color: #1a1a1a; border-radius: 20px 20px 0 0; padding: 20px 16px 28px; box-sizing: border-box; }
    .santa-panel h2 { margin: 0 0 4px; font-size: 20px; padding-right: 36px; }
    .santa-close { position: absolute; top: 12px; right: 14px; border: 0; background: #f3f4f6; width: 32px; height: 32px;
      border-radius: 16px; font-size: 16px; cursor: pointer; }
    .santa-back { border: 0; background: transparent; color: #6d28d9; font-size: 14px; font-weight: 600;
      padding: 0 0 10px; cursor: pointer; }
    .santa-meta { color: #6b7280; font-size: 14px; margin: 4px 0 14px; display: flex; gap: 10px; flex-wrap: wrap; align-items: center; }
    .santa-block { border: 1px solid #e5e7eb; border-radius: 14px; padding: 12px; margin-bottom: 12px; }
    .santa-block h4 { margin: 0 0 8px; font-size: 15px; }
    .santa-input { width: 100%; box-sizing: border-box; padding: 10px 12px; border: 1.5px solid #e5e7eb; border-radius: 12px;
      font-size: 16px; margin-bottom: 10px; background: #fff; color: #1a1a1a; }
    .santa-row { display: flex; gap: 8px; }
    .santa-row > * { flex: 1; }
    .santa-btn { border: 0; border-radius: 12px; padding: 12px 14px; font-size: 15px; font-weight: 600; cursor: pointer;
      background: #8b5cf6; color: #fff; width: 100%; }
    .santa-btn.secondary { background: #ede9fe; color: #6d28d9; }
    .santa-btn.danger { background: #fee2e2; color: #b91c1c; margin-top: 12px; }
    .santa-btn[disabled] { opacity: .6; }
    .santa-plist { list-style: none; margin: 0; padding: 0; }
    .santa-plist li { padding: 6px 0; border-bottom: 1px solid #f3f4f6; font-size: 15px; }
    .santa-plist li:last-child { border-bottom: 0; }
    .santa-target { text-align: center; padding: 8px 0 4px; }
    .santa-target .name { font-size: 20px; font-weight: 700; margin: 6px 0 12px; }
    .santa-invite { word-break: break-all; font-size: 13px; color: #6b7280; margin-bottom: 8px; }

    .santa-current { display: flex; align-items: center; gap: 12px; margin: 0 0 16px; padding: 12px 14px;
      border-radius: 16px; border: 1.5px solid #fecaca; background: #fff5f5; color: #1a1a1a; cursor: pointer; }
    .santa-current:active { transform: scale(.99); }
    .santa-current-ico { font-size: 26px; line-height: 1; }
    .santa-current-text { flex: 1; min-width: 0; }
    .santa-current-title { font-weight: 700; font-size: 15px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .santa-current-sub { font-size: 13px; color: #6b7280; margin-top: 2px; }
    .santa-current-arrow { color: #b91c1c; font-size: 18px; }

    .santa-empty-wl { text-align: center; padding: 6px 4px 2px; }
    .santa-empty-wl-ico { font-size: 34px; line-height: 1; margin-bottom: 6px; }
    .santa-empty-wl-title { font-weight: 700; font-size: 16px; margin-bottom: 4px; }
    .santa-empty-wl-text { font-size: 14px; color: #6b7280; margin-bottom: 12px; line-height: 1.35; }
  `;

  function pluralDays(n) {
    const m10 = n % 10, m100 = n % 100;
    if (m10 === 1 && m100 !== 11) return "день";
    if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return "дня";
    return "дней";
  }

  function seasonInfo() {
    const now = new Date();
    const y = now.getFullYear(), m = now.getMonth(), d = now.getDate();

    if ((m === 10 && d >= 15) || m === 11) {
      const days = Math.round((new Date(y + 1, 0, 1) - new Date(y, m, d)) / 86400000);
      return {
        key: "ny_" + y,
        title: `🎄 До Нового года ${days} ${pluralDays(days)}`,
        sub: "Составь вишлист и сыграй в Тайного Санту",
        cta: true
      };
    }
    if (m === 0 && d <= 10) {
      return {
        key: "ny_" + (y - 1),
        title: "🎉 С Новым годом!",
        sub: "Пусть все желания из вишлистов сбываются",
        cta: false
      };
    }
    return null;
  }

  window.initSanta = function (ctx) {
    const { authFetch, tg, loadGifts, escapeHtml, formatDateRu, currencySymbol, botUsername } = ctx;

    const styleEl = document.createElement("style");
    styleEl.textContent = CSS;
    document.head.appendChild(styleEl);

    const modal = document.createElement("div");
    modal.className = "santa-modal";
    modal.innerHTML = `<div class="santa-backdrop"></div><div class="santa-panel"><button class="santa-close" aria-label="Закрыть">✕</button><div class="santa-body"></div></div>`;
    document.body.appendChild(modal);
    const bodyEl = modal.querySelector(".santa-body");
    modal.querySelector(".santa-backdrop").onclick = closeModal;
    modal.querySelector(".santa-close").onclick = closeModal;

    function openModal(html) {
      bodyEl.innerHTML = html;
      modal.classList.add("open");
      modal.querySelector(".santa-panel").scrollTop = 0;
    }
    function closeModal() {
      modal.classList.remove("open");
      bodyEl.innerHTML = "";
      refreshCurrent();
    }
    function wireBack() {
      const b = bodyEl.querySelector("#sBack");
      if (b) b.onclick = showHome;
    }

    async function api(url, method = "GET", body) {
      const opts = { method };
      if (body !== undefined) {
        opts.headers = { "Content-Type": "application/json" };
        opts.body = JSON.stringify(body);
      }
      const res = await authFetch(url, opts);
      let data = null;
      try { data = await res.json(); } catch (e) { /* пустой/не-JSON ответ */ }
      return { ok: res.ok && data?.ok !== false, data };
    }

    function errText(data) {
      return ERRORS[data?.error] || data?.error || "Ошибка. Попробуй ещё раз.";
    }

    function notify(msg) {
      if (tg?.showAlert) tg.showAlert(msg);
      else alert(msg);
    }

    function inviteLink(code) {
      return `https://t.me/${botUsername}?startapp=santa_${code}`;
    }

    async function copyText(text) {
      try {
        await navigator.clipboard.writeText(text);
        notify("Скопировано:\n" + text);
      } catch (e) {
        prompt("Скопируй вручную:", text);
      }
    }

    function budgetLine(g) {
      return g.budget ? `💰 ${escapeHtml(g.budget)} ${currencySymbol(g.currency)}` : "";
    }

    function statusBadge(g) {
      return g.status === "open"
        ? `<span class="santa-badge">набор участников</span>`
        : `<span class="santa-badge drawn">жеребьёвка проведена</span>`;
    }

    // ---------- очередь всплывающих окон ----------
    let popupBusy = false;
    const popupQueue = [];
    function popup(params, cb) {
      if (!tg?.showPopup) return;
      if (popupBusy) { popupQueue.push([params, cb]); return; }
      popupBusy = true;
      try {
        tg.showPopup(params, (id) => {
          popupBusy = false;
          try { if (cb) cb(id); } finally {
            const next = popupQueue.shift();
            if (next) setTimeout(() => popup(next[0], next[1]), 300);
          }
        });
      } catch (e) {
        popupBusy = false;
      }
    }

    // ---------- универсальное подтверждение ----------
    function askConfirm({ title, message, okText }, onYes) {
      if (tg?.showPopup) {
        popup({
          title, message,
          buttons: [
            { id: "cancel", type: "cancel" },
            { id: "ok", type: "destructive", text: okText }
          ]
        }, (id) => { if (id === "ok") onYes(); });
      } else if (confirm(title + "\n" + message)) {
        onYes();
      }
    }

    // ---------- главный экран ----------
    function showHome() {
      openModal(`
        <h2>🎅 Тайный Санта</h2>
        <div class="santa-meta">Анонимный обмен подарками с друзьями</div>
        <div class="santa-row" style="margin-bottom:14px">
          <button class="santa-btn" id="sNew">+ Создать игру</button>
          <button class="santa-btn secondary" id="sJoinOpen">🔑 Вступить по коду</button>
        </div>
        <div id="santaList"><div class="gifts-empty">Загрузка…</div></div>
      `);
      bodyEl.querySelector("#sNew").onclick = renderCreate;
      bodyEl.querySelector("#sJoinOpen").onclick = () => renderJoin();
      loadMine();
    }

    async function loadMine() {
      const { data } = await api("/api/santa/mine");
      const listEl = bodyEl.querySelector("#santaList");
      if (!listEl) return;
      if (!Array.isArray(data) || data.length === 0) {
        listEl.innerHTML = `<div class="gifts-empty">Пока нет игр. Создай свою или вступи по коду 🎄</div>`;
        return;
      }
      listEl.innerHTML = data.map((g) => {
        const dateStr = formatDateRu(g.exchange_date);
        return `
          <div class="tag-card santa-card" data-id="${g.id}">
            <div class="tag-card-head">
              <div class="tag-card-title">🎅 ${escapeHtml(g.title)}</div>
              <div class="tag-date ${dateStr ? "" : "no-date"}">${dateStr ? "📅 " + dateStr : "без даты"}</div>
            </div>
            <div class="santa-meta">${statusBadge(g)} ${budgetLine(g)}</div>
          </div>`;
      }).join("");
      listEl.querySelectorAll(".santa-card").forEach((el) => {
        el.onclick = () => openGame(el.dataset.id);
      });
    }

    // ---------- создание ----------
    function renderCreate() {
      openModal(`
        <button class="santa-back" id="sBack">← Назад</button>
        <h2>Новая игра</h2>
        <div class="santa-meta">Тайный Санта</div>
        <input class="santa-input" id="sTitle" placeholder="Название, например «Новый год в офисе»" maxlength="200">
        <input class="santa-input" id="sDate" type="date">
        <div class="santa-row">
          <input class="santa-input" id="sBudget" type="text" inputmode="numeric" placeholder="Бюджет">
          <select class="santa-input" id="sCurrency">
            ${CURRENCIES.map((c) => `<option value="${c}">${c} ${currencySymbol(c)}</option>`).join("")}
          </select>
        </div>
        <div class="form-status" id="sStatus"></div>
        <button class="santa-btn" id="sCreate">Создать игру</button>
      `);
      wireBack();

      let busy = false;
      bodyEl.querySelector("#sCreate").onclick = async (e) => {
        if (busy) return;
        const status = bodyEl.querySelector("#sStatus");
        const title = bodyEl.querySelector("#sTitle").value.trim();
        const date = bodyEl.querySelector("#sDate").value;
        const budgetRaw = bodyEl.querySelector("#sBudget").value.trim();
        const currency = bodyEl.querySelector("#sCurrency").value;

        if (!title || title.length > 200) { status.textContent = "❌ Введи название (до 200 символов)"; status.className = "form-status error"; return; }
        if (!/^[1-9]\d*$/.test(budgetRaw)) { status.textContent = "❌ Бюджет — целое число больше нуля"; status.className = "form-status error"; return; }

        busy = true;
        e.target.disabled = true;
        const { ok, data } = await api("/api/santa", "POST", {
          title, exchange_date: date || null, budget: Number(budgetRaw), currency
        });
        busy = false;
        e.target.disabled = false;

        if (!ok) { status.textContent = "❌ " + errText(data); status.className = "form-status error"; return; }
        openGame(data.id);
      };
    }

    // ---------- вступление ----------
    function renderJoin(prefill = "") {
      openModal(`
        <button class="santa-back" id="sBack">← Назад</button>
        <h2>Вступить в игру</h2>
        <div class="santa-meta">Введи код приглашения</div>
        <input class="santa-input" id="sCode" placeholder="Код" value="${escapeHtml(prefill)}" autocapitalize="off" autocomplete="off">
        <div class="form-status" id="sStatus"></div>
        <button class="santa-btn" id="sJoin">Вступить</button>
      `);
      wireBack();
      bodyEl.querySelector("#sJoin").onclick = (e) => {
        const code = bodyEl.querySelector("#sCode").value.trim();
        if (!code) return;
        joinByCode(code, e.target);
      };
    }

    async function joinByCode(code, btn) {
      if (btn) btn.disabled = true;
      const { ok, data } = await api(`/api/santa/join/${encodeURIComponent(code)}`, "POST", {});
      if (btn) btn.disabled = false;

      if (!ok) {
        const status = bodyEl.querySelector("#sStatus");
        if (status && modal.classList.contains("open")) {
          status.textContent = "❌ " + errText(data);
          status.className = "form-status error";
        } else {
          notify(errText(data));
        }
        return;
      }
      openGame(data.id);
    }

    // ---------- экран игры ----------
    async function openGame(id) {
      openModal(`<button class="santa-back" id="sBack">← К списку</button><div class="gifts-empty">Загрузка…</div>`);
      wireBack();

      const { ok, data: g } = await api(`/api/santa/${id}`);
      if (!ok || !g) {
        openModal(`<button class="santa-back" id="sBack">← К списку</button><h2>Не получилось 😕</h2><div class="santa-meta">${escapeHtml(errText(g))}</div>`);
        wireBack();
        return;
      }

      const isOpen = g.status === "open";
      const dateStr = formatDateRu(g.exchange_date);
      const participants = g.participants || [];

      let html = `
        <button class="santa-back" id="sBack">← К списку</button>
        <h2>🎅 ${escapeHtml(g.title)}</h2>
        <div class="santa-meta">
          ${statusBadge(g)}
          ${dateStr ? `<span>📅 ${dateStr}</span>` : ""}
          ${budgetLine(g) ? `<span>${budgetLine(g)}</span>` : ""}
        </div>
      `;

      if (isOpen && g.invite_code) {
        html += `
          <div class="santa-block">
            <h4>Пригласить друзей</h4>
            <div class="santa-invite">${escapeHtml(inviteLink(g.invite_code))}</div>
            <div class="santa-row">
              <button class="santa-btn secondary" id="sCopyLink">🔗 Ссылка</button>
              <button class="santa-btn secondary" id="sCopyCode">Код: ${escapeHtml(g.invite_code)}</button>
            </div>
          </div>`;
      }

      html += `
        <div class="santa-block">
          <h4>Участники (${participants.length})</h4>
          <ul class="santa-plist">
            ${participants.map((p) => `<li>${escapeHtml(p.first_name || "Без имени")}</li>`).join("")}
          </ul>
        </div>`;

      if (isOpen) {
        html += `
          <div class="santa-block">
            <h4>Мой вишлист для Санты</h4>
            <select class="santa-input" id="sWishSelect"><option value="">Загрузка…</option></select>
            <div class="form-status" id="sWishStatus"></div>
            <button class="santa-btn secondary" id="sWishSave">Прикрепить вишлист</button>
          </div>`;
        if (g.is_owner) {
          html += `<button class="santa-btn" id="sDraw">🎲 Провести жеребьёвку</button>`;
        } else {
          html += `<div class="santa-meta">Жеребьёвку проведёт создатель игры.</div>`;
        }
      } else {
        html += `
          <div class="santa-block" id="sTargetBlock">
            <h4>Тебе выпал(а)</h4>
            <div class="gifts-empty">Загрузка…</div>
          </div>`;
      }

      // выйти / удалить
      if (g.is_owner) {
        html += `<button class="santa-btn danger" id="sDelete">🗑 Удалить игру</button>`;
      } else if (isOpen) {
        html += `<button class="santa-btn danger" id="sLeave">🚪 Покинуть игру</button>`;
      }

      openModal(html);
      wireBack();

      const copyLink = bodyEl.querySelector("#sCopyLink");
      if (copyLink) copyLink.onclick = () => copyText(inviteLink(g.invite_code));
      const copyCode = bodyEl.querySelector("#sCopyCode");
      if (copyCode) copyCode.onclick = () => copyText(g.invite_code);

      const delBtn = bodyEl.querySelector("#sDelete");
      if (delBtn) delBtn.onclick = () => confirmDelete(g);
      const leaveBtn = bodyEl.querySelector("#sLeave");
      if (leaveBtn) leaveBtn.onclick = () => confirmLeave(g);

      if (isOpen) {
        await setupWishlistPicker(g);
        const drawBtn = bodyEl.querySelector("#sDraw");
        if (drawBtn) drawBtn.onclick = () => confirmDraw(g);
      } else {
        await renderTarget(g);
      }
    }

    // ---------- нет ни одного вишлиста: предлагаем создать ----------
    const promptedGames = new Set();
    let pendingAttachGameId = null;

    // Когда человек создал вишлист (список на главном экране обновился),
    // предлагаем сразу вернуться в игру и прикрепить его.
    function watchWishlistCreated() {
      const list = document.getElementById("wishlistsList");
      if (!list) return;
      new MutationObserver(() => {
        if (!pendingAttachGameId) return;
        if (!list.querySelector(".tag-card")) return;
        const gameId = pendingAttachGameId;
        pendingAttachGameId = null;
        setTimeout(() => {
          const msg = "Теперь прикрепи его к игре, чтобы твой Санта увидел, что тебе подарить.";
          if (tg?.showPopup) {
            popup({
              title: "Вишлист создан 🎉",
              message: msg,
              buttons: [
                { id: "go", type: "default", text: "Прикрепить" },
                { id: "later", type: "cancel" }
              ]
            }, (id) => { if (id === "go") openGame(gameId); });
          } else if (confirm("Вишлист создан! " + msg)) {
            openGame(gameId);
          }
        }, 600);
      }).observe(list, { childList: true });
    }

    function goCreateWishlist(gameId) {
      pendingAttachGameId = gameId || null;
      closeModal();
      if (typeof ctx.openCreateWishlist === "function") { ctx.openCreateWishlist(); return; }
      const fab = document.getElementById("fabCreate");
      if (fab) fab.click();
    }

    function renderNoWishlist(g) {
      const select = bodyEl.querySelector("#sWishSelect");
      const block = select ? select.closest(".santa-block") : null;
      if (block) {
        block.innerHTML = `
          <h4>Мой вишлист для Санты</h4>
          <div class="santa-empty-wl">
            <div class="santa-empty-wl-ico">🎁</div>
            <div class="santa-empty-wl-title">Ты в игре! Осталось два шага</div>
            <div class="santa-empty-wl-text">1. Создай вишлист.<br>2. Вернись сюда и прикрепи его: Санта увидит, что тебе подарить.</div>
            <button class="santa-btn" id="sCreateWl">+ Создать вишлист</button>
          </div>`;
        block.querySelector("#sCreateWl").onclick = () => goCreateWishlist(g.id);
      }

      // всплывающее окно: один раз за сеанс для каждой игры
      if (promptedGames.has(g.id)) return;
      promptedGames.add(g.id);

      const msg = "Ты в игре! Чтобы Санта знал, что тебе подарить, сначала создай вишлист, а потом прикрепи его к игре. Это займёт минуту.";
      if (tg?.showPopup) {
        popup({
          title: "Сначала нужен вишлист 🎁",
          message: msg,
          buttons: [
            { id: "create", type: "default", text: "Создать вишлист" },
            { id: "later", type: "cancel" }
          ]
        }, (id) => { if (id === "create") goCreateWishlist(g.id); });
      } else if (confirm(msg + "\n\nСоздать вишлист сейчас?")) {
        goCreateWishlist(g.id);
      }
    }

    // ---------- выбор вишлиста ----------
    async function setupWishlistPicker(g) {
      const select = bodyEl.querySelector("#sWishSelect");
      const status = bodyEl.querySelector("#sWishStatus");
      const saveBtn = bodyEl.querySelector("#sWishSave");
      if (!select) return;

      const { data } = await api("/api/wishlists");
      if (!Array.isArray(data) || data.length === 0) {
        renderNoWishlist(g);
        return;
      }
      select.innerHTML = `<option value="">— выбери вишлист —</option>` +
        data.map((w) => `<option value="${w.id}">${escapeHtml(w.title)}</option>`).join("");

      if (g.my_wishlist_id && data.some((w) => String(w.id) === String(g.my_wishlist_id))) {
        select.value = String(g.my_wishlist_id);
        status.textContent = "✅ Вишлист прикреплён";
        status.className = "form-status success";
        saveBtn.textContent = "Сменить вишлист";
      }

      saveBtn.onclick = async () => {
        const wid = select.value;
        if (!wid) { status.textContent = "❌ Выбери вишлист"; status.className = "form-status error"; return; }
        saveBtn.disabled = true;
        const res = await api(`/api/santa/${g.id}/wishlist`, "PUT", { wishlist_id: Number(wid) });
        saveBtn.disabled = false;
        if (res.ok) { status.textContent = "✅ Вишлист прикреплён"; status.className = "form-status success"; saveBtn.textContent = "Сменить вишлист"; maybeAskNotifications(true); }
        else { status.textContent = "❌ " + errText(res.data); status.className = "form-status error"; }
      };
    }

    // ---------- жеребьёвка / выход / удаление ----------
    function confirmDraw(g) {
      askConfirm({
        title: "Провести жеребьёвку?",
        message: "После этого новые участники вступить не смогут, а пары изменить нельзя.",
        okText: "Провести"
      }, async () => {
        const btn = bodyEl.querySelector("#sDraw");
        if (btn) btn.disabled = true;
        const { ok, data } = await api(`/api/santa/${g.id}/draw`, "POST", {});
        if (!ok) { if (btn) btn.disabled = false; notify(errText(data)); return; }
        openGame(g.id);
      });
    }

    function confirmLeave(g) {
      askConfirm({
        title: "Покинуть игру?",
        message: "Ты уйдёшь из списка участников. Вернуться можно будет по ссылке.",
        okText: "Покинуть"
      }, async () => {
        const { ok, data } = await api(`/api/santa/${g.id}/leave`, "POST", {});
        if (!ok) { notify(errText(data)); return; }
        showHome();
      });
    }

    function confirmDelete(g) {
      askConfirm({
        title: "Удалить игру?",
        message: "Игра исчезнет у всех участников. Это нельзя отменить.",
        okText: "Удалить"
      }, async () => {
        const { ok, data } = await api(`/api/santa/${g.id}`, "DELETE");
        if (!ok) { notify(errText(data)); return; }
        showHome();
      });
    }

    // ---------- «кому я дарю» ----------
    async function renderTarget(g) {
      const block = bodyEl.querySelector("#sTargetBlock");
      if (!block) return;
      const { ok, data } = await api(`/api/santa/${g.id}/my-target`);
      if (!ok || !data?.receiver) {
        block.innerHTML = `<h4>Тебе выпал(а)</h4><div class="gifts-empty">${escapeHtml(errText(data))}</div>`;
        return;
      }
      block.innerHTML = `
        <div class="santa-target">
          <div>🎁 Ты даришь подарок</div>
          <div class="name">${escapeHtml(data.receiver.first_name || "Без имени")}</div>
        </div>
        <div class="gifts-grid" id="sTargetGifts"></div>
      `;
      const grid = block.querySelector("#sTargetGifts");
      if (data.wishlist_id) {
        await loadGifts(data.wishlist_id, grid, true);
      } else {
        grid.innerHTML = `<div class="gifts-empty">Он(а) пока не прикрепил(а) вишлист 🎈</div>`;
      }
    }

    // ---------- круглая кнопка ----------
    function mountFab() {
      const mainFab = document.getElementById("fabCreate");
      const btn = document.createElement("button");
      btn.className = "santa-fab";
      btn.type = "button";
      btn.setAttribute("aria-label", "Тайный Санта");
      btn.innerHTML = SANTA_ICON;
      btn.onclick = showHome;
      document.body.appendChild(btn);
      if (!mainFab) return;

      let raf = null;
      function place() {
        raf = null;
        const r = mainFab.getBoundingClientRect();
        if (!r.width) return;
        const size = 44;
        btn.style.right = Math.max(0, document.documentElement.clientWidth - r.right + (r.width - size) / 2) + "px";
        btn.style.bottom = Math.max(0, document.documentElement.clientHeight - r.top + 12) + "px";
        const z = parseInt(getComputedStyle(mainFab).zIndex, 10);
        btn.style.zIndex = isNaN(z) ? 40 : z;
      }
      const schedule = () => { if (!raf) raf = requestAnimationFrame(place); };

      place();
      setTimeout(place, 300);
      window.addEventListener("resize", schedule);
      window.addEventListener("scroll", schedule, { passive: true });
      if (tg?.onEvent) tg.onEvent("viewportChanged", schedule);
    }

    // ---------- сезонный баннер (без крестика, пересчитывается каждый день) ----------
    let bannerEl = null;

    function renderBanner() {
      const host = document.getElementById("mainContent");
      if (!host) return;

      const season = seasonInfo();
      if (!season) {
        if (bannerEl) { bannerEl.remove(); bannerEl = null; }
        return;
      }

      if (!bannerEl) {
        bannerEl = document.createElement("div");
        bannerEl.className = "santa-banner";
      }
      bannerEl.innerHTML = `
        <div class="santa-banner-text">
          <div class="santa-banner-title">${escapeHtml(season.title)}</div>
          <div class="santa-banner-sub">${escapeHtml(season.sub)}</div>
        </div>
        ${season.cta ? `<button class="santa-banner-cta">🎅 Играть</button>` : ""}
      `;
      const cta = bannerEl.querySelector(".santa-banner-cta");
      if (cta) cta.onclick = showHome;

      if (!bannerEl.isConnected) host.insertBefore(bannerEl, host.firstChild);
    }

    function mountBanner() {
      renderBanner();
      document.addEventListener("visibilitychange", () => { if (!document.hidden) renderBanner(); });
      window.addEventListener("focus", renderBanner);
      setInterval(renderBanner, 10 * 60 * 1000);
    }

    // ---------- карточка текущей игры над вишлистами ----------
    let currentCard = null;

    function placeCard(host, card) {
      const banner = host.querySelector(".santa-banner");
      if (banner) banner.after(card);
      else host.insertBefore(card, host.firstChild);
    }

    function todayStr() {
      const d = new Date();
      const p = (n) => String(n).padStart(2, "0");
      return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
    }

    async function refreshCurrent() {
      const host = document.getElementById("mainContent");
      if (!host) return;

      const { data } = await api("/api/santa/mine");
      const today = todayStr();
      const games = Array.isArray(data)
        ? data.filter((g) => !g.exchange_date || String(g.exchange_date).slice(0, 10) >= today)
        : [];

      if (games.length === 0) {
        if (currentCard) { currentCard.remove(); currentCard = null; }
        return;
      }

      const g = games[0];
      const dateStr = formatDateRu(g.exchange_date);
      const sub = g.status === "drawn"
        ? (g.target_name ? `🎁 Ты даришь: ${escapeHtml(g.target_name)}` : "Жеребьёвка проведена")
        : "Идёт набор участников";
      const more = games.length > 1 ? ` · ещё игр: ${games.length - 1}` : "";

      if (!currentCard) {
        currentCard = document.createElement("div");
        currentCard.className = "santa-current";
      }
      currentCard.innerHTML = `
        <div class="santa-current-ico">🎅</div>
        <div class="santa-current-text">
          <div class="santa-current-title">${escapeHtml(g.title)}</div>
          <div class="santa-current-sub">${sub}${dateStr ? " · 📅 " + escapeHtml(dateStr) : ""}${more}</div>
        </div>
        <div class="santa-current-arrow">›</div>
      `;
      currentCard.onclick = () => (games.length > 1 ? showHome() : openGame(g.id));

      if (!currentCard.isConnected) placeCard(host, currentCard);
    }

    // ---------- разрешение на сообщения от бота ----------
    function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
    function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* хранилище недоступно */ } }

    function maybeAskNotifications(force) {
      if (!tg?.requestWriteAccess || !tg?.showPopup) return;
      if (tg.isVersionAtLeast && !tg.isVersionAtLeast("6.9")) return;
      if (tg.initDataUnsafe?.user?.allows_write_to_pm === true) return;
      if (lsGet("iwl_notif_granted")) return;

      const last = Number(lsGet("iwl_notif_ts") || 0);
      if (Date.now() - last < 7 * 24 * 3600 * 1000) return; // не чаще раза в неделю
      if (!force && modal.classList.contains("open")) return;

      lsSet("iwl_notif_ts", String(Date.now()));
      popup({
        title: "Уведомления 🔔",
        message: "Разрешите боту писать вам: сообщим, когда друг забронирует подарок из вашего вишлиста, когда обновится список, на который вы подписаны, и когда пройдёт жеребьёвка в «Тайном Санте».",
        buttons: [
          { id: "allow", type: "default", text: "Разрешить" },
          { id: "later", type: "cancel" }
        ]
      }, (id) => {
        if (id !== "allow") return;
        tg.requestWriteAccess((allowed) => { if (allowed) lsSet("iwl_notif_granted", "1"); });
      });
    }

    mountBanner();
    mountFab();
    refreshCurrent();
    watchWishlistCreated();
    setTimeout(() => maybeAskNotifications(false), 4000);

    return { open: showHome, joinByCode: (code) => joinByCode(code) };
  };
})();