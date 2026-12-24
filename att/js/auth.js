/**
 * Att — Demonstration Authentication & Role-Based Authorization
 * NOTE: Prototype client-side auth only. Replace with server-side OAuth2/JWT in production.
 */

import { DB } from './database.js';
import { escapeHtml, renderIcons, showToast } from './utils.js';

const SESSION_KEY = 'att_auth_session_v1';

// Demo credential store (separated from UI/DB so server auth can replace it cleanly)
const DEMO_ACCOUNTS = [
  {
    email: 'superadmin@att.demo',
    password: 'super123',
    role: 'Super Admin',
    name: 'System Super Admin',
    linkedId: null,
  },
  {
    email: 'admin@att.demo',
    password: 'admin123',
    role: 'University Admin',
    name: "SMU Registrar Admin",
    linkedId: 'UNI-001',
  },
  {
    email: 'teacher@att.demo',
    password: 'teacher123',
    role: 'Teacher',
    name: 'Dr. Dawit Mekonnen',
    linkedId: 'TCH-001',
  },
  {
    email: 'student@att.demo',
    password: 'student123',
    role: 'Student',
    name: 'Abebe Tadesse',
    linkedId: 'STU-001',
  },
];

// Role-based page access matrix
const ROLE_PAGES = {
  'Super Admin': [
    'dashboard', 'universities', 'faculties', 'departments', 'programmes',
    'academic-years', 'sections', 'students', 'teachers', 'courses',
    'timetable', 'attendance-records', 'reports', 'notifications', 'audit-logs', 'settings',
  ],
  'University Admin': [
    'dashboard', 'students', 'teachers', 'faculties', 'departments',
    'programmes', 'academic-years', 'sections', 'courses', 'timetable',
    'attendance-records', 'reports', 'notifications', 'audit-logs', 'settings',
  ],
  Teacher: [
    'dashboard', 'live-attendance', 'courses', 'timetable',
    'attendance-records', 'reports', 'notifications',
  ],
  Student: [
    'dashboard', 'live-attendance', 'courses', 'timetable',
    'attendance-records', 'notifications',
  ],
};

export const Auth = {
  getSession() {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    try {
      return JSON.parse(raw);
    } catch {
      return null;
    }
  },

  login(email, password) {
    const cleanEmail = String(email || '').trim().toLowerCase();
    const account = DEMO_ACCOUNTS.find(
      (a) => a.email.toLowerCase() === cleanEmail && a.password === password
    );
    if (!account) {
      return { ok: false, error: 'Invalid email or password.' };
    }

    // Resolve live name from DB if linked to a teacher or student record
    let displayName = account.name;
    if (account.role === 'Teacher' && account.linkedId) {
      const t = DB.getTeacher(account.linkedId);
      if (t) displayName = t.fullName;
    } else if (account.role === 'Student' && account.linkedId) {
      const s = DB.getStudent(account.linkedId);
      if (s) displayName = s.fullName;
    }

    const session = {
      email: account.email,
      role: account.role,
      name: displayName,
      linkedId: account.linkedId,
      loggedInAt: new Date().toISOString(),
    };
    localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    return { ok: true, session };
  },

  logout() {
    localStorage.removeItem(SESSION_KEY);
  },

  canAccessPage(pageId) {
    const session = this.getSession();
    if (!session) return false;
    const allowed = ROLE_PAGES[session.role] || [];
    return allowed.includes(pageId);
  },

  isRole(...roles) {
    const session = this.getSession();
    return Boolean(session && roles.includes(session.role));
  },

  renderLogin(onSuccess) {
    const authView = document.getElementById('auth-view');
    const appShell = document.getElementById('app-shell');
    appShell.classList.add('hidden');
    authView.classList.remove('hidden');

    authView.innerHTML = `
      <div class="auth-container">
        <div class="auth-brand-panel">
          <div>
            <div class="sidebar-brand">
              <img src="assets/icons/favicon.svg" alt="Att Logo" width="34" height="34" />
              <div>
                <span>Att</span>
                <span class="sidebar-brand-sub">University Operations Platform</span>
              </div>
            </div>
            <h1>Academic Operations &amp; Digital Attendance</h1>
            <p>
              Unified platform for St. Mary's University (Addis Ababa) to manage faculties,
              students, timetables, and verified QR-based classroom attendance.
            </p>
            <ul class="auth-feature-list">
              <li><i data-lucide="check-circle-2" width="16" height="16"></i><span>Connected University → Section → Student hierarchy</span></li>
              <li><i data-lucide="check-circle-2" width="16" height="16"></i><span>Conflict-free weekly timetable scheduling</span></li>
              <li><i data-lucide="check-circle-2" width="16" height="16"></i><span>Live QR &amp; manual code classroom attendance</span></li>
              <li><i data-lucide="check-circle-2" width="16" height="16"></i><span>Configurable thresholds, CSV reports &amp; audit logs</span></li>
            </ul>
          </div>
          <div style="font-size:12px; color:rgba(255,255,255,0.6);">
            Prototype v1.0 &bull; LocalStorage Persistence &bull; Demo Mode
          </div>
        </div>

        <div class="auth-form-panel">
          <h2>Sign in to Att</h2>
          <p class="text-secondary" style="font-size:13px; margin-bottom:18px;">
            Enter your credentials or select a demonstration role below.
          </p>

          <form id="login-form" novalidate>
            <div class="form-group">
              <label class="form-label" for="login-email">Email Address</label>
              <input class="form-control" type="email" id="login-email" placeholder="name@att.demo" required />
            </div>
            <div class="form-group">
              <label class="form-label" for="login-password">Password</label>
              <input class="form-control" type="password" id="login-password" placeholder="Enter password" required />
            </div>
            <div id="login-error" class="form-error hidden" style="margin-bottom:10px;"></div>
            <button type="submit" class="btn btn-primary btn-block" style="margin-top:6px;">
              <i data-lucide="log-in"></i> Sign In
            </button>
          </form>

          <div class="demo-accounts-box">
            <div class="demo-accounts-title">Demo Accounts (Click to Autofill)</div>
            <div class="demo-account-grid">
              ${DEMO_ACCOUNTS.map(
                (acc) => `
                <button type="button" class="demo-account-btn" data-email="${escapeHtml(acc.email)}" data-pass="${escapeHtml(acc.password)}">
                  <span class="demo-account-role">${escapeHtml(acc.role)}</span>
                  <span class="demo-account-creds">${escapeHtml(acc.email)} / ${escapeHtml(acc.password)}</span>
                </button>`
              ).join('')}
            </div>
          </div>
        </div>
      </div>
    `;

    renderIcons();

    authView.querySelectorAll('.demo-account-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.getElementById('login-email').value = btn.dataset.email;
        document.getElementById('login-password').value = btn.dataset.pass;
        document.getElementById('login-error').classList.add('hidden');
      });
    });

    document.getElementById('login-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const email = document.getElementById('login-email').value;
      const password = document.getElementById('login-password').value;
      const errEl = document.getElementById('login-error');

      const res = Auth.login(email, password);
      if (!res.ok) {
        errEl.textContent = res.error;
        errEl.classList.remove('hidden');
        return;
      }

      errEl.classList.add('hidden');
      showToast(`Signed in as ${res.session.name} (${res.session.role})`, 'success');
      onSuccess(res.session);
    });
  },
};
