/**
 * Att — Centralized LocalStorage Database & Relational Integrity Layer
 * Target Institution: St. Mary's University, Addis Ababa, Ethiopia
 */

import { todayISO, todayWeekday } from './utils.js';

const DB_KEY = 'att_university_db_v1';

function createSeedData() {
  const today = todayISO();
  const weekday = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'].includes(todayWeekday())
    ? todayWeekday()
    : 'Monday';

  const yesterdayDate = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
  const twoDaysAgoDate = new Date(Date.now() - 2 * 86400000).toISOString().slice(0, 10);

  return {
    meta: {
      version: 1,
      initializedAt: new Date().toISOString(),
    },
    settings: {
      universityId: 'UNI-001',
      attendanceThreshold: 75,
      defaultSessionDurationMinutes: 15,
      lateGraceMinutes: 5,
      allowManualCodeEntry: true,
    },
    universities: [
      {
        id: 'UNI-001',
        name: "St. Mary's University",
        shortName: 'SMU',
        city: 'Addis Ababa',
        country: 'Ethiopia',
        website: 'https://www.smuc.edu.et',
        status: 'Active',
      },
    ],
    faculties: [
      { id: 'FAC-001', universityId: 'UNI-001', code: 'FOI', name: 'Faculty of Informatics', dean: 'Dr. Yohannes Kebede' },
      { id: 'FAC-002', universityId: 'UNI-001', code: 'FBE', name: 'Faculty of Business & Economics', dean: 'Dr. Aster Tesfaye' },
      { id: 'FAC-003', universityId: 'UNI-001', code: 'FLS', name: 'Faculty of Law & Social Sciences', dean: 'Prof. Solomon Hailu' },
    ],
    departments: [
      { id: 'DEP-001', facultyId: 'FAC-001', code: 'CS', name: 'Computer Science', head: 'Dr. Dawit Mekonnen' },
      { id: 'DEP-002', facultyId: 'FAC-001', code: 'IT', name: 'Information Technology', head: 'Mekdes Girma' },
      { id: 'DEP-003', facultyId: 'FAC-002', code: 'ACC', name: 'Accounting & Finance', head: 'Bereket Alemu' },
      { id: 'DEP-004', facultyId: 'FAC-002', code: 'MGT', name: 'Management', head: 'Tigist Haile' },
      { id: 'DEP-005', facultyId: 'FAC-003', code: 'LAW', name: 'Law', head: 'Dr. Girma Bekele' },
    ],
    programmes: [
      { id: 'PRG-001', departmentId: 'DEP-001', code: 'BSC-CS', name: 'B.Sc. in Computer Science', degree: 'Undergraduate', durationYears: 4 },
      { id: 'PRG-002', departmentId: 'DEP-002', code: 'BSC-IT', name: 'B.Sc. in Information Technology', degree: 'Undergraduate', durationYears: 4 },
      { id: 'PRG-003', departmentId: 'DEP-003', code: 'BA-ACC', name: 'B.A. in Accounting & Finance', degree: 'Undergraduate', durationYears: 3 },
      { id: 'PRG-004', departmentId: 'DEP-004', code: 'BA-MGT', name: 'B.A. in Management', degree: 'Undergraduate', durationYears: 3 },
      { id: 'PRG-005', departmentId: 'DEP-005', code: 'LLB', name: 'Bachelor of Laws (LL.B)', degree: 'Undergraduate', durationYears: 5 },
    ],
    academicYears: [
      { id: 'AY-2025', name: '2025/2026', startDate: '2025-09-15', endDate: '2026-06-30', isCurrent: false },
      { id: 'AY-2026', name: '2026/2027', startDate: '2026-09-14', endDate: '2027-06-30', isCurrent: true },
    ],
    semesters: [
      { id: 'SEM-1', academicYearId: 'AY-2026', name: 'Semester I', startDate: '2026-09-14', endDate: '2027-01-30', isCurrent: true },
      { id: 'SEM-2', academicYearId: 'AY-2026', name: 'Semester II', startDate: '2027-02-15', endDate: '2027-06-30', isCurrent: false },
    ],
    sections: [
      { id: 'SEC-001', programmeId: 'PRG-001', academicYearId: 'AY-2026', yearLevel: 3, name: 'CS-3A', capacity: 45 },
      { id: 'SEC-002', programmeId: 'PRG-001', academicYearId: 'AY-2026', yearLevel: 3, name: 'CS-3B', capacity: 45 },
      { id: 'SEC-003', programmeId: 'PRG-002', academicYearId: 'AY-2026', yearLevel: 2, name: 'IT-2A', capacity: 40 },
      { id: 'SEC-004', programmeId: 'PRG-003', academicYearId: 'AY-2026', yearLevel: 2, name: 'ACC-2A', capacity: 50 },
      { id: 'SEC-005', programmeId: 'PRG-004', academicYearId: 'AY-2026', yearLevel: 1, name: 'MGT-1A', capacity: 50 },
      { id: 'SEC-006', programmeId: 'PRG-005', academicYearId: 'AY-2026', yearLevel: 4, name: 'LAW-4A', capacity: 35 },
    ],
    teachers: [
      { id: 'TCH-001', employeeId: 'SMU-T-101', fullName: 'Dr. Dawit Mekonnen', email: 'teacher@att.demo', phone: '+251 911 234 501', departmentId: 'DEP-001', title: 'Associate Professor' },
      { id: 'TCH-002', employeeId: 'SMU-T-102', fullName: 'Mekdes Girma', email: 'mekdes.girma@smuc.edu.et', phone: '+251 911 234 502', departmentId: 'DEP-002', title: 'Lecturer' },
      { id: 'TCH-003', employeeId: 'SMU-T-103', fullName: 'Bereket Alemu', email: 'bereket.alemu@smuc.edu.et', phone: '+251 911 234 503', departmentId: 'DEP-003', title: 'Assistant Professor' },
      { id: 'TCH-004', employeeId: 'SMU-T-104', fullName: 'Tigist Haile', email: 'tigist.haile@smuc.edu.et', phone: '+251 911 234 504', departmentId: 'DEP-004', title: 'Lecturer' },
      { id: 'TCH-005', employeeId: 'SMU-T-105', fullName: 'Dr. Girma Bekele', email: 'girma.bekele@smuc.edu.et', phone: '+251 911 234 505', departmentId: 'DEP-005', title: 'Associate Professor' },
    ],
    students: [
      { id: 'STU-001', studentCode: 'SMU/CS/23/001', fullName: 'Abebe Tadesse', email: 'student@att.demo', phone: '+251 912 100 001', gender: 'Male', facultyId: 'FAC-001', departmentId: 'DEP-001', programmeId: 'PRG-001', academicYearId: 'AY-2026', sectionId: 'SEC-001', status: 'Active' },
      { id: 'STU-002', studentCode: 'SMU/CS/23/002', fullName: 'Selamawit Bekele', email: 'selamawit.b@smuc.edu.et', phone: '+251 912 100 002', gender: 'Female', facultyId: 'FAC-001', departmentId: 'DEP-001', programmeId: 'PRG-001', academicYearId: 'AY-2026', sectionId: 'SEC-001', status: 'Active' },
      { id: 'STU-003', studentCode: 'SMU/CS/23/003', fullName: 'Yonas Teshome', email: 'yonas.t@smuc.edu.et', phone: '+251 912 100 003', gender: 'Male', facultyId: 'FAC-001', departmentId: 'DEP-001', programmeId: 'PRG-001', academicYearId: 'AY-2026', sectionId: 'SEC-001', status: 'Active' },
      { id: 'STU-004', studentCode: 'SMU/CS/23/004', fullName: 'Hanna Solomon', email: 'hanna.s@smuc.edu.et', phone: '+251 912 100 004', gender: 'Female', facultyId: 'FAC-001', departmentId: 'DEP-001', programmeId: 'PRG-001', academicYearId: 'AY-2026', sectionId: 'SEC-001', status: 'Active' },
      { id: 'STU-005', studentCode: 'SMU/CS/23/005', fullName: 'Natnael Kassahun', email: 'natnael.k@smuc.edu.et', phone: '+251 912 100 005', gender: 'Male', facultyId: 'FAC-001', departmentId: 'DEP-001', programmeId: 'PRG-001', academicYearId: 'AY-2026', sectionId: 'SEC-002', status: 'Active' },
      { id: 'STU-006', studentCode: 'SMU/CS/23/006', fullName: 'Bethlehem Assefa', email: 'bethlehem.a@smuc.edu.et', phone: '+251 912 100 006', gender: 'Female', facultyId: 'FAC-001', departmentId: 'DEP-001', programmeId: 'PRG-001', academicYearId: 'AY-2026', sectionId: 'SEC-002', status: 'Active' },
      { id: 'STU-007', studentCode: 'SMU/CS/23/007', fullName: 'Kirubel Desta', email: 'kirubel.d@smuc.edu.et', phone: '+251 912 100 007', gender: 'Male', facultyId: 'FAC-001', departmentId: 'DEP-001', programmeId: 'PRG-001', academicYearId: 'AY-2026', sectionId: 'SEC-002', status: 'Active' },
      { id: 'STU-008', studentCode: 'SMU/IT/24/008', fullName: 'Rahel Negash', email: 'rahel.n@smuc.edu.et', phone: '+251 912 100 008', gender: 'Female', facultyId: 'FAC-001', departmentId: 'DEP-002', programmeId: 'PRG-002', academicYearId: 'AY-2026', sectionId: 'SEC-003', status: 'Active' },
      { id: 'STU-009', studentCode: 'SMU/IT/24/009', fullName: 'Elias Worku', email: 'elias.w@smuc.edu.et', phone: '+251 912 100 009', gender: 'Male', facultyId: 'FAC-001', departmentId: 'DEP-002', programmeId: 'PRG-002', academicYearId: 'AY-2026', sectionId: 'SEC-003', status: 'Active' },
      { id: 'STU-010', studentCode: 'SMU/IT/24/010', fullName: 'Meron Fikadu', email: 'meron.f@smuc.edu.et', phone: '+251 912 100 010', gender: 'Female', facultyId: 'FAC-001', departmentId: 'DEP-002', programmeId: 'PRG-002', academicYearId: 'AY-2026', sectionId: 'SEC-003', status: 'Active' },
      { id: 'STU-011', studentCode: 'SMU/IT/24/011', fullName: 'Samuel Mulugeta', email: 'samuel.m@smuc.edu.et', phone: '+251 912 100 011', gender: 'Male', facultyId: 'FAC-001', departmentId: 'DEP-002', programmeId: 'PRG-002', academicYearId: 'AY-2026', sectionId: 'SEC-003', status: 'Active' },
      { id: 'STU-012', studentCode: 'SMU/ACC/24/012', fullName: 'Liya Gebremariam', email: 'liya.g@smuc.edu.et', phone: '+251 912 100 012', gender: 'Female', facultyId: 'FAC-002', departmentId: 'DEP-003', programmeId: 'PRG-003', academicYearId: 'AY-2026', sectionId: 'SEC-004', status: 'Active' },
      { id: 'STU-013', studentCode: 'SMU/ACC/24/013', fullName: 'Henok Demissie', email: 'henok.d@smuc.edu.et', phone: '+251 912 100 013', gender: 'Male', facultyId: 'FAC-002', departmentId: 'DEP-003', programmeId: 'PRG-003', academicYearId: 'AY-2026', sectionId: 'SEC-004', status: 'Active' },
      { id: 'STU-014', studentCode: 'SMU/ACC/24/014', fullName: 'Sara Abera', email: 'sara.a@smuc.edu.et', phone: '+251 912 100 014', gender: 'Female', facultyId: 'FAC-002', departmentId: 'DEP-003', programmeId: 'PRG-003', academicYearId: 'AY-2026', sectionId: 'SEC-004', status: 'Active' },
      { id: 'STU-015', studentCode: 'SMU/MGT/25/015', fullName: 'Biniyam Zewdu', email: 'biniyam.z@smuc.edu.et', phone: '+251 912 100 015', gender: 'Male', facultyId: 'FAC-002', departmentId: 'DEP-004', programmeId: 'PRG-004', academicYearId: 'AY-2026', sectionId: 'SEC-005', status: 'Active' },
      { id: 'STU-016', studentCode: 'SMU/MGT/25/016', fullName: 'Tsion Berhanu', email: 'tsion.b@smuc.edu.et', phone: '+251 912 100 016', gender: 'Female', facultyId: 'FAC-002', departmentId: 'DEP-004', programmeId: 'PRG-004', academicYearId: 'AY-2026', sectionId: 'SEC-005', status: 'Active' },
      { id: 'STU-017', studentCode: 'SMU/MGT/25/017', fullName: 'Nahom Belay', email: 'nahom.b@smuc.edu.et', phone: '+251 912 100 017', gender: 'Male', facultyId: 'FAC-002', departmentId: 'DEP-004', programmeId: 'PRG-004', academicYearId: 'AY-2026', sectionId: 'SEC-005', status: 'Active' },
      { id: 'STU-018', studentCode: 'SMU/LAW/22/018', fullName: 'Mahlet Getachew', email: 'mahlet.g@smuc.edu.et', phone: '+251 912 100 018', gender: 'Female', facultyId: 'FAC-003', departmentId: 'DEP-005', programmeId: 'PRG-005', academicYearId: 'AY-2026', sectionId: 'SEC-006', status: 'Active' },
      { id: 'STU-019', studentCode: 'SMU/LAW/22/019', fullName: 'Tewodros Shiferaw', email: 'tewodros.s@smuc.edu.et', phone: '+251 912 100 019', gender: 'Male', facultyId: 'FAC-003', departmentId: 'DEP-005', programmeId: 'PRG-005', academicYearId: 'AY-2026', sectionId: 'SEC-006', status: 'Active' },
      { id: 'STU-020', studentCode: 'SMU/LAW/22/020', fullName: 'Eden Alemayehu', email: 'eden.a@smuc.edu.et', phone: '+251 912 100 020', gender: 'Female', facultyId: 'FAC-003', departmentId: 'DEP-005', programmeId: 'PRG-005', academicYearId: 'AY-2026', sectionId: 'SEC-006', status: 'Active' },
    ],
    courses: [
      { id: 'CRS-001', code: 'CS-301', title: 'Database Management Systems', credits: 4, departmentId: 'DEP-001', academicYearId: 'AY-2026', semesterId: 'SEM-1', teacherId: 'TCH-001', sectionId: 'SEC-001' },
      { id: 'CRS-002', code: 'CS-305', title: 'Operating Systems', credits: 4, departmentId: 'DEP-001', academicYearId: 'AY-2026', semesterId: 'SEM-1', teacherId: 'TCH-001', sectionId: 'SEC-001' },
      { id: 'CRS-003', code: 'CS-311', title: 'Software Engineering', credits: 3, departmentId: 'DEP-001', academicYearId: 'AY-2026', semesterId: 'SEM-1', teacherId: 'TCH-001', sectionId: 'SEC-002' },
      { id: 'CRS-004', code: 'IT-204', title: 'Computer Networks', credits: 4, departmentId: 'DEP-002', academicYearId: 'AY-2026', semesterId: 'SEM-1', teacherId: 'TCH-002', sectionId: 'SEC-003' },
      { id: 'CRS-005', code: 'IT-208', title: 'Web Application Development', credits: 3, departmentId: 'DEP-002', academicYearId: 'AY-2026', semesterId: 'SEM-1', teacherId: 'TCH-002', sectionId: 'SEC-003' },
      { id: 'CRS-006', code: 'ACC-201', title: 'Intermediate Financial Accounting', credits: 4, departmentId: 'DEP-003', academicYearId: 'AY-2026', semesterId: 'SEM-1', teacherId: 'TCH-003', sectionId: 'SEC-004' },
      { id: 'CRS-007', code: 'ACC-207', title: 'Cost & Management Accounting', credits: 3, departmentId: 'DEP-003', academicYearId: 'AY-2026', semesterId: 'SEM-1', teacherId: 'TCH-003', sectionId: 'SEC-004' },
      { id: 'CRS-008', code: 'MGT-102', title: 'Principles of Management', credits: 3, departmentId: 'DEP-004', academicYearId: 'AY-2026', semesterId: 'SEM-1', teacherId: 'TCH-004', sectionId: 'SEC-005' },
      { id: 'CRS-009', code: 'MGT-106', title: 'Organizational Behavior', credits: 3, departmentId: 'DEP-004', academicYearId: 'AY-2026', semesterId: 'SEM-1', teacherId: 'TCH-004', sectionId: 'SEC-005' },
      { id: 'CRS-010', code: 'LAW-401', title: 'Constitutional Law of Ethiopia', credits: 4, departmentId: 'DEP-005', academicYearId: 'AY-2026', semesterId: 'SEM-1', teacherId: 'TCH-005', sectionId: 'SEC-006' },
    ],
    timetable: [
      { id: 'TT-001', courseId: 'CRS-001', teacherId: 'TCH-001', sectionId: 'SEC-001', room: 'Main Block 204', day: weekday, startTime: '08:30', endTime: '10:30' },
      { id: 'TT-002', courseId: 'CRS-002', teacherId: 'TCH-001', sectionId: 'SEC-001', room: 'Lab B-102', day: weekday, startTime: '14:00', endTime: '16:00' },
      { id: 'TT-003', courseId: 'CRS-003', teacherId: 'TCH-001', sectionId: 'SEC-002', room: 'Main Block 205', day: 'Tuesday', startTime: '10:30', endTime: '12:30' },
      { id: 'TT-004', courseId: 'CRS-004', teacherId: 'TCH-002', sectionId: 'SEC-003', room: 'ICT Center 101', day: weekday, startTime: '08:30', endTime: '10:30' },
      { id: 'TT-005', courseId: 'CRS-005', teacherId: 'TCH-002', sectionId: 'SEC-003', room: 'ICT Center 103', day: 'Thursday', startTime: '13:30', endTime: '15:30' },
      { id: 'TT-006', courseId: 'CRS-006', teacherId: 'TCH-003', sectionId: 'SEC-004', room: 'Mexico Campus 302', day: 'Monday', startTime: '10:30', endTime: '12:30' },
      { id: 'TT-007', courseId: 'CRS-007', teacherId: 'TCH-003', sectionId: 'SEC-004', room: 'Mexico Campus 304', day: 'Wednesday', startTime: '08:30', endTime: '10:30' },
      { id: 'TT-008', courseId: 'CRS-008', teacherId: 'TCH-004', sectionId: 'SEC-005', room: 'Mexico Campus 105', day: 'Tuesday', startTime: '08:30', endTime: '10:30' },
      { id: 'TT-009', courseId: 'CRS-009', teacherId: 'TCH-004', sectionId: 'SEC-005', room: 'Mexico Campus 106', day: 'Friday', startTime: '10:30', endTime: '12:30' },
      { id: 'TT-010', courseId: 'CRS-010', teacherId: 'TCH-005', sectionId: 'SEC-006', room: 'Law Hall 101', day: 'Wednesday', startTime: '14:00', endTime: '16:00' },
    ],
    attendanceSessions: [
      {
        id: 'SES-001',
        timetableId: 'TT-001',
        courseId: 'CRS-001',
        teacherId: 'TCH-001',
        sectionId: 'SEC-001',
        date: twoDaysAgoDate,
        token: 'ATT-HIST-9012',
        status: 'Closed',
        startedAt: `${twoDaysAgoDate}T08:32:00.000Z`,
        expiresAt: `${twoDaysAgoDate}T08:47:00.000Z`,
        closedAt: `${twoDaysAgoDate}T08:48:00.000Z`,
        durationMinutes: 15,
      },
      {
        id: 'SES-002',
        timetableId: 'TT-002',
        courseId: 'CRS-002',
        teacherId: 'TCH-001',
        sectionId: 'SEC-001',
        date: yesterdayDate,
        token: 'ATT-HIST-9044',
        status: 'Closed',
        startedAt: `${yesterdayDate}T14:00:00.000Z`,
        expiresAt: `${yesterdayDate}T14:15:00.000Z`,
        closedAt: `${yesterdayDate}T14:16:00.000Z`,
        durationMinutes: 15,
      },
    ],
    attendanceRecords: [
      { id: 'REC-001', sessionId: 'SES-001', studentId: 'STU-001', courseId: 'CRS-001', teacherId: 'TCH-001', sectionId: 'SEC-001', date: twoDaysAgoDate, checkInTime: '08:34:10', status: 'Present', method: 'QR Scan', note: '' },
      { id: 'REC-002', sessionId: 'SES-001', studentId: 'STU-002', courseId: 'CRS-001', teacherId: 'TCH-001', sectionId: 'SEC-001', date: twoDaysAgoDate, checkInTime: '08:35:22', status: 'Present', method: 'QR Scan', note: '' },
      { id: 'REC-003', sessionId: 'SES-001', studentId: 'STU-003', courseId: 'CRS-001', teacherId: 'TCH-001', sectionId: 'SEC-001', date: twoDaysAgoDate, checkInTime: '08:41:05', status: 'Late', method: 'Manual Code', note: '' },
      { id: 'REC-004', sessionId: 'SES-001', studentId: 'STU-004', courseId: 'CRS-001', teacherId: 'TCH-001', sectionId: 'SEC-001', date: twoDaysAgoDate, checkInTime: '—', status: 'Absent', method: 'Auto-Closed', note: '' },
      { id: 'REC-005', sessionId: 'SES-002', studentId: 'STU-001', courseId: 'CRS-002', teacherId: 'TCH-001', sectionId: 'SEC-001', date: yesterdayDate, checkInTime: '14:02:18', status: 'Present', method: 'QR Scan', note: '' },
      { id: 'REC-006', sessionId: 'SES-002', studentId: 'STU-002', courseId: 'CRS-002', teacherId: 'TCH-001', sectionId: 'SEC-001', date: yesterdayDate, checkInTime: '14:03:45', status: 'Present', method: 'QR Scan', note: '' },
      { id: 'REC-007', sessionId: 'SES-002', studentId: 'STU-003', courseId: 'CRS-002', teacherId: 'TCH-001', sectionId: 'SEC-001', date: yesterdayDate, checkInTime: '—', status: 'Excused', method: 'Teacher Manual', note: 'Medical clinic note submitted' },
      { id: 'REC-008', sessionId: 'SES-002', studentId: 'STU-004', courseId: 'CRS-002', teacherId: 'TCH-001', sectionId: 'SEC-001', date: yesterdayDate, checkInTime: '14:04:12', status: 'Present', method: 'QR Scan', note: '' },
    ],
    notifications: [
      {
        id: 'NTF-001',
        roleTarget: 'All',
        userEmail: null,
        title: 'Academic Year 2026/2027 Active',
        message: "St. Mary's University Semester I attendance tracking is live.",
        type: 'info',
        read: false,
        createdAt: new Date(Date.now() - 3600000).toISOString(),
      },
      {
        id: 'NTF-002',
        roleTarget: 'Student',
        userEmail: 'student@att.demo',
        title: 'Attendance Recorded',
        message: 'Your attendance for CS-305 Operating Systems was marked Present.',
        type: 'success',
        read: false,
        createdAt: new Date(Date.now() - 7200000).toISOString(),
      },
    ],
    auditLogs: [
      {
        id: 'AUD-001',
        action: 'System Initialized',
        user: 'System',
        role: 'System',
        relatedRecord: 'UNI-001',
        description: "Initialized St. Mary's University academic dataset.",
        timestamp: new Date(Date.now() - 86400000).toISOString(),
      },
      {
        id: 'AUD-002',
        action: 'Attendance Manually Changed',
        user: 'Dr. Dawit Mekonnen',
        role: 'Teacher',
        relatedRecord: 'REC-007',
        description: 'Marked SMU/CS/23/003 Excused for CS-305. Reason: Medical clinic note submitted',
        timestamp: new Date(Date.now() - 43200000).toISOString(),
      },
    ],
  };
}

export const DB = {
  load() {
    const raw = localStorage.getItem(DB_KEY);
    if (!raw) {
      const seed = createSeedData();
      this.save(seed);
      return seed;
    }
    try {
      return JSON.parse(raw);
    } catch {
      const seed = createSeedData();
      this.save(seed);
      return seed;
    }
  },

  save(data) {
    localStorage.setItem(DB_KEY, JSON.stringify(data));
  },

  reset() {
    const seed = createSeedData();
    this.save(seed);
    return seed;
  },

  nextId(collectionName, prefix) {
    const db = this.load();
    const list = db[collectionName] || [];
    let max = 0;
    for (const item of list) {
      const m = String(item.id || '').match(/(\d+)$/);
      if (m) {
        const n = parseInt(m[1], 10);
        if (n > max) max = n;
      }
    }
    return `${prefix}-${String(max + 1).padStart(3, '0')}`;
  },

  addAuditLog({ action, user, role, relatedRecord, description }) {
    const db = this.load();
    db.auditLogs.unshift({
      id: this.nextId('auditLogs', 'AUD'),
      action,
      user: user || 'Unknown',
      role: role || 'System',
      relatedRecord: relatedRecord || '—',
      description,
      timestamp: new Date().toISOString(),
    });
    this.save(db);
  },

  addNotification({ roleTarget = 'All', userEmail = null, title, message, type = 'info' }) {
    const db = this.load();
    db.notifications.unshift({
      id: this.nextId('notifications', 'NTF'),
      roleTarget,
      userEmail,
      title,
      message,
      type,
      read: false,
      createdAt: new Date().toISOString(),
    });
    this.save(db);
  },

  // Relational lookup helpers
  getFaculty(id) {
    return this.load().faculties.find((f) => f.id === id) || null;
  },
  getDepartment(id) {
    return this.load().departments.find((d) => d.id === id) || null;
  },
  getProgramme(id) {
    return this.load().programmes.find((p) => p.id === id) || null;
  },
  getAcademicYear(id) {
    return this.load().academicYears.find((y) => y.id === id) || null;
  },
  getSemester(id) {
    return this.load().semesters.find((s) => s.id === id) || null;
  },
  getSection(id) {
    return this.load().sections.find((s) => s.id === id) || null;
  },
  getTeacher(id) {
    return this.load().teachers.find((t) => t.id === id) || null;
  },
  getStudent(id) {
    return this.load().students.find((s) => s.id === id) || null;
  },
  getCourse(id) {
    return this.load().courses.find((c) => c.id === id) || null;
  },
  getStudentsForCourse(courseId) {
    const db = this.load();
    const course = db.courses.find((c) => c.id === courseId);
    if (!course) return [];
    return db.students.filter(
      (s) => s.sectionId === course.sectionId && s.status === 'Active'
    );
  },
  getCoursesForStudent(studentId) {
    const db = this.load();
    const student = db.students.find((s) => s.id === studentId);
    if (!student) return [];
    return db.courses.filter((c) => c.sectionId === student.sectionId);
  },

  // Safe deletion validation
  canDelete(entityType, id) {
    const db = this.load();
    switch (entityType) {
      case 'university':
        if (db.faculties.some((f) => f.universityId === id)) {
          return { ok: false, reason: 'Cannot delete university with existing faculties.' };
        }
        return { ok: true };
      case 'faculty':
        if (db.departments.some((d) => d.facultyId === id)) {
          return { ok: false, reason: 'Cannot delete faculty with existing departments.' };
        }
        return { ok: true };
      case 'department':
        if (db.programmes.some((p) => p.departmentId === id)) {
          return { ok: false, reason: 'Cannot delete department with existing programmes.' };
        }
        if (db.teachers.some((t) => t.departmentId === id)) {
          return { ok: false, reason: 'Cannot delete department with assigned teachers.' };
        }
        if (db.courses.some((c) => c.departmentId === id)) {
          return { ok: false, reason: 'Cannot delete department with existing courses.' };
        }
        return { ok: true };
      case 'programme':
        if (db.sections.some((s) => s.programmeId === id)) {
          return { ok: false, reason: 'Cannot delete programme with existing sections.' };
        }
        return { ok: true };
      case 'academicYear':
        if (db.sections.some((s) => s.academicYearId === id) || db.semesters.some((s) => s.academicYearId === id)) {
          return { ok: false, reason: 'Cannot delete academic year referenced by semesters or sections.' };
        }
        return { ok: true };
      case 'section':
        if (db.students.some((s) => s.sectionId === id) || db.courses.some((c) => c.sectionId === id)) {
          return { ok: false, reason: 'Cannot delete section with enrolled students or assigned courses.' };
        }
        return { ok: true };
      case 'teacher':
        if (db.courses.some((c) => c.teacherId === id) || db.timetable.some((t) => t.teacherId === id)) {
          return { ok: false, reason: 'Cannot delete teacher currently assigned to courses or timetable slots.' };
        }
        return { ok: true };
      case 'course':
        if (db.timetable.some((t) => t.courseId === id) || db.attendanceSessions.some((s) => s.courseId === id)) {
          return { ok: false, reason: 'Cannot delete course with timetable entries or attendance sessions.' };
        }
        return { ok: true };
      case 'student':
        if (db.attendanceRecords.some((r) => r.studentId === id)) {
          return { ok: false, reason: 'Cannot delete student with existing attendance records. Mark status as Inactive instead.' };
        }
        return { ok: true };
      default:
        return { ok: true };
    }
  },
};
