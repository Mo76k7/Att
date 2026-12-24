/**
 * Att — Teacher Management Module
 */

import { Auth } from './auth.js';
import { DB } from './database.js';
import {
  closeModal,
  confirmDialog,
  escapeHtml,
  getInitials,
  openModal,
  renderIcons,
  showToast,
  statusBadge,
} from './utils.js';

export function renderTeachersPage() {
  const main = document.getElementById('main-content');
  let search = '';
  let selectedTeacherId = null;

  const draw = () => {
    const db = DB.load();
    if (selectedTeacherId) {
      renderTeacherProfile(selectedTeacherId, () => {
        selectedTeacherId = null;
        draw();
      });
      return;
    }

    const filtered = db.teachers.filter(
      (t) =>
        t.fullName.toLowerCase().includes(search.toLowerCase()) ||
        t.employeeId.toLowerCase().includes(search.toLowerCase()) ||
        t.email.toLowerCase().includes(search.toLowerCase())
    );

    main.innerHTML = `
      <div class="page-header">
        <div>
          <h1>Teachers</h1>
          <p class="page-subtitle">Manage faculty instructors, course assignments, and teaching loads.</p>
        </div>
        <div class="page-actions">
          <button type="button" class="btn btn-primary" id="add-teacher-btn">
            <i data-lucide="user-plus"></i> Add Teacher
          </button>
        </div>
      </div>

      <div class="card">
        <div class="toolbar">
          <div class="toolbar-filters">
            <div class="search-input-wrap">
              <i data-lucide="search"></i>
              <input type="search" class="form-control" id="tch-search" placeholder="Search teachers..." value="${escapeHtml(search)}" />
            </div>
          </div>
          <span class="text-muted" style="font-size:12px;">${filtered.length} teachers</span>
        </div>

        <div class="table-responsive">
          <table class="table">
            <thead>
              <tr>
                <th>Teacher ID</th>
                <th>Full Name</th>
                <th>Department</th>
                <th>Assigned Courses</th>
                <th>Sessions Conducted</th>
                <th class="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              ${
                filtered.length === 0
                  ? `<tr><td colspan="6"><div class="empty-state"><h3>No teachers found</h3></div></td></tr>`
                  : filtered
                      .map((t) => {
                        const dept = DB.getDepartment(t.departmentId);
                        const courses = db.courses.filter((c) => c.teacherId === t.id);
                        const sessions = db.attendanceSessions.filter((s) => s.teacherId === t.id);
                        return `
                          <tr>
                            <td class="mono"><strong>${escapeHtml(t.employeeId)}</strong></td>
                            <td>
                              <div style="display:flex; align-items:center; gap:10px;">
                                <div class="avatar">${escapeHtml(getInitials(t.fullName))}</div>
                                <div>
                                  <div style="font-weight:600;">${escapeHtml(t.fullName)}</div>
                                  <div class="text-muted" style="font-size:11.5px;">${escapeHtml(t.email)}</div>
                                </div>
                              </div>
                            </td>
                            <td>${escapeHtml(dept ? dept.name : '—')}</td>
                            <td class="tabular-nums">${courses.length}</td>
                            <td class="tabular-nums">${sessions.length}</td>
                            <td class="text-right">
                              <div class="table-actions">
                                <button type="button" class="btn btn-secondary btn-sm view-tch-btn" data-id="${escapeHtml(t.id)}">Profile</button>
                                <button type="button" class="btn btn-ghost btn-sm edit-tch-btn" data-id="${escapeHtml(t.id)}"><i data-lucide="pencil"></i></button>
                                <button type="button" class="btn btn-ghost btn-sm del-tch-btn" data-id="${escapeHtml(t.id)}"><i data-lucide="trash-2"></i></button>
                              </div>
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
    `;
    renderIcons();

    document.getElementById('tch-search').oninput = (e) => {
      search = e.target.value;
      draw();
      const inp = document.getElementById('tch-search');
      inp.focus();
      inp.setSelectionRange(search.length, search.length);
    };
    document.getElementById('add-teacher-btn').onclick = () => openTeacherModal(draw);
    main.querySelectorAll('.view-tch-btn').forEach((b) => {
      b.onclick = () => {
        selectedTeacherId = b.dataset.id;
        draw();
      };
    });
    main.querySelectorAll('.edit-tch-btn').forEach((b) => {
      b.onclick = () => openTeacherModal(draw, b.dataset.id);
    });
    main.querySelectorAll('.del-tch-btn').forEach((b) => {
      b.onclick = async () => {
        const check = DB.canDelete('teacher', b.dataset.id);
        if (!check.ok) return showToast(check.reason, 'error');
        const ok = await confirmDialog({
          title: 'Delete Teacher',
          message: 'Are you sure you want to delete this teacher?',
        });
        if (!ok) return;
        const data = DB.load();
        data.teachers = data.teachers.filter((x) => x.id !== b.dataset.id);
        DB.save(data);
        showToast('Teacher deleted.', 'success');
        draw();
      };
    });
  };
  draw();
}

function renderTeacherProfile(teacherId, onBack) {
  const main = document.getElementById('main-content');
  const db = DB.load();
  const t = db.teachers.find((x) => x.id === teacherId);
  if (!t) return onBack();

  const dept = DB.getDepartment(t.departmentId);
  const courses = db.courses.filter((c) => c.teacherId === t.id);
  const schedule = db.timetable.filter((tt) => tt.teacherId === t.id);
  const sessions = db.attendanceSessions.filter((s) => s.teacherId === t.id);

  main.innerHTML = `
    <div class="page-header">
      <div>
        <h1>Teacher Profile</h1>
        <p class="page-subtitle">${escapeHtml(t.employeeId)} &bull; ${escapeHtml(t.fullName)}</p>
      </div>
      <div class="page-actions">
        <button type="button" class="btn btn-secondary" id="back-teachers-btn">
          <i data-lucide="arrow-left"></i> Back to Teachers
        </button>
      </div>
    </div>

    <div class="card" style="margin-bottom:16px;">
      <div class="profile-header">
        <div class="avatar avatar-lg">${escapeHtml(getInitials(t.fullName))}</div>
        <div style="flex:1;">
          <h2 style="font-size:18px; font-weight:700;">${escapeHtml(t.fullName)}</h2>
          <div class="text-secondary" style="font-size:13px;">${escapeHtml(t.title || 'Lecturer')} &bull; ${escapeHtml(dept ? dept.name : '—')}</div>
        </div>
      </div>

      <div class="card-body" style="border-bottom:1px solid var(--border-color);">
        <div class="info-grid">
          <div><div class="info-item-label">Teacher ID</div><div class="info-item-value mono">${escapeHtml(t.employeeId)}</div></div>
          <div><div class="info-item-label">Email</div><div class="info-item-value">${escapeHtml(t.email)}</div></div>
          <div><div class="info-item-label">Phone</div><div class="info-item-value">${escapeHtml(t.phone)}</div></div>
        </div>
      </div>

      <div class="card-body" style="border-bottom:1px solid var(--border-color);">
        <h3 class="card-title" style="margin-bottom:10px;">Assigned Courses &amp; Teaching Schedule</h3>
        <div class="dashboard-grid-equal" style="margin-bottom:0;">
          <div>
            <div class="info-item-label" style="margin-bottom:6px;">Assigned Courses (${courses.length})</div>
            ${
              courses.length === 0
                ? '<p class="text-muted">No courses assigned.</p>'
                : `<ul style="margin:0; padding-left:18px; font-size:13px;">
                    ${courses
                      .map((c) => {
                        const sec = DB.getSection(c.sectionId);
                        return `<li><strong>${escapeHtml(c.code)}</strong> — ${escapeHtml(c.title)} (Section ${escapeHtml(sec ? sec.name : '—')})</li>`;
                      })
                      .join('')}
                  </ul>`
            }
          </div>
          <div>
            <div class="info-item-label" style="margin-bottom:6px;">Weekly Schedule (${schedule.length})</div>
            ${
              schedule.length === 0
                ? '<p class="text-muted">No lectures scheduled.</p>'
                : `<ul style="margin:0; padding-left:18px; font-size:13px;">
                    ${schedule
                      .map((tt) => {
                        const c = DB.getCourse(tt.courseId);
                        return `<li>${escapeHtml(tt.day)} ${escapeHtml(tt.startTime)}-${escapeHtml(tt.endTime)}: <strong>${escapeHtml(c ? c.code : '')}</strong> (${escapeHtml(tt.room)})</li>`;
                      })
                      .join('')}
                  </ul>`
            }
          </div>
        </div>
      </div>

      <div class="card-body">
        <h3 class="card-title" style="margin-bottom:10px;">Attendance Sessions Conducted (${sessions.length})</h3>
        <div class="table-responsive">
          <table class="table">
            <thead><tr><th>Date</th><th>Course</th><th>Section</th><th>Token</th><th>Status</th></tr></thead>
            <tbody>
              ${
                sessions.length === 0
                  ? `<tr><td colspan="5" class="text-center text-muted">No attendance sessions conducted yet.</td></tr>`
                  : sessions
                      .map((s) => {
                        const c = DB.getCourse(s.courseId);
                        const sec = DB.getSection(s.sectionId);
                        return `
                          <tr>
                            <td class="tabular-nums">${escapeHtml(s.date)}</td>
                            <td><strong>${escapeHtml(c ? c.code : '—')}</strong> ${escapeHtml(c ? c.title : '')}</td>
                            <td>${escapeHtml(sec ? sec.name : '—')}</td>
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
  document.getElementById('back-teachers-btn').onclick = onBack;
}

function openTeacherModal(onDone, id = null) {
  const db = DB.load();
  const existing = id ? db.teachers.find((t) => t.id === id) : null;

  openModal({
    title: existing ? 'Edit Teacher' : 'Add Teacher',
    bodyHtml: `
      <form class="form-grid">
        <div class="form-group">
          <label class="form-label">Employee ID <span class="req">*</span></label>
          <input class="form-control" id="tch-emp" value="${escapeHtml(existing?.employeeId || '')}" placeholder="e.g. SMU-T-106" required />
        </div>
        <div class="form-group">
          <label class="form-label">Academic Title</label>
          <input class="form-control" id="tch-title" value="${escapeHtml(existing?.title || 'Lecturer')}" />
        </div>
        <div class="form-group form-group-full">
          <label class="form-label">Full Name <span class="req">*</span></label>
          <input class="form-control" id="tch-name" value="${escapeHtml(existing?.fullName || '')}" required />
        </div>
        <div class="form-group">
          <label class="form-label">Email <span class="req">*</span></label>
          <input class="form-control" type="email" id="tch-email" value="${escapeHtml(existing?.email || '')}" required />
        </div>
        <div class="form-group">
          <label class="form-label">Phone <span class="req">*</span></label>
          <input class="form-control" id="tch-phone" value="${escapeHtml(existing?.phone || '+251 9')}" required />
        </div>
        <div class="form-group form-group-full">
          <label class="form-label">Department <span class="req">*</span></label>
          <select class="form-control" id="tch-dept">
            ${db.departments.map((d) => `<option value="${escapeHtml(d.id)}" ${existing?.departmentId === d.id ? 'selected' : ''}>${escapeHtml(d.name)}</option>`).join('')}
          </select>
        </div>
      </form>
    `,
    footerHtml: `
      <button type="button" class="btn btn-secondary" id="tch-cancel">Cancel</button>
      <button type="button" class="btn btn-primary" id="tch-save">Save Teacher</button>
    `,
  });

  document.getElementById('tch-cancel').onclick = closeModal;
  document.getElementById('tch-save').onclick = () => {
    const employeeId = document.getElementById('tch-emp').value.trim();
    const title = document.getElementById('tch-title').value.trim();
    const fullName = document.getElementById('tch-name').value.trim();
    const email = document.getElementById('tch-email').value.trim();
    const phone = document.getElementById('tch-phone').value.trim();
    const departmentId = document.getElementById('tch-dept').value;

    if (!employeeId || !fullName || !email || !phone) {
      return showToast('Please fill in all required fields.', 'error');
    }

    const data = DB.load();
    const session = Auth.getSession();
    if (existing) {
      const idx = data.teachers.findIndex((t) => t.id === id);
      data.teachers[idx] = { ...existing, employeeId, title, fullName, email, phone, departmentId };
      DB.save(data);
      DB.addAuditLog({ action: 'Teacher Updated', user: session.name, role: session.role, relatedRecord: id, description: `Updated teacher ${fullName}` });
      showToast('Teacher updated.', 'success');
    } else {
      const newId = DB.nextId('teachers', 'TCH');
      data.teachers.push({ id: newId, employeeId, title, fullName, email, phone, departmentId });
      DB.save(data);
      DB.addAuditLog({ action: 'Teacher Created', user: session.name, role: session.role, relatedRecord: newId, description: `Added teacher ${fullName}` });
      showToast('Teacher added.', 'success');
    }
    closeModal();
    onDone();
  };
}
