/**
 * Att — Timetable Management & Conflict Detection Module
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
} from './utils.js';

const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];

function timesOverlap(startA, endA, startB, endB) {
  return startA < endB && startB < endA;
}

export function renderTimetablePage(onNavigate) {
  const main = document.getElementById('main-content');
  const session = Auth.getSession();
  const isAdmin = Auth.isRole('Super Admin', 'University Admin');
  let sectionFilter = '';

  const draw = () => {
    const db = DB.load();
    let entries = db.timetable;

    if (session.role === 'Teacher' && session.linkedId) {
      entries = entries.filter((t) => t.teacherId === session.linkedId);
    } else if (session.role === 'Student' && session.linkedId) {
      const stu = DB.getStudent(session.linkedId);
      entries = stu ? entries.filter((t) => t.sectionId === stu.sectionId) : [];
    } else if (sectionFilter) {
      entries = entries.filter((t) => t.sectionId === sectionFilter);
    }

    main.innerHTML = `
      <div class="page-header">
        <div>
          <h1>Weekly Timetable</h1>
          <p class="page-subtitle">
            ${
              session.role === 'Teacher'
                ? 'Your personal teaching schedule across assigned sections.'
                : session.role === 'Student'
                ? 'Your section lecture schedule.'
                : 'Manage lecture schedules with automatic teacher, room, and section conflict prevention.'
            }
          </p>
        </div>
        <div class="page-actions">
          ${
            isAdmin
              ? `<select class="form-control" id="tt-sec-filter" style="width:auto; height:36px;">
                  <option value="">All Sections</option>
                  ${db.sections.map((s) => `<option value="${escapeHtml(s.id)}" ${sectionFilter === s.id ? 'selected' : ''}>${escapeHtml(s.name)}</option>`).join('')}
                </select>
                <button type="button" class="btn btn-primary" id="add-tt-btn">
                  <i data-lucide="plus"></i> Schedule Lecture
                </button>`
              : ''
          }
        </div>
      </div>

      <div class="timetable-grid">
        ${WEEKDAYS.map((day) => {
          const daySlots = entries
            .filter((e) => e.day === day)
            .sort((a, b) => a.startTime.localeCompare(b.startTime));

          return `
            <div class="timetable-day">
              <div class="timetable-day-header">${day}</div>
              ${
                daySlots.length === 0
                  ? `<div class="text-muted" style="font-size:12px; padding:12px 4px;">No lectures</div>`
                  : daySlots
                      .map((slot) => {
                        const crs = DB.getCourse(slot.courseId);
                        const tch = DB.getTeacher(slot.teacherId);
                        const sec = DB.getSection(slot.sectionId);
                        return `
                          <div class="timetable-slot">
                            <div class="timetable-slot-time">${escapeHtml(slot.startTime)} – ${escapeHtml(slot.endTime)}</div>
                            <div class="timetable-slot-course">${escapeHtml(crs ? crs.code : '—')} ${escapeHtml(crs ? crs.title : '')}</div>
                            <div class="timetable-slot-meta">
                              <div>Room: ${escapeHtml(slot.room)}</div>
                              <div>Section: ${escapeHtml(sec ? sec.name : '—')}</div>
                              <div>${escapeHtml(tch ? tch.fullName : '—')}</div>
                            </div>
                            ${
                              session.role === 'Teacher'
                                ? `<div style="margin-top:8px;">
                                    <button type="button" class="btn btn-primary btn-sm btn-block open-att-slot-btn" data-tt="${escapeHtml(slot.id)}">
                                      <i data-lucide="qr-code"></i> Attendance
                                    </button>
                                  </div>`
                                : ''
                            }
                            ${
                              isAdmin
                                ? `<div style="display:flex; gap:4px; margin-top:6px;">
                                    <button type="button" class="btn btn-ghost btn-sm edit-tt-btn" data-id="${escapeHtml(slot.id)}"><i data-lucide="pencil"></i></button>
                                    <button type="button" class="btn btn-ghost btn-sm del-tt-btn" data-id="${escapeHtml(slot.id)}"><i data-lucide="trash-2"></i></button>
                                  </div>`
                                : ''
                            }
                          </div>
                        `;
                      })
                      .join('')
              }
            </div>
          `;
        }).join('')}
      </div>
    `;
    renderIcons();

    if (session.role === 'Teacher') {
      main.querySelectorAll('.open-att-slot-btn').forEach((b) => {
        b.onclick = () => {
          window.__attSelectedTimetableId = b.dataset.tt;
          if (onNavigate) onNavigate('live-attendance');
        };
      });
    }

    if (isAdmin) {
      document.getElementById('tt-sec-filter').onchange = (e) => {
        sectionFilter = e.target.value;
        draw();
      };
      document.getElementById('add-tt-btn').onclick = () => openTimetableModal(draw);
      main.querySelectorAll('.edit-tt-btn').forEach((b) => {
        b.onclick = () => openTimetableModal(draw, b.dataset.id);
      });
      main.querySelectorAll('.del-tt-btn').forEach((b) => {
        b.onclick = async () => {
          const ok = await confirmDialog({
            title: 'Delete Schedule',
            message: 'Remove this lecture from the timetable?',
          });
          if (!ok) return;
          const data = DB.load();
          data.timetable = data.timetable.filter((t) => t.id !== b.dataset.id);
          DB.save(data);
          DB.addAuditLog({
            action: 'Timetable Modified',
            user: session.name,
            role: session.role,
            relatedRecord: b.dataset.id,
            description: `Removed timetable entry ${b.dataset.id}`,
          });
          showToast('Timetable entry deleted.', 'success');
          draw();
        };
      });
    }
  };

  draw();
}

function openTimetableModal(onDone, id = null) {
  const db = DB.load();
  const existing = id ? db.timetable.find((t) => t.id === id) : null;

  openModal({
    title: existing ? 'Edit Lecture Schedule' : 'Schedule Lecture',
    size: 'modal-lg',
    bodyHtml: `
      <form class="form-grid">
        <div class="form-group form-group-full">
          <label class="form-label">Course <span class="req">*</span></label>
          <select class="form-control" id="tt-course">
            ${db.courses
              .map((c) => `<option value="${escapeHtml(c.id)}" ${existing?.courseId === c.id ? 'selected' : ''}>${escapeHtml(c.code)} — ${escapeHtml(c.title)}</option>`)
              .join('')}
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">Teacher <span class="req">*</span></label>
          <select class="form-control" id="tt-teacher">
            ${db.teachers
              .map((t) => `<option value="${escapeHtml(t.id)}" ${existing?.teacherId === t.id ? 'selected' : ''}>${escapeHtml(t.fullName)}</option>`)
              .join('')}
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">Section <span class="req">*</span></label>
          <select class="form-control" id="tt-section">
            ${db.sections
              .map((s) => `<option value="${escapeHtml(s.id)}" ${existing?.sectionId === s.id ? 'selected' : ''}>${escapeHtml(s.name)}</option>`)
              .join('')}
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">Weekday <span class="req">*</span></label>
          <select class="form-control" id="tt-day">
            ${WEEKDAYS.map((d) => `<option value="${d}" ${existing?.day === d ? 'selected' : ''}>${d}</option>`).join('')}
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">Classroom <span class="req">*</span></label>
          <input class="form-control" id="tt-room" value="${escapeHtml(existing?.room || '')}" placeholder="e.g. Main Block 204" required />
        </div>
        <div class="form-group">
          <label class="form-label">Start Time <span class="req">*</span></label>
          <input class="form-control" type="time" id="tt-start" value="${escapeHtml(existing?.startTime || '08:30')}" required />
        </div>
        <div class="form-group">
          <label class="form-label">End Time <span class="req">*</span></label>
          <input class="form-control" type="time" id="tt-end" value="${escapeHtml(existing?.endTime || '10:30')}" required />
        </div>
      </form>
    `,
    footerHtml: `
      <button type="button" class="btn btn-secondary" id="tt-cancel">Cancel</button>
      <button type="button" class="btn btn-primary" id="tt-save">Save Schedule</button>
    `,
  });

  // Auto-sync teacher & section when course changes on new entry
  const courseSel = document.getElementById('tt-course');
  if (!existing) {
    const syncCourseDefaults = () => {
      const c = DB.getCourse(courseSel.value);
      if (c) {
        document.getElementById('tt-teacher').value = c.teacherId;
        document.getElementById('tt-section').value = c.sectionId;
      }
    };
    syncCourseDefaults();
    courseSel.onchange = syncCourseDefaults;
  }

  document.getElementById('tt-cancel').onclick = closeModal;
  document.getElementById('tt-save').onclick = () => {
    const courseId = document.getElementById('tt-course').value;
    const teacherId = document.getElementById('tt-teacher').value;
    const sectionId = document.getElementById('tt-section').value;
    const day = document.getElementById('tt-day').value;
    const room = document.getElementById('tt-room').value.trim();
    const startTime = document.getElementById('tt-start').value;
    const endTime = document.getElementById('tt-end').value;

    if (!room || !startTime || !endTime) {
      return showToast('Please fill in classroom and times.', 'error');
    }
    if (startTime >= endTime) {
      return showToast('End time must be after start time.', 'error');
    }

    const data = DB.load();
    // Conflict detection across teacher, classroom, and section
    for (const slot of data.timetable) {
      if (slot.id === id) continue;
      if (slot.day !== day) continue;
      if (!timesOverlap(startTime, endTime, slot.startTime, slot.endTime)) continue;

      if (slot.teacherId === teacherId) {
        return showToast(`Scheduling conflict: Teacher is already booked on ${day} (${slot.startTime}-${slot.endTime}).`, 'error');
      }
      if (slot.room.toLowerCase() === room.toLowerCase()) {
        return showToast(`Scheduling conflict: Classroom "${room}" is occupied on ${day} (${slot.startTime}-${slot.endTime}).`, 'error');
      }
      if (slot.sectionId === sectionId) {
        return showToast(`Scheduling conflict: Section already has a lecture on ${day} (${slot.startTime}-${slot.endTime}).`, 'error');
      }
    }

    const session = Auth.getSession();
    if (existing) {
      const idx = data.timetable.findIndex((t) => t.id === id);
      data.timetable[idx] = { ...existing, courseId, teacherId, sectionId, day, room, startTime, endTime };
      DB.save(data);
      DB.addAuditLog({
        action: 'Timetable Modified',
        user: session.name,
        role: session.role,
        relatedRecord: id,
        description: `Updated lecture schedule ${id} (${day} ${startTime}-${endTime}, ${room})`,
      });
      showToast('Schedule updated.', 'success');
    } else {
      const newId = DB.nextId('timetable', 'TT');
      data.timetable.push({ id: newId, courseId, teacherId, sectionId, day, room, startTime, endTime });
      DB.save(data);
      DB.addAuditLog({
        action: 'Timetable Modified',
        user: session.name,
        role: session.role,
        relatedRecord: newId,
        description: `Created lecture schedule ${newId} (${day} ${startTime}-${endTime}, ${room})`,
      });
      showToast('Lecture scheduled.', 'success');
    }
    closeModal();
    onDone();
  };
}
