/**
 * Att — Role-Based Dashboards (All metrics calculated dynamically from DB)
 */

import { Auth } from './auth.js';
import { DB } from './database.js';
import { calculateStudentAttendanceStats } from './students.js';
import { calculateCourseAttendanceRate } from './courses.js';
import { escapeHtml, formatDateTime, renderIcons, statusBadge, todayISO, todayWeekday } from './utils.js';

let dashboardChart = null;

function destroyChart() {
  if (dashboardChart) {
    dashboardChart.destroy();
    dashboardChart = null;
  }
}

export function renderDashboardPage(onNavigate) {
  destroyChart();
  const session = Auth.getSession();
  if (!session) return;

  if (session.role === 'Super Admin') {
    renderSuperAdminDashboard(onNavigate);
  } else if (session.role === 'University Admin') {
    renderUniversityAdminDashboard(onNavigate);
  } else if (session.role === 'Teacher') {
    renderTeacherDashboard(session, onNavigate);
  } else {
    renderStudentDashboard(session, onNavigate);
  }
}

/* ===================== SUPER ADMIN DASHBOARD ===================== */
function renderSuperAdminDashboard(onNavigate) {
  const main = document.getElementById('main-content');
  const db = DB.load();
  const totalRecords = db.attendanceRecords.length;
  const attended = db.attendanceRecords.filter((r) => ['Present', 'Late', 'Excused'].includes(r.status)).length;
  const overallRate = totalRecords > 0 ? Math.round((attended / totalRecords) * 100) : 100;

  main.innerHTML = `
    <div class="page-header">
      <div>
        <h1>System Overview</h1>
        <p class="page-subtitle">Multi-institution Att platform administration.</p>
      </div>
      <div class="page-actions">
        <button type="button" class="btn btn-primary" id="dash-manage-unis">
          <i data-lucide="landmark"></i> Manage Universities
        </button>
      </div>
    </div>

    <div class="kpi-grid">
      <div class="kpi-card">
        <div><div class="kpi-label">Total Universities</div><div class="kpi-value">${db.universities.length}</div><div class="kpi-sub">Active instances</div></div>
        <div class="kpi-icon"><i data-lucide="landmark"></i></div>
      </div>
      <div class="kpi-card">
        <div><div class="kpi-label">Total Students</div><div class="kpi-value">${db.students.length}</div><div class="kpi-sub">Across all institutions</div></div>
        <div class="kpi-icon"><i data-lucide="graduation-cap"></i></div>
      </div>
      <div class="kpi-card">
        <div><div class="kpi-label">Total Teachers</div><div class="kpi-value">${db.teachers.length}</div><div class="kpi-sub">${db.courses.length} active courses</div></div>
        <div class="kpi-icon"><i data-lucide="users"></i></div>
      </div>
      <div class="kpi-card">
        <div><div class="kpi-label">Platform Attendance</div><div class="kpi-value">${overallRate}%</div><div class="kpi-sub">${totalRecords} recorded check-ins</div></div>
        <div class="kpi-icon"><i data-lucide="check-circle-2"></i></div>
      </div>
    </div>

    <div class="card">
      <div class="card-header"><h3 class="card-title">Registered Institutions</h3></div>
      <div class="table-responsive">
        <table class="table">
          <thead><tr><th>ID</th><th>Institution</th><th>City</th><th>Faculties</th><th>Departments</th><th>Students</th><th>Status</th></tr></thead>
          <tbody>
            ${db.universities
              .map(
                (u) => `
              <tr>
                <td class="mono">${escapeHtml(u.id)}</td>
                <td><strong>${escapeHtml(u.name)}</strong></td>
                <td>${escapeHtml(u.city)}, ${escapeHtml(u.country)}</td>
                <td class="tabular-nums">${db.faculties.filter((f) => f.universityId === u.id).length}</td>
                <td class="tabular-nums">${db.departments.length}</td>
                <td class="tabular-nums">${db.students.length}</td>
                <td>${statusBadge(u.status || 'Active')}</td>
              </tr>`
              )
              .join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
  renderIcons();
  document.getElementById('dash-manage-unis').onclick = () => onNavigate('universities');
}

/* ===================== UNIVERSITY ADMIN DASHBOARD ===================== */
function renderUniversityAdminDashboard(onNavigate) {
  const main = document.getElementById('main-content');
  const db = DB.load();
  const weekday = todayWeekday();
  const today = todayISO();

  const todaysLectures = db.timetable.filter((t) => t.day === weekday);
  const todaysRecords = db.attendanceRecords.filter((r) => r.date === today);
  const allRecs = todaysRecords.length > 0 ? todaysRecords : db.attendanceRecords;
  const attended = allRecs.filter((r) => ['Present', 'Late', 'Excused'].includes(r.status)).length;
  const rate = allRecs.length > 0 ? Math.round((attended / allRecs.length) * 100) : 100;

  main.innerHTML = `
    <div class="page-header">
      <div>
        <h1>University Admin Dashboard</h1>
        <p class="page-subtitle">St. Mary's University &bull; Addis Ababa &bull; ${escapeHtml(weekday)}, ${escapeHtml(today)}</p>
      </div>
      <div class="page-actions">
        <button type="button" class="btn btn-secondary" id="dash-add-stu"><i data-lucide="user-plus"></i> Register Student</button>
        <button type="button" class="btn btn-primary" id="dash-reports"><i data-lucide="bar-chart-3"></i> View Reports</button>
      </div>
    </div>

    <div class="kpi-grid">
      <div class="kpi-card">
        <div><div class="kpi-label">Total Students</div><div class="kpi-value">${db.students.length}</div><div class="kpi-sub">${db.sections.length} active sections</div></div>
        <div class="kpi-icon"><i data-lucide="graduation-cap"></i></div>
      </div>
      <div class="kpi-card">
        <div><div class="kpi-label">Total Teachers</div><div class="kpi-value">${db.teachers.length}</div><div class="kpi-sub">${db.faculties.length} faculties &bull; ${db.departments.length} depts</div></div>
        <div class="kpi-icon"><i data-lucide="users"></i></div>
      </div>
      <div class="kpi-card">
        <div><div class="kpi-label">Active Courses</div><div class="kpi-value">${db.courses.length}</div><div class="kpi-sub">${todaysLectures.length} lectures today</div></div>
        <div class="kpi-icon"><i data-lucide="book-open"></i></div>
      </div>
      <div class="kpi-card">
        <div><div class="kpi-label">${todaysRecords.length > 0 ? "Today's" : 'Overall'} Attendance Rate</div><div class="kpi-value">${rate}%</div><div class="kpi-sub">${allRecs.length} attendance records</div></div>
        <div class="kpi-icon"><i data-lucide="clipboard-check"></i></div>
      </div>
    </div>

    <div class="dashboard-grid">
      <div class="card">
        <div class="card-header"><h3 class="card-title">Attendance by Department</h3></div>
        <div class="card-body">
          <div class="chart-container"><canvas id="admin-dept-chart"></canvas></div>
        </div>
      </div>

      <div class="card">
        <div class="card-header"><h3 class="card-title">Recent System Activity</h3></div>
        <div class="card-body">
          ${db.auditLogs
            .slice(0, 5)
            .map(
              (a) => `
            <div style="padding:8px 0; border-bottom:1px solid var(--border-color); font-size:12.5px;">
              <div style="font-weight:600;">${escapeHtml(a.action)}</div>
              <div class="text-secondary">${escapeHtml(a.description)}</div>
              <div class="text-muted" style="font-size:11px; margin-top:2px;">${escapeHtml(a.user)} &bull; ${formatDateTime(a.timestamp)}</div>
            </div>`
            )
            .join('')}
        </div>
      </div>
    </div>
  `;
  renderIcons();

  if (window.Chart) {
    const labels = db.departments.map((d) => d.code);
    const values = db.departments.map((d) => {
      const courseIds = db.courses.filter((c) => c.departmentId === d.id).map((c) => c.id);
      const recs = db.attendanceRecords.filter((r) => courseIds.includes(r.courseId));
      if (recs.length === 0) return 100;
      const ok = recs.filter((r) => ['Present', 'Late', 'Excused'].includes(r.status)).length;
      return Math.round((ok / recs.length) * 100);
    });

    dashboardChart = new window.Chart(document.getElementById('admin-dept-chart'), {
      type: 'bar',
      data: {
        labels,
        datasets: [{ label: 'Attendance %', data: values, backgroundColor: '#0f2942', borderRadius: 4 }],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: { y: { beginAtZero: true, max: 100 } },
        plugins: { legend: { display: false } },
      },
    });
  }

  document.getElementById('dash-add-stu').onclick = () => onNavigate('students');
  document.getElementById('dash-reports').onclick = () => onNavigate('reports');
}

/* ===================== TEACHER DASHBOARD ===================== */
function renderTeacherDashboard(session, onNavigate) {
  const main = document.getElementById('main-content');
  const db = DB.load();
  const teacherId = session.linkedId;
  const weekday = todayWeekday();

  const myCourses = db.courses.filter((c) => c.teacherId === teacherId);
  const myTimetable = db.timetable.filter((t) => t.teacherId === teacherId);
  const todaysLectures = myTimetable.filter((t) => t.day === weekday);
  const openSessions = db.attendanceSessions.filter((s) => s.teacherId === teacherId && s.status === 'Open');
  const recentRecs = db.attendanceRecords.filter((r) => r.teacherId === teacherId).slice(0, 6);

  main.innerHTML = `
    <div class="page-header">
      <div>
        <h1>Welcome, ${escapeHtml(session.name)}</h1>
        <p class="page-subtitle">Teaching schedule, assigned courses, and live QR attendance.</p>
      </div>
      <div class="page-actions">
        <button type="button" class="btn btn-primary" id="tch-open-att-btn">
          <i data-lucide="qr-code"></i> Live Attendance
        </button>
      </div>
    </div>

    <div class="kpi-grid">
      <div class="kpi-card"><div><div class="kpi-label">Assigned Courses</div><div class="kpi-value">${myCourses.length}</div></div><div class="kpi-icon"><i data-lucide="book-open"></i></div></div>
      <div class="kpi-card"><div><div class="kpi-label">Today's Lectures</div><div class="kpi-value">${todaysLectures.length}</div></div><div class="kpi-icon"><i data-lucide="calendar-days"></i></div></div>
      <div class="kpi-card"><div><div class="kpi-label">Active Sessions</div><div class="kpi-value">${openSessions.length}</div></div><div class="kpi-icon"><i data-lucide="radio"></i></div></div>
      <div class="kpi-card"><div><div class="kpi-label">Sessions Conducted</div><div class="kpi-value">${db.attendanceSessions.filter((s) => s.teacherId === teacherId).length}</div></div><div class="kpi-icon"><i data-lucide="clipboard-check"></i></div></div>
    </div>

    <div class="dashboard-grid-equal">
      <div class="card">
        <div class="card-header"><h3 class="card-title">Today's Timetable (${escapeHtml(weekday)})</h3></div>
        <div class="card-body">
          ${
            todaysLectures.length === 0
              ? `<p class="text-muted">No lectures scheduled for today.</p>`
              : todaysLectures
                  .map((tt) => {
                    const c = DB.getCourse(tt.courseId);
                    const sec = DB.getSection(tt.sectionId);
                    return `
                      <div style="display:flex; align-items:center; justify-content:space-between; padding:10px 0; border-bottom:1px solid var(--border-color);">
                        <div>
                          <div style="font-weight:600;">${escapeHtml(c ? c.code : '')} — ${escapeHtml(c ? c.title : '')}</div>
                          <div class="text-muted" style="font-size:12px;">${escapeHtml(tt.startTime)}–${escapeHtml(tt.endTime)} &bull; ${escapeHtml(tt.room)} &bull; Section ${escapeHtml(sec ? sec.name : '')}</div>
                        </div>
                        <button type="button" class="btn btn-primary btn-sm start-lec-btn" data-tt="${escapeHtml(tt.id)}">START ATTENDANCE</button>
                      </div>
                    `;
                  })
                  .join('')
          }
        </div>
      </div>

      <div class="card">
        <div class="card-header"><h3 class="card-title">Course Attendance Statistics</h3></div>
        <div class="table-responsive">
          <table class="table">
            <thead><tr><th>Course</th><th>Section</th><th>Enrolled</th><th>Rate</th></tr></thead>
            <tbody>
              ${myCourses
                .map((c) => {
                  const sec = DB.getSection(c.sectionId);
                  const enrolled = DB.getStudentsForCourse(c.id).length;
                  const st = calculateCourseAttendanceRate(c.id);
                  return `<tr><td><strong>${escapeHtml(c.code)}</strong> ${escapeHtml(c.title)}</td><td>${escapeHtml(sec ? sec.name : '')}</td><td class="tabular-nums">${enrolled}</td><td class="tabular-nums"><strong>${st.rate}%</strong></td></tr>`;
                })
                .join('')}
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <div class="card">
      <div class="card-header"><h3 class="card-title">Recent Attendance Records</h3></div>
      <div class="table-responsive">
        <table class="table">
          <thead><tr><th>Date</th><th>Student</th><th>Course</th><th>Check-in</th><th>Status</th></tr></thead>
          <tbody>
            ${
              recentRecs.length === 0
                ? `<tr><td colspan="5" class="text-center text-muted">No attendance records yet.</td></tr>`
                : recentRecs
                    .map((r) => {
                      const stu = DB.getStudent(r.studentId);
                      const c = DB.getCourse(r.courseId);
                      return `<tr><td class="tabular-nums">${escapeHtml(r.date)}</td><td>${escapeHtml(stu ? stu.fullName : '')}</td><td>${escapeHtml(c ? c.code : '')}</td><td class="tabular-nums">${escapeHtml(r.checkInTime)}</td><td>${statusBadge(r.status)}</td></tr>`;
                    })
                    .join('')
            }
          </tbody>
        </table>
      </div>
    </div>
  `;
  renderIcons();

  document.getElementById('tch-open-att-btn').onclick = () => onNavigate('live-attendance');
  main.querySelectorAll('.start-lec-btn').forEach((b) => {
    b.onclick = () => {
      window.__attSelectedTimetableId = b.dataset.tt;
      onNavigate('live-attendance');
    };
  });
}

/* ===================== STUDENT DASHBOARD ===================== */
function renderStudentDashboard(session, onNavigate) {
  const main = document.getElementById('main-content');
  const db = DB.load();
  const studentId = session.linkedId;
  const student = DB.getStudent(studentId);
  const stats = calculateStudentAttendanceStats(studentId);
  const threshold = db.settings.attendanceThreshold || 75;
  const enrolledCourses = DB.getCoursesForStudent(studentId);
  const myTimetable = student ? db.timetable.filter((t) => t.sectionId === student.sectionId) : [];
  const activeSessions = student
    ? db.attendanceSessions.filter((s) => s.status === 'Open' && s.sectionId === student.sectionId)
    : [];

  main.innerHTML = `
    <div class="page-header">
      <div>
        <h1>Student Dashboard</h1>
        <p class="page-subtitle">${escapeHtml(student ? student.studentCode : '')} &bull; ${escapeHtml(session.name)}</p>
      </div>
      <div class="page-actions">
        <button type="button" class="btn btn-primary" id="stu-checkin-btn">
          <i data-lucide="qr-code"></i> Scan QR / Enter Code
        </button>
      </div>
    </div>

    ${
      stats.percentage < threshold
        ? `<div class="alert alert-warning" style="margin-bottom:16px;">
            <i data-lucide="alert-triangle" width="18" height="18"></i>
            <div><strong>Attendance Warning:</strong> Your attendance (${stats.percentage}%) is below the university minimum of ${threshold}%.</div>
          </div>`
        : ''
    }

    ${
      activeSessions.length > 0
        ? `<div class="alert alert-info" style="margin-bottom:16px;">
            <i data-lucide="radio" width="18" height="18"></i>
            <div><strong>Active Attendance Session Open!</strong> Click "Scan QR / Enter Code" to check in now.</div>
          </div>`
        : ''
    }

    <div class="kpi-grid">
      <div class="kpi-card"><div><div class="kpi-label">Overall Attendance</div><div class="kpi-value ${stats.percentage < threshold ? 'text-danger' : 'text-success'}">${stats.percentage}%</div></div><div class="kpi-icon"><i data-lucide="percent"></i></div></div>
      <div class="kpi-card"><div><div class="kpi-label">Present Sessions</div><div class="kpi-value text-success">${stats.present}</div></div><div class="kpi-icon"><i data-lucide="check-circle-2"></i></div></div>
      <div class="kpi-card"><div><div class="kpi-label">Late Sessions</div><div class="kpi-value text-warning">${stats.late}</div></div><div class="kpi-icon"><i data-lucide="clock"></i></div></div>
      <div class="kpi-card"><div><div class="kpi-label">Absent Sessions</div><div class="kpi-value text-danger">${stats.absent}</div></div><div class="kpi-icon"><i data-lucide="x-circle"></i></div></div>
    </div>

    <div class="dashboard-grid-equal">
      <div class="card">
        <div class="card-header"><h3 class="card-title">My Enrolled Courses (${enrolledCourses.length})</h3></div>
        <div class="table-responsive">
          <table class="table">
            <thead><tr><th>Code</th><th>Title</th><th>Credits</th></tr></thead>
            <tbody>
              ${enrolledCourses.map((c) => `<tr><td class="mono"><strong>${escapeHtml(c.code)}</strong></td><td>${escapeHtml(c.title)}</td><td class="tabular-nums">${escapeHtml(c.credits)}</td></tr>`).join('')}
            </tbody>
          </table>
        </div>
      </div>

      <div class="card">
        <div class="card-header"><h3 class="card-title">Section Timetable</h3></div>
        <div class="table-responsive">
          <table class="table">
            <thead><tr><th>Day</th><th>Time</th><th>Course</th><th>Room</th></tr></thead>
            <tbody>
              ${myTimetable
                .map((tt) => {
                  const c = DB.getCourse(tt.courseId);
                  return `<tr><td>${escapeHtml(tt.day)}</td><td class="tabular-nums">${escapeHtml(tt.startTime)}–${escapeHtml(tt.endTime)}</td><td><strong>${escapeHtml(c ? c.code : '')}</strong></td><td>${escapeHtml(tt.room)}</td></tr>`;
                })
                .join('')}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `;
  renderIcons();
  document.getElementById('stu-checkin-btn').onclick = () => onNavigate('live-attendance');
}
