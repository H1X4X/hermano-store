/* ==========================================================================
   HERMANØ — Tableau de bord commandes
   ========================================================================== */

(() => {
  "use strict";

  const DB = window.HermanoDB;

  const STATUS = {
    new: { label: "Nouvelle", cls: "status-new" },
    confirmed: { label: "Confirmée", cls: "status-confirmed" },
    shipped: { label: "Expédiée", cls: "status-shipped" },
    delivered: { label: "Livrée", cls: "status-delivered" },
    cancelled: { label: "Annulée", cls: "status-cancelled" }
  };

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  const esc = (value) =>
    String(value == null ? "" : value).replace(/[&<>"']/g, (char) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    }[char]));

  const money = (value) =>
    new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 0 }).format(
      Number(value) || 0
    ) + " DH";

  const orderNo = (value) =>
    "#HM-" + String(Number(value) || 0).padStart(4, "0");

  const dateShort = new Intl.DateTimeFormat("fr-FR", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit"
  });

  const dateLong = new Intl.DateTimeFormat("fr-FR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  });

  const timeShort = new Intl.DateTimeFormat("fr-FR", {
    hour: "2-digit",
    minute: "2-digit"
  });

  const formatDate = (value) => {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? "—" : dateShort.format(date);
  };

  const formatLongDate = (value) => {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? "—" : dateLong.format(date);
  };

  const itemsOf = (order) => {
    if (Array.isArray(order.items)) return order.items;
    if (typeof order.items === "string") {
      try {
        return JSON.parse(order.items);
      } catch (error) {
        return [];
      }
    }
    return [];
  };

  const waPhone = (phone) => {
    let value = String(phone || "").replace(/[^\d+]/g, "");
    if (value.startsWith("+")) value = value.slice(1);
    if (value.startsWith("00")) value = value.slice(2);
    if (value.startsWith("0")) value = "212" + value.slice(1);
    return value;
  };

  const els = {
    setup: $("#setupScreen"),
    login: $("#loginScreen"),
    dashboard: $("#dashboard"),
    loginForm: $("#loginForm"),
    loginBtn: $("#loginBtn"),
    loginError: $("#loginError"),
    adminEmail: $("#adminEmail"),
    logoutBtn: $("#logoutBtn"),
    refreshBtn: $("#refreshBtn"),
    exportBtn: $("#exportBtn"),
    lastSync: $("#lastSync"),
    ordersSummary: $("#ordersSummary"),
    navNewCount: $("#navNewCount"),
    statNew: $("#statNew"),
    statConfirmed: $("#statConfirmed"),
    statDelivered: $("#statDelivered"),
    statRevenue: $("#statRevenue"),
    tabs: $("#statusTabs"),
    search: $("#searchInput"),
    table: $(".admin-table"),
    body: $("#ordersBody"),
    empty: $("#ordersEmpty"),
    modal: $("#orderModal"),
    detail: $("#orderDetail"),
    toast: $("#adminToast")
  };

  const state = {
    session: null,
    orders: [],
    filter: "all",
    search: "",
    selectedId: null,
    loading: false,
    lastSync: null,
    lastFocus: null
  };

  let toastTimer = null;
  let refreshTimer = null;

  /* ----------------------------- UI utils ----------------------------- */

  function showScreen(name) {
    els.setup.hidden = name !== "setup";
    els.login.hidden = name !== "login";
    els.dashboard.hidden = name !== "dashboard";
  }

  function showToast(message) {
    els.toast.textContent = message;
    els.toast.classList.add("show");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => {
      els.toast.classList.remove("show");
    }, 3000);
  }

  /* ----------------------------- Données ----------------------------- */

  function statusBadge(status) {
    const meta = STATUS[status] || { label: status, cls: "" };
    return `<span class="status ${meta.cls}">${esc(meta.label)}</span>`;
  }

  function filteredOrders() {
    const query = state.search.trim().toLowerCase();

    return state.orders.filter((order) => {
      if (state.filter !== "all" && order.status !== state.filter) return false;
      if (!query) return true;

      const haystack = [
        orderNo(order.order_no),
        order.customer_name,
        order.phone,
        order.city,
        order.address,
        ...itemsOf(order).map((item) => item.name)
      ]
        .join(" ")
        .toLowerCase();

      return haystack.includes(query);
    });
  }

  function renderStats() {
    const count = (status) =>
      state.orders.filter((order) => order.status === status).length;

    const revenue = state.orders
      .filter((order) => order.status === "delivered")
      .reduce((sum, order) => sum + (Number(order.subtotal) || 0), 0);

    els.statNew.textContent = count("new");
    els.statConfirmed.textContent = count("confirmed");
    els.statDelivered.textContent = count("delivered");
    els.statRevenue.textContent = money(revenue);
    els.navNewCount.textContent = count("new");

    const total = state.orders.length;
    els.ordersSummary.textContent = `${total} demande${total > 1 ? "s" : ""}`;
    els.lastSync.textContent = state.lastSync
      ? `Maj ${timeShort.format(state.lastSync)}`
      : "";
  }

  function orderRow(order) {
    const items = itemsOf(order);
    const count = items.reduce((sum, item) => sum + (Number(item.qty) || 0), 0);
    const summary = items
      .map((item) => `${item.name} · ${item.size} ×${item.qty}`)
      .join(" · ");

    return `
      <tr data-id="${esc(order.id)}">
        <td data-label="N° / Date">
          <div class="order-no">
            <strong>${orderNo(order.order_no)}</strong>
            <span>${formatDate(order.created_at)}</span>
          </div>
        </td>
        <td data-label="Client">
          <div class="order-client">
            <strong>${esc(order.customer_name)}</strong>
            <span>${esc(order.phone)} · ${esc(order.city)}</span>
          </div>
        </td>
        <td data-label="Articles">
          <div class="order-items">
            <strong>${count} article${count > 1 ? "s" : ""}</strong>
            <span>${esc(summary)}</span>
          </div>
        </td>
        <td data-label="Total"><span class="order-total">${money(order.subtotal)}</span></td>
        <td data-label="Statut">${statusBadge(order.status)}</td>
        <td data-label="">
          <button class="order-open" type="button" data-open-order="${esc(order.id)}">Voir</button>
        </td>
      </tr>`;
  }

  function renderList() {
    const list = filteredOrders();

    els.body.innerHTML = list.map(orderRow).join("");
    els.empty.hidden = list.length > 0;
    els.table.hidden = list.length === 0;
  }

  function render() {
    renderStats();
    renderList();
  }

  /* ----------------------------- Chargement ----------------------------- */

  async function loadOrders({ silent = false } = {}) {
    if (state.loading || !state.session) return;

    state.loading = true;
    els.refreshBtn.disabled = true;

    try {
      const orders = await DB.listOrders(state.session);
      state.orders = Array.isArray(orders) ? orders : [];
      state.lastSync = new Date();
      render();

      if (!silent) {
        const total = state.orders.length;
        showToast(`${total} commande${total > 1 ? "s" : ""} chargée${total > 1 ? "s" : ""}`);
      }
    } catch (error) {
      if (error.status === 401 || error.status === 403) {
        await expireSession();
        return;
      }
      showToast("Impossible de charger les commandes");
      console.error(error);
    } finally {
      state.loading = false;
      els.refreshBtn.disabled = false;
    }
  }

  async function expireSession() {
    state.session = null;
    state.orders = [];
    await DB.signOut();
    showScreen("login");
    showToast("Session expirée — reconnecte-toi");
  }

  function startAutoRefresh() {
    window.clearInterval(refreshTimer);
    refreshTimer = window.setInterval(() => {
      if (!document.hidden && state.session && !state.loading) {
        loadOrders({ silent: true });
      }
    }, 30000);
  }

  /* ----------------------------- Fiche ----------------------------- */

  function openOrder(id) {
    const order = state.orders.find((entry) => entry.id === id);
    if (!order) return;

    state.selectedId = id;
    state.lastFocus = document.activeElement;
    renderOrderDetail(order);

    els.modal.classList.add("open");
    els.modal.setAttribute("aria-hidden", "false");
    document.body.classList.add("admin-modal-open");

    window.setTimeout(() => {
      const close = $(".admin-modal-close", els.modal);
      if (close) close.focus({ preventScroll: true });
    }, 80);
  }

  function closeOrder() {
    if (!els.modal.classList.contains("open")) return;

    els.modal.classList.remove("open");
    els.modal.setAttribute("aria-hidden", "true");
    document.body.classList.remove("admin-modal-open");

    if (state.lastFocus && document.contains(state.lastFocus)) {
      state.lastFocus.focus({ preventScroll: true });
    }

    state.selectedId = null;
    state.lastFocus = null;
  }

  function renderOrderDetail(order) {
    const items = itemsOf(order);
    const phone = waPhone(order.phone);

    const itemRows = items
      .map(
        (item) => `
        <tr>
          <td>
            ${esc(item.name)}
            <small>${esc(item.variant)} · Taille ${esc(item.size)}</small>
          </td>
          <td>×${esc(item.qty)}</td>
          <td>${money(item.line_total)}</td>
        </tr>`
      )
      .join("");

    const statusButtons = Object.entries(STATUS)
      .map(
        ([key, meta]) => `
        <button class="status-btn ${order.status === key ? "is-active" : ""}"
          type="button" data-set-status="${key}" ${order.status === key ? "disabled" : ""}>
          ${esc(meta.label)}
        </button>`
      )
      .join("");

    els.detail.innerHTML = `
      <div class="detail-head">
        <div>
          <span class="detail-no">Commande ${orderNo(order.order_no)}</span>
          <h2 class="detail-title" id="orderModalTitle">${esc(order.customer_name)}</h2>
          <span class="detail-date">${formatLongDate(order.created_at)}</span>
        </div>
        ${statusBadge(order.status)}
      </div>

      <div class="detail-grid">
        <div class="detail-block">
          <span class="detail-label">Téléphone</span>
          <div class="detail-value"><a href="tel:${esc(order.phone)}">${esc(order.phone)}</a></div>
        </div>
        <div class="detail-block">
          <span class="detail-label">Ville</span>
          <div class="detail-value">${esc(order.city)}</div>
        </div>
        <div class="detail-block detail-block-wide">
          <span class="detail-label">Adresse</span>
          <div class="detail-value">${esc(order.address)}</div>
        </div>
      </div>

      ${
        order.notes
          ? `<div class="detail-note"><strong>Note client :</strong> ${esc(order.notes)}</div>`
          : ""
      }

      <table class="detail-items">
        <thead>
          <tr><th>Article</th><th>Qté</th><th>Total</th></tr>
        </thead>
        <tbody>${itemRows}</tbody>
      </table>

      <div class="detail-total">
        <span>Sous-total</span>
        <strong>${money(order.subtotal)}</strong>
      </div>

      <div class="detail-actions">
        <a class="detail-wa" href="https://wa.me/${esc(phone)}" target="_blank" rel="noopener">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a9 9 0 0 0-7.8 13.5L3 21l4.6-1.2A9 9 0 1 0 12 3Z" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M8.6 8.4c.3-.6.6-.6.9-.6h.6c.2 0 .5 0 .7.5l.7 1.6c.1.3 0 .5-.1.7l-.5.6c-.2.2-.2.4-.1.6.4.7 1 1.4 1.8 1.9.3.2.5.2.7 0l.6-.6c.2-.2.4-.2.7-.1l1.5.7c.3.1.5.3.5.5 0 .3 0 .9-.3 1.3-.4.5-1 .9-2 .9-1.1 0-2.7-.5-4.3-2-1.5-1.4-2.3-3-2.3-4 0-1 .4-1.6.8-2Z" fill="currentColor"/></svg>
          Contacter sur WhatsApp
        </a>
        <a class="detail-call" href="tel:${esc(order.phone)}">Appeler</a>
      </div>

      <p class="detail-status-title">Mettre à jour le statut</p>
      <div class="detail-status-actions">${statusButtons}</div>
    `;
  }

  async function changeStatus(status) {
    const order = state.orders.find((entry) => entry.id === state.selectedId);
    if (!order || order.status === status || !STATUS[status]) return;

    const buttons = $$("[data-set-status]", els.detail);
    buttons.forEach((button) => {
      button.disabled = true;
    });

    try {
      await DB.updateStatus(state.session, order.id, status);
      order.status = status;
      render();
      renderOrderDetail(order);
      showToast(`${orderNo(order.order_no)} — ${STATUS[status].label.toLowerCase()}`);
    } catch (error) {
      if (error.status === 401 || error.status === 403) {
        closeOrder();
        await expireSession();
        return;
      }
      showToast("Mise à jour impossible");
      buttons.forEach((button) => {
        button.disabled = false;
      });
    }
  }

  /* ----------------------------- CSV ----------------------------- */

  function exportCSV() {
    const list = filteredOrders();

    if (!list.length) {
      showToast("Aucune commande à exporter");
      return;
    }

    const rows = [
      ["N°", "Date", "Nom", "Téléphone", "Ville", "Adresse", "Articles", "Total (DH)", "Statut", "Note"],
      ...list.map((order) => [
        orderNo(order.order_no),
        formatLongDate(order.created_at),
        order.customer_name,
        order.phone,
        order.city,
        order.address,
        itemsOf(order)
          .map((item) => `${item.name} — ${item.variant} / ${item.size} ×${item.qty}`)
          .join(" | "),
        order.subtotal,
        (STATUS[order.status] || {}).label || order.status,
        order.notes || ""
      ])
    ];

    const csv = rows
      .map((row) =>
        row
          .map((cell) => `"${String(cell == null ? "" : cell).replace(/"/g, '""')}"`)
          .join(";")
      )
      .join("\r\n");

    const blob = new Blob(["\uFEFF" + csv], {
      type: "text/csv;charset=utf-8;"
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = `hermano-commandes-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();

    window.setTimeout(() => URL.revokeObjectURL(url), 1500);
    showToast(`${list.length} commande${list.length > 1 ? "s" : ""} exportée${list.length > 1 ? "s" : ""}`);
  }

  /* ----------------------------- Événements ----------------------------- */

  function bindEvents() {
    els.loginForm.addEventListener("submit", async (event) => {
      event.preventDefault();

      const data = new FormData(els.loginForm);
      const email = String(data.get("email") || "").trim();
      const password = String(data.get("password") || "");

      els.loginError.hidden = true;
      els.loginBtn.disabled = true;
      els.loginBtn.textContent = "Connexion…";

      try {
        const session = await DB.signIn(email, password);
        state.session = session;
        els.adminEmail.textContent = session.email;
        els.loginForm.reset();
        showScreen("dashboard");
        await loadOrders();
        startAutoRefresh();
      } catch (error) {
        const invalid = /invalid|credentials|password/i.test(error.message || "");
        els.loginError.textContent = invalid
          ? "Email ou mot de passe incorrect."
          : "Connexion impossible. Vérifie la configuration Supabase.";
        els.loginError.hidden = false;
      } finally {
        els.loginBtn.disabled = false;
        els.loginBtn.textContent = "Se connecter";
      }
    });

    els.logoutBtn.addEventListener("click", async () => {
      await DB.signOut();
      state.session = null;
      state.orders = [];
      window.clearInterval(refreshTimer);
      showScreen("login");
      showToast("Déconnecté");
    });

    els.refreshBtn.addEventListener("click", () => loadOrders());
    els.exportBtn.addEventListener("click", exportCSV);

    els.tabs.addEventListener("click", (event) => {
      const button = event.target.closest("[data-status]");
      if (!button) return;

      state.filter = button.dataset.status;
      $$(".admin-tab", els.tabs).forEach((tab) => {
        tab.classList.toggle("is-active", tab === button);
      });
      renderList();
    });

    els.search.addEventListener("input", () => {
      state.search = els.search.value;
      renderList();
    });

    els.body.addEventListener("click", (event) => {
      const button = event.target.closest("[data-open-order]");
      if (!button) return;
      openOrder(button.dataset.openOrder);
    });

    els.modal.addEventListener("click", (event) => {
      if (event.target.closest("[data-close-order]")) {
        closeOrder();
        return;
      }

      const statusButton = event.target.closest("[data-set-status]");
      if (statusButton) {
        changeStatus(statusButton.dataset.setStatus);
      }
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && els.modal.classList.contains("open")) {
        closeOrder();
      }
    });

    document.addEventListener("visibilitychange", () => {
      if (!document.hidden && state.session) {
        const stale = !state.lastSync || Date.now() - state.lastSync.getTime() > 60000;
        if (stale) loadOrders({ silent: true });
      }
    });
  }

  /* ----------------------------- Init ----------------------------- */

  async function init() {
    if (!DB || !DB.configured) {
      showScreen("setup");
      return;
    }

    bindEvents();

    const session = await DB.ensureSession();

    if (!session) {
      showScreen("login");
      return;
    }

    state.session = session;
    els.adminEmail.textContent = session.email;
    showScreen("dashboard");
    await loadOrders({ silent: true });
    startAutoRefresh();
  }

  init();
})();
