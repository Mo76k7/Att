/**
 * Att — In-App Notifications Module
 */

import { Auth } from './auth.js';
import { DB } from './database.js';
import { escapeHtml, formatDateTime, renderIcons, showToast } from './utils.js';

export function renderNotificationsPage(onUpdated) {
  const main = document.getElementById('main-content');
  const session = Auth.getSession();

  const draw = () => {
    const db = DB.load();
    const myNotifs = db.notifications.filter(
      (n) =>
        n.roleTarget === 'All' ||
        n.roleTarget === session.role ||
        (n.userEmail && n.userEmail === session.email)
    );

    main.innerHTML = `
      <div class="page-header">
        <div>
          <h1>Notifications</h1>
          <p class="page-subtitle">Real-time academic and attendance alerts.</p>
        </div>
        <div class="page-actions">
          <button type="button" class="btn btn-secondary" id="mark-all-read-btn">
            <i data-lucide="check-check"></i> Mark All Read
          </button>
        </div>
      </div>

      <div class="card">
        <div class="card-body">
          ${
            myNotifs.length === 0
              ? `<div class="empty-state"><h3>No notifications</h3><p>You are all caught up.</p></div>`
              : myNotifs
                  .map(
                    (n) => `
                  <div class="alert alert-${escapeHtml(n.type || 'info')}" style="margin-bottom:10px; opacity:${n.read ? '0.68' : '1'};">
                    <i data-lucide="${n.type === 'success' ? 'check-circle-2' : n.type === 'warning' ? 'alert-triangle' : 'bell'}" width="18" height="18"></i>
                    <div style="flex:1;">
                      <div style="display:flex; justify-content:space-between; gap:8px;">
                        <strong>${escapeHtml(n.title)}</strong>
                        <span style="font-size:11.5px;">${formatDateTime(n.createdAt)}</span>
                      </div>
                      <div style="margin-top:2px;">${escapeHtml(n.message)}</div>
                    </div>
                  </div>
                `
                  )
                  .join('')
          }
        </div>
      </div>
    `;
    renderIcons();

    document.getElementById('mark-all-read-btn').onclick = () => {
      const data = DB.load();
      data.notifications.forEach((n) => {
        if (
          n.roleTarget === 'All' ||
          n.roleTarget === session.role ||
          (n.userEmail && n.userEmail === session.email)
        ) {
          n.read = true;
        }
      });
      DB.save(data);
      showToast('All notifications marked as read.', 'success');
      draw();
      if (onUpdated) onUpdated();
    };
  };

  draw();
}
