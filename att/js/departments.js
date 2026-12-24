/**
 * Att — Departments, Programmes, Academic Years/Semesters & Sections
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

/* ===================== DEPARTMENTS ===================== */
export function renderDepartmentsPage() {
  const main = document.getElementById('main-content');
  let search = '';
  let facultyFilter = '';

  const draw = () => {
    const db = DB.load();
    const filtered = db.departments.filter((d) => {
      const matchesSearch =
        d.name.toLowerCase().includes(search.toLowerCase()) ||
        d.code.toLowerCase().includes(search.toLowerCase()) ||
        d.head.toLowerCase().includes(search.toLowerCase());
      const matchesFac = !facultyFilter || d.facultyId === facultyFilter;
      return matchesSearch && matchesFac;
    });

    main.innerHTML = `
      <div class="page-header">
        <div>
          <h1>Departments</h1>
          <p class="page-subtitle">Academic departments linked to faculties.</p>
        </div>
        <div class="page-actions">
          <button type="button" class="btn btn-primary" id="add-dept-btn">
            <i data-lucide="plus"></i> Add Department
          </button>
        </div>
      </div>

      <div class="card">
        <div class="toolbar">
          <div class="toolbar-filters">
            <div class="search-input-wrap">
              <i data-lucide="search"></i>
              <input type="search" class="form-control" id="dept-search" placeholder="Search departments..." value="${escapeHtml(search)}" />
            </div>
            <select class="form-control" id="dept-fac-filter">
              <option value="">All Faculties</option>
              ${db.faculties
                .map((f) => `<option value="${escapeHtml(f.id)}" ${facultyFilter === f.id ? 'selected' : ''}>${escapeHtml(f.name)}</option>`)
                .join('')}
            </select>
          </div>
          <span class="text-muted" style="font-size:12px;">${filtered.length} departments</span>
        </div>

        <div class="table-responsive">
          <table class="table">
            <thead>
              <tr>
                <th>Code</th>
                <th>Department Name</th>
                <th>Faculty</th>
                <th>Department Head</th>
                <th>Students</th>
                <th class="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              ${
                filtered.length === 0
                  ? `<tr><td colspan="6"><div class="empty-state"><h3>No departments found</h3></div></td></tr>`
                  : filtered
                      .map((d) => {
                        const fac = DB.getFaculty(d.facultyId);
                        const stuCount = db.students.filter((s) => s.departmentId === d.id).length;
                        return `
                          <tr>
                            <td class="mono"><strong>${escapeHtml(d.code)}</strong></td>
                            <td>${escapeHtml(d.name)}</td>
                            <td>${escapeHtml(fac ? fac.name : '—')}</td>
                            <td>${escapeHtml(d.head)}</td>
                            <td class="tabular-nums">${stuCount}</td>
                            <td class="text-right">
                              <div class="table-actions">
                                <button type="button" class="btn btn-ghost btn-sm edit-dept-btn" data-id="${escapeHtml(d.id)}"><i data-lucide="pencil"></i></button>
                                <button type="button" class="btn btn-ghost btn-sm del-dept-btn" data-id="${escapeHtml(d.id)}"><i data-lucide="trash-2"></i></button>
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

    document.getElementById('dept-search').oninput = (e) => {
      search = e.target.value;
      draw();
      const inp = document.getElementById('dept-search');
      inp.focus();
      inp.setSelectionRange(search.length, search.length);
    };
    document.getElementById('dept-fac-filter').onchange = (e) => {
      facultyFilter = e.target.value;
      draw();
    };
    document.getElementById('add-dept-btn').onclick = () => openDepartmentModal(draw);
    main.querySelectorAll('.edit-dept-btn').forEach((b) => {
      b.onclick = () => openDepartmentModal(draw, b.dataset.id);
    });
    main.querySelectorAll('.del-dept-btn').forEach((b) => {
      b.onclick = async () => {
        const check = DB.canDelete('department', b.dataset.id);
        if (!check.ok) return showToast(check.reason, 'error');
        const ok = await confirmDialog({
          title: 'Delete Department',
          message: 'Are you sure you want to delete this department?',
        });
        if (!ok) return;
        const data = DB.load();
        data.departments = data.departments.filter((x) => x.id !== b.dataset.id);
        DB.save(data);
        showToast('Department deleted.', 'success');
        draw();
      };
    });
  };
  draw();
}

function openDepartmentModal(onDone, id = null) {
  const db = DB.load();
  const existing = id ? db.departments.find((d) => d.id === id) : null;

  openModal({
    title: existing ? 'Edit Department' : 'Add Department',
    bodyHtml: `
      <form class="form-grid">
        <div class="form-group">
          <label class="form-label">Code <span class="req">*</span></label>
          <input class="form-control" id="dept-code" value="${escapeHtml(existing?.code || '')}" placeholder="e.g. CS" required />
        </div>
        <div class="form-group">
          <label class="form-label">Faculty <span class="req">*</span></label>
          <select class="form-control" id="dept-fac">
            ${db.faculties
              .map((f) => `<option value="${escapeHtml(f.id)}" ${existing?.facultyId === f.id ? 'selected' : ''}>${escapeHtml(f.name)}</option>`)
              .join('')}
          </select>
        </div>
        <div class="form-group form-group-full">
          <label class="form-label">Department Name <span class="req">*</span></label>
          <input class="form-control" id="dept-name" value="${escapeHtml(existing?.name || '')}" placeholder="e.g. Computer Science" required />
        </div>
        <div class="form-group form-group-full">
          <label class="form-label">Department Head <span class="req">*</span></label>
          <input class="form-control" id="dept-head" value="${escapeHtml(existing?.head || '')}" required />
        </div>
      </form>
    `,
    footerHtml: `
      <button type="button" class="btn btn-secondary" id="dept-cancel">Cancel</button>
      <button type="button" class="btn btn-primary" id="dept-save">Save Department</button>
    `,
  });

  document.getElementById('dept-cancel').onclick = closeModal;
  document.getElementById('dept-save').onclick = () => {
    const code = document.getElementById('dept-code').value.trim().toUpperCase();
    const facultyId = document.getElementById('dept-fac').value;
    const name = document.getElementById('dept-name').value.trim();
    const head = document.getElementById('dept-head').value.trim();
    if (!code || !facultyId || !name || !head) return showToast('All fields are required.', 'error');

    const data = DB.load();
    const session = Auth.getSession();
    if (existing) {
      const idx = data.departments.findIndex((d) => d.id === id);
      data.departments[idx] = { ...existing, code, facultyId, name, head };
      DB.save(data);
      DB.addAuditLog({ action: 'Department Updated', user: session.name, role: session.role, relatedRecord: id, description: `Updated department ${name}` });
      showToast('Department updated.', 'success');
    } else {
      const newId = DB.nextId('departments', 'DEP');
      data.departments.push({ id: newId, facultyId, code, name, head });
      DB.save(data);
      DB.addAuditLog({ action: 'Department Created', user: session.name, role: session.role, relatedRecord: newId, description: `Created department ${name}` });
      showToast('Department created.', 'success');
    }
    closeModal();
    onDone();
  };
}

/* ===================== PROGRAMMES ===================== */
export function renderProgrammesPage() {
  const main = document.getElementById('main-content');
  let search = '';

  const draw = () => {
    const db = DB.load();
    const filtered = db.programmes.filter(
      (p) =>
        p.name.toLowerCase().includes(search.toLowerCase()) ||
        p.code.toLowerCase().includes(search.toLowerCase())
    );

    main.innerHTML = `
      <div class="page-header">
        <div>
          <h1>Programmes</h1>
          <p class="page-subtitle">Degree programmes offered by departments.</p>
        </div>
        <div class="page-actions">
          <button type="button" class="btn btn-primary" id="add-prog-btn">
            <i data-lucide="plus"></i> Add Programme
          </button>
        </div>
      </div>

      <div class="card">
        <div class="toolbar">
          <div class="toolbar-filters">
            <div class="search-input-wrap">
              <i data-lucide="search"></i>
              <input type="search" class="form-control" id="prog-search" placeholder="Search programmes..." value="${escapeHtml(search)}" />
            </div>
          </div>
          <span class="text-muted" style="font-size:12px;">${filtered.length} programmes</span>
        </div>
        <div class="table-responsive">
          <table class="table">
            <thead>
              <tr>
                <th>Code</th>
                <th>Programme Name</th>
                <th>Department</th>
                <th>Degree</th>
                <th>Duration</th>
                <th class="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              ${filtered
                .map((p) => {
                  const dept = DB.getDepartment(p.departmentId);
                  return `
                    <tr>
                      <td class="mono"><strong>${escapeHtml(p.code)}</strong></td>
                      <td>${escapeHtml(p.name)}</td>
                      <td>${escapeHtml(dept ? dept.name : '—')}</td>
                      <td>${escapeHtml(p.degree)}</td>
                      <td class="tabular-nums">${escapeHtml(p.durationYears)} yrs</td>
                      <td class="text-right">
                        <div class="table-actions">
                          <button type="button" class="btn btn-ghost btn-sm edit-prog-btn" data-id="${escapeHtml(p.id)}"><i data-lucide="pencil"></i></button>
                          <button type="button" class="btn btn-ghost btn-sm del-prog-btn" data-id="${escapeHtml(p.id)}"><i data-lucide="trash-2"></i></button>
                        </div>
                      </td>
                    </tr>
                  `;
                })
                .join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
    renderIcons();

    document.getElementById('prog-search').oninput = (e) => {
      search = e.target.value;
      draw();
      const inp = document.getElementById('prog-search');
      inp.focus();
      inp.setSelectionRange(search.length, search.length);
    };
    document.getElementById('add-prog-btn').onclick = () => openProgrammeModal(draw);
    main.querySelectorAll('.edit-prog-btn').forEach((b) => {
      b.onclick = () => openProgrammeModal(draw, b.dataset.id);
    });
    main.querySelectorAll('.del-prog-btn').forEach((b) => {
      b.onclick = async () => {
        const check = DB.canDelete('programme', b.dataset.id);
        if (!check.ok) return showToast(check.reason, 'error');
        const ok = await confirmDialog({ title: 'Delete Programme', message: 'Delete this programme?' });
        if (!ok) return;
        const data = DB.load();
        data.programmes = data.programmes.filter((x) => x.id !== b.dataset.id);
        DB.save(data);
        showToast('Programme deleted.', 'success');
        draw();
      };
    });
  };
  draw();
}

function openProgrammeModal(onDone, id = null) {
  const db = DB.load();
  const existing = id ? db.programmes.find((p) => p.id === id) : null;

  openModal({
    title: existing ? 'Edit Programme' : 'Add Programme',
    bodyHtml: `
      <form class="form-grid">
        <div class="form-group">
          <label class="form-label">Code <span class="req">*</span></label>
          <input class="form-control" id="prog-code" value="${escapeHtml(existing?.code || '')}" required />
        </div>
        <div class="form-group">
          <label class="form-label">Department <span class="req">*</span></label>
          <select class="form-control" id="prog-dept">
            ${db.departments
              .map((d) => `<option value="${escapeHtml(d.id)}" ${existing?.departmentId === d.id ? 'selected' : ''}>${escapeHtml(d.name)}</option>`)
              .join('')}
          </select>
        </div>
        <div class="form-group form-group-full">
          <label class="form-label">Programme Name <span class="req">*</span></label>
          <input class="form-control" id="prog-name" value="${escapeHtml(existing?.name || '')}" required />
        </div>
        <div class="form-group">
          <label class="form-label">Degree Level</label>
          <select class="form-control" id="prog-degree">
            <option value="Undergraduate" ${existing?.degree === 'Undergraduate' ? 'selected' : ''}>Undergraduate</option>
            <option value="Postgraduate" ${existing?.degree === 'Postgraduate' ? 'selected' : ''}>Postgraduate</option>
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">Duration (Years)</label>
          <input class="form-control" type="number" min="1" max="7" id="prog-dur" value="${escapeHtml(existing?.durationYears || 4)}" />
        </div>
      </form>
    `,
    footerHtml: `
      <button type="button" class="btn btn-secondary" id="prog-cancel">Cancel</button>
      <button type="button" class="btn btn-primary" id="prog-save">Save Programme</button>
    `,
  });

  document.getElementById('prog-cancel').onclick = closeModal;
  document.getElementById('prog-save').onclick = () => {
    const code = document.getElementById('prog-code').value.trim().toUpperCase();
    const departmentId = document.getElementById('prog-dept').value;
    const name = document.getElementById('prog-name').value.trim();
    const degree = document.getElementById('prog-degree').value;
    const durationYears = parseInt(document.getElementById('prog-dur').value, 10) || 4;
    if (!code || !name || !departmentId) return showToast('Required fields missing.', 'error');

    const data = DB.load();
    if (existing) {
      const idx = data.programmes.findIndex((p) => p.id === id);
      data.programmes[idx] = { ...existing, code, departmentId, name, degree, durationYears };
      showToast('Programme updated.', 'success');
    } else {
      data.programmes.push({ id: DB.nextId('programmes', 'PRG'), code, departmentId, name, degree, durationYears });
      showToast('Programme created.', 'success');
    }
    DB.save(data);
    closeModal();
    onDone();
  };
}

/* ===================== ACADEMIC YEARS & SEMESTERS ===================== */
export function renderAcademicYearsPage() {
  const main = document.getElementById('main-content');

  const draw = () => {
    const db = DB.load();
    main.innerHTML = `
      <div class="page-header">
        <div>
          <h1>Academic Years &amp; Semesters</h1>
          <p class="page-subtitle">Configure academic calendars and active semesters.</p>
        </div>
        <div class="page-actions">
          <button type="button" class="btn btn-secondary" id="add-sem-btn"><i data-lucide="plus"></i> Add Semester</button>
          <button type="button" class="btn btn-primary" id="add-ay-btn"><i data-lucide="plus"></i> Add Academic Year</button>
        </div>
      </div>

      <div class="dashboard-grid-equal">
        <div class="card">
          <div class="card-header"><h3 class="card-title">Academic Years</h3></div>
          <div class="table-responsive">
            <table class="table">
              <thead>
                <tr><th>Year</th><th>Period</th><th>Status</th><th class="text-right">Actions</th></tr>
              </thead>
              <tbody>
                ${db.academicYears
                  .map(
                    (y) => `
                  <tr>
                    <td><strong>${escapeHtml(y.name)}</strong></td>
                    <td class="tabular-nums">${escapeHtml(y.startDate)} → ${escapeHtml(y.endDate)}</td>
                    <td>${y.isCurrent ? statusBadge('Active') : '<span class="badge badge-neutral">Archived</span>'}</td>
                    <td class="text-right">
                      <button type="button" class="btn btn-ghost btn-sm del-ay-btn" data-id="${escapeHtml(y.id)}"><i data-lucide="trash-2"></i></button>
                    </td>
                  </tr>`
                  )
                  .join('')}
              </tbody>
            </table>
          </div>
        </div>

        <div class="card">
          <div class="card-header"><h3 class="card-title">Academic Semesters</h3></div>
          <div class="table-responsive">
            <table class="table">
              <thead>
                <tr><th>Semester</th><th>Academic Year</th><th>Period</th><th>Status</th></tr>
              </thead>
              <tbody>
                ${db.semesters
                  .map((s) => {
                    const ay = DB.getAcademicYear(s.academicYearId);
                    return `
                      <tr>
                        <td><strong>${escapeHtml(s.name)}</strong></td>
                        <td>${escapeHtml(ay ? ay.name : '—')}</td>
                        <td class="tabular-nums">${escapeHtml(s.startDate)} → ${escapeHtml(s.endDate)}</td>
                        <td>${s.isCurrent ? statusBadge('Active') : '<span class="badge badge-neutral">Scheduled</span>'}</td>
                      </tr>
                    `;
                  })
                  .join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;
    renderIcons();

    document.getElementById('add-ay-btn').onclick = () => {
      openModal({
        title: 'Add Academic Year',
        bodyHtml: `
          <form class="form-grid">
            <div class="form-group form-group-full">
              <label class="form-label">Name <span class="req">*</span></label>
              <input class="form-control" id="ay-name" placeholder="e.g. 2027/2028" required />
            </div>
            <div class="form-group">
              <label class="form-label">Start Date</label>
              <input class="form-control" type="date" id="ay-start" value="2027-09-14" />
            </div>
            <div class="form-group">
              <label class="form-label">End Date</label>
              <input class="form-control" type="date" id="ay-end" value="2028-06-30" />
            </div>
          </form>
        `,
        footerHtml: `
          <button type="button" class="btn btn-secondary" id="ay-cancel">Cancel</button>
          <button type="button" class="btn btn-primary" id="ay-save">Save</button>
        `,
      });
      document.getElementById('ay-cancel').onclick = closeModal;
      document.getElementById('ay-save').onclick = () => {
        const name = document.getElementById('ay-name').value.trim();
        const startDate = document.getElementById('ay-start').value;
        const endDate = document.getElementById('ay-end').value;
        if (!name) return showToast('Academic year name is required.', 'error');
        const data = DB.load();
        data.academicYears.push({ id: DB.nextId('academicYears', 'AY'), name, startDate, endDate, isCurrent: false });
        DB.save(data);
        closeModal();
        showToast('Academic year added.', 'success');
        draw();
      };
    };

    document.getElementById('add-sem-btn').onclick = () => {
      const years = DB.load().academicYears;
      openModal({
        title: 'Add Semester',
        bodyHtml: `
          <form class="form-grid">
            <div class="form-group">
              <label class="form-label">Academic Year</label>
              <select class="form-control" id="sem-ay">
                ${years.map((y) => `<option value="${escapeHtml(y.id)}">${escapeHtml(y.name)}</option>`).join('')}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Semester Name <span class="req">*</span></label>
              <input class="form-control" id="sem-name" placeholder="e.g. Summer Term" required />
            </div>
            <div class="form-group">
              <label class="form-label">Start Date</label>
              <input class="form-control" type="date" id="sem-start" value="2027-07-01" />
            </div>
            <div class="form-group">
              <label class="form-label">End Date</label>
              <input class="form-control" type="date" id="sem-end" value="2027-08-30" />
            </div>
          </form>
        `,
        footerHtml: `
          <button type="button" class="btn btn-secondary" id="sem-cancel">Cancel</button>
          <button type="button" class="btn btn-primary" id="sem-save">Save</button>
        `,
      });
      document.getElementById('sem-cancel').onclick = closeModal;
      document.getElementById('sem-save').onclick = () => {
        const academicYearId = document.getElementById('sem-ay').value;
        const name = document.getElementById('sem-name').value.trim();
        const startDate = document.getElementById('sem-start').value;
        const endDate = document.getElementById('sem-end').value;
        if (!name) return showToast('Semester name is required.', 'error');
        const data = DB.load();
        data.semesters.push({ id: DB.nextId('semesters', 'SEM'), academicYearId, name, startDate, endDate, isCurrent: false });
        DB.save(data);
        closeModal();
        showToast('Semester added.', 'success');
        draw();
      };
    };

    main.querySelectorAll('.del-ay-btn').forEach((b) => {
      b.onclick = async () => {
        const check = DB.canDelete('academicYear', b.dataset.id);
        if (!check.ok) return showToast(check.reason, 'error');
        const ok = await confirmDialog({ title: 'Delete Academic Year', message: 'Delete this academic year?' });
        if (!ok) return;
        const data = DB.load();
        data.academicYears = data.academicYears.filter((x) => x.id !== b.dataset.id);
        DB.save(data);
        showToast('Academic year deleted.', 'success');
        draw();
      };
    });
  };
  draw();
}

/* ===================== SECTIONS ===================== */
export function renderSectionsPage() {
  const main = document.getElementById('main-content');
  let search = '';

  const draw = () => {
    const db = DB.load();
    const filtered = db.sections.filter((s) =>
      s.name.toLowerCase().includes(search.toLowerCase())
    );

    main.innerHTML = `
      <div class="page-header">
        <div>
          <h1>Sections</h1>
          <p class="page-subtitle">Student cohorts grouped by programme and academic year.</p>
        </div>
        <div class="page-actions">
          <button type="button" class="btn btn-primary" id="add-sec-btn"><i data-lucide="plus"></i> Add Section</button>
        </div>
      </div>

      <div class="card">
        <div class="toolbar">
          <div class="toolbar-filters">
            <div class="search-input-wrap">
              <i data-lucide="search"></i>
              <input type="search" class="form-control" id="sec-search" placeholder="Search sections..." value="${escapeHtml(search)}" />
            </div>
          </div>
          <span class="text-muted" style="font-size:12px;">${filtered.length} sections</span>
        </div>
        <div class="table-responsive">
          <table class="table">
            <thead>
              <tr>
                <th>Section</th>
                <th>Programme</th>
                <th>Academic Year</th>
                <th>Year Level</th>
                <th>Enrolled / Capacity</th>
                <th class="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              ${filtered
                .map((s) => {
                  const prog = DB.getProgramme(s.programmeId);
                  const ay = DB.getAcademicYear(s.academicYearId);
                  const enrolled = db.students.filter((st) => st.sectionId === s.id).length;
                  return `
                    <tr>
                      <td><strong>${escapeHtml(s.name)}</strong></td>
                      <td>${escapeHtml(prog ? prog.name : '—')}</td>
                      <td>${escapeHtml(ay ? ay.name : '—')}</td>
                      <td>Year ${escapeHtml(s.yearLevel)}</td>
                      <td class="tabular-nums">${enrolled} / ${escapeHtml(s.capacity)}</td>
                      <td class="text-right">
                        <div class="table-actions">
                          <button type="button" class="btn btn-ghost btn-sm edit-sec-btn" data-id="${escapeHtml(s.id)}"><i data-lucide="pencil"></i></button>
                          <button type="button" class="btn btn-ghost btn-sm del-sec-btn" data-id="${escapeHtml(s.id)}"><i data-lucide="trash-2"></i></button>
                        </div>
                      </td>
                    </tr>
                  `;
                })
                .join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
    renderIcons();

    document.getElementById('sec-search').oninput = (e) => {
      search = e.target.value;
      draw();
      const inp = document.getElementById('sec-search');
      inp.focus();
      inp.setSelectionRange(search.length, search.length);
    };
    document.getElementById('add-sec-btn').onclick = () => openSectionModal(draw);
    main.querySelectorAll('.edit-sec-btn').forEach((b) => {
      b.onclick = () => openSectionModal(draw, b.dataset.id);
    });
    main.querySelectorAll('.del-sec-btn').forEach((b) => {
      b.onclick = async () => {
        const check = DB.canDelete('section', b.dataset.id);
        if (!check.ok) return showToast(check.reason, 'error');
        const ok = await confirmDialog({ title: 'Delete Section', message: 'Delete this section?' });
        if (!ok) return;
        const data = DB.load();
        data.sections = data.sections.filter((x) => x.id !== b.dataset.id);
        DB.save(data);
        showToast('Section deleted.', 'success');
        draw();
      };
    });
  };
  draw();
}

function openSectionModal(onDone, id = null) {
  const db = DB.load();
  const existing = id ? db.sections.find((s) => s.id === id) : null;

  openModal({
    title: existing ? 'Edit Section' : 'Add Section',
    bodyHtml: `
      <form class="form-grid">
        <div class="form-group">
          <label class="form-label">Section Name <span class="req">*</span></label>
          <input class="form-control" id="sec-name" value="${escapeHtml(existing?.name || '')}" placeholder="e.g. CS-3C" required />
        </div>
        <div class="form-group">
          <label class="form-label">Programme <span class="req">*</span></label>
          <select class="form-control" id="sec-prog">
            ${db.programmes.map((p) => `<option value="${escapeHtml(p.id)}" ${existing?.programmeId === p.id ? 'selected' : ''}>${escapeHtml(p.name)}</option>`).join('')}
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">Academic Year</label>
          <select class="form-control" id="sec-ay">
            ${db.academicYears.map((y) => `<option value="${escapeHtml(y.id)}" ${existing?.academicYearId === y.id ? 'selected' : ''}>${escapeHtml(y.name)}</option>`).join('')}
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">Year Level</label>
          <input class="form-control" type="number" min="1" max="6" id="sec-level" value="${escapeHtml(existing?.yearLevel || 1)}" />
        </div>
        <div class="form-group">
          <label class="form-label">Capacity</label>
          <input class="form-control" type="number" min="5" max="200" id="sec-cap" value="${escapeHtml(existing?.capacity || 45)}" />
        </div>
      </form>
    `,
    footerHtml: `
      <button type="button" class="btn btn-secondary" id="sec-cancel">Cancel</button>
      <button type="button" class="btn btn-primary" id="sec-save">Save Section</button>
    `,
  });

  document.getElementById('sec-cancel').onclick = closeModal;
  document.getElementById('sec-save').onclick = () => {
    const name = document.getElementById('sec-name').value.trim();
    const programmeId = document.getElementById('sec-prog').value;
    const academicYearId = document.getElementById('sec-ay').value;
    const yearLevel = parseInt(document.getElementById('sec-level').value, 10) || 1;
    const capacity = parseInt(document.getElementById('sec-cap').value, 10) || 45;
    if (!name) return showToast('Section name is required.', 'error');

    const data = DB.load();
    if (existing) {
      const idx = data.sections.findIndex((s) => s.id === id);
      data.sections[idx] = { ...existing, name, programmeId, academicYearId, yearLevel, capacity };
      showToast('Section updated.', 'success');
    } else {
      data.sections.push({ id: DB.nextId('sections', 'SEC'), name, programmeId, academicYearId, yearLevel, capacity });
      showToast('Section created.', 'success');
    }
    DB.save(data);
    closeModal();
    onDone();
  };
}
