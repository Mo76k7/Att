/**
 * Att — Universities (Super Admin) & Faculties Management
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

export function renderUniversitiesPage() {
  const main = document.getElementById('main-content');
  const db = DB.load();
  const isSuper = Auth.isRole('Super Admin');

  main.innerHTML = `
    <div class="page-header">
      <div>
        <h1>Universities</h1>
        <p class="page-subtitle">Manage registered university instances on the Att platform.</p>
      </div>
      ${
        isSuper
          ? `<div class="page-actions">
              <button type="button" class="btn btn-primary" id="add-uni-btn">
                <i data-lucide="plus"></i> Add University
              </button>
            </div>`
          : ''
      }
    </div>

    <div class="card">
      <div class="table-responsive">
        <table class="table">
          <thead>
            <tr>
              <th>ID</th>
              <th>University Name</th>
              <th>Code</th>
              <th>Location</th>
              <th>Faculties</th>
              <th>Students</th>
              <th>Status</th>
              ${isSuper ? '<th class="text-right">Actions</th>' : ''}
            </tr>
          </thead>
          <tbody>
            ${db.universities
              .map((u) => {
                const facCount = db.faculties.filter((f) => f.universityId === u.id).length;
                const stuCount = u.id === 'UNI-001' ? db.students.length : 0;
                return `
                  <tr>
                    <td class="mono">${escapeHtml(u.id)}</td>
                    <td><strong>${escapeHtml(u.name)}</strong></td>
                    <td>${escapeHtml(u.shortName)}</td>
                    <td>${escapeHtml(u.city)}, ${escapeHtml(u.country)}</td>
                    <td class="tabular-nums">${facCount}</td>
                    <td class="tabular-nums">${stuCount}</td>
                    <td>${statusBadge(u.status || 'Active')}</td>
                    ${
                      isSuper
                        ? `<td class="text-right">
                            <div class="table-actions">
                              <button type="button" class="btn btn-ghost btn-sm edit-uni-btn" data-id="${escapeHtml(u.id)}"><i data-lucide="pencil"></i></button>
                              <button type="button" class="btn btn-ghost btn-sm del-uni-btn" data-id="${escapeHtml(u.id)}"><i data-lucide="trash-2"></i></button>
                            </div>
                          </td>`
                        : ''
                    }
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

  if (isSuper) {
    document.getElementById('add-uni-btn').onclick = () => openUniversityModal();
    main.querySelectorAll('.edit-uni-btn').forEach((btn) => {
      btn.onclick = () => openUniversityModal(btn.dataset.id);
    });
    main.querySelectorAll('.del-uni-btn').forEach((btn) => {
      btn.onclick = async () => {
        const check = DB.canDelete('university', btn.dataset.id);
        if (!check.ok) return showToast(check.reason, 'error');
        const ok = await confirmDialog({
          title: 'Delete University',
          message: 'Are you sure you want to remove this university instance?',
        });
        if (!ok) return;
        const data = DB.load();
        data.universities = data.universities.filter((x) => x.id !== btn.dataset.id);
        DB.save(data);
        const session = Auth.getSession();
        DB.addAuditLog({
          action: 'University Deleted',
          user: session.name,
          role: session.role,
          relatedRecord: btn.dataset.id,
          description: `Deleted university ${btn.dataset.id}`,
        });
        showToast('University deleted.', 'success');
        renderUniversitiesPage();
      };
    });
  }
}

function openUniversityModal(id = null) {
  const db = DB.load();
  const existing = id ? db.universities.find((u) => u.id === id) : null;

  openModal({
    title: existing ? 'Edit University' : 'Add University',
    bodyHtml: `
      <form id="uni-form" class="form-grid">
        <div class="form-group form-group-full">
          <label class="form-label">University Name <span class="req">*</span></label>
          <input class="form-control" id="uni-name" value="${escapeHtml(existing?.name || '')}" required />
        </div>
        <div class="form-group">
          <label class="form-label">Short Code <span class="req">*</span></label>
          <input class="form-control" id="uni-short" value="${escapeHtml(existing?.shortName || '')}" required />
        </div>
        <div class="form-group">
          <label class="form-label">Status</label>
          <select class="form-control" id="uni-status">
            <option value="Active" ${existing?.status === 'Active' ? 'selected' : ''}>Active</option>
            <option value="Inactive" ${existing?.status === 'Inactive' ? 'selected' : ''}>Inactive</option>
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">City <span class="req">*</span></label>
          <input class="form-control" id="uni-city" value="${escapeHtml(existing?.city || 'Addis Ababa')}" required />
        </div>
        <div class="form-group">
          <label class="form-label">Country <span class="req">*</span></label>
          <input class="form-control" id="uni-country" value="${escapeHtml(existing?.country || 'Ethiopia')}" required />
        </div>
      </form>
    `,
    footerHtml: `
      <button type="button" class="btn btn-secondary" id="uni-cancel">Cancel</button>
      <button type="button" class="btn btn-primary" id="uni-save">Save University</button>
    `,
  });

  document.getElementById('uni-cancel').onclick = closeModal;
  document.getElementById('uni-save').onclick = () => {
    const name = document.getElementById('uni-name').value.trim();
    const shortName = document.getElementById('uni-short').value.trim().toUpperCase();
    const city = document.getElementById('uni-city').value.trim();
    const country = document.getElementById('uni-country').value.trim();
    const status = document.getElementById('uni-status').value;

    if (!name || !shortName || !city || !country) {
      return showToast('Please fill in all required fields.', 'error');
    }

    const data = DB.load();
    const session = Auth.getSession();
    if (existing) {
      const idx = data.universities.findIndex((u) => u.id === id);
      data.universities[idx] = { ...existing, name, shortName, city, country, status };
      DB.save(data);
      DB.addAuditLog({
        action: 'University Updated',
        user: session.name,
        role: session.role,
        relatedRecord: id,
        description: `Updated university ${name}`,
      });
      showToast('University updated.', 'success');
    } else {
      const newId = DB.nextId('universities', 'UNI');
      data.universities.push({ id: newId, name, shortName, city, country, status });
      DB.save(data);
      DB.addAuditLog({
        action: 'University Created',
        user: session.name,
        role: session.role,
        relatedRecord: newId,
        description: `Created university ${name}`,
      });
      showToast('University added.', 'success');
    }
    closeModal();
    renderUniversitiesPage();
  };
}

export function renderFacultiesPage() {
  const main = document.getElementById('main-content');
  let search = '';

  const draw = () => {
    const db = DB.load();
    const filtered = db.faculties.filter(
      (f) =>
        f.name.toLowerCase().includes(search.toLowerCase()) ||
        f.code.toLowerCase().includes(search.toLowerCase()) ||
        f.dean.toLowerCase().includes(search.toLowerCase())
    );

    main.innerHTML = `
      <div class="page-header">
        <div>
          <h1>Faculties</h1>
          <p class="page-subtitle">Academic faculties within St. Mary's University.</p>
        </div>
        <div class="page-actions">
          <button type="button" class="btn btn-primary" id="add-faculty-btn">
            <i data-lucide="plus"></i> Add Faculty
          </button>
        </div>
      </div>

      <div class="card">
        <div class="toolbar">
          <div class="toolbar-filters">
            <div class="search-input-wrap">
              <i data-lucide="search"></i>
              <input type="search" class="form-control" id="faculty-search" placeholder="Search faculties..." value="${escapeHtml(search)}" />
            </div>
          </div>
          <span class="text-muted" style="font-size:12px;">${filtered.length} faculties</span>
        </div>

        <div class="table-responsive">
          <table class="table">
            <thead>
              <tr>
                <th>Code</th>
                <th>Faculty Name</th>
                <th>Dean</th>
                <th>Departments</th>
                <th>Students</th>
                <th class="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              ${
                filtered.length === 0
                  ? `<tr><td colspan="6"><div class="empty-state"><h3>No faculties found</h3><p>Try adjusting your search or add a new faculty.</p></div></td></tr>`
                  : filtered
                      .map((f) => {
                        const deptCount = db.departments.filter((d) => d.facultyId === f.id).length;
                        const stuCount = db.students.filter((s) => s.facultyId === f.id).length;
                        return `
                          <tr>
                            <td class="mono"><strong>${escapeHtml(f.code)}</strong></td>
                            <td>${escapeHtml(f.name)}</td>
                            <td>${escapeHtml(f.dean)}</td>
                            <td class="tabular-nums">${deptCount}</td>
                            <td class="tabular-nums">${stuCount}</td>
                            <td class="text-right">
                              <div class="table-actions">
                                <button type="button" class="btn btn-ghost btn-sm edit-fac-btn" data-id="${escapeHtml(f.id)}"><i data-lucide="pencil"></i></button>
                                <button type="button" class="btn btn-ghost btn-sm del-fac-btn" data-id="${escapeHtml(f.id)}"><i data-lucide="trash-2"></i></button>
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

    document.getElementById('faculty-search').oninput = (e) => {
      search = e.target.value;
      draw();
      const inp = document.getElementById('faculty-search');
      inp.focus();
      inp.setSelectionRange(search.length, search.length);
    };

    document.getElementById('add-faculty-btn').onclick = () => openFacultyModal(draw);
    main.querySelectorAll('.edit-fac-btn').forEach((btn) => {
      btn.onclick = () => openFacultyModal(draw, btn.dataset.id);
    });
    main.querySelectorAll('.del-fac-btn').forEach((btn) => {
      btn.onclick = async () => {
        const check = DB.canDelete('faculty', btn.dataset.id);
        if (!check.ok) return showToast(check.reason, 'error');
        const ok = await confirmDialog({
          title: 'Delete Faculty',
          message: 'Are you sure you want to delete this faculty?',
        });
        if (!ok) return;
        const data = DB.load();
        data.faculties = data.faculties.filter((f) => f.id !== btn.dataset.id);
        DB.save(data);
        const session = Auth.getSession();
        DB.addAuditLog({
          action: 'Faculty Deleted',
          user: session.name,
          role: session.role,
          relatedRecord: btn.dataset.id,
          description: `Deleted faculty ${btn.dataset.id}`,
        });
        showToast('Faculty deleted.', 'success');
        draw();
      };
    });
  };

  draw();
}

function openFacultyModal(onDone, id = null) {
  const db = DB.load();
  const existing = id ? db.faculties.find((f) => f.id === id) : null;

  openModal({
    title: existing ? 'Edit Faculty' : 'Add Faculty',
    bodyHtml: `
      <form id="fac-form" class="form-grid">
        <div class="form-group">
          <label class="form-label">Faculty Code <span class="req">*</span></label>
          <input class="form-control" id="fac-code" value="${escapeHtml(existing?.code || '')}" placeholder="e.g. FOI" required />
        </div>
        <div class="form-group">
          <label class="form-label">University</label>
          <select class="form-control" id="fac-uni">
            ${db.universities
              .map((u) => `<option value="${escapeHtml(u.id)}" ${existing?.universityId === u.id ? 'selected' : ''}>${escapeHtml(u.name)}</option>`)
              .join('')}
          </select>
        </div>
        <div class="form-group form-group-full">
          <label class="form-label">Faculty Name <span class="req">*</span></label>
          <input class="form-control" id="fac-name" value="${escapeHtml(existing?.name || '')}" placeholder="e.g. Faculty of Informatics" required />
        </div>
        <div class="form-group form-group-full">
          <label class="form-label">Dean <span class="req">*</span></label>
          <input class="form-control" id="fac-dean" value="${escapeHtml(existing?.dean || '')}" placeholder="e.g. Dr. Yohannes Kebede" required />
        </div>
      </form>
    `,
    footerHtml: `
      <button type="button" class="btn btn-secondary" id="fac-cancel">Cancel</button>
      <button type="button" class="btn btn-primary" id="fac-save">Save Faculty</button>
    `,
  });

  document.getElementById('fac-cancel').onclick = closeModal;
  document.getElementById('fac-save').onclick = () => {
    const code = document.getElementById('fac-code').value.trim().toUpperCase();
    const universityId = document.getElementById('fac-uni').value;
    const name = document.getElementById('fac-name').value.trim();
    const dean = document.getElementById('fac-dean').value.trim();

    if (!code || !name || !dean) {
      return showToast('Please fill in all required fields.', 'error');
    }

    const data = DB.load();
    const session = Auth.getSession();
    if (existing) {
      const idx = data.faculties.findIndex((f) => f.id === id);
      data.faculties[idx] = { ...existing, code, universityId, name, dean };
      DB.save(data);
      DB.addAuditLog({
        action: 'Faculty Updated',
        user: session.name,
        role: session.role,
        relatedRecord: id,
        description: `Updated faculty ${name}`,
      });
      showToast('Faculty updated.', 'success');
    } else {
      const newId = DB.nextId('faculties', 'FAC');
      data.faculties.push({ id: newId, universityId, code, name, dean });
      DB.save(data);
      DB.addAuditLog({
        action: 'Faculty Created',
        user: session.name,
        role: session.role,
        relatedRecord: newId,
        description: `Created faculty ${name}`,
      });
      showToast('Faculty created.', 'success');
    }
    closeModal();
    onDone();
  };
}
