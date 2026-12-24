/**
 * Att — Sidebar & Topbar Navigation + Page Routing
 */

import { Auth } from './auth.js';
import { DB } from './database.js';
import { escapeHtml, getInitials, renderIcons } from './utils.js';

const NAV_GROUPS = [
  {
    title: 'Overview',
    items: [
      { id: 'dashboard', label: 'Dashboard', icon: 'layout-dashboard' },
    ],
  },
  {
    title: 'Academic Management',
    items: [
      { id: 'universities', label: 'Universities', icon: 'landmark' },
      { id: 'students', label: 'Students', icon: 'graduation-cap' },
      { id: 'teachers', label: 'Teachers', icon: 'users' },
      { id: 'faculties', label: 'Faculties', icon: 'building-2' },
      { id: 'departments', label: 'Departments', icon: 'folder-tree' },
      { id: 'programmes', label: 'Programmes', icon: 'award' },
      { id: 'academic-years', label: 'Academic Years', icon: 'calendar-range' },
      { id: 'sections', label: 'Sections', icon: 'layers' },
      { id: 'courses', label: 'Courses', icon: 'book-open' },
      { id: 'timetable', label: 'Timetable', icon: 'calendar-days' },
    ],
  },
  {
    title: 'Attendance',
    items: [
      { id: 'live-attendance', label: 'Live Attendance', icon: 'qr-code' },
      { id: 'attendance-records', label: 'Attendance Records', icon: 'clipboard-check' },
      { id: 'reports', label: 'Attendance Reports', icon: 'bar-chart-3' },
    ],
  },
  {
    title: 'Administration',
    items: [
      { id: 'notifications', label: 'Notifications', icon: 'bell' },
      { id: 'audit-logs', label: 'Audit Logs', icon: 'shield-alert' },
      { id: 'settings', label: 'Settings', icon: 'settings' },
    ],
  },
];

export const Navigation = {
  currentPage: 'dashboard',
  onNavigate: null,
  onLogout: null,

  init({ onNavigate, onLogout }) {
    this.onNavigate = onNavigate;
    this.onLogout = onLogout;
  },

  getPageLabel(pageId) {
    for (const group of NAV_GROUPS) {
      const found = group.items.find((i) => i.id === pageId);
      if (found) return found.label;
    }
    return 'Dashboard';
  },

  getUnreadCount(session) {
    const db = DB.load();
    return db.notifications.filter(
      (n) =>
        !n.read &&
        (n.roleTarget === 'All' ||
          n.roleTarget === session.role ||
          (n.userEmail && n.userEmail === session.email))
    ).length;
  },

  render(activePage) {
    const session = Auth.getSession();
    if (!session) return;

    this.currentPage = Auth.canAccessPage(activePage) ? activePage : 'dashboard';
    this.renderSidebar(session);
    this.renderTopbar(session);
    renderIcons();
  },

  renderSidebar(session) {
    const sidebar = document.getElementById('sidebar');
    const uni = DB.load().universities[0];

    const groupsHtml = NAV_GROUPS.map((group) => {
      const visibleItems = group.items.filter((item) => Auth.canAccessPage(item.id));
      if (visibleItems.length === 0) return '';

      return `
        <div class="sidebar-group">
          <div class="sidebar-group-title">${escapeHtml(group.title)}</div>
          ${visibleItems
            .map(
              (item) => `
              <button
                type="button"
                class="sidebar-link ${this.currentPage === item.id ? 'active' : ''}"
                data-page="${escapeHtml(item.id)}"
              >
                <i data-lucide="${escapeHtml(item.icon)}"></i>
                <span>${escapeHtml(item.label)}</span>
              </button>
            `
            )
            .join('')}
        </div>
      `;
    }).join('');

    sidebar.innerHTML = `
      <div class="sidebar-header">
        <div class="sidebar-brand">
          <img src="assets/icons/favicon.svg" alt="Att" width="28" height="28" />
          <div>
            <span>Att</span>
            <span class="sidebar-brand-sub">${escapeHtml(uni ? uni.shortName : 'SMU')} Portal</span>
          </div>
        </div>
      </div>
      <nav class="sidebar-nav">${groupsHtml}</nav>
      <div class="sidebar-footer">
        <div>${escapeHtml(uni ? uni.name : "St. Mary's University")}</div>
        <div style="opacity:0.7;">Addis Ababa, Ethiopia</div>
      </div>
    `;

    sidebar.querySelectorAll('.sidebar-link').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.closeMobileSidebar();
        if (this.onNavigate) this.onNavigate(btn.dataset.page);
      });
    });
  },

  renderTopbar(session) {
    const topbar = document.getElementById('topbar');
    const unread = this.getUnreadCount(session);
    const pageTitle = this.getPageLabel(this.currentPage);

    topbar.innerHTML = `
      <div class="topbar-left">
        <button type="button" class="topbar-menu-btn" id="mobile-menu-btn" aria-label="Toggle Menu">
          <i data-lucide="menu" width="18" height="18"></i>
        </button>
        <h2 class="topbar-title">${escapeHtml(pageTitle)}</h2>
      </div>
      <div class="topbar-right">
        <div class="topbar-search">
          <i data-lucide="search"></i>
          <input type="search" id="global-search-input" placeholder="Quick search..." aria-label="Quick search" />
        </div>
        <button type="button" class="topbar-icon-btn" id="topbar-notif-btn" title="Notifications" aria-label="Notifications">
          <i data-lucide="bell" width="17" height="17"></i>
          ${unread > 0 ? `<span class="topbar-badge">${unread}</span>` : ''}
        </button>
        <div class="topbar-user">
          <div class="avatar">${escapeHtml(getInitials(session.name))}</div>
          <div class="topbar-user-info">
            <div class="topbar-user-name">${escapeHtml(session.name)}</div>
            <div class="topbar-user-role">${escapeHtml(session.role)}</div>
          </div>
          <button type="button" class="btn btn-ghost btn-sm" id="logout-btn" title="Sign Out">
            <i data-lucide="log-out"></i>
            <span>Logout</span>
          </button>
        </div>
      </div>
    `;

    document.getElementById('mobile-menu-btn').addEventListener('click', () => this.openMobileSidebar());
    document.getElementById('sidebar-backdrop').addEventListener('click', () => this.closeMobileSidebar());
    document.getElementById('topbar-notif-btn').addEventListener('click', () => {
      if (this.onNavigate) this.onNavigate('notifications');
    });
    document.getElementById('logout-btn').addEventListener('click', () => {
      if (this.onLogout) this.onLogout();
    });

    const searchInput = document.getElementById('global-search-input');
    searchInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && searchInput.value.trim()) {
        const query = searchInput.value.trim();
        window.__attGlobalSearch = query;
        if (Auth.canAccessPage('students')) {
          this.onNavigate('students');
        } else if (Auth.canAccessPage('courses')) {
          this.onNavigate('courses');
        } else {
          this.onNavigate('attendance-records');
        }
      }
    });
  },

  openMobileSidebar() {
    document.getElementById('sidebar').classList.add('open');
    document.getElementById('sidebar-backdrop').classList.remove('hidden');
  },

  closeMobileSidebar() {
    document.getElementById('sidebar').classList.remove('open');
    document.getElementById('sidebar-backdrop').classList.add('hidden');
  },
};
