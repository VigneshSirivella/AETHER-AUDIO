# AETHER AUDIO

A zero-dependency 3D headphone e-commerce storefront and interactive product showcase built with vanilla HTML, CSS, JavaScript, and a custom WebGL rendering engine.

## Features

- **Custom WebGL 3D Engine (`engine3d.js`)**
  - Procedural 3D geometry and PBR-inspired shading with no external 3D libraries.
  - Interactive 360° drag-to-orbit hero stage, camera reset, and sequential exploded-view disassembly.
  - Multiple 3D product models (`studio`, `reference`, `monitor`, `amp`, `dock`, `cable`, `case`) rendered both on the main stage and via a shared offscreen renderer (`AetherCard3DRenderer`) across product cards.
  - 4 synchronized colorways (`Obsidian Titanium`, `Glacier Pearl`, `Champagne Bronze`, and `Cobalt Pulse`) that dynamically update both 3D materials and UI accent colors.
- **Scroll-Choreographed Acoustic Architecture**
  - Fixed 3D stage transitions through camera angles and exploded transducer layers as you scroll through the 3 engineering steps (`Acoustic Chamber`, `Exploded Core`, `Ergonomic Balance`).
- **12-Product Storefront (`app.js`)**
  - Live category filtering (`All`, `Over-Ear ANC`, `Open-Back`, `Studio & DJ`, `Amps & Care`), text search, and sorting (`Featured`, `Price: Low to High`, `Price: High to Low`, `Top Rated`).
  - Interactive 3D tilt cards with hover animations, quick **Add +** to cart, and **3D** inspect buttons that load any model directly into the hero stage.
- **Custom Order Configurator & Slide-Over Cart**
  - Configure finish and bundle tier (`Studio Standard` or `Mastering Bundle`).
  - Slide-over shopping cart drawer with `localStorage` persistence (`aether_cart`), quantity controls, dynamic free-shipping progress meter ($200 threshold), and checkout gating that prompts guests to sign in or create a local demo profile before previewing an order.
- **Demonstration Sign-In & Profile View (`login.html`, `login.js`)**
  - Dedicated demonstration access view with a live 3D headphone showcase, **Demo Sign In** / **Create Demo Profile** tabs, client-side email validation, and `localStorage` demo session persistence (`aether_user`, `aether_users`) without collecting or storing passwords.

## Project Structure

```text
AETHER AUDIO/
├── index.html     # Main storefront, 3D stage, catalog, configurator, and cart drawer
├── login.html     # Member sign-in and account creation page
├── styles.css     # Storefront, 3D stage, cart drawer, and auth styling
├── engine3d.js    # Zero-dependency WebGL 3D renderer and product geometry
├── app.js         # Catalog data, filtering/sorting, scroll choreography, and cart logic
├── login.js       # Demonstration profile controller and localStorage session handling
├── vercel.json    # Security headers configuration for static Vercel deployment
└── README.md      # Project documentation
```

## Getting Started

Because the project uses pure static HTML, CSS, and JavaScript with no build step or package dependencies, you can run it with any local HTTP server.

### Option 1: Python (recommended)

```bash
python3 -m http.server 8080
```

Then open [http://localhost:8080](http://localhost:8080) in a WebGL-enabled browser.

### Option 2: Node.js (`npx serve`)

```bash
npx serve -l 8080 .
```

### Option 3: PHP

```bash
php -S localhost:8080
```

## Browser Support

Requires a modern browser with **WebGL** enabled (Chrome, Firefox, Safari, or Edge).
