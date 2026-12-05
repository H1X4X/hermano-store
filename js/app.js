/* ==========================================================================
   HERMANØ — Logique boutique
   Panier (localStorage), fiche produit, filtres, commande enregistrée
   dans Supabase avec confirmation affichée à l'acheteur.
   ========================================================================== */

(() => {
  "use strict";

  /* ------------------------------------------------------------------
     CONFIG BOUTIQUE
     Les clés Supabase vivent dans js/config.js. La commande est
     enregistrée puis confirmée sur place — aucun renvoi externe.
  ------------------------------------------------------------------ */
  const CFG = window.HERMANO_CONFIG || {};
  const STORE = {
    currency: "DH",
    freeShippingAt: 900
  };

  const CART_KEY = "hermano_cart_v1";
  const FREE_SHIP = STORE.freeShippingAt;

  /* ---------------------------- Helpers ---------------------------- */
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  const money = (value) =>
    new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 0 }).format(value) +
    " " +
    STORE.currency;

  const escapeHTML = (value) =>
    String(value).replace(/[&<>"']/g, (char) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    }[char]));

  const getProduct = (id) => PRODUCTS.find((p) => p.id === id);
  const getVariant = (product, id) =>
    product ? product.variants.find((v) => v.id === id) : null;
  const imagePath = (file) => `assets/img/${file}`;

  const minusIcon =
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>';
  const plusIcon =
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>';
  const bagIcon =
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 8h14l-1 12H6L5 8Z" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/><path d="M9 10V7a3 3 0 0 1 6 0v3" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>';
  const checkIcon =
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  /* ---------------------------- Éléments ---------------------------- */
  const els = {
    header: $("#siteHeader"),
    menuBtn: $("#menuBtn"),
    mainNav: $("#mainNav"),
    cartBtn: $("#cartBtn"),
    cartCount: $("#cartCount"),
    cartDrawer: $("#cartDrawer"),
    cartClose: $("#cartClose"),
    cartBody: $("#cartBody"),
    cartFoot: $("#cartFoot"),
    cartTitle: $("#cartTitle"),
    cartSubtotal: $("#cartSubtotal"),
    shipNote: $("#shipNote"),
    checkoutToggle: $("#checkoutToggle"),
    checkoutForm: $("#checkoutForm"),
    drawerBackdrop: $("#drawerBackdrop"),
    grid: $("#productGrid"),
    filters: $("#filters"),
    modal: $("#productModal"),
    modalContent: $("#modalContent"),
    modalPanel: $(".modal-panel"),
    toast: $("#toast"),
    lookTrack: $("#lookbookTrack"),
    lookPrev: $("#lookPrev"),
    lookNext: $("#lookNext"),
    newsletter: $("#newsletterForm"),
    year: $("#year")
  };

  /* ---------------------------- État ---------------------------- */
  const state = {
    cart: [],
    filter: "all",
    product: null,
    variantId: null,
    size: "M",
    qty: 1,
    imageIndex: 0,
    checkoutOpen: false,
    orderSuccess: null,
    submitting: false,
    lastFocus: null
  };

  let toastTimer = null;

  /* ---------------------------- Panier : stockage ---------------------------- */
  function isValidItem(item) {
    if (!item || typeof item !== "object") return false;
    const product = getProduct(item.productId);
    const variant = getVariant(product, item.variantId);
    return Boolean(product && variant && item.size && item.qty > 0);
  }

  function loadCart() {
    try {
      const raw = localStorage.getItem(CART_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed.filter(isValidItem) : [];
    } catch (error) {
      return [];
    }
  }

  function saveCart() {
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(state.cart));
    } catch (error) {
      /* stockage indisponible — le panier reste en mémoire */
    }
  }

  const cartCount = () => state.cart.reduce((sum, item) => sum + item.qty, 0);

  const cartSubtotal = () =>
    state.cart.reduce((sum, item) => {
      const product = getProduct(item.productId);
      const variant = getVariant(product, item.variantId);
      return sum + (variant ? variant.price * item.qty : 0);
    }, 0);

  /* ---------------------------- Panier : rendu ---------------------------- */
  function renderCart() {
    const count = cartCount();
    els.cartCount.textContent = count;
    els.cartCount.classList.toggle("is-empty", count === 0);

    if (state.orderSuccess) {
      els.cartTitle.textContent = "Commande confirmée";
      els.cartBody.innerHTML = `
        <div class="order-success">
          <span class="order-success-icon">${checkIcon}</span>
          <h4>Commande enregistrée</h4>
          <p>Merci ${escapeHTML(state.orderSuccess.name)}. Ta commande est bien reçue — nous t'appelons au ${escapeHTML(state.orderSuccess.phone)} pour confirmer la livraison.</p>
          <button class="btn btn-dark" type="button" data-success-shop>Continuer les achats</button>
        </div>`;
      els.cartFoot.hidden = true;
      els.checkoutForm.hidden = true;
      state.checkoutOpen = false;
      els.checkoutToggle.textContent = "Passer commande";
      return;
    }

    els.cartTitle.textContent = `${count} article${count > 1 ? "s" : ""}`;

    if (!state.cart.length) {
      els.cartBody.innerHTML = `
        <div class="cart-empty">
          <span class="cart-empty-icon">${bagIcon}</span>
          <h4>Ton panier est vide</h4>
          <p>Le drop t'attend. Ajoute une pièce pour commencer.</p>
          <button class="btn btn-dark" type="button" data-empty-shop>Voir le drop</button>
        </div>`;
      els.cartFoot.hidden = true;
      els.checkoutForm.hidden = true;
      state.checkoutOpen = false;
      els.checkoutToggle.textContent = "Passer commande";
      return;
    }

    els.cartBody.innerHTML = state.cart
      .map((item) => {
        const product = getProduct(item.productId);
        const variant = getVariant(product, item.variantId);
        return `
          <div class="cart-item" data-key="${escapeHTML(item.key)}">
            <div class="cart-item-img">
              <img src="${imagePath(product.images[0])}" alt="${escapeHTML(product.name)} — ${escapeHTML(product.color)}" loading="lazy">
            </div>
            <div class="cart-item-info">
              <h4>${escapeHTML(product.name)}</h4>
              <span class="cart-item-meta">${escapeHTML(variant.label)} · Taille ${escapeHTML(item.size)}</span>
              <span class="cart-item-price">${money(variant.price)}</span>
              <div class="cart-item-actions">
                <button class="qty-btn" type="button" data-cart-action="dec" aria-label="Retirer un exemplaire">${minusIcon}</button>
                <span class="qty-value">${item.qty}</span>
                <button class="qty-btn" type="button" data-cart-action="inc" aria-label="Ajouter un exemplaire">${plusIcon}</button>
                <button class="cart-remove" type="button" data-cart-action="remove">Retirer</button>
              </div>
            </div>
          </div>`;
      })
      .join("");

    els.cartFoot.hidden = false;

    const subtotal = cartSubtotal();
    els.cartSubtotal.textContent = money(subtotal);

    if (subtotal >= FREE_SHIP) {
      els.shipNote.innerHTML = `
        <span>Livraison offerte — c'est cadeau.</span>
        <span class="ship-bar"><i style="width:100%"></i></span>`;
    } else {
      const remaining = FREE_SHIP - subtotal;
      const pct = Math.min(100, Math.round((subtotal / FREE_SHIP) * 100));
      els.shipNote.innerHTML = `
        <span>Plus que ${money(remaining)} pour la livraison offerte</span>
        <span class="ship-bar"><i style="width:${pct}%"></i></span>`;
    }
  }

  function changeQty(key, delta) {
    const item = state.cart.find((entry) => entry.key === key);
    if (!item) return;
    item.qty += delta;
    if (item.qty <= 0) {
      state.cart = state.cart.filter((entry) => entry.key !== key);
    }
    saveCart();
    renderCart();
  }

  function removeItem(key) {
    state.cart = state.cart.filter((entry) => entry.key !== key);
    saveCart();
    renderCart();
    showToast("Article retiré du panier");
  }

  function addToCart() {
    if (!state.product) return;
    const product = state.product;
    const variant = getVariant(product, state.variantId);
    if (!variant) return;

    const key = `${product.id}|${variant.id}|${state.size}`;
    const existing = state.cart.find((item) => item.key === key);
    if (existing) {
      existing.qty += state.qty;
    } else {
      state.cart.push({
        key,
        productId: product.id,
        variantId: variant.id,
        size: state.size,
        qty: state.qty
      });
    }

    state.orderSuccess = null;
    saveCart();
    renderCart();
    closeModal();
    openCart();
    showToast(`${product.name} ajouté au panier`);
  }

  /* ---------------------------- Cartes produit ---------------------------- */
  function productCard(product, index) {
    const secondImage = product.images[1] || product.images[0];
    const compare = product.compareAt
      ? `<s>${money(product.compareAt)}</s>`
      : "";

    return `
      <article class="product-card" data-open="${product.id}" tabindex="0" role="button"
        aria-label="Voir ${escapeHTML(product.name)}" style="animation-delay:${index * 70}ms">
        <div class="card-media">
          <img class="img-a" src="${imagePath(product.images[0])}" alt="${escapeHTML(product.name)} — ${escapeHTML(product.color)}" loading="lazy">
          <img class="img-b" src="${imagePath(secondImage)}" alt="" aria-hidden="true" loading="lazy">
          <span class="card-badge">${escapeHTML(product.badge)}</span>
          <button class="quick-add" type="button" data-open="${product.id}" aria-label="Aperçu rapide — ${escapeHTML(product.name)}">
            ${plusIcon}
          </button>
        </div>
        <div class="card-body">
          <div class="card-row">
            <h3>${escapeHTML(product.name)}</h3>
            <span class="card-price">${compare}${money(product.price)}</span>
          </div>
          <p class="card-sub">
            <span class="card-swatch" style="--sw:${product.swatch}"></span>
            ${escapeHTML(product.color)} · ${escapeHTML(product.category)}
          </p>
        </div>
      </article>`;
  }

  function renderProducts() {
    const list =
      state.filter === "all"
        ? PRODUCTS
        : PRODUCTS.filter((product) => product.tags.includes(state.filter));

    els.grid.innerHTML = list.map(productCard).join("");
  }

  /* ---------------------------- Fiche produit ---------------------------- */
  function openProduct(id) {
    const product = getProduct(id);
    if (!product) return;

    state.product = product;
    state.variantId = product.variants[0].id;
    state.size = product.sizes.includes("M") ? "M" : product.sizes[0];
    state.qty = 1;
    state.imageIndex = 0;
    state.lastFocus = document.activeElement;

    renderModal();
    els.modal.classList.add("open");
    els.modal.setAttribute("aria-hidden", "false");
    document.body.classList.add("modal-open");
    els.modalPanel.scrollTop = 0;

    window.setTimeout(() => {
      const closeButton = els.modal.querySelector(".modal-close");
      if (closeButton) closeButton.focus();
    }, 80);
  }

  function renderModal() {
    const product = state.product;
    const variant = getVariant(product, state.variantId);
    if (!product || !variant) return;

    const compare =
      product.compareAt && variant.id === "set"
        ? `<s>${money(product.compareAt)}</s>`
        : "";

    const thumbs = product.images
      .map(
        (file, index) => `
        <button class="modal-thumb ${index === state.imageIndex ? "is-active" : ""}"
          type="button" data-img="${index}" aria-label="Voir l'image ${index + 1}">
          <img src="${imagePath(file)}" alt="" loading="lazy">
        </button>`
      )
      .join("");

    const variants = product.variants
      .map(
        (item) => `
        <button class="opt ${item.id === state.variantId ? "is-active" : ""}"
          type="button" data-variant="${item.id}">
          ${escapeHTML(item.label)} <small>${money(item.price)}</small>
        </button>`
      )
      .join("");

    const sizes = product.sizes
      .map(
        (size) => `
        <button class="opt ${size === state.size ? "is-active" : ""}"
          type="button" data-size="${size}" aria-label="Taille ${size}">${size}</button>`
      )
      .join("");

    const sizeRows = SIZE_GUIDE.map(
      (row) => `
      <tr><td>${row.size}</td><td>${row.chest}</td><td>${row.length}</td><td>${row.waist}</td></tr>`
    ).join("");

    els.modalContent.innerHTML = `
      <div class="modal-gallery">
        <div class="modal-main">
          <img id="modalMainImg" src="${imagePath(product.images[state.imageIndex])}"
            alt="${escapeHTML(product.name)} — ${escapeHTML(product.color)}">
        </div>
        <div class="modal-thumbs">${thumbs}</div>
      </div>

      <div class="modal-info">
        <span class="modal-badge">${escapeHTML(product.badge)}</span>
        <h2>${escapeHTML(product.name)}</h2>
        <span class="modal-color">${escapeHTML(product.color)} · ${escapeHTML(product.category)}</span>
        <div class="modal-price">${money(variant.price)} ${compare}</div>
        <p class="modal-desc">${escapeHTML(product.description)}</p>

        <div class="modal-block">
          <span class="modal-label">Format</span>
          <div class="opt-row">${variants}</div>
        </div>

        <div class="modal-block">
          <span class="modal-label">Taille</span>
          <div class="opt-row">${sizes}</div>
          <details class="size-guide">
            <summary>Guide des tailles (cm)</summary>
            <table class="size-table">
              <thead>
                <tr><th>Taille</th><th>Poitrine</th><th>Longueur</th><th>Tour de taille</th></tr>
              </thead>
              <tbody>${sizeRows}</tbody>
            </table>
          </details>
        </div>

        <div class="buy-row">
          <div class="qty-stepper">
            <button type="button" data-qty="dec" aria-label="Diminuer la quantité">${minusIcon}</button>
            <span>${state.qty}</span>
            <button type="button" data-qty="inc" aria-label="Augmenter la quantité">${plusIcon}</button>
          </div>
          <button class="btn btn-dark" type="button" data-add>
            Ajouter au panier — ${money(variant.price * state.qty)}
          </button>
        </div>

        <ul class="modal-meta">
          <li>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7h11v10H3zM14 10h4l3 3v4h-7z" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/><circle cx="7" cy="18" r="1.6" fill="currentColor"/><circle cx="17.5" cy="18" r="1.6" fill="currentColor"/></svg>
            Livraison 24–72h partout au Maroc
          </li>
          <li>
            <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2.5" y="6" width="19" height="12" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.3"/><circle cx="12" cy="12" r="2.6" fill="none" stroke="currentColor" stroke-width="1.3"/></svg>
            Paiement à la livraison — aucune avance
          </li>
          <li>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l7 3v5c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6z" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/><path d="M9 12l2 2 4-4" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/></svg>
            Échange sous 7 jours si la pièce est intacte
          </li>
        </ul>

        <details class="acc">
          <summary>Composition & entretien</summary>
          <div class="acc-content">
            <ul>${product.details.map((detail) => `<li>${escapeHTML(detail)}</li>`).join("")}</ul>
          </div>
        </details>

        <details class="acc">
          <summary>Livraison & retours</summary>
          <div class="acc-content">
            <p>Expédition sous 24h ouvrées. Livraison en 24–72h partout au Maroc, paiement à la réception. Pour un échange ou un retour, contacte-nous en DM Instagram avec ton numéro de commande.</p>
          </div>
        </details>
      </div>`;
  }

  function updateBuyButton() {
    const product = state.product;
    const variant = getVariant(product, state.variantId);
    const addButton = els.modalContent.querySelector("[data-add]");
    if (!product || !variant || !addButton) return;
    addButton.textContent = `Ajouter au panier — ${money(variant.price * state.qty)}`;
  }

  function closeModal() {
    if (!els.modal.classList.contains("open")) return;
    els.modal.classList.remove("open");
    els.modal.setAttribute("aria-hidden", "true");
    document.body.classList.remove("modal-open");
    if (state.lastFocus && document.contains(state.lastFocus)) {
      state.lastFocus.focus({ preventScroll: true });
    }
    state.lastFocus = null;
  }

  /* ---------------------------- Panier : ouverture ---------------------------- */
  function openCart() {
    closeMenu();
    document.body.classList.add("cart-open");
    els.cartDrawer.setAttribute("aria-hidden", "false");
    window.setTimeout(() => els.cartClose.focus({ preventScroll: true }), 90);
  }

  function closeCart() {
    if (!document.body.classList.contains("cart-open")) return;
    document.body.classList.remove("cart-open");
    els.cartDrawer.setAttribute("aria-hidden", "true");
    els.cartBtn.focus({ preventScroll: true });
  }

  function closeMenu() {
    if (!document.body.classList.contains("menu-open")) return;
    document.body.classList.remove("menu-open");
    els.menuBtn.setAttribute("aria-expanded", "false");
    els.menuBtn.setAttribute("aria-label", "Ouvrir le menu");
  }

  /* ---------------------------- Toast ---------------------------- */
  function showToast(message) {
    els.toast.textContent = message;
    els.toast.classList.add("show");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => {
      els.toast.classList.remove("show");
    }, 2800);
  }

  /* ---------------------------- Commande ---------------------------- */
  function showCheckoutError(message) {
    const box = $("#checkoutError");
    if (!box) return;
    box.textContent = message;
    box.hidden = false;
  }

  function hideCheckoutError() {
    const box = $("#checkoutError");
    if (box) box.hidden = true;
  }

  function buildOrderPayload(formData) {
    const items = state.cart.map((item) => {
      const product = getProduct(item.productId);
      const variant = getVariant(product, item.variantId);
      return {
        product_id: product.id,
        name: product.name,
        variant: variant.label,
        size: item.size,
        qty: item.qty,
        unit_price: variant.price,
        line_total: variant.price * item.qty
      };
    });

    return {
      customer_name: String(formData.get("name") || "").trim(),
      phone: String(formData.get("phone") || "").trim(),
      city: String(formData.get("city") || "").trim(),
      address: String(formData.get("address") || "").trim(),
      notes: String(formData.get("notes") || "").trim() || null,
      items,
      subtotal: cartSubtotal(),
      source: "site"
    };
  }

  async function sendOrder(formData) {
    if (state.submitting) return;

    const submit = els.checkoutForm.querySelector('button[type="submit"]');
    const label = submit ? submit.textContent : "";

    state.submitting = true;
    hideCheckoutError();
    if (submit) {
      submit.disabled = true;
      submit.textContent = "Enregistrement…";
    }

    const payload = buildOrderPayload(formData);

    try {
      if (!window.HermanoDB || !HermanoDB.configured) {
        throw new Error("Supabase n'est pas configuré.");
      }

      await HermanoDB.insertOrder(payload);

      /* Commande enregistrée : on garde le panier ouvert sur une
         confirmation, sans redirection WhatsApp / Instagram. */
      state.orderSuccess = {
        name: payload.customer_name,
        phone: payload.phone
      };
      state.cart = [];
      saveCart();
      els.checkoutForm.reset();
      renderCart();
      showToast("Commande enregistrée");
    } catch (error) {
      showCheckoutError(
        "La commande n'a pas pu être enregistrée. Vérifie ta connexion puis réessaie."
      );
    } finally {
      state.submitting = false;
      if (submit) {
        submit.disabled = false;
        submit.textContent = label;
      }
    }
  }

  /* ---------------------------- Écouteurs ---------------------------- */
  function bindEvents() {
    /* Header */
    window.addEventListener(
      "scroll",
      () => els.header.classList.toggle("scrolled", window.scrollY > 12),
      { passive: true }
    );
    els.header.classList.toggle("scrolled", window.scrollY > 12);

    els.menuBtn.addEventListener("click", () => {
      const open = document.body.classList.toggle("menu-open");
      els.menuBtn.setAttribute("aria-expanded", String(open));
      els.menuBtn.setAttribute(
        "aria-label",
        open ? "Fermer le menu" : "Ouvrir le menu"
      );
    });

    els.mainNav.addEventListener("click", (event) => {
      if (event.target.closest("a")) closeMenu();
    });

    /* Ouverture produit (cartes + carte hero) */
    document.addEventListener("click", (event) => {
      const trigger = event.target.closest("[data-open]");
      if (trigger) {
        event.preventDefault();
        openProduct(trigger.dataset.open);
      }
    });

    document.addEventListener("keydown", (event) => {
      const card = event.target.closest(".product-card");
      if (card && (event.key === "Enter" || event.key === " ")) {
        event.preventDefault();
        openProduct(card.dataset.open);
      }
    });

    /* Filtres */
    els.filters.addEventListener("click", (event) => {
      const button = event.target.closest("[data-filter]");
      if (!button) return;
      state.filter = button.dataset.filter;
      $$(".filter", els.filters).forEach((filter) =>
        filter.classList.toggle("is-active", filter === button)
      );
      renderProducts();
    });

    /* Panier */
    els.cartBtn.addEventListener("click", openCart);
    els.cartClose.addEventListener("click", closeCart);
    els.drawerBackdrop.addEventListener("click", closeCart);

    els.cartBody.addEventListener("click", (event) => {
      if (event.target.closest("[data-empty-shop]")) {
        closeCart();
        const shop = $("#shop");
        if (shop) shop.scrollIntoView({ behavior: "smooth" });
        return;
      }

      if (event.target.closest("[data-success-shop]")) {
        state.orderSuccess = null;
        renderCart();
        closeCart();
        const shop = $("#shop");
        if (shop) shop.scrollIntoView({ behavior: "smooth" });
        return;
      }

      const action = event.target.closest("[data-cart-action]");
      if (!action) return;
      const item = action.closest(".cart-item");
      if (!item) return;
      const key = item.dataset.key;

      if (action.dataset.cartAction === "inc") changeQty(key, 1);
      if (action.dataset.cartAction === "dec") changeQty(key, -1);
      if (action.dataset.cartAction === "remove") removeItem(key);
    });

    els.checkoutToggle.addEventListener("click", () => {
      state.checkoutOpen = !state.checkoutOpen;
      els.checkoutForm.hidden = !state.checkoutOpen;
      els.checkoutToggle.textContent = state.checkoutOpen
        ? "Masquer le formulaire"
        : "Passer commande";
      hideCheckoutError();
      if (state.checkoutOpen) {
        const firstInput = els.checkoutForm.querySelector("input");
        if (firstInput) firstInput.focus();
      }
    });

    els.checkoutForm.addEventListener("submit", (event) => {
      event.preventDefault();
      if (!state.cart.length) return;
      sendOrder(new FormData(els.checkoutForm));
    });

    /* Fiche produit */
    els.modal.addEventListener("click", (event) => {
      if (event.target.closest("[data-close-modal]")) {
        closeModal();
        return;
      }

      const thumb = event.target.closest("[data-img]");
      if (thumb) {
        state.imageIndex = Number(thumb.dataset.img);
        const main = $("#modalMainImg");
        const product = state.product;
        if (main && product) {
          main.src = imagePath(product.images[state.imageIndex]);
        }
        $$(".modal-thumb", els.modal).forEach((button) =>
          button.classList.toggle("is-active", button === thumb)
        );
        return;
      }

      const variantButton = event.target.closest("[data-variant]");
      if (variantButton) {
        state.variantId = variantButton.dataset.variant;
        const variant = getVariant(state.product, state.variantId);
        $$("[data-variant]", els.modal).forEach((button) =>
          button.classList.toggle("is-active", button === variantButton)
        );
        const priceEl = els.modal.querySelector(".modal-price");
        if (priceEl && variant) {
          const compare =
            state.product.compareAt && variant.id === "set"
              ? ` <s>${money(state.product.compareAt)}</s>`
              : "";
          priceEl.innerHTML = `${money(variant.price)}${compare}`;
        }
        updateBuyButton();
        return;
      }

      const sizeButton = event.target.closest("[data-size]");
      if (sizeButton) {
        state.size = sizeButton.dataset.size;
        $$("[data-size]", els.modal).forEach((button) =>
          button.classList.toggle("is-active", button === sizeButton)
        );
        return;
      }

      const qtyButton = event.target.closest("[data-qty]");
      if (qtyButton) {
        state.qty = Math.max(
          1,
          state.qty + (qtyButton.dataset.qty === "inc" ? 1 : -1)
        );
        const qtyLabel = els.modal.querySelector(".qty-stepper span");
        if (qtyLabel) qtyLabel.textContent = state.qty;
        updateBuyButton();
        return;
      }

      if (event.target.closest("[data-add]")) {
        addToCart();
      }
    });

    /* Lookbook */
    const scrollLook = (direction) => {
      els.lookTrack.scrollBy({
        left: direction * Math.min(600, els.lookTrack.clientWidth * 0.72),
        behavior: "smooth"
      });
    };

    els.lookPrev.addEventListener("click", () => scrollLook(-1));
    els.lookNext.addEventListener("click", () => scrollLook(1));

    els.lookTrack.addEventListener("keydown", (event) => {
      if (event.key === "ArrowRight") {
        event.preventDefault();
        scrollLook(1);
      }
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        scrollLook(-1);
      }
    });

    /* Newsletter */
    els.newsletter.addEventListener("submit", (event) => {
      event.preventDefault();
      const input = els.newsletter.querySelector("input");
      if (input) input.value = "";
      showToast("Merci — tu es sur la liste du prochain drop");
    });

    /* Clavier global */
    document.addEventListener("keydown", (event) => {
      if (event.key !== "Escape") return;
      if (els.modal.classList.contains("open")) {
        closeModal();
      } else if (document.body.classList.contains("cart-open")) {
        closeCart();
      } else if (document.body.classList.contains("menu-open")) {
        closeMenu();
      }
    });
  }

  /* ---------------------------- Reveal ---------------------------- */
  function initReveal() {
    const targets = $$("[data-reveal]");

    if (
      !("IntersectionObserver" in window) ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      targets.forEach((target) => target.classList.add("in"));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("in");
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
    );

    targets.forEach((target) => observer.observe(target));
  }

  /* ---------------------------- Init ---------------------------- */
  function init() {
    state.cart = loadCart();
    renderProducts();
    renderCart();
    bindEvents();
    initReveal();

    if (els.year) els.year.textContent = new Date().getFullYear();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
