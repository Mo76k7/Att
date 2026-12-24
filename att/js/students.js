/**
 * Att — Student Management Module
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

export function calculateStudentAttendanceStats(studentId) {
  const db = DB.load();
  const records = db.attendanceRecords.filter((r) => r.studentId === studentId);
  const total = records.length;
  const present = records.filter((r) => r.status === 'Present').length;
  const late = records.filter((r) => r.status === 'Late').length;
  const excused = records.filter((r) => r.status === 'Excused').length;
  const absent = records.filter((r) => r.status === 'Absent').length;
  const attended = present + late + excused;
  const percentage = total > 0 ? Math.round((attended / total) * 100) : 100;
  return { total, present, late, excused, absent, percentage, records };
}

export function renderStudentsPage() {
  const main = document.getElementById('main-content');
  let search = window.__attGlobalSearch || '';
  window.__attGlobalSearch = '';
  let facFilter = '';
  let deptFilter = '';
  let yearFilter = '';
  let secFilter = '';
  let selectedStudentId = null;

  const draw = () => {
    const db = DB.load();
    if (selectedStudentId) {
      renderStudentProfile(selectedStudentId, () => {
        selectedStudentId = null;
        draw();
      });
      return;
    }

    const filtered = db.students.filter((s) => {
      const q = search.toLowerCase();
      const matchSearch =
        !q ||
        s.fullName.toLowerCase().includes(q) ||
        s.studentCode.toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q);
      const matchFac = !facFilter || s.facultyId === facFilter;
      const matchDept = !deptFilter || s.departmentId === deptFilter;
      const matchYear = !yearFilter || s.academicYearId === yearFilter;
      const matchSec = !secFilter || s.sectionId === secFilter;
      return matchSearch && matchFac && matchDept && matchYear && matchSec;
    });

    main.innerHTML = `
      <div class="page-header">
        <div>
          <h1>Students</h1>
          <p class="page-subtitle">Manage student enrollments, sections, and academic profiles.</p>
        </div>
        <div class="page-actions">
          <button type="button" class="btn btn-primary" id="add-student-btn">
            <i data-lucide="user-plus"></i> Register Student
          </button>
        </div>
      </div>

      <div class="card">
        <div class="toolbar">
          <div class="toolbar-filters">
            <div class="search-input-wrap">
              <i data-lucide="search"></i>
              <input type="search" class="form-control" id="stu-search" placeholder="Search name or ID..." value="${escapeHtml(search)}" />
            </div>
            <select class="form-control" id="stu-fac-filter">
              <option value="">All Faculties</option>
              ${db.faculties.map((f) => `<option value="${escapeHtml(f.id)}" ${facFilter === f.id ? 'selected' : ''}>${escapeHtml(f.name)}</option>`).join('')}
            </select>
            <select class="form-control" id="stu-dept-filter">
              <option value="">All Departments</option>
              ${db.departments.map((d) => `<option value="${escapeHtml(d.id)}" ${deptFilter === d.id ? 'selected' : ''}>${escapeHtml(d.name)}</option>`).join('')}
            </select>
            <select class="form-control" id="stu-year-filter">
              <option value="">All Years</option>
              ${db.academicYears.map((y) => `<option value="${escapeHtml(y.id)}" ${yearFilter === y.id ? 'selected' : ''}>${escapeHtml(y.name)}</option>`).join('')}
            </select>
            <select class="form-control" id="stu-sec-filter">
              <option value="">All Sections</option>
              ${db.sections.map((s) => `<option value="${escapeHtml(s.id)}" ${secFilter === s.id ? 'selected' : ''}>${escapeHtml(s.name)}</option>`).join('')}
            </select>
          </div>
          <span class="text-muted" style="font-size:12px;">${filtered.length} students</span>
        </div>

        <div class="table-responsive">
          <table class="table">
            <thead>
              <tr>
                <th>Student ID</th>
                <th>Full Name</th>
                <th>Department</th>
                <th>Programme</th>
                <th>Section</th>
                <th>Attendance</th>
                <th>Status</th>
                <th class="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              ${
                filtered.length === 0
                  ? `<tr><td colspan="8"><div class="empty-state"><h3>No students found</h3><p>Adjust your search or filters, or register a new student.</p></div></td></tr>`
                  : filtered
                      .map((s) => {
                        const dept = DB.getDepartment(s.departmentId);
                        const prog = DB.getProgramme(s.programmeId);
                        const sec = DB.getSection(s.sectionId);
                        const stats = calculateStudentAttendanceStats(s.id);
                        const threshold = db.settings.attendanceThreshold;
                        const pctColor = stats.percentage < threshold ? 'text-danger' : 'text-success';
                        return `
                          <tr>
                            <td class="mono"><strong>${escapeHtml(s.studentCode)}</strong></td>
                            <td>
                              <div style="display:flex; align-items:center; gap:10px;">
                                <div class="avatar">${escapeHtml(getInitials(s.fullName))}</div>
                                <div>
                                  <div style="font-weight:600;">${escapeHtml(s.fullName)}</div>
                                  <div class="text-muted" style="font-size:11.5px;">${escapeHtml(s.email)}</div>
                                </div>
                              </div>
                            </td>
                            <td>${escapeHtml(dept ? dept.name : '—')}</td>
                            <td>${escapeHtml(prog ? prog.code : '—')}</td>
                            <td><span class="badge badge-primary">${escapeHtml(sec ? sec.name : '—')}</span></td>
                            <td class="tabular-nums"><strong class="${pctColor}">${stats.percentage}%</strong></td>
                            <td>${statusBadge(s.status)}</td>
                            <td class="text-right">
                              <div class="table-actions">
                                <button type="button" class="btn btn-secondary btn-sm view-stu-btn" data-id="${escapeHtml(s.id)}">Profile</button>
                                <button type="button" class="btn btn-ghost btn-sm edit-stu-btn" data-id="${escapeHtml(s.id)}" title="Edit"><i data-lucide="pencil"></i></button>
                                <button type="button" class="btn btn-ghost btn-sm del-stu-btn" data-id="${escapeHtml(s.id)}" title="Delete"><i data-lucide="trash-2"></i></button>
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

    document.getElementById('stu-search').oninput = (e) => {
      search = e.target.value;
      draw();
      const inp = document.getElementById('stu-search');
      inp.focus();
      inp.setSelectionRange(search.length, search.length);
    };
    document.getElementById('stu-fac-filter').onchange = (e) => {
      facFilter = e.target.value;
      draw();
    };
    document.getElementById('stu-dept-filter').onchange = (e) => {
      deptFilter = e.target.value;
      draw();
    };
    document.getElementById('stu-year-filter').onchange = (e) => {
      yearFilter = e.target.value;
      draw();
    };
    document.getElementById('stu-sec-filter').onchange = (e) => {
      secFilter = e.target.value;
      draw();
    };

    document.getElementById('add-student-btn').onclick = () => openStudentModal(draw);
    main.querySelectorAll('.view-stu-btn').forEach((b) => {
      b.onclick = () => {
        selectedStudentId = b.dataset.id;
        draw();
      };
    });
    main.querySelectorAll('.edit-stu-btn').forEach((b) => {
      b.onclick = () => openStudentModal(draw, b.dataset.id);
    });
    main.querySelectorAll('.del-stu-btn').forEach((b) => {
      b.onclick = async () => {
        const check = DB.canDelete('student', b.dataset.id);
        if (!check.ok) return showToast(check.reason, 'error');
        const ok = await confirmDialog({
          title: 'Delete Student',
          message: 'Are you sure you want to permanently remove this student record?',
        });
        if (!ok) return;
        const data = DB.load();
        const st = data.students.find((x) => x.id === b.dataset.id);
        data.students = data.students.filter((x) => x.id !== b.dataset.id);
        DB.save(data);
        const session = Auth.getSession();
        DB.addAuditLog({
          action: 'Student Deleted',
          user: session.name,
          role: session.role,
          relatedRecord: b.dataset.id,
          description: `Deleted student ${st ? st.fullName : b.dataset.id}`,
        });
        showToast('Student deleted.', 'success');
        draw();
      };
    });
  };

  draw();
}

function renderStudentProfile(studentId, onBack) {
  const main = document.getElementById('main-content');
  const db = DB.load();
  const s = db.students.find((st) => st.id === studentId);
  if (!s) return onBack();

  const fac = DB.getFaculty(s.facultyId);
  const dept = DB.getDepartment(s.departmentId);
  const prog = DB.getProgramme(s.programmeId);
  const ay = DB.getAcademicYear(s.academicYearId);
  const sec = DB.getSection(s.sectionId);
  const enrolledCourses = DB.getCoursesForStudent(s.id);
  const sectionTimetable = db.timetable.filter((t) => t.sectionId === s.sectionId);
  const stats = calculateStudentAttendanceStats(s.id);

  main.innerHTML = `
    <div class="page-header">
      <div>
        <h1>Student Profile</h1>
        <p class="page-subtitle">${escapeHtml(s.studentCode)} &bull; ${escapeHtml(s.fullName)}</p>
      </div>
      <div class="page-actions">
        <button type="button" class="btn btn-secondary" id="back-to-students-btn">
          <i data-lucide="arrow-left"></i> Back to Students
        </button>
      </div>
    </div>

    <div class="card" style="margin-bottom:16px;">
      <div class="profile-header">
        <div class="avatar avatar-lg">${escapeHtml(getInitials(s.fullName))}</div>
        <div style="flex:1;">
          <h2 style="font-size:18px; font-weight:700;">${escapeHtml(s.fullName)}</h2>
          <div class="text-secondary" style="font-size:13px;">
            <span class="mono">${escapeHtml(s.studentCode)}</span> &bull; ${escapeHtml(prog ? prog.name : '—')} &bull; Section ${escapeHtml(sec ? sec.name : '—')}
          </div>
        </div>
        <div>${statusBadge(s.status)}</div>
      </div>

      <!-- Section 1: Personal Information -->
      <div class="card-body" style="border-bottom:1px solid var(--border-color);">
        <h3 class="card-title" style="margin-bottom:12px;">1. Personal Information</h3>
        <div class="info-grid">
          <div><div class="info-item-label">Full Name</div><div class="info-item-value">${escapeHtml(s.fullName)}</div></div>
          <div><div class="info-item-label">Email Address</div><div class="info-item-value">${escapeHtml(s.email)}</div></div>
          <div><div class="info-item-label">Phone Number</div><div class="info-item-value">${escapeHtml(s.phone)}</div></div>
          <div><div class="info-item-label">Gender</div><div class="info-item-value">${escapeHtml(s.gender)}</div></div>
          <div><div class="info-item-label">Student ID</div><div class="info-item-value mono">${escapeHtml(s.studentCode)}</div></div>
          <div><div class="info-item-label">Enrollment Status</div><div class="info-item-value">${escapeHtml(s.status)}</div></div>
        </div>
      </div>

      <!-- Section 2: Academic Information -->
      <div class="card-body" style="border-bottom:1px solid var(--border-color);">
        <h3 class="card-title" style="margin-bottom:12px;">2. Academic Information</h3>
        <div class="info-grid" style="margin-bottom:16px;">
          <div><div class="info-item-label">Faculty</div><div class="info-item-value">${escapeHtml(fac ? fac.name : '—')}</div></div>
          <div><div class="info-item-label">Department</div><div class="info-item-value">${escapeHtml(dept ? dept.name : '—')}</div></div>
          <div><div class="info-item-label">Programme</div><div class="info-item-value">${escapeHtml(prog ? prog.name : '—')}</div></div>
          <div><div class="info-item-label">Academic Year</div><div class="info-item-value">${escapeHtml(ay ? ay.name : '—')}</div></div>
          <div><div class="info-item-label">Section</div><div class="info-item-value">${escapeHtml(sec ? sec.name : '—')}</div></div>
          <div><div class="info-item-label">Enrolled Courses</div><div class="info-item-value tabular-nums">${enrolledCourses.length}</div></div>
        </div>

        <div class="dashboard-grid-equal" style="margin-bottom:0;">
          <div>
            <div class="info-item-label" style="margin-bottom:6px;">Enrolled Courses</div>
            ${
              enrolledCourses.length === 0
                ? '<p class="text-muted">No courses assigned to this section yet.</p>'
                : `<ul style="margin:0; padding-left:18px; font-size:13px;">
                    ${enrolledCourses.map((c) => `<li><strong>${escapeHtml(c.code)}</strong> — ${escapeHtml(c.title)} (${escapeHtml(c.credits)} cr)</li>`).join('')}
                  </ul>`
            }
          </div>
          <div>
            <div class="info-item-label" style="margin-bottom:6px;">Section Timetable</div>
            ${
              sectionTimetable.length === 0
                ? '<p class="text-muted">No lectures scheduled.</p>'
                : `<ul style="margin:0; padding-left:18px; font-size:13px;">
                    ${sectionTimetable
                      .map((t) => {
                        const c = DB.getCourse(t.courseId);
                        return `<li>${escapeHtml(t.day)} ${escapeHtml(t.startTime)}-${escapeHtml(t.endTime)}: <strong>${escapeHtml(c ? c.code : '')}</strong> (${escapeHtml(t.room)})</li>`;
                      })
                      .join('')}
                  </ul>`
            }
          </div>
        </div>
      </div>

      <!-- Section 3: Attendance Information -->
      <div class="card-body">
        <h3 class="card-title" style="margin-bottom:12px;">3. Attendance Information</h3>
        <div class="kpi-grid" style="margin-bottom:16px;">
          <div class="kpi-card"><div><div class="kpi-label">Attendance Rate</div><div class="kpi-value">${stats.percentage}%</div></div></div>
          <div class="kpi-card"><div><div class="kpi-label">Present</div><div class="kpi-value text-success">${stats.present}</div></div></div>
          <div class="kpi-card"><div><div class="kpi-label">Late / Excused</div><div class="kpi-value text-warning">${stats.late + stats.excused}</div></div></div>
          <div class="kpi-card"><div><div class="kpi-label">Absent</div><div class="kpi-value text-danger">${stats.absent}</div></div></div>
        </div>

        <div class="table-responsive">
          <table class="table">
            <thead>
              <tr><th>Date</th><th>Course</th><th>Check-in</th><th>Method</th><th>Status</th></tr>
            </thead>
            <tbody>
              ${
                stats.records.length === 0
                  ? `<tr><td colspan="5" class="text-center text-muted">No attendance records yet.</td></tr>`
                  : stats.records
                      .map((r) => {
                        const c = DB.getCourse(r.courseId);
                        return `
                          <tr>
                            <td class="tabular-nums">${escapeHtml(r.date)}</td>
                            <td><strong>${escapeHtml(c ? c.code : '—')}</strong> ${escapeHtml(c ? c.title : '')}</td>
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
    </div>
  `;

  renderIcons();
  document.getElementById('back-to-students-btn').onclick = onBack;
}

function openStudentModal(onDone, id = null) {
  const db = DB.load();
  const existing = id ? db.students.find((s) => s.id === id) : null;

  openModal({
    title: existing ? 'Edit Student' : 'Register New Student',
    size: 'modal-lg',
    bodyHtml: `
      <form id="student-form" class="form-grid">
        <div class="form-group">
          <label class="form-label">Student ID <span class="req">*</span></label>
          <input class="form-control" id="stu-code" value="${escapeHtml(existing?.studentCode || '')}" placeholder="e.g. SMU/CS/26/021" required />
        </div>
        <div class="form-group">
          <label class="form-label">Full Name <span class="req">*</span></label>
          <input class="form-control" id="stu-name" value="${escapeHtml(existing?.fullName || '')}" placeholder="e.g. Kebede Alemu" required />
        </div>
        <div class="form-group">
          <label class="form-label">Email Address <span class="req">*</span></label>
          <input class="form-control" type="email" id="stu-email" value="${escapeHtml(existing?.email || '')}" placeholder="name@smuc.edu.et" required />
        </div>
        <div class="form-group">
          <label class="form-label">Phone Number <span class="req">*</span></label>
          <input class="form-control" id="stu-phone" value="${escapeHtml(existing?.phone || '+251 9')}" required />
        </div>
        <div class="form-group">
          <label class="form-label">Gender</label>
          <select class="form-control" id="stu-gender">
            <option value="Male" ${existing?.gender === 'Male' ? 'selected' : ''}>Male</option>
            <option value="Female" ${existing?.gender === 'Female' ? 'selected' : ''}>Female</option>
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">Enrollment Status</label>
          <select class="form-control" id="stu-status">
            <option value="Active" ${existing?.status === 'Active' ? 'selected' : ''}>Active</option>
            <option value="Inactive" ${existing?.status === 'Inactive' ? 'selected' : ''}>Inactive</option>
            <option value="Suspended" ${existing?.status === 'Suspended' ? 'selected' : ''}>Suspended</option>
            <option value="Graduated" ${existing?.status === 'Graduated' ? 'selected' : ''}>Graduated</option>
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">Faculty <span class="req">*</span></label>
          <select class="form-control" id="stu-fac">
            ${db.faculties.map((f) => `<option value="${escapeHtml(f.id)}" ${existing?.facultyId === f.id ? 'selected' : ''}>${escapeHtml(f.name)}</option>`).join('')}
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">Department <span class="req">*</span></label>
          <select class="form-control" id="stu-dept">
            ${db.departments.map((d) => `<option value="${escapeHtml(d.id)}" ${existing?.departmentId === d.id ? 'selected' : ''}>${escapeHtml(d.name)}</option>`).join('')}
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">Programme <span class="req">*</span></label>
          <select class="form-control" id="stu-prog">
            ${db.programmes.map((p) => `<option value="${escapeHtml(p.id)}" ${existing?.programmeId === p.id ? 'selected' : ''}>${escapeHtml(p.name)}</option>`).join('')}
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">Academic Year <span class="req">*</span></label>
          <select class="form-control" id="stu-ay">
            ${db.academicYears.map((y) => `<option value="${escapeHtml(y.id)}" ${(existing?.academicYearId || 'AY-2026') === y.id ? 'selected' : ''}>${escapeHtml(y.name)}</option>`).join('')}
          </select>
        </div>
        <div class="form-group form-group-full">
          <label class="form-label">Section <span class="req">*</span></label>
          <select class="form-control" id="stu-sec">
            ${db.sections.map((s) => `<option value="${escapeHtml(s.id)}" ${existing?.sectionId === s.id ? 'selected' : ''}>${escapeHtml(s.name)}</option>`).join('')}
          </select>
        </div>
      </form>
    `,
    footerHtml: `
      <button type="button" class="btn btn-secondary" id="stu-cancel">Cancel</button>
      <button type="button" class="btn btn-primary" id="stu-save">Save Student</button>
    `,
  });

  document.getElementById('stu-cancel').onclick = closeModal;
  document.getElementById('stu-save').onclick = () => {
    const studentCode = document.getElementById('stu-code').value.trim();
    const fullName = document.getElementById('stu-name').value.trim();
    const email = document.getElementById('stu-email').value.trim();
    const phone = document.getElementById('stu-phone').value.trim();
    const gender = document.getElementById('stu-gender').value;
    const status = document.getElementById('stu-status').value;
    const facultyId = document.getElementById('stu-fac').value;
    const departmentId = document.getElementById('stu-dept').value;
    const programmeId = document.getElementById('stu-prog').value;
    const academicYearId = document.getElementById('stu-ay').value;
    const sectionId = document.getElementById('stu-sec').value;

    if (!studentCode || !fullName || !email || !phone) {
      return showToast('Please fill in all required student fields.', 'error');
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return showToast('Please enter a valid email address.', 'error');
    }

    const data = DB.load();
    const duplicateCode = data.students.some(
      (s) => s.studentCode.toLowerCase() === studentCode.toLowerCase() && s.id !== id
    );
    if (duplicateCode) {
      return showToast('A student with this Student ID already exists.', 'error');
    }

    const session = Auth.getSession();
    if (existing) {
      const idx = data.students.findIndex((s) => s.id === id);
      data.students[idx] = {
        ...existing,
        studentCode,
        fullName,
        email,
        phone,
        gender,
        status,
        facultyId,
        departmentId,
        programmeId,
        academicYearId,
        sectionId,
      };
      DB.save(data);
      DB.addAuditLog({
        action: 'Student Updated',
        user: session.name,
        role: session.role,
        relatedRecord: id,
        description: `Updated student ${fullName} (${studentCode})`,
      });
      showToast('Student updated.', 'success');
    } else {
      const newId = DB.nextId('students', 'STU');
      data.students.push({
        id: newId,
        studentCode,
        fullName,
        email,
        phone,
        gender,
        status,
        facultyId,
        departmentId,
        programmeId,
        academicYearId,
        sectionId,
      });
      DB.save(data);
      DB.addAuditLog({
        action: 'Student Created',
        user: session.name,
        role: session.role,
        relatedRecord: newId,
        description: `Registered student ${fullName} (${studentCode})`,
      });
      showToast('Student registered.', 'success');
    }
    closeModal();
    onDone();
  };
}
