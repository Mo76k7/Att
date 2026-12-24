/**
 * Att — Course Management Module
 */

import { Auth } from './auth.js';
import { DB } from './database.js';
import {
  closeModal,
  confirmDialog,
  escapeHtml,
  openModal,
  renderIcons,
  showToast,
  statusBadge,
} from './utils.js';

export function calculateCourseAttendanceRate(courseId) {
  const db = DB.load();
  const recs = db.attendanceRecords.filter((r) => r.courseId === courseId);
  if (recs.length === 0) return { total: 0, rate: 100 };
  const attended = recs.filter((r) => r.status === 'Present' || r.status === 'Late' || r.status === 'Excused').length;
  return { total: recs.length, rate: Math.round((attended / recs.length) * 100) };
}

export function renderCoursesPage() {
  const main = document.getElementById('main-content');
  const session = Auth.getSession();
  const isAdmin = Auth.isRole('Super Admin', 'University Admin');
  let search = '';
  let deptFilter = '';
  let detailCourseId = null;

  const draw = () => {
    const db = DB.load();
    if (detailCourseId) {
      renderCourseDetails(detailCourseId, () => {
        detailCourseId = null;
        draw();
      });
      return;
    }

    let courses = db.courses;
    if (session.role === 'Teacher' && session.linkedId) {
      courses = courses.filter((c) => c.teacherId === session.linkedId);
    } else if (session.role === 'Student' && session.linkedId) {
      const stu = DB.getStudent(session.linkedId);
      courses = stu ? courses.filter((c) => c.sectionId === stu.sectionId) : [];
    }

    const filtered = courses.filter((c) => {
      const q = search.toLowerCase();
      const matchSearch = !q || c.code.toLowerCase().includes(q) || c.title.toLowerCase().includes(q);
      const matchDept = !deptFilter || c.departmentId === deptFilter;
      return matchSearch && matchDept;
    });

    main.innerHTML = `
      <div class="page-header">
        <div>
          <h1>Courses</h1>
          <p class="page-subtitle">
            ${
              session.role === 'Teacher'
                ? 'Courses assigned to you for the current semester.'
                : session.role === 'Student'
                ? 'Courses you are enrolled in for your section.'
                : 'Manage university courses, teacher assignments, and section enrollments.'
            }
          </p>
        </div>
        ${
          isAdmin
            ? `<div class="page-actions">
                <button type="button" class="btn btn-primary" id="add-course-btn">
                  <i data-lucide="plus"></i> Create Course
                </button>
              </div>`
            : ''
        }
      </div>

      <div class="card">
        <div class="toolbar">
          <div class="toolbar-filters">
            <div class="search-input-wrap">
              <i data-lucide="search"></i>
              <input type="search" class="form-control" id="crs-search" placeholder="Search code or title..." value="${escapeHtml(search)}" />
            </div>
            ${
              isAdmin
                ? `<select class="form-control" id="crs-dept-filter">
                    <option value="">All Departments</option>
                    ${db.departments.map((d) => `<option value="${escapeHtml(d.id)}" ${deptFilter === d.id ? 'selected' : ''}>${escapeHtml(d.name)}</option>`).join('')}
                  </select>`
                : ''
            }
          </div>
          <span class="text-muted" style="font-size:12px;">${filtered.length} courses</span>
        </div>

        <div class="table-responsive">
          <table class="table">
            <thead>
              <tr>
                <th>Code</th>
                <th>Course Title</th>
                <th>Credits</th>
                <th>Department</th>
                <th>Teacher</th>
                <th>Section</th>
                <th>Enrolled</th>
                <th>Attendance</th>
                <th class="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              ${
                filtered.length === 0
                  ? `<tr><td colspan="9"><div class="empty-state"><h3>No courses found</h3></div></td></tr>`
                  : filtered
                      .map((c) => {
                        const dept = DB.getDepartment(c.departmentId);
                        const teacher = DB.getTeacher(c.teacherId);
                        const sec = DB.getSection(c.sectionId);
                        const enrolled = DB.getStudentsForCourse(c.id).length;
                        const stats = calculateCourseAttendanceRate(c.id);
                        return `
                          <tr>
                            <td class="mono"><strong>${escapeHtml(c.code)}</strong></td>
                            <td>${escapeHtml(c.title)}</td>
                            <td class="tabular-nums">${escapeHtml(c.credits)}</td>
                            <td>${escapeHtml(dept ? dept.name : '—')}</td>
                            <td>${escapeHtml(teacher ? teacher.fullName : 'Unassigned')}</td>
                            <td><span class="badge badge-primary">${escapeHtml(sec ? sec.name : '—')}</span></td>
                            <td class="tabular-nums">${enrolled}</td>
                            <td class="tabular-nums"><strong>${stats.rate}%</strong></td>
                            <td class="text-right">
                              <div class="table-actions">
                                <button type="button" class="btn btn-secondary btn-sm view-crs-btn" data-id="${escapeHtml(c.id)}">Details</button>
                                ${
                                  isAdmin
                                    ? `<button type="button" class="btn btn-ghost btn-sm edit-crs-btn" data-id="${escapeHtml(c.id)}"><i data-lucide="pencil"></i></button>
                                       <button type="button" class="btn btn-ghost btn-sm del-crs-btn" data-id="${escapeHtml(c.id)}"><i data-lucide="trash-2"></i></button>`
                                    : ''
                                }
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

    document.getElementById('crs-search').oninput = (e) => {
      search = e.target.value;
      draw();
      const inp = document.getElementById('crs-search');
      inp.focus();
      inp.setSelectionRange(search.length, search.length);
    };
    const df = document.getElementById('crs-dept-filter');
    if (df) {
      df.onchange = (e) => {
        deptFilter = e.target.value;
        draw();
      };
    }

    main.querySelectorAll('.view-crs-btn').forEach((b) => {
      b.onclick = () => {
        detailCourseId = b.dataset.id;
        draw();
      };
    });

    if (isAdmin) {
      document.getElementById('add-course-btn').onclick = () => openCourseModal(draw);
      main.querySelectorAll('.edit-crs-btn').forEach((b) => {
        b.onclick = () => openCourseModal(draw, b.dataset.id);
      });
      main.querySelectorAll('.del-crs-btn').forEach((b) => {
        b.onclick = async () => {
          const check = DB.canDelete('course', b.dataset.id);
          if (!check.ok) return showToast(check.reason, 'error');
          const ok = await confirmDialog({
            title: 'Delete Course',
            message: 'Are you sure you want to delete this course?',
          });
          if (!ok) return;
          const data = DB.load();
          data.courses = data.courses.filter((x) => x.id !== b.dataset.id);
          DB.save(data);
          showToast('Course deleted.', 'success');
          draw();
        };
      });
    }
  };
  draw();
}

function renderCourseDetails(courseId, onBack) {
  const main = document.getElementById('main-content');
  const db = DB.load();
  const c = db.courses.find((x) => x.id === courseId);
  if (!c) return onBack();

  const dept = DB.getDepartment(c.departmentId);
  const teacher = DB.getTeacher(c.teacherId);
  const sec = DB.getSection(c.sectionId);
  const students = DB.getStudentsForCourse(c.id);
  const stats = calculateCourseAttendanceRate(c.id);
  const sessions = db.attendanceSessions.filter((s) => s.courseId === c.id);

  main.innerHTML = `
    <div class="page-header">
      <div>
        <h1>${escapeHtml(c.code)} — ${escapeHtml(c.title)}</h1>
        <p class="page-subtitle">${escapeHtml(dept ? dept.name : '')} &bull; Section ${escapeHtml(sec ? sec.name : '')}</p>
      </div>
      <div class="page-actions">
        <button type="button" class="btn btn-secondary" id="back-courses-btn">
          <i data-lucide="arrow-left"></i> Back to Courses
        </button>
      </div>
    </div>

    <div class="kpi-grid">
      <div class="kpi-card"><div><div class="kpi-label">Credit Hours</div><div class="kpi-value">${escapeHtml(c.credits)}</div></div></div>
      <div class="kpi-card"><div><div class="kpi-label">Enrolled Students</div><div class="kpi-value">${students.length}</div></div></div>
      <div class="kpi-card"><div><div class="kpi-label">Sessions Held</div><div class="kpi-value">${sessions.length}</div></div></div>
      <div class="kpi-card"><div><div class="kpi-label">Attendance Rate</div><div class="kpi-value">${stats.rate}%</div></div></div>
    </div>

    <div class="card">
      <div class="card-header">
        <h3 class="card-title">Eligible &amp; Enrolled Students (Instructor: ${escapeHtml(teacher ? teacher.fullName : '—')})</h3>
      </div>
      <div class="table-responsive">
        <table class="table">
          <thead><tr><th>Student ID</th><th>Full Name</th><th>Email</th><th>Status</th></tr></thead>
          <tbody>
            ${
              students.length === 0
                ? `<tr><td colspan="4" class="text-center text-muted">No active students enrolled in this section.</td></tr>`
                : students
                    .map(
                      (s) => `
                  <tr>
                    <td class="mono"><strong>${escapeHtml(s.studentCode)}</strong></td>
                    <td>${escapeHtml(s.fullName)}</td>
                    <td>${escapeHtml(s.email)}</td>
                    <td>${statusBadge(s.status)}</td>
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
  document.getElementById('back-courses-btn').onclick = onBack;
}

function openCourseModal(onDone, id = null) {
  const db = DB.load();
  const existing = id ? db.courses.find((c) => c.id === id) : null;

  openModal({
    title: existing ? 'Edit Course' : 'Create Course',
    size: 'modal-lg',
    bodyHtml: `
      <form class="form-grid">
        <div class="form-group">
          <label class="form-label">Course Code <span class="req">*</span></label>
          <input class="form-control" id="crs-code" value="${escapeHtml(existing?.code || '')}" placeholder="e.g. CS-401" required />
        </div>
        <div class="form-group">
          <label class="form-label">Credit Hours <span class="req">*</span></label>
          <input class="form-control" type="number" min="1" max="10" id="crs-credits" value="${escapeHtml(existing?.credits || 3)}" required />
        </div>
        <div class="form-group form-group-full">
          <label class="form-label">Course Title <span class="req">*</span></label>
          <input class="form-control" id="crs-title" value="${escapeHtml(existing?.title || '')}" placeholder="e.g. Artificial Intelligence" required />
        </div>
        <div class="form-group">
          <label class="form-label">Department</label>
          <select class="form-control" id="crs-dept">
            ${db.departments.map((d) => `<option value="${escapeHtml(d.id)}" ${existing?.departmentId === d.id ? 'selected' : ''}>${escapeHtml(d.name)}</option>`).join('')}
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">Academic Year</label>
          <select class="form-control" id="crs-ay">
            ${db.academicYears.map((y) => `<option value="${escapeHtml(y.id)}" ${(existing?.academicYearId || 'AY-2026') === y.id ? 'selected' : ''}>${escapeHtml(y.name)}</option>`).join('')}
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">Semester</label>
          <select class="form-control" id="crs-sem">
            ${db.semesters.map((s) => `<option value="${escapeHtml(s.id)}" ${existing?.semesterId === s.id ? 'selected' : ''}>${escapeHtml(s.name)}</option>`).join('')}
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">Assigned Teacher <span class="req">*</span></label>
          <select class="form-control" id="crs-teacher">
            ${db.teachers.map((t) => `<option value="${escapeHtml(t.id)}" ${existing?.teacherId === t.id ? 'selected' : ''}>${escapeHtml(t.fullName)}</option>`).join('')}
          </select>
        </div>
        <div class="form-group form-group-full">
          <label class="form-label">Assigned Section <span class="req">*</span></label>
          <select class="form-control" id="crs-section">
            ${db.sections.map((s) => `<option value="${escapeHtml(s.id)}" ${existing?.sectionId === s.id ? 'selected' : ''}>${escapeHtml(s.name)}</option>`).join('')}
          </select>
        </div>
      </form>
    `,
    footerHtml: `
      <button type="button" class="btn btn-secondary" id="crs-cancel">Cancel</button>
      <button type="button" class="btn btn-primary" id="crs-save">Save Course</button>
    `,
  });

  document.getElementById('crs-cancel').onclick = closeModal;
  document.getElementById('crs-save').onclick = () => {
    const code = document.getElementById('crs-code').value.trim().toUpperCase();
    const credits = parseInt(document.getElementById('crs-credits').value, 10) || 3;
    const title = document.getElementById('crs-title').value.trim();
    const departmentId = document.getElementById('crs-dept').value;
    const academicYearId = document.getElementById('crs-ay').value;
    const semesterId = document.getElementById('crs-sem').value;
    const teacherId = document.getElementById('crs-teacher').value;
    const sectionId = document.getElementById('crs-section').value;

    if (!code || !title) return showToast('Course code and title are required.', 'error');

    const data = DB.load();
    const session = Auth.getSession();
    if (existing) {
      const idx = data.courses.findIndex((c) => c.id === id);
      data.courses[idx] = { ...existing, code, credits, title, departmentId, academicYearId, semesterId, teacherId, sectionId };
      DB.save(data);
      DB.addAuditLog({ action: 'Course Updated', user: session.name, role: session.role, relatedRecord: id, description: `Updated course ${code} - ${title}` });
      showToast('Course updated.', 'success');
    } else {
      const newId = DB.nextId('courses', 'CRS');
      data.courses.push({ id: newId, code, credits, title, departmentId, academicYearId, semesterId, teacherId, sectionId });
      DB.save(data);
      DB.addAuditLog({ action: 'Course Created', user: session.name, role: session.role, relatedRecord: newId, description: `Created course ${code} - ${title} for section ${sectionId}` });
      const teacher = DB.getTeacher(teacherId);
      if (teacher) {
        DB.addNotification({
          roleTarget: 'Teacher',
          userEmail: teacher.email,
          title: 'New Course Assignment',
          message: `You have been assigned to teach ${code} (${title}).`,
          type: 'info',
        });
      }
      showToast('Course created.', 'success');
    }
    closeModal();
    onDone();
  };
}
