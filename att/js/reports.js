/**
 * Att — Attendance Reports & Analytics Module
 */

import { Auth } from './auth.js';
import { DB } from './database.js';
import { escapeHtml, exportCSV, renderIcons } from './utils.js';

let reportChartInstance = null;

function summarizeRecords(records) {
  const total = records.length;
  const present = records.filter((r) => r.status === 'Present').length;
  const late = records.filter((r) => r.status === 'Late').length;
  const excused = records.filter((r) => r.status === 'Excused').length;
  const absent = records.filter((r) => r.status === 'Absent').length;
  const attended = present + late + excused;
  const rate = total > 0 ? Math.round((attended / total) * 100) : 100;
  return { total, present, late, excused, absent, rate };
}

export function renderReportsPage() {
  const main = document.getElementById('main-content');
  const session = Auth.getSession();
  let category = 'student';
  let deptFilter = '';
  let courseFilter = '';
  let dateFrom = '';
  let dateTo = '';
  let search = '';

  const draw = () => {
    const db = DB.load();
    const threshold = db.settings.attendanceThreshold || 75;

    let baseRecords = db.attendanceRecords;
    if (session.role === 'Teacher' && session.linkedId) {
      baseRecords = baseRecords.filter((r) => r.teacherId === session.linkedId);
    }
    if (dateFrom) baseRecords = baseRecords.filter((r) => r.date >= dateFrom);
    if (dateTo) baseRecords = baseRecords.filter((r) => r.date <= dateTo);
    if (courseFilter) baseRecords = baseRecords.filter((r) => r.courseId === courseFilter);

    let headers = [];
    let rows = [];

    if (category === 'student') {
      headers = ['Student ID', 'Full Name', 'Department', 'Total', 'Present', 'Late', 'Excused', 'Absent', 'Attendance %'];
      const students = db.students.filter((s) => {
        const matchDept = !deptFilter || s.departmentId === deptFilter;
        const q = search.toLowerCase();
        const matchSearch = !q || s.fullName.toLowerCase().includes(q) || s.studentCode.toLowerCase().includes(q);
        return matchDept && matchSearch;
      });
      rows = students.map((s) => {
        const recs = baseRecords.filter((r) => r.studentId === s.id);
        const st = summarizeRecords(recs);
        const dept = DB.getDepartment(s.departmentId);
        return [s.studentCode, s.fullName, dept ? dept.name : '—', st.total, st.present, st.late, st.excused, st.absent, `${st.rate}%`];
      });
    } else if (category === 'course') {
      headers = ['Code', 'Course Title', 'Department', 'Total', 'Present', 'Late', 'Excused', 'Absent', 'Attendance %'];
      const courses = db.courses.filter((c) => {
        const matchDept = !deptFilter || c.departmentId === deptFilter;
        const matchTeacher = session.role !== 'Teacher' || c.teacherId === session.linkedId;
        return matchDept && matchTeacher;
      });
      rows = courses.map((c) => {
        const recs = baseRecords.filter((r) => r.courseId === c.id);
        const st = summarizeRecords(recs);
        const dept = DB.getDepartment(c.departmentId);
        return [c.code, c.title, dept ? dept.name : '—', st.total, st.present, st.late, st.excused, st.absent, `${st.rate}%`];
      });
    } else if (category === 'teacher') {
      headers = ['Teacher ID', 'Full Name', 'Department', 'Total', 'Present', 'Late', 'Excused', 'Absent', 'Attendance %'];
      rows = db.teachers.map((t) => {
        const recs = baseRecords.filter((r) => r.teacherId === t.id);
        const st = summarizeRecords(recs);
        const dept = DB.getDepartment(t.departmentId);
        return [t.employeeId, t.fullName, dept ? dept.name : '—', st.total, st.present, st.late, st.excused, st.absent, `${st.rate}%`];
      });
    } else if (category === 'section') {
      headers = ['Section', 'Programme', 'Total', 'Present', 'Late', 'Excused', 'Absent', 'Attendance %'];
      rows = db.sections.map((sec) => {
        const recs = baseRecords.filter((r) => r.sectionId === sec.id);
        const st = summarizeRecords(recs);
        const prog = DB.getProgramme(sec.programmeId);
        return [sec.name, prog ? prog.name : '—', st.total, st.present, st.late, st.excused, st.absent, `${st.rate}%`];
      });
    } else if (category === 'department') {
      headers = ['Code', 'Department', 'Total', 'Present', 'Late', 'Excused', 'Absent', 'Attendance %'];
      rows = db.departments.map((d) => {
        const deptCourseIds = db.courses.filter((c) => c.departmentId === d.id).map((c) => c.id);
        const recs = baseRecords.filter((r) => deptCourseIds.includes(r.courseId));
        const st = summarizeRecords(recs);
        return [d.code, d.name, st.total, st.present, st.late, st.excused, st.absent, `${st.rate}%`];
      });
    } else {
      headers = ['University', 'Total Records', 'Present', 'Late', 'Excused', 'Absent', 'Attendance %'];
      const st = summarizeRecords(baseRecords);
      const uni = db.universities[0];
      rows = [[uni ? uni.name : "St. Mary's University", st.total, st.present, st.late, st.excused, st.absent, `${st.rate}%`]];
    }

    const overall = summarizeRecords(baseRecords);

    main.innerHTML = `
      <div class="page-header">
        <div>
          <h1>Attendance Reports &amp; Analytics</h1>
          <p class="page-subtitle">Minimum institutional threshold: <strong>${threshold}%</strong> (configurable in Settings).</p>
        </div>
        <div class="page-actions no-print">
          <button type="button" class="btn btn-secondary" id="print-report-btn">
            <i data-lucide="printer"></i> Print Report
          </button>
          <button type="button" class="btn btn-primary" id="export-csv-btn">
            <i data-lucide="download"></i> Export CSV
          </button>
        </div>
      </div>

      <div class="tabs no-print">
        ${[
          { id: 'student', label: 'Individual Students' },
          { id: 'course', label: 'Course Reports' },
          { id: 'teacher', label: 'Teacher Reports' },
          { id: 'section', label: 'Section Reports' },
          { id: 'department', label: 'Department Reports' },
          { id: 'university', label: 'University-Wide' },
        ]
          .map(
            (t) => `<button type="button" class="tab-btn ${category === t.id ? 'active' : ''}" data-cat="${t.id}">${t.label}</button>`
          )
          .join('')}
      </div>

      <div class="dashboard-grid" style="margin-bottom:18px;">
        <div class="card">
          <div class="card-header"><h3 class="card-title">Status Breakdown</h3></div>
          <div class="card-body">
            <div class="chart-container"><canvas id="report-chart"></canvas></div>
          </div>
        </div>
        <div class="card">
          <div class="card-header"><h3 class="card-title">Summary Metrics</h3></div>
          <div class="card-body">
            <div class="info-grid" style="grid-template-columns:1fr 1fr;">
              <div><div class="info-item-label">Overall Rate</div><div class="info-item-value" style="font-size:22px;">${overall.rate}%</div></div>
              <div><div class="info-item-label">Total Records</div><div class="info-item-value" style="font-size:22px;">${overall.total}</div></div>
              <div><div class="info-item-label">Present</div><div class="info-item-value text-success">${overall.present}</div></div>
              <div><div class="info-item-label">Late</div><div class="info-item-value text-warning">${overall.late}</div></div>
              <div><div class="info-item-label">Excused</div><div class="info-item-value">${overall.excused}</div></div>
              <div><div class="info-item-label">Absent</div><div class="info-item-value text-danger">${overall.absent}</div></div>
            </div>
          </div>
        </div>
      </div>

      <div class="card">
        <div class="toolbar no-print">
          <div class="toolbar-filters">
            <div class="search-input-wrap">
              <i data-lucide="search"></i>
              <input type="search" class="form-control" id="rep-search" placeholder="Search..." value="${escapeHtml(search)}" />
            </div>
            <select class="form-control" id="rep-dept-filter">
              <option value="">All Departments</option>
              ${db.departments.map((d) => `<option value="${escapeHtml(d.id)}" ${deptFilter === d.id ? 'selected' : ''}>${escapeHtml(d.name)}</option>`).join('')}
            </select>
            <select class="form-control" id="rep-course-filter">
              <option value="">All Courses</option>
              ${db.courses.map((c) => `<option value="${escapeHtml(c.id)}" ${courseFilter === c.id ? 'selected' : ''}>${escapeHtml(c.code)}</option>`).join('')}
            </select>
            <input type="date" class="form-control" id="rep-from" value="${escapeHtml(dateFrom)}" title="From Date" />
            <input type="date" class="form-control" id="rep-to" value="${escapeHtml(dateTo)}" title="To Date" />
          </div>
        </div>

        <div class="table-responsive">
          <table class="table">
            <thead>
              <tr>${headers.map((h) => `<th>${escapeHtml(h)}</th>`).join('')}</tr>
            </thead>
            <tbody>
              ${
                rows.length === 0
                  ? `<tr><td colspan="${headers.length}" class="text-center text-muted">No data for selected filters.</td></tr>`
                  : rows
                      .map((r) => {
                        const pctVal = parseInt(r[r.length - 1], 10);
                        const isLow = !Number.isNaN(pctVal) && pctVal < threshold;
                        return `
                          <tr>
                            ${r
                              .map((cell, idx) => {
                                if (idx === r.length - 1) {
                                  return `<td class="tabular-nums"><strong class="${isLow ? 'text-danger' : 'text-success'}">${escapeHtml(cell)}</strong></td>`;
                                }
                                return `<td>${escapeHtml(cell)}</td>`;
                              })
                              .join('')}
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

    if (window.Chart) {
      const ctx = document.getElementById('report-chart');
      if (reportChartInstance) reportChartInstance.destroy();
      reportChartInstance = new window.Chart(ctx, {
        type: 'bar',
        data: {
          labels: ['Present', 'Late', 'Excused', 'Absent'],
          datasets: [
            {
              label: 'Records',
              data: [overall.present, overall.late, overall.excused, overall.absent],
              backgroundColor: ['#15803d', '#b45309', '#0369a1', '#b91c1c'],
              borderRadius: 4,
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { display: false } },
        },
      });
    }

    main.querySelectorAll('.tab-btn').forEach((b) => {
      b.onclick = () => {
        category = b.dataset.cat;
        draw();
      };
    });

    document.getElementById('rep-search').oninput = (e) => {
      search = e.target.value;
      draw();
      const inp = document.getElementById('rep-search');
      inp.focus();
      inp.setSelectionRange(search.length, search.length);
    };
    document.getElementById('rep-dept-filter').onchange = (e) => {
      deptFilter = e.target.value;
      draw();
    };
    document.getElementById('rep-course-filter').onchange = (e) => {
      courseFilter = e.target.value;
      draw();
    };
    document.getElementById('rep-from').onchange = (e) => {
      dateFrom = e.target.value;
      draw();
    };
    document.getElementById('rep-to').onchange = (e) => {
      dateTo = e.target.value;
      draw();
    };
    document.getElementById('print-report-btn').onclick = () => window.print();
    document.getElementById('export-csv-btn').onclick = () => {
      exportCSV(`att-${category}-report.csv`, headers, rows);
    };
  };

  draw();
}
