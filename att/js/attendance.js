/**
 * Att — QR Attendance System (Teacher Live Session, Student Scanner & Records)
 */

import { Auth } from './auth.js';
import { DB } from './database.js';
import {
  closeModal,
  escapeHtml,
  openModal,
  renderIcons,
  showToast,
  statusBadge,
  todayISO,
  todayWeekday,
} from './utils.js';

let activeCountdownInterval = null;
let activeHtml5QrScanner = null;

function stopActiveScanner() {
  if (activeHtml5QrScanner) {
    try {
      activeHtml5QrScanner.stop().catch(() => {});
    } catch {
      // ignore
    }
    activeHtml5QrScanner = null;
  }
}

function clearTimers() {
  if (activeCountdownInterval) {
    clearInterval(activeCountdownInterval);
    activeCountdownInterval = null;
  }
  stopActiveScanner();
}

function generateSessionToken() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return `ATT-${code}`;
}

export function submitStudentAttendance({ token, studentId, method = 'Manual Code' }) {
  const cleanToken = String(token || '').trim().toUpperCase();
  if (!cleanToken) {
    return { ok: false, message: 'Please enter or scan an attendance code.' };
  }

  const db = DB.load();
  const student = db.students.find((s) => s.id === studentId);
  if (!student) {
    return { ok: false, message: 'Student record not found.' };
  }

  const sessionObj = db.attendanceSessions.find(
    (s) => s.token.toUpperCase() === cleanToken
  );
  if (!sessionObj) {
    return { ok: false, message: 'Invalid attendance code. No matching session found.' };
  }

  if (sessionObj.status !== 'Open') {
    return { ok: false, message: 'This attendance session has already been closed by the teacher.' };
  }

  const now = new Date();
  if (now > new Date(sessionObj.expiresAt)) {
    return { ok: false, message: 'This attendance session has expired.' };
  }

  // Verify student is enrolled in the course (belongs to the course's section and is Active)
  const course = db.courses.find((c) => c.id === sessionObj.courseId);
  if (!course || student.sectionId !== course.sectionId || student.status !== 'Active') {
    return {
      ok: false,
      message: 'Unauthorized: You are not enrolled in this course section.',
    };
  }

  // Prevent duplicate submission
  const already = db.attendanceRecords.find(
    (r) => r.sessionId === sessionObj.id && r.studentId === student.id
  );
  if (already) {
    return {
      ok: false,
      message: `Duplicate submission blocked: Your attendance is already recorded as ${already.status}.`,
    };
  }

  // Determine Present vs Late
  const startedAt = new Date(sessionObj.startedAt);
  const elapsedMinutes = (now - startedAt) / 60000;
  const grace = db.settings.lateGraceMinutes ?? 5;
  const status = elapsedMinutes > grace ? 'Late' : 'Present';

  const checkInTime = now.toTimeString().slice(0, 8);
  const recId = DB.nextId('attendanceRecords', 'REC');

  db.attendanceRecords.push({
    id: recId,
    sessionId: sessionObj.id,
    studentId: student.id,
    courseId: course.id,
    teacherId: sessionObj.teacherId,
    sectionId: sessionObj.sectionId,
    date: sessionObj.date,
    checkInTime,
    status,
    method,
    note: '',
  });
  DB.save(db);

  DB.addNotification({
    roleTarget: 'Student',
    userEmail: student.email,
    title: 'Attendance Recorded',
    message: `Marked ${status} for ${course.code} (${course.title}) at ${checkInTime}.`,
    type: 'success',
  });

  return {
    ok: true,
    status,
    course,
    checkInTime,
    message: `Attendance recorded: ${status} for ${course.code} at ${checkInTime}.`,
  };
}

export function renderLiveAttendancePage() {
  clearTimers();
  const session = Auth.getSession();
  if (session.role === 'Teacher') {
    renderTeacherAttendanceView(session);
  } else if (session.role === 'Student') {
    renderStudentAttendanceView(session);
  }
}

/* ===================== TEACHER LIVE ATTENDANCE ===================== */
function renderTeacherAttendanceView(session) {
  const main = document.getElementById('main-content');
  const teacherId = session.linkedId;
  const weekday = todayWeekday();

  const draw = () => {
    clearTimers();
    const db = DB.load();

    // Auto-check if there's an Open session for this teacher
    const openSession = db.attendanceSessions.find(
      (s) => s.teacherId === teacherId && s.status === 'Open'
    );

    const myCourses = db.courses.filter((c) => c.teacherId === teacherId);
    const myTimetable = db.timetable.filter((t) => t.teacherId === teacherId);
    const todaysLectures = myTimetable.filter((t) => t.day === weekday);
    const recentSessions = db.attendanceSessions
      .filter((s) => s.teacherId === teacherId)
      .slice(0, 8);

    // If user clicked a specific timetable slot from Timetable page
    const preselectedTtId = window.__attSelectedTimetableId;
    window.__attSelectedTimetableId = null;

    if (openSession) {
      renderActiveTeacherSession(openSession, draw);
      return;
    }

    main.innerHTML = `
      <div class="page-header">
        <div>
          <h1>Live Attendance</h1>
          <p class="page-subtitle">Start a QR attendance session for your scheduled lectures.</p>
        </div>
      </div>

      <div class="alert alert-info" style="margin-bottom:18px;">
        <i data-lucide="info" width="18" height="18"></i>
        <div>
          <strong>Prototype Note:</strong> QR tokens and client-side checks demonstrate the classroom workflow.
          GPS geofencing and registered-device verification are planned for production deployment.
        </div>
      </div>

      <div class="card" style="margin-bottom:18px;">
        <div class="card-header">
          <h3 class="card-title">Today's Lectures (${escapeHtml(weekday)})</h3>
        </div>
        <div class="card-body">
          ${
            todaysLectures.length === 0
              ? `<p class="text-muted">No lectures scheduled for ${escapeHtml(weekday)}. You can still start attendance from any of your scheduled classes below.</p>`
              : `<div class="table-responsive">
                  <table class="table">
                    <thead><tr><th>Time</th><th>Course</th><th>Section</th><th>Room</th><th class="text-right">Action</th></tr></thead>
                    <tbody>
                      ${todaysLectures
                        .map((tt) => {
                          const c = DB.getCourse(tt.courseId);
                          const sec = DB.getSection(tt.sectionId);
                          return `
                            <tr>
                              <td class="tabular-nums"><strong>${escapeHtml(tt.startTime)} – ${escapeHtml(tt.endTime)}</strong></td>
                              <td><strong>${escapeHtml(c ? c.code : '')}</strong> ${escapeHtml(c ? c.title : '')}</td>
                              <td><span class="badge badge-primary">${escapeHtml(sec ? sec.name : '')}</span></td>
                              <td>${escapeHtml(tt.room)}</td>
                              <td class="text-right">
                                <button type="button" class="btn btn-primary start-att-btn" data-tt="${escapeHtml(tt.id)}">
                                  <i data-lucide="qr-code"></i> START ATTENDANCE
                                </button>
                              </td>
                            </tr>
                          `;
                        })
                        .join('')}
                    </tbody>
                  </table>
                </div>`
          }
        </div>
      </div>

      <div class="dashboard-grid-equal">
        <div class="card">
          <div class="card-header"><h3 class="card-title">All Scheduled Lectures</h3></div>
          <div class="table-responsive">
            <table class="table">
              <thead><tr><th>Day &amp; Time</th><th>Course</th><th>Section</th><th class="text-right">Action</th></tr></thead>
              <tbody>
                ${
                  myTimetable.length === 0
                    ? `<tr><td colspan="4" class="text-center text-muted">No scheduled lectures assigned.</td></tr>`
                    : myTimetable
                        .map((tt) => {
                          const c = DB.getCourse(tt.courseId);
                          const sec = DB.getSection(tt.sectionId);
                          const highlight = preselectedTtId === tt.id ? 'style="background:var(--primary-light);"' : '';
                          return `
                            <tr ${highlight}>
                              <td>${escapeHtml(tt.day)} <span class="tabular-nums">${escapeHtml(tt.startTime)}</span></td>
                              <td><strong>${escapeHtml(c ? c.code : '')}</strong></td>
                              <td>${escapeHtml(sec ? sec.name : '')}</td>
                              <td class="text-right">
                                <button type="button" class="btn btn-primary btn-sm start-att-btn" data-tt="${escapeHtml(tt.id)}">
                                  START ATTENDANCE
                                </button>
                              </td>
                            </tr>
                          `;
                        })
                        .join('')
                }
              </tbody>
            </table>
          </div>
        </div>

        <div class="card">
          <div class="card-header"><h3 class="card-title">Recent Attendance Sessions (${myCourses.length} courses)</h3></div>
          <div class="table-responsive">
            <table class="table">
              <thead><tr><th>Date</th><th>Course</th><th>Code</th><th>Status</th></tr></thead>
              <tbody>
                ${
                  recentSessions.length === 0
                    ? `<tr><td colspan="4" class="text-center text-muted">No sessions conducted yet.</td></tr>`
                    : recentSessions
                        .map((s) => {
                          const c = DB.getCourse(s.courseId);
                          return `
                            <tr>
                              <td class="tabular-nums">${escapeHtml(s.date)}</td>
                              <td><strong>${escapeHtml(c ? c.code : '')}</strong></td>
                              <td class="mono">${escapeHtml(s.token)}</td>
                              <td>${statusBadge(s.status)}</td>
                            </tr>
                          `;
                        })
                        .join('')
                }
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;
    renderIcons();

    main.querySelectorAll('.start-att-btn').forEach((btn) => {
      btn.onclick = () => openStartSessionModal(btn.dataset.tt, teacherId, draw);
    });
  };

  draw();
}

function openStartSessionModal(timetableId, teacherId, onStarted) {
  const db = DB.load();
  const tt = db.timetable.find((t) => t.id === timetableId);
  if (!tt) return showToast('Scheduled lecture not found.', 'error');

  // Verify teacher assignment
  const course = db.courses.find((c) => c.id === tt.courseId);
  if (!course || course.teacherId !== teacherId || tt.teacherId !== teacherId) {
    return showToast('Authorization error: You are not assigned to this course.', 'error');
  }

  const defaultDur = db.settings.defaultSessionDurationMinutes || 15;

  openModal({
    title: 'Start Attendance Session',
    size: 'modal-sm',
    bodyHtml: `
      <p style="margin-bottom:12px;">
        <strong>${escapeHtml(course.code)} — ${escapeHtml(course.title)}</strong><br/>
        <span class="text-muted">${escapeHtml(tt.day)} ${escapeHtml(tt.startTime)}–${escapeHtml(tt.endTime)} &bull; ${escapeHtml(tt.room)}</span>
      </p>
      <div class="form-group">
        <label class="form-label" for="session-duration-input">Session Duration (Minutes)</label>
        <input class="form-control" type="number" id="session-duration-input" min="1" max="120" value="${escapeHtml(defaultDur)}" />
      </div>
    `,
    footerHtml: `
      <button type="button" class="btn btn-secondary" id="start-ses-cancel">Cancel</button>
      <button type="button" class="btn btn-primary" id="start-ses-confirm">Generate QR &amp; Start</button>
    `,
  });

  document.getElementById('start-ses-cancel').onclick = closeModal;
  document.getElementById('start-ses-confirm').onclick = () => {
    const duration = parseInt(document.getElementById('session-duration-input').value, 10) || defaultDur;
    const now = new Date();
    const expiresAt = new Date(now.getTime() + duration * 60000);
    const data = DB.load();
    const newId = DB.nextId('attendanceSessions', 'SES');
    const token = generateSessionToken();

    data.attendanceSessions.unshift({
      id: newId,
      timetableId: tt.id,
      courseId: course.id,
      teacherId,
      sectionId: course.sectionId,
      date: todayISO(),
      token,
      status: 'Open',
      startedAt: now.toISOString(),
      expiresAt: expiresAt.toISOString(),
      closedAt: null,
      durationMinutes: duration,
    });
    DB.save(data);

    const session = Auth.getSession();
    DB.addAuditLog({
      action: 'Attendance Session Started',
      user: session.name,
      role: session.role,
      relatedRecord: newId,
      description: `Started QR attendance session ${token} for ${course.code} (${duration} min)`,
    });
    DB.addNotification({
      roleTarget: 'Student',
      title: `Attendance Open: ${course.code}`,
      message: `${session.name} started an attendance session for ${course.code}. Code: ${token}`,
      type: 'info',
    });

    closeModal();
    showToast('Attendance session started.', 'success');
    onStarted();
  };
}

function renderActiveTeacherSession(sessionObj, onClosed) {
  const main = document.getElementById('main-content');
  const db = DB.load();
  const course = DB.getCourse(sessionObj.courseId);
  const sec = DB.getSection(sessionObj.sectionId);
  const enrolled = DB.getStudentsForCourse(sessionObj.courseId);
  const records = db.attendanceRecords.filter((r) => r.sessionId === sessionObj.id);

  const presentCount = records.filter((r) => r.status === 'Present').length;
  const lateCount = records.filter((r) => r.status === 'Late').length;
  const excusedCount = records.filter((r) => r.status === 'Excused').length;
  const absentCount = Math.max(0, enrolled.length - (presentCount + lateCount + excusedCount));
  const rate = enrolled.length > 0 ? Math.round(((presentCount + lateCount + excusedCount) / enrolled.length) * 100) : 0;

  main.innerHTML = `
    <div class="page-header">
      <div>
        <h1>Live Session: ${escapeHtml(course ? course.code : '')} — ${escapeHtml(course ? course.title : '')}</h1>
        <p class="page-subtitle">Section ${escapeHtml(sec ? sec.name : '')} &bull; ${escapeHtml(sessionObj.date)}</p>
      </div>
      <div class="page-actions">
        <button type="button" class="btn btn-danger" id="close-session-btn">
          <i data-lucide="square"></i> Close Session
        </button>
      </div>
    </div>

    <div class="attendance-session-layout">
      <div class="qr-panel">
        <h3 class="card-title">Scan to Check In</h3>
        <p class="text-muted" style="font-size:12px;">Students scan this QR code or enter the code below.</p>
        <div id="qr-code-container" class="qr-box"></div>
        <div>
          <div class="text-muted" style="font-size:11px; text-transform:uppercase;">Manual Attendance Code</div>
          <div class="session-code-pill">${escapeHtml(sessionObj.token)}</div>
        </div>
        <div style="margin-top:14px;">
          <div class="text-muted" style="font-size:11px; text-transform:uppercase;">Time Remaining</div>
          <div id="session-countdown" class="countdown-timer">--:--</div>
        </div>
      </div>

      <div>
        <div class="kpi-grid" style="margin-bottom:16px;">
          <div class="kpi-card"><div><div class="kpi-label">Enrolled</div><div class="kpi-value">${enrolled.length}</div></div></div>
          <div class="kpi-card"><div><div class="kpi-label">Present</div><div class="kpi-value text-success">${presentCount}</div></div></div>
          <div class="kpi-card"><div><div class="kpi-label">Late / Excused</div><div class="kpi-value text-warning">${lateCount + excusedCount}</div></div></div>
          <div class="kpi-card"><div><div class="kpi-label">Rate (${absentCount} unmarked)</div><div class="kpi-value">${rate}%</div></div></div>
        </div>

        <div class="card">
          <div class="card-header">
            <h3 class="card-title">Enrolled Student Roster</h3>
            <button type="button" class="btn btn-secondary btn-sm" id="refresh-roster-btn">
              <i data-lucide="refresh-cw"></i> Refresh
            </button>
          </div>
          <div class="table-responsive">
            <table class="table">
              <thead>
                <tr><th>Student ID</th><th>Name</th><th>Check-in</th><th>Method</th><th>Status</th><th class="text-right">Manual Override</th></tr>
              </thead>
              <tbody>
                ${enrolled
                  .map((stu) => {
                    const rec = records.find((r) => r.studentId === stu.id);
                    return `
                      <tr>
                        <td class="mono">${escapeHtml(stu.studentCode)}</td>
                        <td><strong>${escapeHtml(stu.fullName)}</strong></td>
                        <td class="tabular-nums">${escapeHtml(rec ? rec.checkInTime : '—')}</td>
                        <td>${escapeHtml(rec ? rec.method : 'Pending')}</td>
                        <td>${rec ? statusBadge(rec.status) : '<span class="badge badge-neutral">Unmarked</span>'}</td>
                        <td class="text-right">
                          <button type="button" class="btn btn-secondary btn-sm manual-mark-btn" data-stu="${escapeHtml(stu.id)}">
                            Mark / Edit
                          </button>
                        </td>
                      </tr>
                    `;
                  })
                  .join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  `;
  renderIcons();

  // Render QR Code
  const qrContainer = document.getElementById('qr-code-container');
  if (window.QRCode) {
    new window.QRCode(qrContainer, {
      text: sessionObj.token,
      width: 210,
      height: 210,
      colorDark: '#0f2942',
      colorLight: '#ffffff',
    });
  } else {
    qrContainer.textContent = sessionObj.token;
  }

  // Countdown timer
  const countdownEl = document.getElementById('session-countdown');
  const updateTimer = () => {
    const diff = new Date(sessionObj.expiresAt).getTime() - Date.now();
    if (diff <= 0) {
      countdownEl.textContent = '00:00 (Expired)';
      countdownEl.classList.add('expiring');
      return;
    }
    const mins = Math.floor(diff / 60000);
    const secs = Math.floor((diff % 60000) / 1000);
    countdownEl.textContent = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    if (diff < 60000) countdownEl.classList.add('expiring');
  };
  updateTimer();
  activeCountdownInterval = setInterval(updateTimer, 1000);

  // Sync across tabs when a student checks in
  const onStorage = (e) => {
    if (e.key === 'att_university_db_v1') {
      window.removeEventListener('storage', onStorage);
      renderActiveTeacherSession(DB.load().attendanceSessions.find((s) => s.id === sessionObj.id) || sessionObj, onClosed);
    }
  };
  window.addEventListener('storage', onStorage);

  document.getElementById('refresh-roster-btn').onclick = () => {
    window.removeEventListener('storage', onStorage);
    const latest = DB.load().attendanceSessions.find((s) => s.id === sessionObj.id);
    if (latest && latest.status === 'Open') {
      renderActiveTeacherSession(latest, onClosed);
    } else {
      onClosed();
    }
  };

  main.querySelectorAll('.manual-mark-btn').forEach((btn) => {
    btn.onclick = () => openManualOverrideModal(sessionObj, btn.dataset.stu, () => {
      window.removeEventListener('storage', onStorage);
      renderActiveTeacherSession(sessionObj, onClosed);
    });
  });

  document.getElementById('close-session-btn').onclick = () => {
    window.removeEventListener('storage', onStorage);
    const data = DB.load();
    const idx = data.attendanceSessions.findIndex((s) => s.id === sessionObj.id);
    if (idx !== -1) {
      data.attendanceSessions[idx].status = 'Closed';
      data.attendanceSessions[idx].closedAt = new Date().toISOString();
    }

    // Mark any unmarked enrolled students as Absent
    const currentEnrolled = DB.getStudentsForCourse(sessionObj.courseId);
    for (const stu of currentEnrolled) {
      const hasRec = data.attendanceRecords.some(
        (r) => r.sessionId === sessionObj.id && r.studentId === stu.id
      );
      if (!hasRec) {
        data.attendanceRecords.push({
          id: DB.nextId('attendanceRecords', 'REC'),
          sessionId: sessionObj.id,
          studentId: stu.id,
          courseId: sessionObj.courseId,
          teacherId: sessionObj.teacherId,
          sectionId: sessionObj.sectionId,
          date: sessionObj.date,
          checkInTime: '—',
          status: 'Absent',
          method: 'Auto-Closed',
          note: '',
        });
      }
    }
    DB.save(data);

    const authSession = Auth.getSession();
    DB.addAuditLog({
      action: 'Attendance Session Closed',
      user: authSession.name,
      role: authSession.role,
      relatedRecord: sessionObj.id,
      description: `Closed attendance session ${sessionObj.token} for ${course ? course.code : sessionObj.courseId}`,
    });
    DB.addNotification({
      roleTarget: 'Teacher',
      userEmail: authSession.email,
      title: 'Attendance Session Closed',
      message: `Session ${sessionObj.token} for ${course ? course.code : ''} has been finalized.`,
      type: 'info',
    });

    showToast('Attendance session closed and finalized.', 'success');
    onClosed();
  };
}

function openManualOverrideModal(sessionObj, studentId, onSaved) {
  const db = DB.load();
  const stu = DB.getStudent(studentId);
  const existing = db.attendanceRecords.find(
    (r) => r.sessionId === sessionObj.id && r.studentId === studentId
  );

  openModal({
    title: `Manual Attendance — ${stu ? stu.fullName : ''}`,
    size: 'modal-sm',
    bodyHtml: `
      <form class="form-grid">
        <div class="form-group form-group-full">
          <label class="form-label">Attendance Status <span class="req">*</span></label>
          <select class="form-control" id="man-status">
            ${['Present', 'Late', 'Excused', 'Absent']
              .map((st) => `<option value="${st}" ${existing?.status === st ? 'selected' : ''}>${st}</option>`)
              .join('')}
          </select>
        </div>
        <div class="form-group form-group-full">
          <label class="form-label">Reason for Manual Entry/Change <span class="req">*</span></label>
          <textarea class="form-control" id="man-reason" rows="3" placeholder="e.g. Student's phone battery died; verified in class." required>${escapeHtml(existing?.note || '')}</textarea>
        </div>
      </form>
    `,
    footerHtml: `
      <button type="button" class="btn btn-secondary" id="man-cancel">Cancel</button>
      <button type="button" class="btn btn-primary" id="man-save">Save Change</button>
    `,
  });

  document.getElementById('man-cancel').onclick = closeModal;
  document.getElementById('man-save').onclick = () => {
    const status = document.getElementById('man-status').value;
    const reason = document.getElementById('man-reason').value.trim();
    if (!reason) {
      return showToast('A reason is required for manual attendance changes.', 'error');
    }

    const data = DB.load();
    const nowTime = new Date().toTimeString().slice(0, 8);
    let recId = existing?.id;

    if (existing) {
      const idx = data.attendanceRecords.findIndex((r) => r.id === existing.id);
      data.attendanceRecords[idx] = {
        ...existing,
        status,
        method: 'Teacher Manual',
        note: reason,
        checkInTime: existing.checkInTime === '—' && status !== 'Absent' ? nowTime : existing.checkInTime,
      };
    } else {
      recId = DB.nextId('attendanceRecords', 'REC');
      data.attendanceRecords.push({
        id: recId,
        sessionId: sessionObj.id,
        studentId,
        courseId: sessionObj.courseId,
        teacherId: sessionObj.teacherId,
        sectionId: sessionObj.sectionId,
        date: sessionObj.date,
        checkInTime: status === 'Absent' ? '—' : nowTime,
        status,
        method: 'Teacher Manual',
        note: reason,
      });
    }
    DB.save(data);

    const authSession = Auth.getSession();
    DB.addAuditLog({
      action: 'Attendance Manually Changed',
      user: authSession.name,
      role: authSession.role,
      relatedRecord: recId,
      description: `Marked ${stu ? stu.studentCode : studentId} as ${status}. Reason: ${reason}`,
    });

    closeModal();
    showToast(`Marked ${stu ? stu.fullName : 'student'} as ${status}.`, 'success');
    onSaved();
  };
}

/* ===================== STUDENT QR SCANNER & MANUAL CODE ===================== */
function renderStudentAttendanceView(session) {
  const main = document.getElementById('main-content');
  const studentId = session.linkedId;

  const draw = () => {
    clearTimers();
    const db = DB.load();
    const student = DB.getStudent(studentId);
    const activeSessions = student
      ? db.attendanceSessions.filter(
          (s) => s.status === 'Open' && s.sectionId === student.sectionId
        )
      : [];

    main.innerHTML = `
      <div class="page-header">
        <div>
          <h1>Check-In &amp; QR Attendance</h1>
          <p class="page-subtitle">Scan your instructor's QR code or enter the session code manually.</p>
        </div>
      </div>

      ${
        activeSessions.length > 0
          ? `<div class="alert alert-info" style="margin-bottom:18px;">
              <i data-lucide="radio" width="18" height="18"></i>
              <div>
                <strong>Active Session(s) for Your Section:</strong>
                ${activeSessions
                  .map((s) => {
                    const c = DB.getCourse(s.courseId);
                    return `<span style="margin-left:8px;"><strong>${escapeHtml(c ? c.code : '')}</strong> (Code: <span class="mono">${escapeHtml(s.token)}</span>)</span>`;
                  })
                  .join(' ')}
              </div>
            </div>`
          : ''
      }

      <div class="scanner-layout">
        <div class="card">
          <div class="card-header">
            <h3 class="card-title">QR Code Camera Scanner</h3>
            <button type="button" class="btn btn-secondary btn-sm" id="toggle-camera-btn">
              <i data-lucide="camera"></i> Start Camera
            </button>
          </div>
          <div class="card-body">
            <div id="qr-reader" style="min-height:220px; display:flex; align-items:center; justify-content:center; color:var(--text-muted); padding:16px; text-align:center;">
              Click "Start Camera" to scan the classroom QR code (requires localhost or HTTPS).
            </div>
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <h3 class="card-title">Manual Attendance Code Entry</h3>
          </div>
          <div class="card-body">
            <p class="text-secondary" style="font-size:13px; margin-bottom:14px;">
              If camera access is unavailable, enter the session code displayed on your instructor's screen.
            </p>
            <form id="manual-code-form">
              <div class="form-group">
                <label class="form-label" for="manual-att-code">Session Code <span class="req">*</span></label>
                <input class="form-control mono" id="manual-att-code" placeholder="e.g. ATT-7K9P2M" style="text-transform:uppercase; font-size:16px; letter-spacing:0.06em;" required />
              </div>
              <button type="submit" class="btn btn-primary btn-block">
                <i data-lucide="check-circle-2"></i> Submit Attendance
              </button>
            </form>
            <div id="checkin-feedback" class="hidden" style="margin-top:14px;"></div>
          </div>
        </div>
      </div>
    `;
    renderIcons();

    const showFeedback = (res) => {
      const fb = document.getElementById('checkin-feedback');
      fb.className = `alert ${res.ok ? 'alert-success' : 'alert-danger'}`;
      fb.innerHTML = `<i data-lucide="${res.ok ? 'check-circle-2' : 'alert-circle'}" width="18" height="18"></i><div>${escapeHtml(res.message)}</div>`;
      fb.classList.remove('hidden');
      renderIcons();
      showToast(res.message, res.ok ? 'success' : 'error');
    };

    document.getElementById('manual-code-form').onsubmit = (e) => {
      e.preventDefault();
      const code = document.getElementById('manual-att-code').value;
      const res = submitStudentAttendance({ token: code, studentId, method: 'Manual Code' });
      showFeedback(res);
      if (res.ok) document.getElementById('manual-att-code').value = '';
    };

    const camBtn = document.getElementById('toggle-camera-btn');
    camBtn.onclick = async () => {
      if (activeHtml5QrScanner) {
        stopActiveScanner();
        camBtn.innerHTML = '<i data-lucide="camera"></i> Start Camera';
        renderIcons();
        return;
      }

      if (!window.Html5Qrcode) {
        return showToast('QR scanner library not loaded. Use manual code entry.', 'warning');
      }

      try {
        const reader = new window.Html5Qrcode('qr-reader');
        activeHtml5QrScanner = reader;
        camBtn.innerHTML = '<i data-lucide="video-off"></i> Stop Camera';
        renderIcons();

        await reader.start(
          { facingMode: 'environment' },
          { fps: 10, qrbox: { width: 220, height: 220 } },
          (decodedText) => {
            stopActiveScanner();
            camBtn.innerHTML = '<i data-lucide="camera"></i> Start Camera';
            renderIcons();
            const res = submitStudentAttendance({ token: decodedText, studentId, method: 'QR Scan' });
            showFeedback(res);
          }
        );
      } catch (err) {
        activeHtml5QrScanner = null;
        camBtn.innerHTML = '<i data-lucide="camera"></i> Start Camera';
        renderIcons();
        document.getElementById('qr-reader').innerHTML =
          '<div class="text-danger" style="padding:16px;">Camera unavailable or permission denied. Please use Manual Attendance Code Entry.</div>';
      }
    };
  };

  draw();
}

/* ===================== ATTENDANCE RECORDS ===================== */
export function renderAttendanceRecordsPage() {
  clearTimers();
  const main = document.getElementById('main-content');
  const session = Auth.getSession();
  let search = '';
  let courseFilter = '';
  let statusFilter = '';

  const draw = () => {
    const db = DB.load();
    let records = db.attendanceRecords;

    if (session.role === 'Teacher' && session.linkedId) {
      records = records.filter((r) => r.teacherId === session.linkedId);
    } else if (session.role === 'Student' && session.linkedId) {
      records = records.filter((r) => r.studentId === session.linkedId);
    }

    const filtered = records.filter((r) => {
      const stu = DB.getStudent(r.studentId);
      const q = search.toLowerCase();
      const matchSearch =
        !q ||
        (stu && (stu.fullName.toLowerCase().includes(q) || stu.studentCode.toLowerCase().includes(q)));
      const matchCourse = !courseFilter || r.courseId === courseFilter;
      const matchStatus = !statusFilter || r.status === statusFilter;
      return matchSearch && matchCourse && matchStatus;
    });

    main.innerHTML = `
      <div class="page-header">
        <div>
          <h1>Attendance Records</h1>
          <p class="page-subtitle">Detailed log of classroom attendance check-ins and manual updates.</p>
        </div>
      </div>

      <div class="card">
        <div class="toolbar">
          <div class="toolbar-filters">
            ${
              session.role !== 'Student'
                ? `<div class="search-input-wrap">
                    <i data-lucide="search"></i>
                    <input type="search" class="form-control" id="rec-search" placeholder="Search student..." value="${escapeHtml(search)}" />
                  </div>`
                : ''
            }
            <select class="form-control" id="rec-course-filter">
              <option value="">All Courses</option>
              ${db.courses.map((c) => `<option value="${escapeHtml(c.id)}" ${courseFilter === c.id ? 'selected' : ''}>${escapeHtml(c.code)} — ${escapeHtml(c.title)}</option>`).join('')}
            </select>
            <select class="form-control" id="rec-status-filter">
              <option value="">All Statuses</option>
              ${['Present', 'Late', 'Excused', 'Absent'].map((st) => `<option value="${st}" ${statusFilter === st ? 'selected' : ''}>${st}</option>`).join('')}
            </select>
          </div>
          <span class="text-muted" style="font-size:12px;">${filtered.length} records</span>
        </div>

        <div class="table-responsive">
          <table class="table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Student ID</th>
                <th>Student Name</th>
                <th>Course</th>
                <th>Section</th>
                <th>Teacher</th>
                <th>Check-in</th>
                <th>Method</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              ${
                filtered.length === 0
                  ? `<tr><td colspan="9"><div class="empty-state"><h3>No attendance records found</h3></div></td></tr>`
                  : filtered
                      .map((r) => {
                        const stu = DB.getStudent(r.studentId);
                        const crs = DB.getCourse(r.courseId);
                        const sec = DB.getSection(r.sectionId);
                        const tch = DB.getTeacher(r.teacherId);
                        return `
                          <tr>
                            <td class="tabular-nums">${escapeHtml(r.date)}</td>
                            <td class="mono">${escapeHtml(stu ? stu.studentCode : '—')}</td>
                            <td><strong>${escapeHtml(stu ? stu.fullName : '—')}</strong></td>
                            <td>${escapeHtml(crs ? crs.code : '—')}</td>
                            <td>${escapeHtml(sec ? sec.name : '—')}</td>
                            <td>${escapeHtml(tch ? tch.fullName : '—')}</td>
                            <td class="tabular-nums">${escapeHtml(r.checkInTime)}</td>
                            <td>${escapeHtml(r.method)}</td>
                            <td>${statusBadge(r.status)}</td>
                          </tr>
                        `;
                      })
                      .join('')
              }
            </tbody>
          </table>
        </div>
      </div>
    `;
    renderIcons();

    const sr = document.getElementById('rec-search');
    if (sr) {
      sr.oninput = (e) => {
        search = e.target.value;
        draw();
        const inp = document.getElementById('rec-search');
        inp.focus();
        inp.setSelectionRange(search.length, search.length);
      };
    }
    document.getElementById('rec-course-filter').onchange = (e) => {
      courseFilter = e.target.value;
      draw();
    };
    document.getElementById('rec-status-filter').onchange = (e) => {
      statusFilter = e.target.value;
      draw();
    };
  };

  draw();
}
