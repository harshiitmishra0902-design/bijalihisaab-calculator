import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { getSupabaseConfig } from './supabase-config.js';

const LOCAL_USERS_KEY = 'cg_bijli_users_v1';
const LOCAL_SESSION_KEY = 'cg_bijli_session_v1';

export function initAuthAndSplash({ skipSplashOnBoot = false } = {}) {
  const splashScreen = document.getElementById('splashScreen');
  const splashStatusText = document.getElementById('splashStatusText');
  const fStep1 = document.getElementById('fStep1');
  const fStep2 = document.getElementById('fStep2');
  const fStep3 = document.getElementById('fStep3');
  const friendlyCredit = document.getElementById('friendlyCredit');
  const splashProgressBar = document.getElementById('splashProgressBar');

  const authScreen = document.getElementById('authScreen');
  const appShell = document.getElementById('appShell');

  const authSwitchPrompt = document.getElementById('authSwitchPrompt');
  const authSwitchBtn = document.getElementById('authSwitchBtn');
  const authOrRow = document.getElementById('authOrRow');
  const forgotRow = document.getElementById('forgotRow');
  const authForm = document.getElementById('authForm');
  const authNameGroup = document.getElementById('authNameGroup');
  const authName = document.getElementById('authName');
  const authEmail = document.getElementById('authEmail');
  const authPassword = document.getElementById('authPassword');
  const authSubmitBtn = document.getElementById('authSubmitBtn');
  const forgotPasswordBtn = document.getElementById('forgotPasswordBtn');

  const otpForm = document.getElementById('otpForm');
  const otpEmailDisplay = document.getElementById('otpEmailDisplay');
  const otpTokenInput = document.getElementById('otpTokenInput');
  const resendOtpBtn = document.getElementById('resendOtpBtn');
  const backFromOtpBtn = document.getElementById('backFromOtpBtn');

  const forgotForm = document.getElementById('forgotForm');
  const resetEmail = document.getElementById('resetEmail');
  const backToSignInBtn = document.getElementById('backToSignInBtn');

  const recoveryForm = document.getElementById('recoveryForm');
  const recoveryEmailDisplay = document.getElementById('recoveryEmailDisplay');
  const recoveryOtpInput = document.getElementById('recoveryOtpInput');
  const recoveryNewPassword = document.getElementById('recoveryNewPassword');
  const resendRecoveryOtpBtn = document.getElementById('resendRecoveryOtpBtn');
  const backFromRecoveryBtn = document.getElementById('backFromRecoveryBtn');

  const authStatus = document.getElementById('authStatus');
  const userLabel = document.getElementById('userLabel');
  const signOutBtn = document.getElementById('signOutBtn');
  const replayIntroBtn = document.getElementById('replayIntroBtn');

  let authMode = 'signin';
  let pendingEmail = '';
  let localRecoveryOtp = '';
  let stepTimers = [];

  function clearSplashTimers() {
    for (const t of stepTimers) clearTimeout(t);
    stepTimers = [];
  }

  const cfg = getSupabaseConfig();
  const supabase = cfg.configured ? createClient(cfg.url, cfg.anonKey) : null;

  function getLocalUsers() {
    try {
      return JSON.parse(localStorage.getItem(LOCAL_USERS_KEY) || '[]');
    } catch {
      return [];
    }
  }

  function saveLocalUsers(users) {
    localStorage.setItem(LOCAL_USERS_KEY, JSON.stringify(users));
  }

  function getLocalSession() {
    try {
      const raw = localStorage.getItem(LOCAL_SESSION_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  function setLocalSession(user) {
    localStorage.setItem(LOCAL_SESSION_KEY, JSON.stringify(user));
  }

  function clearLocalSession() {
    localStorage.removeItem(LOCAL_SESSION_KEY);
  }

  async function getActiveUser() {
    if (supabase) {
      const { data } = await supabase.auth.getSession();
      return data?.session?.user || null;
    }
    return getLocalSession();
  }

  function playSplash() {
    clearSplashTimers();

    appShell.hidden = true;
    authScreen.hidden = true;
    splashScreen.hidden = false;

    fStep1.classList.add('active');
    fStep2.classList.remove('active');
    fStep3.classList.remove('active');
    friendlyCredit.hidden = true;
    splashStatusText.textContent = 'Enter your past & current kWh meter readings…';

    splashProgressBar.style.animation = 'none';
    void splashProgressBar.offsetWidth;
    splashProgressBar.style.animation = 'progressFill 5s linear forwards';

    stepTimers.push(
      setTimeout(() => {
        fStep2.classList.add('active');
        splashStatusText.textContent = 'Instantly calculate Units, Watts & ₹ Bill…';
      }, 1150)
    );

    stepTimers.push(
      setTimeout(() => {
        fStep3.classList.add('active');
        splashStatusText.textContent = 'Save & track your monthly bill history…';
      }, 2300)
    );

    stepTimers.push(
      setTimeout(() => {
        friendlyCredit.hidden = false;
      }, 3300)
    );

    stepTimers.push(
      setTimeout(() => {
        finishSplash();
      }, 5000)
    );
  }

  replayIntroBtn.addEventListener('click', playSplash);

  function showStatus(msg, type = 'error') {
    authStatus.textContent = msg;
    authStatus.className = `auth-status ${type}`;
    authStatus.hidden = false;
  }

  function hideStatus() {
    authStatus.hidden = true;
  }

  function hideAllAuthForms() {
    authForm.hidden = true;
    otpForm.hidden = true;
    forgotForm.hidden = true;
    recoveryForm.hidden = true;
  }

  function setAuthMode(mode) {
    authMode = mode;
    hideStatus();
    hideAllAuthForms();
    authForm.hidden = false;
    const isSignUp = mode === 'signup';
    authNameGroup.hidden = !isSignUp;
    authName.required = isSignUp;
    authOrRow.hidden = isSignUp;
    forgotRow.hidden = isSignUp;
    authSubmitBtn.textContent = isSignUp ? 'Sign up' : 'Log in';
    authSwitchPrompt.textContent = isSignUp
      ? 'Have an account?'
      : "Don't have an account?";
    authSwitchBtn.textContent = isSignUp ? 'Log in' : 'Sign up';
  }

  function showApp(user) {
    splashScreen.hidden = true;
    authScreen.hidden = true;
    appShell.hidden = false;
    const displayName =
      user?.user_metadata?.full_name || user?.name || user?.email || 'Student';
    userLabel.textContent = displayName;
  }

  function showAuth() {
    splashScreen.hidden = true;
    appShell.hidden = true;
    authScreen.hidden = false;
    setAuthMode('signin');
  }

  async function finishSplash() {
    clearSplashTimers();
    const user = await getActiveUser();
    if (user) {
      showApp(user);
    } else {
      showAuth();
    }
  }

  authSwitchBtn.addEventListener('click', () => {
    setAuthMode(authMode === 'signin' ? 'signup' : 'signin');
  });

  forgotPasswordBtn.addEventListener('click', () => {
    hideStatus();
    hideAllAuthForms();
    forgotForm.hidden = false;
    resetEmail.value = authEmail.value.trim();
  });

  backToSignInBtn.addEventListener('click', () => setAuthMode('signin'));
  backFromOtpBtn.addEventListener('click', () => setAuthMode('signup'));
  backFromRecoveryBtn.addEventListener('click', () => setAuthMode('signin'));

  // Sign In / Create Account
  authForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    hideStatus();

    const email = authEmail.value.trim().toLowerCase();
    const password = authPassword.value;

    if (!supabase) {
      const users = getLocalUsers();
      if (authMode === 'signup') {
        const name = authName.value.trim() || email.split('@')[0];
        if (users.some((u) => u.email === email)) {
          showStatus('Account already exists. Please Sign In.', 'error');
          return;
        }
        const newUser = { name, email, password };
        users.push(newUser);
        saveLocalUsers(users);
        setLocalSession({ name, email });
        showApp(newUser);
      } else {
        const found = users.find((u) => u.email === email);
        if (!found) {
          showStatus('No account found for this email. Click Create Account.', 'error');
          return;
        }
        if (found.password !== password) {
          showStatus('Incorrect password. Try again or click Forgot Password?.', 'error');
          return;
        }
        setLocalSession({ name: found.name, email: found.email });
        showApp(found);
      }
      return;
    }

    if (authMode === 'signup') {
      const fullName = authName.value.trim() || email.split('@')[0];
      authSubmitBtn.disabled = true;
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { full_name: fullName } },
      });
      authSubmitBtn.disabled = false;

      if (error) {
        showStatus(error.message, 'error');
        return;
      }

      if (data?.session?.user) {
        showApp(data.session.user);
        return;
      }

      pendingEmail = email;
      otpEmailDisplay.textContent = email;
      otpTokenInput.value = '';
      hideAllAuthForms();
      otpForm.hidden = false;
      showStatus('OTP sent to your email. Enter it below to verify.', 'success');
    } else {
      authSubmitBtn.disabled = true;
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      authSubmitBtn.disabled = false;

      if (error) {
        if (/email not confirmed/i.test(error.message)) {
          pendingEmail = email;
          otpEmailDisplay.textContent = email;
          hideAllAuthForms();
          otpForm.hidden = false;
          showStatus('Email not verified yet. Enter your OTP or click Resend OTP.', 'error');
          return;
        }
        showStatus(error.message, 'error');
        return;
      }

      showApp(data.user);
    }
  });

  // Verify Email OTP Token (Supabase)
  otpForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    hideStatus();
    if (!supabase) return;

    const token = otpTokenInput.value.trim();
    let { data, error } = await supabase.auth.verifyOtp({
      email: pendingEmail,
      token,
      type: 'signup',
    });

    if (error) {
      const fallback = await supabase.auth.verifyOtp({
        email: pendingEmail,
        token,
        type: 'email',
      });
      data = fallback.data;
      error = fallback.error;
    }

    if (error) {
      showStatus(error.message, 'error');
      return;
    }

    if (data?.user) {
      showApp(data.user);
    }
  });

  resendOtpBtn.addEventListener('click', async () => {
    hideStatus();
    if (!supabase || !pendingEmail) return;
    const { error } = await supabase.auth.resend({
      type: 'signup',
      email: pendingEmail,
    });
    if (error) {
      showStatus(error.message, 'error');
    } else {
      showStatus(`New OTP sent to ${pendingEmail}.`, 'success');
    }
  });

  // Forgot Password -> send OTP to email
  forgotForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    hideStatus();
    const email = resetEmail.value.trim().toLowerCase();

    if (!supabase) {
      const users = getLocalUsers();
      if (!users.some((u) => u.email === email)) {
        showStatus('No registered account found for this email.', 'error');
        return;
      }
      pendingEmail = email;
      localRecoveryOtp = String(Math.floor(100000 + Math.random() * 900000));
      recoveryEmailDisplay.textContent = email;
      recoveryOtpInput.value = '';
      recoveryNewPassword.value = '';
      hideAllAuthForms();
      recoveryForm.hidden = false;
      showStatus(
        `OTP sent (Local test mode: ${localRecoveryOtp}). Add Supabase keys in supabase-config.js for live Gmail delivery.`,
        'success'
      );
      return;
    }

    const { error } = await supabase.auth.resetPasswordForEmail(email);
    if (error) {
      showStatus(error.message, 'error');
      return;
    }

    pendingEmail = email;
    recoveryEmailDisplay.textContent = email;
    recoveryOtpInput.value = '';
    recoveryNewPassword.value = '';
    hideAllAuthForms();
    recoveryForm.hidden = false;
    showStatus('OTP sent to your email. Enter it below with your new password.', 'success');
  });

  // Resend Recovery OTP (unlimited client-side)
  resendRecoveryOtpBtn.addEventListener('click', async () => {
    hideStatus();
    if (!pendingEmail) return;

    if (!supabase) {
      localRecoveryOtp = String(Math.floor(100000 + Math.random() * 900000));
      showStatus(
        `New reset OTP sent (Local test mode: ${localRecoveryOtp}).`,
        'success'
      );
      return;
    }

    const { error } = await supabase.auth.resetPasswordForEmail(pendingEmail);
    if (error) {
      showStatus(error.message, 'error');
    } else {
      showStatus(`New password reset OTP sent to ${pendingEmail}.`, 'success');
    }
  });

  // Verify Recovery OTP & Save New Password
  recoveryForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    hideStatus();

    const token = recoveryOtpInput.value.trim();
    const newPassword = recoveryNewPassword.value;

    if (!supabase) {
      if (token !== localRecoveryOtp) {
        showStatus('Invalid OTP. Please check the code and try again.', 'error');
        return;
      }
      const users = getLocalUsers();
      const idx = users.findIndex((u) => u.email === pendingEmail);
      if (idx === -1) {
        showStatus('Account not found.', 'error');
        return;
      }
      users[idx].password = newPassword;
      saveLocalUsers(users);
      setAuthMode('signin');
      authEmail.value = pendingEmail;
      showStatus('New password saved! Please Sign In.', 'success');
      return;
    }

    const { error: verifyErr } = await supabase.auth.verifyOtp({
      email: pendingEmail,
      token,
      type: 'recovery',
    });
    if (verifyErr) {
      showStatus(verifyErr.message, 'error');
      return;
    }

    const { data, error: updateErr } = await supabase.auth.updateUser({
      password: newPassword,
    });
    if (updateErr) {
      showStatus(updateErr.message, 'error');
      return;
    }

    showApp(data.user);
  });

  // Sign Out
  signOutBtn.addEventListener('click', async () => {
    if (supabase) {
      await supabase.auth.signOut();
    } else {
      clearLocalSession();
    }
    authPassword.value = '';
    showAuth();
  });

  // Boot
  (async () => {
    if (skipSplashOnBoot) {
      const user = await getActiveUser();
      if (user) {
        showApp(user);
        return;
      }
    }
    playSplash();
  })();
}
