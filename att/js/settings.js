/**
 * Att — Settings, Demo Data Reset & Read-Only Audit Logs
 */

import { Auth } from './auth.js';
import { DB } from './database.js';
import { confirmDialog, escapeHtml, formatDateTime, renderIcons, showToast } from './utils.js';

export function renderAuditLogsPage() {
  const main = document.getElementById('main-content');
  let search = '';

  const draw = () => {
    const db = DB.load();
    const filtered = db.auditLogs.filter((a) => {
      const q = search.toLowerCase();
      return (
        !q ||
        a.action.toLowerCase().includes(q) ||
        a.user.toLowerCase().includes(q) ||
        a.description.toLowerCase().includes(q)
      );
    });

    main.innerHTML = `
      <div class="page-header">
        <div>
          <h1>Audit Logs</h1>
          <p class="page-subtitle">Immutable record of system, academic, and attendance changes.</p>
        </div>
      </div>

      <div class="card">
        <div class="toolbar">
          <div class="toolbar-filters">
            <div class="search-input-wrap">
              <i data-lucide="search"></i>
              <input type="search" class="form-control" id="audit-search" placeholder="Search logs..." value="${escapeHtml(search)}" />
            </div>
          </div>
          <span class="text-muted" style="font-size:12px;">${filtered.length} entries (read-only)</span>
        </div>

        <div class="table-responsive">
          <table class="table">
            <thead>
              <tr>
                <th>Timestamp</th>
                <th>Action</th>
                <th>User</th>
                <th>Related ID</th>
                <th>Description</th>
              </tr>
            </thead>
            <tbody>
              ${
                filtered.length === 0
                  ? `<tr><td colspan="5" class="text-center text-muted">No audit entries found.</td></tr>`
                  : filtered
                      .map(
                        (a) => `
                    <tr>
                      <td class="tabular-nums" style="white-space:nowrap;">${formatDateTime(a.timestamp)}</td>
                      <td><span class="badge badge-primary">${escapeHtml(a.action)}</span></td>
                      <td><strong>${escapeHtml(a.user)}</strong> <span class="text-muted">(${escapeHtml(a.role)})</span></td>
                      <td class="mono">${escapeHtml(a.relatedRecord)}</td>
                      <td>${escapeHtml(a.description)}</td>
                    </tr>`
                      )
                      .join('')
              }
            </tbody>
          </table>
        </div>
      </div>
    `;
    renderIcons();

    document.getElementById('audit-search').oninput = (e) => {
      search = e.target.value;
      draw();
      const inp = document.getElementById('audit-search');
      inp.focus();
      inp.setSelectionRange(search.length, search.length);
    };
  };

  draw();
}

export function renderSettingsPage(onResetDone) {
  const main = document.getElementById('main-content');
  const db = DB.load();
  const s = db.settings;

  main.innerHTML = `
    <div class="page-header">
      <div>
        <h1>University Settings</h1>
        <p class="page-subtitle">Configure attendance policies, session defaults, and demo database state.</p>
      </div>
    </div>

    <div class="dashboard-grid-equal">
      <div class="card">
        <div class="card-header"><h3 class="card-title">Attendance Policy Configuration</h3></div>
        <div class="card-body">
          <form id="settings-form">
            <div class="form-group">
              <label class="form-label" for="set-threshold">Minimum Attendance Threshold (%)</label>
              <input class="form-control" type="number" min="1" max="100" id="set-threshold" value="${escapeHtml(s.attendanceThreshold)}" />
              <span class="form-hint">Students below this threshold are flagged in dashboards and reports.</span>
            </div>
            <div class="form-group">
              <label class="form-label" for="set-duration">Default QR Session Duration (Minutes)</label>
              <input class="form-control" type="number" min="1" max="120" id="set-duration" value="${escapeHtml(s.defaultSessionDurationMinutes)}" />
            </div>
            <div class="form-group">
              <label class="form-label" for="set-grace">Late Grace Period (Minutes)</label>
              <input class="form-control" type="number" min="0" max="60" id="set-grace" value="${escapeHtml(s.lateGraceMinutes)}" />
              <span class="form-hint">Check-ins after this window are marked Late.</span>
            </div>
            <button type="submit" class="btn btn-primary">
              <i data-lucide="save"></i> Save Policy Settings
            </button>
          </form>
        </div>
      </div>

      <div class="card">
        <div class="card-header"><h3 class="card-title">Prototype Data Management</h3></div>
        <div class="card-body">
          <p class="text-secondary" style="font-size:13px; margin-bottom:14px;">
            All records are stored locally in your browser's LocalStorage. You can reset the prototype
            database back to the initial St. Mary's University demonstration dataset at any time.
          </p>
          <button type="button" class="btn btn-danger" id="reset-demo-btn">
            <i data-lucide="rotate-ccw"></i> Reset Demo Data
          </button>
        </div>
      </div>
    </div>
  `;
  renderIcons();

  document.getElementById('settings-form').onsubmit = (e) => {
    e.preventDefault();
    const threshold = parseInt(document.getElementById('set-threshold').value, 10) || 75;
    const duration = parseInt(document.getElementById('set-duration').value, 10) || 15;
    const grace = parseInt(document.getElementById('set-grace').value, 10) || 5;

    const data = DB.load();
    data.settings.attendanceThreshold = threshold;
    data.settings.defaultSessionDurationMinutes = duration;
    data.settings.lateGraceMinutes = grace;
    DB.save(data);

    const session = Auth.getSession();
    DB.addAuditLog({
      action: 'Settings Updated',
      user: session.name,
      role: session.role,
      relatedRecord: 'SETTINGS',
      description: `Updated policy: threshold=${threshold}%, duration=${duration}m, grace=${grace}m`,
    });
    showToast('Policy settings saved.', 'success');
  };

  document.getElementById('reset-demo-btn').onclick = async () => {
    const ok = await confirmDialog({
      title: 'Reset Demo Data',
      message: 'This will restore all sample St. Mary\'s University records and clear custom changes. Continue?',
      confirmLabel: 'Reset Data',
    });
    if (!ok) return;
    DB.reset();
    showToast('Demo database reset to initial state.', 'success');
    if (onResetDone) onResetDone();
  };
}
