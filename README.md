# FieldLog — Smart Field Inspection & Reporting Platform

> *"Inspect Anywhere. Record Everything. Stay Connected."*

FieldLog is a production-grade, offline-first field inspection platform engineered for civil infrastructure teams (roads, potholes, drainage culverts, streetlights, public facilities, and construction maintenance). It connects on-site field inspectors operating under unreliable or zero connectivity with supervisors monitoring operations from a centralized command center.

---

## 1. System Architecture Overview

```
                      SUPERVISOR OPERATIONS CENTER
                     (React + Vite + Tailwind CSS)
                                  │
                                  ▼
                     UNIFIED REST API (PORT 5000)
                  (Node.js + Express + Mongoose + Zod)
                       │                       │
                       ▼                       ▼
               MONGODB DATABASE         EVIDENCE STORAGE
             (GeoJSON + Schemas)        (Local/Object Storage)
                       ▲                       ▲
                       │                       │
           [Sync Queue & Photos]       [Upload Pipeline]
                       │                       │
               OFFLINE SYNCHRONIZATION ENGINE (UUIDs)
           (expo-network + expo-sqlite + expo-file-system)
                                  ▲
                                  │
                      FIELD INSPECTOR MOBILE APP
                    (React Native + Expo SDK 52)
        10 Native Integrations: Camera, GPS, Biometrics, Share...
```

---

## 2. Project Organization (Monorepo Layout)

```
d:/Fieldlog/
├── backend/                       # Node.js + Express Central API
│   ├── src/
│   │   ├── config/                # MongoDB & embedded database connector
│   │   ├── controllers/           # Auth, Task, Report, Inspector, Notification
│   │   ├── middleware/            # JWT Auth, RBAC guards, Multer uploads, Error handler
│   │   ├── models/                # User, Task (GeoJSON), Report, Notification
│   │   ├── routes/                # Versioned Express routes (/api/v1/...)
│   │   ├── validators/            # Zod validation schemas
│   │   ├── app.js                 # Express application setup
│   │   └── server.js              # Server entry point (port 5000)
│   ├── scripts/
│   │   └── seed.js                # Database seeder (Supervisor, Inspectors, Tasks, Reports)
│   ├── .env.example
│   └── package.json
│
├── supervisor-web/                # Supervisor Operations Dashboard
│   ├── src/
│   │   ├── components/            # StatCard, StatusBadge, Modal
│   │   ├── context/               # AuthContext (Supervisor session state)
│   │   ├── layouts/               # DashboardLayout (Responsive sidebar + Alerts)
│   │   ├── pages/
│   │   │   ├── LoginPage.tsx      # Branded login + Quick Demo Switcher
│   │   │   ├── OverviewPage.tsx   # Real-time KPIs, Recharts analytics, recent reports
│   │   │   ├── InspectorsPage.tsx # Roster management & inspector registration
│   │   │   ├── TasksPage.tsx      # Task dispatch, checklist builder, reassignment
│   │   │   ├── ReportsPage.tsx    # Evidence audit, approval & feedback rejection
│   │   │   ├── MapViewPage.tsx    # Leaflet interactive map with priority pins
│   │   │   └── AnalyticsPage.tsx  # Deep-dive performance & domain charts
│   │   ├── services/              # Axios API client
│   │   └── types/                 # Shared TypeScript models
│   ├── index.html
│   ├── vite.config.ts
│   └── package.json
│
├── mobile/                        # React Native Expo Field Inspector App
│   ├── app/                       # Expo Router file-based screens
│   │   ├── (auth)/login.tsx       # Outdoor-friendly sign-in + Biometric unlock
│   │   ├── (tabs)/
│   │   │   ├── index.tsx          # Inspector Dashboard (Sync queue hub, urgent tasks)
│   │   │   ├── tasks.tsx          # Offline task feed & filters
│   │   │   ├── reports.tsx        # Local drafts, pending sync, native sharing sheet
│   │   │   └── profile.tsx        # Department profile, biometrics, team contacts
│   │   ├── tasks/[id].tsx         # Task details, clipboard GPS copy, scope
│   │   ├── inspection/[taskId].tsx# Native camera, real-time GPS, checklist, draft/sync
│   │   └── _layout.tsx            # Splash screen hold, offline banner, QueryClient
│   ├── src/
│   │   ├── database/sqlite.ts     # expo-sqlite cache for tasks, reports & sync queue
│   │   ├── hooks/                 # useNetwork (expo-network), useNativeFeatures
│   │   ├── services/              # secureStore, localAuth, fileStore, notifications, api
│   │   ├── store/                 # Zustand state stores (authStore, syncStore)
│   │   └── types/                 # TypeScript interfaces
│   ├── app.json                   # Permissions (Camera, GPS, Contacts, Biometrics...)
│   ├── eas.json                   # EAS Build profiles (preview APK, production AAB)
│   └── package.json
│
└── README.md
```

---

## 3. The 10 Native Capabilities

All 10 required device capabilities are directly integrated into operational workflows:

| # | Native Feature | Expo SDK Module | Real-World Inspection Workflow | Graceful Offline / Fallback |
|---|---|---|---|---|
| **1** | **Camera** | `expo-camera` | Capture defect photographs in the field; preview and link to observations | Photos persistently copied into `expo-file-system` sandbox; queued for upload |
| **2** | **Location** | `expo-location` | Geotags inspection site and verifies inspector physical presence | Manual coordinates entry / cached fix if GPS satellite signal is weak |
| **3** | **Contacts** | `expo-contacts` | Team Coordination: call a supervisor or colleague for on-site assistance | Permission requested on-demand; selects individual contact only (no bulk upload) |
| **4** | **Clipboard** | `expo-clipboard` | One-touch copying of Task ID, Report Client UUID, or GPS coordinates | Tactile toast confirmation feedback |
| **5** | **Sharing** | `expo-sharing` | Export inspection summary as text document via native Android share sheet | Generates local text file; copies to clipboard if sharing is unavailable |
| **6** | **Notifications**| `expo-notifications`| Local reminders for upcoming deadlines; sync confirmation alerts | Local notifications operate 100% offline without needing a push server |
| **7** | **Authentication**| `expo-secure-store` + `expo-local-authentication` | Hardware-backed JWT storage + Face ID / Fingerprint fast terminal unlock | Fallback to standard email and password authentication |
| **8** | **Network** | `expo-network` | Real-time connectivity banner; automatically triggers sync queue upon reconnect | Uninterrupted offline UX: "⚡ You're offline. Your work is safely saved." |
| **9** | **FileSystem** | `expo-file-system` + `expo-sqlite` | Local relational SQLite database for tasks and reports + persistent photo sandbox | Atomic SQL transactions prevent corrupted reports if battery dies mid-capture |
| **10**| **SplashScreen** | `expo-splash-screen` | Holds splash screen until SQLite tables, JWT tokens, and drafts are validated | Smoothly reveals the UI once initialization is complete |

---

## 4. Offline-First Synchronization Engine

### State Separation
FieldLog strictly separates **Device Sync State** from **Workflow Review State**:

```
[Local SQLite (Device)]
  sync_status: 'pending_sync' ──▶ (Network Restored) ──▶ 'syncing'
                                                              │
                         ┌────────────────────────────────────┴────────────────┐
                         ▼                                                     ▼
                'synced' (HTTP 200/201)                              'sync_failed' (Auto-Retry)
                         │
                         ▼
[Central Database (Cloud)]
  review_status: 'submitted' ──▶ (Supervisor Audit) ──▶ 'approved' OR 'rejected'
```

### Idempotency & Conflict Prevention
1. **Client-Generated UUIDv4**: The mobile app generates a `clientReportId` before saving locally.
2. **Backend Upsert**: `POST /api/v1/reports/sync` matches on `clientReportId`. If the report was already received, it acknowledges the upload without creating duplicate database rows.
3. **Resilient Photo Pipeline**: Binary images are uploaded first; returned URLs are embedded into the report payload before marking the local report as `synced`.

---

## 5. Seed Credentials & Default Accounts

Run the database seed script to generate sample infrastructure inspection tasks and user accounts:

```bash
cd backend
npm run seed
```

### Supervisor Account (Web Dashboard)
- **Email:** `supervisor@fieldlog.org`
- **Password:** `FieldLog2026!`
- **Role:** Supervisor (Manages inspectors, dispatches tasks, approves/rejects reports)

### Field Inspector Accounts (Mobile App)
- **Jordan Rivera:** `jordan.rivera@fieldlog.org` (Password: `FieldLog2026!`) — Roadways & Pavement
- **Samira Patel:** `samira.patel@fieldlog.org` (Password: `FieldLog2026!`) — Water & Drainage
- **Marcus Vance:** `marcus.vance@fieldlog.org` (Password: `FieldLog2026!`) — Electrical & Street Lighting

---

## 6. Getting Started & Running Locally

### Step 1: Start the Backend API
```bash
cd backend
npm install
npm run seed     # Seeds demo supervisor, inspectors, and initial tasks
npm start        # Runs on http://localhost:5000
```

### Step 2: Start the Supervisor Web Dashboard
```bash
cd supervisor-web
npm install
npm run dev      # Opens http://localhost:5173
```
Log in using `supervisor@fieldlog.org` / `FieldLog2026!`.

### Step 3: Start the Inspector Mobile App
```bash
cd mobile
npm install
npx expo start
```
- Press `a` for Android Emulator.
- Or scan the QR code using the **Expo Go** app on your physical Android device.

---

## 7. Building Android APK via EAS

The project is pre-configured with `eas.json` for Android APK generation:

```bash
cd mobile

# 1. Install EAS CLI globally (if not already installed)
npm install -g eas-cli

# 2. Log into your Expo account
eas login

# 3. Configure EAS project
eas project:init

# 4. Generate direct installable Android APK
eas build --platform android --profile preview
```

The preview build profile outputs a standalone `.apk` package ready for direct installation on Android devices.
