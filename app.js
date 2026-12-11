/**
 * AETHER AUDIO — E-Commerce Storefront & 3D Controller
 * Manages the 12-product headphone catalog, category filtering, search, sorting,
 * live 3D WebGL previews on every product card, scroll choreography, and cart.
 */

(function () {
  'use strict';

  const CATALOG = [
    {
      id: 'aether-studio',
      name: 'Aether Studio ANC',
      category: 'anc',
      categoryLabel: 'Over-Ear ANC',
      badge: 'Bestseller',
      price: 549,
      compareAt: null,
      rating: 4.9,
      reviews: 312,
      variant: 'Obsidian Titanium',
      modelId: 'studio',
      finishOverride: null,
      desc: 'Flagship Grade-5 titanium spatial ANC headphones with 45mm beryllium drivers.'
    },
    {
      id: 'aether-studio-glacier',
      name: 'Aether Studio Glacier',
      category: 'anc',
      categoryLabel: 'Over-Ear ANC',
      badge: 'Limited',
      price: 579,
      compareAt: null,
      rating: 4.9,
      reviews: 148,
      variant: 'Glacier Ceramic',
      modelId: 'studio',
      finishOverride: 'glacier',
      desc: 'Ceramic white anodized edition with 48 dB adaptive isolation and 40h battery.'
    },
    {
      id: 'aether-reference-r1',
      name: 'Aether Reference R1',
      category: 'open-back',
      categoryLabel: 'Open-Back Studio',
      badge: 'Top Rated',
      price: 699,
      compareAt: 749,
      rating: 5.0,
      reviews: 204,
      variant: 'Champagne Copper',
      modelId: 'reference',
      finishOverride: 'champagne',
      desc: 'Open-back planar mastering headphones with exposed copper acoustic grille.'
    },
    {
      id: 'aether-reference-r2',
      name: 'Aether Reference R2 Carbon',
      category: 'open-back',
      categoryLabel: 'Open-Back Studio',
      badge: 'Flagship',
      price: 849,
      compareAt: null,
      rating: 5.0,
      reviews: 89,
      variant: 'Carbon / Copper',
      modelId: 'reference',
      finishOverride: 'obsidian',
      desc: 'Dual-wire suspension arch and hand-matched 45mm mastering transducers.'
    },
    {
      id: 'aether-pro-m2',
      name: 'Aether Pro M2',
      category: 'dj',
      categoryLabel: 'Studio & DJ',
      badge: 'Save $40',
      price: 389,
      compareAt: 429,
      rating: 4.8,
      reviews: 276,
      variant: 'Cobalt Anodized',
      modelId: 'monitor',
      finishOverride: 'cobalt',
      desc: 'Closed-back studio monitor headphones with articulated swivel earcups.'
    },
    {
      id: 'aether-pro-m2-silver',
      name: 'Aether Pro M2 Broadcast',
      category: 'dj',
      categoryLabel: 'Studio & DJ',
      badge: null,
      price: 369,
      compareAt: null,
      rating: 4.7,
      reviews: 191,
      variant: 'Satin Silver',
      modelId: 'monitor',
      finishOverride: 'glacier',
      desc: 'High-isolation broadcast monitoring headphones tuned for vocal clarity.'
    },
    {
      id: 'aether-airlite-h1',
      name: 'Aether AirLite H1',
      category: 'anc',
      categoryLabel: 'Over-Ear ANC',
      badge: 'New',
      price: 299,
      compareAt: 349,
      rating: 4.8,
      reviews: 418,
      variant: 'Champagne Sand',
      modelId: 'monitor',
      finishOverride: 'champagne',
      desc: 'Featherweight 215g wireless travel headphones with multipoint Bluetooth 5.4.'
    },
    {
      id: 'aether-stage-djx',
      name: 'Aether Stage DJ-X',
      category: 'dj',
      categoryLabel: 'Studio & DJ',
      badge: 'Club Spec',
      price: 329,
      compareAt: null,
      rating: 4.8,
      reviews: 165,
      variant: 'Cobalt Pulse',
      modelId: 'studio',
      finishOverride: 'cobalt',
      desc: 'High-SPL 118 dB dynamic driver headphones built for live booth cueing.'
    },
    {
      id: 'aether-amp-one',
      name: 'Aether Amp One DAC',
      category: 'care',
      categoryLabel: 'Amps & Care',
      badge: 'New',
      price: 429,
      compareAt: null,
      rating: 4.9,
      reviews: 112,
      variant: 'Obsidian Machined',
      modelId: 'amp',
      finishOverride: 'obsidian',
      desc: 'Balanced 4.4mm + XLR desktop headphone amplifier with 32-bit R2R DAC.'
    },
    {
      id: 'aether-dock-pads',
      name: 'Aether Dock & Cushion Kit',
      category: 'care',
      categoryLabel: 'Amps & Care',
      badge: 'Bundle',
      price: 149,
      compareAt: 179,
      rating: 4.9,
      reviews: 230,
      variant: 'Silver + Lambskin',
      modelId: 'dock',
      finishOverride: 'glacier',
      desc: 'CNC aluminum headphone stand paired with magnetic memory-foam ear pads.'
    },
    {
      id: 'aether-xlr-cable',
      name: 'Aether Balanced XLR Cable',
      category: 'care',
      categoryLabel: 'Amps & Care',
      badge: null,
      price: 89,
      compareAt: null,
      rating: 4.8,
      reviews: 94,
      variant: 'Braided Copper 2m',
      modelId: 'cable',
      finishOverride: 'champagne',
      desc: '8-core braided oxygen-free copper headphone cable with locking dual 3.5mm tips.'
    },
    {
      id: 'aether-armor-case',
      name: 'Aether Armor Travel Case',
      category: 'care',
      categoryLabel: 'Amps & Care',
      badge: null,
      price: 79,
      compareAt: 99,
      rating: 4.9,
      reviews: 340,
      variant: 'Obsidian Ballistic',
      modelId: 'case',
      finishOverride: 'obsidian',
      desc: 'Crush-resistant molded hardshell headphone vault with cable pocket.'
    }
  ];

  const CART_STORAGE_KEY = 'aether_cart';

  function loadStoredCart() {
    try {
      const raw = localStorage.getItem(CART_STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(parsed)) return [];
      return parsed
        .filter((item) => (
          item &&
          typeof item === 'object' &&
          typeof item.key === 'string' &&
          typeof item.name === 'string' &&
          typeof item.variant === 'string' &&
          typeof item.price === 'number' &&
          Number.isFinite(item.price) &&
          item.price >= 0 &&
          typeof item.qty === 'number' &&
          Number.isInteger(item.qty) &&
          item.qty > 0
        ))
        .map((item) => ({
          key: item.key,
          name: item.name,
          variant: item.variant,
          price: item.price,
          qty: Math.min(99, item.qty)
        }));
    } catch (_) {
      return [];
    }
  }

  function saveStoredCart(cart) {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch (_) {
      // Ignore storage quota errors
    }
  }

  const state = {
    finish: 'obsidian',
    edition: 'standard',
    editionPrice: 549,
    manualExplode: false,
    category: 'all',
    search: '',
    sort: 'featured',
    activeHeroProduct: CATALOG[0],
    cart: loadStoredCart()
  };

  // --- Initialize Main 3D WebGL Engine ---
  const canvas = document.getElementById('aether-canvas');
  const stage3d = document.getElementById('stage-3d');
  const engine = new window.Aether3DEngine(canvas, { finish: state.finish });

  // --- Render 12-Product E-Commerce Catalog ---
  const productGrid = document.getElementById('product-grid');
  const resultsCount = document.getElementById('results-count');
  const categoryTabs = document.querySelectorAll('#category-tabs .filter-tab');
  const sortSelect = document.getElementById('sort-select');
  const searchInput = document.getElementById('catalog-search');

  let card3d = null;
  let cardEntries = [];

  function getFilteredCatalog() {
    const q = state.search.trim().toLowerCase();
    let list = CATALOG.filter((item) => {
      const catMatch = state.category === 'all' || item.category === state.category;
      const searchMatch = !q ||
        item.name.toLowerCase().includes(q) ||
        item.desc.toLowerCase().includes(q) ||
        item.categoryLabel.toLowerCase().includes(q);
      return catMatch && searchMatch;
    });

    if (state.sort === 'price-asc') {
      list = [...list].sort((a, b) => a.price - b.price);
    } else if (state.sort === 'price-desc') {
      list = [...list].sort((a, b) => b.price - a.price);
    } else if (state.sort === 'rating') {
      list = [...list].sort((a, b) => b.rating - a.rating || b.reviews - a.reviews);
    }
    return list;
  }

  function renderCatalog() {
    const items = getFilteredCatalog();
    resultsCount.textContent = `Showing ${items.length} ${items.length === 1 ? 'product' : 'products'}`;

    if (items.length === 0) {
      productGrid.innerHTML = `<div class="empty-catalog">No headphone products matched your filter. Try clearing search or switching categories.</div>`;
      cardEntries.length = 0;
      return;
    }

    productGrid.innerHTML = items.map((item) => `
      <article class="product-card tilt-card" data-id="${item.id}" data-model="${item.modelId}">
        <div class="card-glow"></div>
        ${item.badge ? `<div class="card-badge">${item.badge}</div>` : ''}
        <div class="card-visual">
          <canvas class="card-3d-canvas" data-id="${item.id}" data-model="${item.modelId}" ${item.finishOverride ? `data-finish="${item.finishOverride}"` : ''} aria-label="3D preview of ${item.name}"></canvas>
        </div>
        <div class="card-body">
          <div class="card-meta">
            <span>${item.categoryLabel}</span>
            <span class="rating">&starf; ${item.rating.toFixed(1)} (${item.reviews})</span>
          </div>
          <h3>${item.name}</h3>
          <p>${item.desc}</p>
          <div class="card-footer">
            <div class="price-group">
              <span class="price">$${item.price}</span>
              ${item.compareAt ? `<span class="compare-price">$${item.compareAt}</span>` : ''}
            </div>
            <div class="card-actions">
              <button class="inspect-card-btn" data-id="${item.id}" type="button" title="Inspect in main 3D studio">3D</button>
              <button class="add-card-btn" data-id="${item.id}" type="button">Add +</button>
            </div>
          </div>
        </div>
      </article>
    `).join('');

    // Rebind 3D card entries & tilt interactions
    const canvases = Array.from(productGrid.querySelectorAll('.card-3d-canvas'));
    const nextEntries = canvases.map((c) => ({
      canvas: c,
      modelId: c.dataset.model,
      finishOverride: c.dataset.finish || null,
      hovered: false,
      pointerX: 0,
      pointerY: 0
    }));

    cardEntries.splice(0, cardEntries.length, ...nextEntries);
    if (!card3d) {
      card3d = new window.AetherCard3DRenderer(cardEntries);
      card3d.setFinish(state.finish);
    }

    const cards = productGrid.querySelectorAll('.tilt-card');
    cards.forEach((card, idx) => {
      const entry = cardEntries[idx];
      card.addEventListener('mouseenter', () => {
        if (entry) entry.hovered = true;
      });
      card.addEventListener('mousemove', (e) => {
        const rect = card.getBoundingClientRect();
        const x = (e.clientX - rect.left) / rect.width;
        const y = (e.clientY - rect.top) / rect.height;
        const rotY = (x - 0.5) * 12;
        const rotX = (0.5 - y) * 12;
        card.style.transform = `perspective(900px) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg) translateY(-4px)`;
        card.style.setProperty('--mx', `${(x * 100).toFixed(1)}%`);
        card.style.setProperty('--my', `${(y * 100).toFixed(1)}%`);
        if (entry) {
          entry.pointerX = (x - 0.5) * 2;
          entry.pointerY = (y - 0.5) * 2;
        }
      });
      card.addEventListener('mouseleave', () => {
        card.style.transform = 'perspective(900px) rotateX(0deg) rotateY(0deg) translateY(0)';
        if (entry) {
          entry.hovered = false;
          entry.pointerX = 0;
          entry.pointerY = 0;
        }
      });
    });
  }

  // Event delegation for Add + and 3D Inspect buttons inside the catalog grid
  productGrid.addEventListener('click', (e) => {
    const addBtn = e.target.closest('.add-card-btn');
    if (addBtn) {
      const prod = CATALOG.find((p) => p.id === addBtn.dataset.id);
      if (!prod) return;
      const variant = prod.id === 'aether-studio'
        ? window.AETHER_FINISHES[state.finish].name
        : prod.variant;
      addToCart({
        key: `${prod.id}-${variant}`,
        name: prod.name,
        variant,
        price: prod.price
      });
      return;
    }

    const inspectBtn = e.target.closest('.inspect-card-btn');
    if (inspectBtn) {
      const prod = CATALOG.find((p) => p.id === inspectBtn.dataset.id);
      if (!prod) return;
      state.activeHeroProduct = prod;
      const heroAddBtn = document.getElementById('hero-add-btn');
      if (heroAddBtn) {
        heroAddBtn.innerHTML = `<span>Add ${prod.name.replace('Aether ', '')}</span><span class="btn-divider"></span><span>$${prod.price}</span>`;
      }
      engine.setProductModel(prod.modelId);
      if (prod.finishOverride) applyFinish(prod.finishOverride);
      engine.resetView();
      updateScrollChoreography();
      window.scrollTo({ top: 0, behavior: 'smooth' });
      showToast(`Loaded ${prod.name} in 3D Studio`);
    }
  });

  // Storefront Filter / Search / Sort listeners
  categoryTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      categoryTabs.forEach((t) => t.classList.remove('is-active'));
      tab.classList.add('is-active');
      state.category = tab.dataset.category;
      renderCatalog();
    });
  });

  sortSelect.addEventListener('change', () => {
    state.sort = sortSelect.value;
    renderCatalog();
  });

  searchInput.addEventListener('input', () => {
    state.search = searchInput.value;
    renderCatalog();
  });

  // --- Finish / Colorway Synchronization ---
  const activeFinishName = document.getElementById('active-finish-name');
  const heroSwatches = document.querySelectorAll('#hero-swatches .swatch-btn');
  const configFinishPills = document.querySelectorAll('#config-finish-pills .pill-choice');

  function hexToRgba(hex, alpha) {
    const clean = hex.replace('#', '');
    const num = parseInt(clean, 16);
    const r = (num >> 16) & 255;
    const g = (num >> 8) & 255;
    const b = num & 255;
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }

  function applyFinish(finishKey) {
    const palette = window.AETHER_FINISHES[finishKey];
    if (!palette) return;

    state.finish = finishKey;
    engine.setFinish(finishKey);
    if (card3d) card3d.setFinish(finishKey);
    activeFinishName.textContent = palette.name;

    document.documentElement.style.setProperty('--accent', palette.uiAccent);
    document.documentElement.style.setProperty('--accent-soft', hexToRgba(palette.uiAccent, 0.22));

    heroSwatches.forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.finish === finishKey);
    });
    configFinishPills.forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.finish === finishKey);
    });
  }

  heroSwatches.forEach((btn) => {
    btn.addEventListener('click', () => applyFinish(btn.dataset.finish));
  });
  configFinishPills.forEach((btn) => {
    btn.addEventListener('click', () => applyFinish(btn.dataset.finish));
  });

  // --- 3D Viewport HUD Controls ---
  const toggleExplodeBtn = document.getElementById('toggle-explode-btn');
  const explodeBtnLabel = document.getElementById('explode-btn-label');
  const resetViewBtn = document.getElementById('reset-view-btn');

  toggleExplodeBtn.addEventListener('click', () => {
    state.manualExplode = !state.manualExplode;
    toggleExplodeBtn.classList.toggle('is-active', state.manualExplode);
    explodeBtnLabel.textContent = state.manualExplode ? 'Assemble View' : 'Exploded View';
    engine.setExploded(state.manualExplode);
    updateScrollChoreography();
  });

  resetViewBtn.addEventListener('click', () => {
    engine.resetView();
    showToast('3D camera angle reset');
  });

  // --- Scroll-Choreographed 3D Camera & Navbar ---
  const navbar = document.getElementById('navbar');
  const heroSection = document.getElementById('hero');
  const archSection = document.getElementById('architecture');
  const archCards = document.querySelectorAll('.arch-card');
  const calloutText = document.getElementById('arch-callout-text');

  const STEP_META = [
    {
      label: '01 · Grade-5 Titanium Acoustic Housing',
      rotY: -0.92,
      rotX: 0.12,
      explode: 0.12,
      dist: 4.15
    },
    {
      label: '02 · Exploded 45mm Driver & Copper Coil',
      rotY: 0.58,
      rotX: 0.20,
      explode: 1.0,
      dist: 5.10
    },
    {
      label: '03 · Cloud-Knit Ergonomic Seal',
      rotY: 2.38,
      rotX: -0.08,
      explode: 0.0,
      dist: 4.25
    }
  ];

  function updateScrollChoreography() {
    const scrollY = window.scrollY;
    const vh = window.innerHeight;
    const vw = window.innerWidth;
    const isMobile = vw <= 820;

    navbar.classList.toggle('is-scrolled', scrollY > 28);

    const heroRect = heroSection.getBoundingClientRect();
    const archRect = archSection.getBoundingClientRect();
    const inHero = heroRect.bottom > vh * 0.42;
    const inArch = archRect.top < vh * 0.65 && archRect.bottom > vh * 0.35;

    // Show fixed 3D stage in Hero & Architecture; fade cleanly out over Collection & Specs
    stage3d.classList.toggle('is-faded', !(inHero || inArch));

    const desktopOffsetX = Math.min(1.22, Math.max(0.88, (vw / Math.max(1, vh)) * 0.68));
    const explodeOffsetBoost = state.manualExplode ? 0.18 : 0;

    if (inHero) {
      const isRefHero = state.activeHeroProduct && state.activeHeroProduct.modelId === 'reference';
      engine.setChoreography({
        explode: state.manualExplode ? 1 : 0,
        dist: isMobile ? 5.65 : (state.manualExplode ? 5.15 : (isRefHero ? 4.95 : 4.65)),
        offsetX: isMobile ? 0.0 : desktopOffsetX + explodeOffsetBoost,
        offsetY: isMobile ? 0.88 : (isRefHero ? -0.18 : -0.12),
        autoSpin: true
      });
      return;
    }

    if (inArch) {
      let activeIdx = 0;
      let bestDist = Infinity;
      archCards.forEach((card, idx) => {
        const rect = card.getBoundingClientRect();
        const center = rect.top + rect.height / 2;
        const d = Math.abs(center - vh * 0.5);
        if (d < bestDist) {
          bestDist = d;
          activeIdx = idx;
        }
      });

      archCards.forEach((card, idx) => {
        card.classList.toggle('is-active', idx === activeIdx);
      });

      const meta = STEP_META[activeIdx];
      if (calloutText) calloutText.textContent = meta.label;

      engine.setChoreography({
        rotY: meta.rotY,
        rotX: meta.rotX,
        explode: state.manualExplode ? 1 : meta.explode,
        dist: isMobile ? meta.dist + 0.9 : meta.dist,
        offsetX: isMobile ? 0.0 : desktopOffsetX,
        offsetY: isMobile ? 0.80 : -0.06,
        autoSpin: false
      });
    }
  }

  window.addEventListener('scroll', updateScrollChoreography, { passive: true });
  window.addEventListener('resize', updateScrollChoreography);

  // --- Edition Configurator ---
  const configEditionPills = document.querySelectorAll('#config-edition-pills .pill-choice');
  const configPrice = document.getElementById('config-price');

  configEditionPills.forEach((btn) => {
    btn.addEventListener('click', () => {
      configEditionPills.forEach((b) => b.classList.remove('is-active'));
      btn.classList.add('is-active');
      state.edition = btn.dataset.edition;
      state.editionPrice = Number(btn.dataset.price);
      configPrice.textContent = `$${state.editionPrice}`;
    });
  });

  // --- Shopping Cart Drawer Logic ---
  const bagTrigger = document.getElementById('bag-trigger');
  const bagCount = document.getElementById('bag-count');
  const cartDrawer = document.getElementById('cart-drawer');
  const drawerBackdrop = document.getElementById('drawer-backdrop');
  const drawerClose = document.getElementById('drawer-close');
  const cartItemsEl = document.getElementById('cart-items');
  const cartSubtotalEl = document.getElementById('cart-subtotal');
  const shippingStatusEl = document.getElementById('shipping-status');
  const meterFillEl = document.getElementById('meter-fill');
  const checkoutBtn = document.getElementById('checkout-btn');
  const checkoutAuthPrompt = document.getElementById('checkout-auth-prompt');
  const checkoutFeedback = document.getElementById('checkout-feedback');

  function openDrawer() {
    cartDrawer.classList.add('is-open');
    drawerBackdrop.classList.add('is-open');
    cartDrawer.setAttribute('aria-hidden', 'false');
  }

  function closeDrawer() {
    cartDrawer.classList.remove('is-open');
    drawerBackdrop.classList.remove('is-open');
    cartDrawer.setAttribute('aria-hidden', 'true');
  }

  bagTrigger.addEventListener('click', openDrawer);
  drawerClose.addEventListener('click', closeDrawer);
  drawerBackdrop.addEventListener('click', closeDrawer);

  function addToCart(item) {
    const existing = state.cart.find((c) => c.key === item.key);
    if (existing) {
      existing.qty += 1;
    } else {
      state.cart.push({ ...item, qty: 1 });
    }
    checkoutFeedback.textContent = '';
    if (checkoutAuthPrompt) checkoutAuthPrompt.classList.add('is-hidden');
    saveStoredCart(state.cart);
    renderCart();
    showToast(`Added ${item.name} to cart`);
  }

  function renderCart() {
    const totalQty = state.cart.reduce((sum, i) => sum + i.qty, 0);
    const subtotal = state.cart.reduce((sum, i) => sum + i.price * i.qty, 0);

    bagCount.textContent = String(totalQty);
    cartSubtotalEl.textContent = `$${subtotal.toLocaleString()}`;

    const freeThreshold = 200;
    const pct = Math.min(100, (subtotal / freeThreshold) * 100);
    meterFillEl.style.width = `${pct}%`;
    if (subtotal === 0) {
      shippingStatusEl.textContent = 'Free Express Courier on orders over $200';
    } else if (subtotal >= freeThreshold) {
      shippingStatusEl.textContent = 'Complimentary Express Courier unlocked';
    } else {
      shippingStatusEl.textContent = `Add $${freeThreshold - subtotal} more for Free Express Courier`;
    }

    cartItemsEl.textContent = '';
    if (state.cart.length === 0) {
      const emptyEl = document.createElement('div');
      emptyEl.className = 'cart-empty';
      emptyEl.appendChild(document.createTextNode('Your shopping cart is empty.'));
      emptyEl.appendChild(document.createElement('br'));
      emptyEl.appendChild(document.createTextNode('Explore our 12 headphone models to begin.'));
      cartItemsEl.appendChild(emptyEl);
      if (checkoutAuthPrompt) checkoutAuthPrompt.classList.add('is-hidden');
      return;
    }

    const fragment = document.createDocumentFragment();
    state.cart.forEach((item) => {
      const row = document.createElement('div');
      row.className = 'cart-item';
      row.dataset.key = item.key;

      const info = document.createElement('div');
      info.className = 'cart-item-info';
      const title = document.createElement('h4');
      title.textContent = item.name;
      const meta = document.createElement('span');
      meta.textContent = `${item.variant} \u00b7 $${item.price}`;
      info.appendChild(title);
      info.appendChild(meta);

      const controls = document.createElement('div');
      controls.className = 'cart-item-controls';
      const qtyBox = document.createElement('div');
      qtyBox.className = 'qty-box';

      const decBtn = document.createElement('button');
      decBtn.type = 'button';
      decBtn.dataset.action = 'dec';
      decBtn.setAttribute('aria-label', 'Decrease quantity');
      decBtn.textContent = '\u2212';

      const qtySpan = document.createElement('span');
      qtySpan.textContent = String(item.qty);

      const incBtn = document.createElement('button');
      incBtn.type = 'button';
      incBtn.dataset.action = 'inc';
      incBtn.setAttribute('aria-label', 'Increase quantity');
      incBtn.textContent = '+';

      qtyBox.appendChild(decBtn);
      qtyBox.appendChild(qtySpan);
      qtyBox.appendChild(incBtn);
      controls.appendChild(qtyBox);

      row.appendChild(info);
      row.appendChild(controls);
      fragment.appendChild(row);
    });
    cartItemsEl.appendChild(fragment);
  }

  cartItemsEl.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-action]');
    if (!btn) return;
    const row = btn.closest('.cart-item');
    const key = row.dataset.key;
    const idx = state.cart.findIndex((i) => i.key === key);
    if (idx === -1) return;

    if (btn.dataset.action === 'inc') {
      state.cart[idx].qty += 1;
    } else if (btn.dataset.action === 'dec') {
      state.cart[idx].qty -= 1;
      if (state.cart[idx].qty <= 0) state.cart.splice(idx, 1);
    }
    saveStoredCart(state.cart);
    renderCart();
  });

  document.getElementById('hero-add-btn').addEventListener('click', () => {
    const heroProd = state.activeHeroProduct || CATALOG[0];
    const finishName = window.AETHER_FINISHES[state.finish].name;
    addToCart({
      key: `${heroProd.id}-${state.finish}`,
      name: heroProd.name,
      variant: heroProd.id === 'aether-studio' ? finishName : heroProd.variant,
      price: heroProd.price
    });
    openDrawer();
  });

  document.getElementById('config-add-btn').addEventListener('click', () => {
    const finishName = window.AETHER_FINISHES[state.finish].name;
    const tierLabel = state.edition === 'founders' ? 'Mastering Bundle (+ Dock & Pads)' : 'Studio Standard';
    addToCart({
      key: `aether-studio-${state.finish}-${state.edition}`,
      name: 'Aether Studio ANC',
      variant: `${finishName} · ${tierLabel}`,
      price: state.editionPrice
    });
    openDrawer();
  });

  checkoutBtn.addEventListener('click', () => {
    if (state.cart.length === 0) {
      if (checkoutAuthPrompt) checkoutAuthPrompt.classList.add('is-hidden');
      checkoutFeedback.textContent = 'Add a headphone or accessory first.';
      return;
    }
    const user = getStoredUser();
    if (!user) {
      checkoutFeedback.textContent = '';
      if (checkoutAuthPrompt) checkoutAuthPrompt.classList.remove('is-hidden');
      showToast('Please sign in or sign up to checkout');
      return;
    }
    if (checkoutAuthPrompt) checkoutAuthPrompt.classList.add('is-hidden');
    const orderNum = `AE-${Math.floor(100000 + Math.random() * 900000)}`;
    state.cart = [];
    saveStoredCart(state.cart);
    renderCart();
    checkoutFeedback.textContent = `Demo order ${orderNum} recorded for ${user.email} (no payment charged).`;
    showToast(`Demo order ${orderNum} recorded`);
  });

  // Newsletter Drop Signup (demo preview)
  document.getElementById('newsletter-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const emailInput = document.getElementById('newsletter-email');
    if (emailInput.value.trim()) {
      showToast('Demo newsletter signup recorded locally');
      emailInput.value = '';
    }
  });

  // --- Demo Account Session State (synced with login.html, no passwords) ---
  const accountArea = document.getElementById('account-area');
  function getStoredUser() {
    try {
      const raw = localStorage.getItem('aether_user');
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return null;
      const name = typeof parsed.name === 'string' ? parsed.name.trim().slice(0, 80) : '';
      const email = typeof parsed.email === 'string' ? parsed.email.trim().slice(0, 120) : '';
      if (!name || !email) return null;
      const clean = { name, email, demoMode: true };
      if (Object.prototype.hasOwnProperty.call(parsed, 'password')) {
        localStorage.setItem('aether_user', JSON.stringify(clean));
      }
      return clean;
    } catch (_) {
      return null;
    }
  }

  function renderAccountNav() {
    if (!accountArea) return;
    accountArea.textContent = '';
    const user = getStoredUser();
    if (!user) {
      const signInLink = document.createElement('a');
      signInLink.href = 'login.html';
      signInLink.className = 'account-btn';
      signInLink.id = 'signin-nav-link';
      signInLink.textContent = 'Sign In';
      accountArea.appendChild(signInLink);
      return;
    }
    const initials = (user.name || 'S')
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((s) => s[0].toUpperCase())
      .join('') || 'S';

    const chip = document.createElement('span');
    chip.className = 'account-chip';
    chip.title = user.email;

    const avatar = document.createElement('span');
    avatar.className = 'account-avatar';
    avatar.textContent = initials;

    const nameSpan = document.createElement('span');
    nameSpan.textContent = user.name;

    chip.appendChild(avatar);
    chip.appendChild(nameSpan);

    const signoutBtn = document.createElement('button');
    signoutBtn.type = 'button';
    signoutBtn.className = 'signout-btn';
    signoutBtn.id = 'signout-btn';
    signoutBtn.textContent = 'Sign Out';
    signoutBtn.addEventListener('click', () => {
      try {
        localStorage.removeItem('aether_user');
      } catch (_) {
        // Ignore storage errors
      }
      renderAccountNav();
      showToast('Signed out of Aether Audio');
    });

    accountArea.appendChild(chip);
    accountArea.appendChild(signoutBtn);
  }

  // Toast Helper
  const toastEl = document.getElementById('toast');
  let toastTimer = null;
  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.classList.remove('is-visible');
    }, 2600);
  }

  // Initial render
  renderAccountNav();
  renderCatalog();
  applyFinish(state.finish);
  renderCart();
  updateScrollChoreography();

  if (new URLSearchParams(window.location.search).get('openCart') === '1') {
    openDrawer();
    const cleanUrl = `${window.location.pathname}${window.location.hash}`;
    window.history.replaceState({}, '', cleanUrl);
    const user = getStoredUser();
    if (user) {
      showToast(`Signed in as ${user.name}. Ready for checkout.`);
    }
  }
})();
