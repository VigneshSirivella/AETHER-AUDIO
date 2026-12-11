/**
 * AETHER AUDIO — Login & Registration Controller
 * Drives the interactive 3D headphone showcase on login.html, handles tab switching,
 * validation, password visibility toggles, and persists session in localStorage.
 */

(function () {
  'use strict';

  const STORAGE_KEY = 'aether_user';
  const USERS_KEY = 'aether_users';
  const params = new URLSearchParams(window.location.search);
  const initialMode = params.get('mode');
  const fromCheckout = params.get('from') === 'checkout';

  function getRegisteredUsers() {
    try {
      const raw = localStorage.getItem(USERS_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch (_) {
      return [];
    }
  }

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

  function isValidEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
  }

  async function verifyEmailDomain(email) {
    const parts = email.toLowerCase().split('@');
    const domain = parts[1];
    if (!domain) {
      return { ok: false, message: 'Please enter a valid email address.' };
    }
    if (DOMAIN_TYPOS[domain]) {
      return { ok: false, message: `Did you mean ${parts[0]}@${DOMAIN_TYPOS[domain]}?` };
    }
    if (BLOCKED_DOMAINS.has(domain)) {
      return { ok: false, message: 'Disposable or placeholder email domains are not allowed. Use a real email address.' };
    }

    // Live DNS MX check when online to reject non-existent domains
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = controller ? setTimeout(() => controller.abort(), 3000) : null;
    try {
      const res = await fetch(
        `https://dns.google/resolve?name=${encodeURIComponent(domain)}&type=MX`,
        controller ? { signal: controller.signal } : undefined
      );
      if (res.ok) {
        const data = await res.json();
        if (data.Status !== 0 || !Array.isArray(data.Answer) || data.Answer.length === 0) {
          return { ok: false, message: 'This email domain does not exist or cannot receive mail.' };
        }
      }
    } catch (_) {
      // Offline or DNS lookup blocked; rely on syntax and blocklist checks
    } finally {
      if (timer) clearTimeout(timer);
    }

    return { ok: true };
  }

  function saveRegisteredUser(newUser) {
    try {
      const users = getRegisteredUsers();
      const idx = users.findIndex((u) => u.email.toLowerCase() === newUser.email.toLowerCase());
      if (idx >= 0) {
        users[idx] = newUser;
      } else {
        users.push(newUser);
      }
      localStorage.setItem(USERS_KEY, JSON.stringify(users));
    } catch (_) {
      // Ignore storage errors
    }
  }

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

  // Tab Switching (Sign In / Create Account)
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

  // Show/Hide Password Toggles
  document.querySelectorAll('.toggle-pw-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const input = document.getElementById(btn.dataset.target);
      if (!input) return;
      const isHidden = input.type === 'password';
      input.type = isHidden ? 'text' : 'password';
      btn.textContent = isHidden ? 'Hide' : 'Show';
    });
  });

  function saveSessionAndRedirect(user) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(user));
    } catch (_) {
      // Ignore storage errors
    }
    window.location.href = fromCheckout ? 'index.html?openCart=1' : 'index.html';
  }

  // Sign In Submit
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
    const pw = document.getElementById('signin-password').value;

    if (!isValidEmail(email)) {
      signInError.textContent = 'Please enter a valid email address.';
      return;
    }
    if (pw.length < 6) {
      signInError.textContent = 'Password must be at least 6 characters.';
      return;
    }

    const registered = getRegisteredUsers().find(
      (u) => u.email.toLowerCase() === email.toLowerCase()
    );
    if (!registered) {
      signInError.textContent = 'No account found for this email. Please create an account first.';
      return;
    }
    if (registered.password !== pw) {
      signInError.textContent = 'Incorrect password for this account.';
      return;
    }

    saveSessionAndRedirect({
      name: registered.name || 'Studio Member',
      email: registered.email,
      signedInAt: Date.now()
    });
  });

  // Forgot Password inline feedback
  document.getElementById('forgot-btn').addEventListener('click', () => {
    signInError.textContent = '';
    const email = document.getElementById('signin-email').value.trim();
    if (!isValidEmail(email)) {
      signInError.textContent = 'Enter your email address first to send a reset link.';
      return;
    }
    signInSuccess.textContent = `Password reset instructions sent to ${email}.`;
  });

  // Create Account Submit
  const registerError = document.getElementById('register-error');
  const registerSubmitBtn = registerForm.querySelector('button[type="submit"]');

  registerForm.addEventListener('input', () => {
    registerError.textContent = '';
  });

  registerForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    registerError.textContent = '';

    const name = document.getElementById('reg-name').value.trim();
    const email = document.getElementById('reg-email').value.trim();
    const pw = document.getElementById('reg-password').value;
    const confirm = document.getElementById('reg-confirm').value;

    if (name.length < 2) {
      registerError.textContent = 'Please enter your full name.';
      return;
    }
    if (!isValidEmail(email)) {
      registerError.textContent = 'Please enter a valid email address.';
      return;
    }
    if (pw.length < 6) {
      registerError.textContent = 'Password must be at least 6 characters.';
      return;
    }
    if (pw !== confirm) {
      registerError.textContent = 'Passwords do not match.';
      return;
    }

    if (registerSubmitBtn) {
      registerSubmitBtn.disabled = true;
      registerSubmitBtn.textContent = 'Verifying email...';
    }
    const domainCheck = await verifyEmailDomain(email);
    if (registerSubmitBtn) {
      registerSubmitBtn.disabled = false;
      registerSubmitBtn.textContent = 'Create Account';
    }
    if (!domainCheck.ok) {
      registerError.textContent = domainCheck.message;
      return;
    }

    saveRegisteredUser({ name, email, password: pw });
    saveSessionAndRedirect({
      name,
      email,
      signedInAt: Date.now()
    });
  });
})();
