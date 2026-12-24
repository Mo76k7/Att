/**
 * Att — Main Application Entry Point & Router
 */

import { Auth } from './auth.js';
import { DB } from './database.js';
import { Navigation } from './navigation.js';
import { renderDashboardPage } from './dashboard.js';
import { renderUniversitiesPage, renderFacultiesPage } from './faculties.js';
import {
  renderDepartmentsPage,
  renderProgrammesPage,
  renderAcademicYearsPage,
  renderSectionsPage,
} from './departments.js';
import { renderStudentsPage } from './students.js';
import { renderTeachersPage } from './teachers.js';
import { renderCoursesPage } from './courses.js';
import { renderTimetablePage } from './timetable.js';
import { renderLiveAttendancePage, renderAttendanceRecordsPage } from './attendance.js';
import { renderReportsPage } from './reports.js';
import { renderNotificationsPage } from './notifications.js';
import { renderAuditLogsPage, renderSettingsPage } from './settings.js';

function navigateTo(pageId) {
  const session = Auth.getSession();
  if (!session) {
    startAuthFlow();
    return;
  }

  const targetPage = Auth.canAccessPage(pageId) ? pageId : 'dashboard';
  Navigation.render(targetPage);

  switch (targetPage) {
    case 'dashboard':
      renderDashboardPage(navigateTo);
      break;
    case 'universities':
      renderUniversitiesPage();
      break;
    case 'faculties':
      renderFacultiesPage();
      break;
    case 'departments':
      renderDepartmentsPage();
      break;
    case 'programmes':
      renderProgrammesPage();
      break;
    case 'academic-years':
      renderAcademicYearsPage();
      break;
    case 'sections':
      renderSectionsPage();
      break;
    case 'students':
      renderStudentsPage();
      break;
    case 'teachers':
      renderTeachersPage();
      break;
    case 'courses':
      renderCoursesPage();
      break;
    case 'timetable':
      renderTimetablePage(navigateTo);
      break;
    case 'live-attendance':
      renderLiveAttendancePage();
      break;
    case 'attendance-records':
      renderAttendanceRecordsPage();
      break;
    case 'reports':
      renderReportsPage();
      break;
    case 'notifications':
      renderNotificationsPage(() => Navigation.render('notifications'));
      break;
    case 'audit-logs':
      renderAuditLogsPage();
      break;
    case 'settings':
      renderSettingsPage(() => navigateTo('dashboard'));
      break;
    default:
      renderDashboardPage(navigateTo);
  }
}

function enterApp() {
  document.getElementById('auth-view').classList.add('hidden');
  document.getElementById('app-shell').classList.remove('hidden');
  navigateTo('dashboard');
}

function startAuthFlow() {
  Auth.renderLogin(() => {
    enterApp();
  });
}

function bootstrap() {
  // Initialize LocalStorage database if empty
  DB.load();

  Navigation.init({
    onNavigate: navigateTo,
    onLogout: () => {
      Auth.logout();
      startAuthFlow();
    },
  });

  const session = Auth.getSession();
  if (session) {
    enterApp();
  } else {
    startAuthFlow();
  }
}

document.addEventListener('DOMContentLoaded', bootstrap);
