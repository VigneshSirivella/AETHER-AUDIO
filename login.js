/**
 * AETHER AUDIO — Demonstration Profile & Session Controller
 * Drives the interactive 3D headphone showcase on login.html, handles demo
 * Sign In / Create Demo Profile tab switching, email validation, and persists
 * non-sensitive demonstration session state in localStorage (no passwords).
 */

(function () {
  'use strict';

  const STORAGE_KEY = 'aether_user';
  const USERS_KEY = 'aether_users';
  const params = new URLSearchParams(window.location.search);
  const initialMode = params.get('mode');
  const fromCheckout = params.get('from') === 'checkout';

  const BLOCKED_DOMAINS = new Set([
    'example.com', 'example.org', 'example.net',
    'test.com', 'test.org', 'test.net',
    'fake.com', 'fakemail.com', 'dummy.com', 'invalid.com', 'localhost',
    'mailinator.com', 'tempmail.com', 'temp-mail.org', 'guerrillamail.com',
    'guerrillamail.org', '10minutemail.com', 'yopmail.com', 'throwaway.email',
    'trashmail.com', 'getnada.com', 'fakeinbox.com', 'sharklasers.com',
    'dispostable.com', 'maildrop.cc', 'mintemail.com', 'mohmal.com'
  ]);

  const DOMAIN_TYPOS = {
    'gmial.com': 'gmail.com',
    'gmai.com': 'gmail.com',
    'gamil.com': 'gmail.com',
    'gnail.com': 'gmail.com',
    'gmail.co': 'gmail.com',
    'yaho.com': 'yahoo.com',
    'yahooo.com': 'yahoo.com',
    'hotmal.com': 'hotmail.com',
    'hotmai.com': 'hotmail.com',
    'outlok.com': 'outlook.com',
    'outloo.com': 'outlook.com'
  };

  function sanitizeProfile(entry) {
    if (!entry || typeof entry !== 'object') return null;
    const name = typeof entry.name === 'string' ? entry.name.trim().slice(0, 80) : '';
    const email = typeof entry.email === 'string' ? entry.email.trim().slice(0, 120) : '';
    if (!name || !email) return null;
    return {
      name,
      email,
      createdAt: typeof entry.createdAt === 'number' ? entry.createdAt : Date.now()
    };
  }

  function getDemoProfiles() {
    try {
      const raw = localStorage.getItem(USERS_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(parsed)) return [];
      const cleaned = parsed.map(sanitizeProfile).filter(Boolean);
      // Scrub any legacy password field from previous browser storage
      if (parsed.some((item) => item && Object.prototype.hasOwnProperty.call(item, 'password'))) {
        localStorage.setItem(USERS_KEY, JSON.stringify(cleaned));
      }
      return cleaned;
    } catch (_) {
      return [];
    }
  }

  function isValidEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
  }

  function validateEmailInput(email) {
    if (!isValidEmail(email)) {
      return { ok: false, message: 'Please enter a valid email address.' };
    }
    const parts = email.toLowerCase().split('@');
    const domain = parts[1];
    if (DOMAIN_TYPOS[domain]) {
      return { ok: false, message: `Did you mean ${parts[0]}@${DOMAIN_TYPOS[domain]}?` };
    }
    if (BLOCKED_DOMAINS.has(domain)) {
      return { ok: false, message: 'Disposable or placeholder email domains are not allowed.' };
    }
    return { ok: true };
  }

  function saveDemoProfile(newProfile) {
    try {
      const safe = sanitizeProfile(newProfile);
      if (!safe) return;
      const profiles = getDemoProfiles();
      const idx = profiles.findIndex((u) => u.email.toLowerCase() === safe.email.toLowerCase());
      if (idx >= 0) {
        profiles[idx] = safe;
      } else {
        profiles.push(safe);
      }
      localStorage.setItem(USERS_KEY, JSON.stringify(profiles));
    } catch (_) {
      // Ignore storage errors
    }
  }

  // Scrub any legacy fields on active demo session
  getDemoProfiles();

  // Initialize 3D showcase headphone on login page
  const loginCanvas = document.getElementById('login-3d-canvas');
  if (loginCanvas && window.Aether3DEngine) {
    const engine = new window.Aether3DEngine(loginCanvas, { finish: 'obsidian', modelId: 'studio' });
    engine.setChoreography({
      rotY: -0.45,
      rotX: 0.16,
      explode: 0,
      dist: 4.15,
      offsetX: 0,
      offsetY: -0.04,
      autoSpin: true
    });
  }

  // Tab Switching (Demo Sign In / Create Demo Profile)
  const tabSignIn = document.getElementById('tab-signin');
  const tabRegister = document.getElementById('tab-register');
  const signInForm = document.getElementById('signin-form');
  const registerForm = document.getElementById('register-form');

  function showTab(mode) {
    const isSignIn = mode === 'signin';
    tabSignIn.classList.toggle('is-active', isSignIn);
    tabRegister.classList.toggle('is-active', !isSignIn);
    tabSignIn.setAttribute('aria-selected', String(isSignIn));
    tabRegister.setAttribute('aria-selected', String(!isSignIn));
    signInForm.classList.toggle('is-hidden', !isSignIn);
    registerForm.classList.toggle('is-hidden', isSignIn);
  }

  tabSignIn.addEventListener('click', () => showTab('signin'));
  tabRegister.addEventListener('click', () => showTab('register'));

  if (initialMode === 'register') {
    showTab('register');
  }

  function saveSessionAndRedirect(user) {
    try {
      const session = {
        name: user.name,
        email: user.email,
        demoMode: true,
        signedInAt: Date.now()
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
    } catch (_) {
      // Ignore storage errors
    }
    window.location.href = fromCheckout ? 'index.html?openCart=1' : 'index.html';
  }

  // Demo Sign In Submit
  const signInError = document.getElementById('signin-error');
  const signInSuccess = document.getElementById('signin-success');

  signInForm.addEventListener('input', () => {
    signInError.textContent = '';
    signInSuccess.textContent = '';
  });

  signInForm.addEventListener('submit', (e) => {
    e.preventDefault();
    signInError.textContent = '';
    signInSuccess.textContent = '';

    const email = document.getElementById('signin-email').value.trim();
    if (!isValidEmail(email)) {
      signInError.textContent = 'Please enter a valid email address.';
      return;
    }

    const registered = getDemoProfiles().find(
      (u) => u.email.toLowerCase() === email.toLowerCase()
    );
    if (!registered) {
      signInError.textContent = 'No demo profile found for this email. Create a demo profile first.';
      return;
    }

    saveSessionAndRedirect({
      name: registered.name,
      email: registered.email
    });
  });

  // Create Demo Profile Submit
  const registerError = document.getElementById('register-error');

  registerForm.addEventListener('input', () => {
    registerError.textContent = '';
  });

  registerForm.addEventListener('submit', (e) => {
    e.preventDefault();
    registerError.textContent = '';

    const name = document.getElementById('reg-name').value.trim();
    const email = document.getElementById('reg-email').value.trim();

    if (name.length < 2) {
      registerError.textContent = 'Please enter a display name (at least 2 characters).';
      return;
    }
    const emailCheck = validateEmailInput(email);
    if (!emailCheck.ok) {
      registerError.textContent = emailCheck.message;
      return;
    }

    const profile = { name, email, createdAt: Date.now() };
    saveDemoProfile(profile);
    saveSessionAndRedirect(profile);
  });
})();
