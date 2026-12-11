/**
 * AETHER AUDIO — Login & Registration Controller
 * Drives the interactive 3D headphone showcase on login.html, handles tab switching,
 * validation, password visibility toggles, and persists session in localStorage.
 */

(function () {
  'use strict';

  const STORAGE_KEY = 'aether_user';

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
    localStorage.setItem(STORAGE_KEY, JSON.stringify(user));
    window.location.href = 'index.html';
  }

  // Sign In Submit
  const signInError = document.getElementById('signin-error');
  const signInSuccess = document.getElementById('signin-success');

  signInForm.addEventListener('submit', (e) => {
    e.preventDefault();
    signInError.textContent = '';
    signInSuccess.textContent = '';

    const email = document.getElementById('signin-email').value.trim();
    const pw = document.getElementById('signin-password').value;

    if (!email || !email.includes('@')) {
      signInError.textContent = 'Please enter a valid email address.';
      return;
    }
    if (pw.length < 6) {
      signInError.textContent = 'Password must be at least 6 characters.';
      return;
    }

    const nameFromEmail = email.split('@')[0]
      .replace(/[._-]+/g, ' ')
      .replace(/\b\w/g, (c) => c.toUpperCase());

    saveSessionAndRedirect({
      name: nameFromEmail || 'Studio Member',
      email,
      signedInAt: Date.now()
    });
  });

  // Forgot Password inline feedback
  document.getElementById('forgot-btn').addEventListener('click', () => {
    signInError.textContent = '';
    const email = document.getElementById('signin-email').value.trim();
    if (!email || !email.includes('@')) {
      signInError.textContent = 'Enter your email address first to send a reset link.';
      return;
    }
    signInSuccess.textContent = `Password reset instructions sent to ${email}.`;
  });

  // Demo Account quick sign-in
  document.getElementById('demo-login-btn').addEventListener('click', () => {
    saveSessionAndRedirect({
      name: 'Alex Mercer',
      email: 'alex@aetheraudio.com',
      signedInAt: Date.now()
    });
  });

  // Create Account Submit
  const registerError = document.getElementById('register-error');

  registerForm.addEventListener('submit', (e) => {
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
    if (!email || !email.includes('@')) {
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

    saveSessionAndRedirect({
      name,
      email,
      signedInAt: Date.now()
    });
  });
})();
