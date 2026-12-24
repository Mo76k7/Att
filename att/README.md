# Att — University Management & Digital Attendance Platform

**Att** is a functional first prototype of a university management and QR-based classroom attendance platform built for **St. Mary's University (Addis Ababa, Ethiopia)**.

## How to Run Locally

Because Att uses ES6 modules and browser camera APIs (`html5-qrcode`), serve the folder over a local HTTP server:

### Option 1: VS Code Live Server
1. Open the `att/` folder in VS Code.
2. Right-click `index.html` and select **Open with Live Server**.

### Option 2: Python Built-in HTTP Server
```bash
python -m http.server 8080
```
Then open `http://localhost:8080` in Chrome or Edge.

## Demo Login Credentials

| Role | Email | Password |
| :--- | :--- | :--- |
| **Super Admin** | `superadmin@att.demo` | `super123` |
| **University Admin** | `admin@att.demo` | `admin123` |
| **Teacher** | `teacher@att.demo` | `teacher123` |
| **Student** | `student@att.demo` | `student123` |

## Project Structure

```
Att/
├── index.html
├── README.md
├── assets/
│   ├── icons/favicon.svg
│   └── images/att-wordmark.svg
├── css/
│   ├── style.css
│   ├── components.css
│   ├── dashboard.css
│   └── responsive.css
└── js/
    ├── app.js
    ├── auth.js
    ├── database.js
    ├── navigation.js
    ├── dashboard.js
    ├── faculties.js
    ├── departments.js
    ├── students.js
    ├── teachers.js
    ├── courses.js
    ├── timetable.js
    ├── attendance.js
    ├── reports.js
    ├── notifications.js
    ├── settings.js
    └── utils.js
```

## Implemented Features

- **Role-Based Access & Dashboards**: Separate dashboards and navigation for Super Admin, University Admin, Teacher, and Student.
- **Academic Hierarchy**: University → Faculties → Departments → Programmes → Academic Years/Semesters → Sections → Students, with relational validation and safe deletion checks.
- **Student & Teacher Management**: Full CRUD, search, multi-filter, and detailed multi-section profiles.
- **Course & Timetable Management**: Course assignments and weekly scheduling with automatic conflict detection (Teacher, Classroom, Section).
- **QR & Manual Code Attendance**:
  - Teachers generate live QR codes (`QRCode.js`) + manual session codes with configurable countdowns, live roster updates, manual overrides with required audit reasons, and session finalization.
  - Students scan QR codes (`html5-qrcode`) or enter session codes manually with duplicate prevention, enrollment validation, and expiration checks.
- **Reports, Notifications & Audit Logs**: Multi-category reports with Chart.js visualizations, CSV export, print-friendly layout, configurable attendance thresholds, and immutable audit logs.

## Known Prototype Limitations

- **Client-Side Persistence**: Data is stored in browser `localStorage` (`att_university_db_v1`). Clearing browser storage or using a separate browser profile resets to the seed dataset.
- **Demo Authentication**: Credentials and role checks run client-side in `js/auth.js` for demonstration only.
- **Anti-Cheating Scope**: QR tokens and client-side checks demonstrate the workflow only and do not prevent students from sharing session codes.

## Future Production Requirements

- Server-side REST/GraphQL API with PostgreSQL database.
- Production authentication (OAuth2 / OIDC / JWT) and server-enforced RBAC.
- Rotating cryptographic QR tokens, GPS geofencing, and registered-device verification.
