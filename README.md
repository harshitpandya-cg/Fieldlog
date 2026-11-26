# FieldLog — Smart Field Inspection & Reporting Platform

> *"Inspect Anywhere. Record Everything. Stay Connected."*

FieldLog is an offline-first field inspection platform engineered for civil infrastructure teams (roads, potholes, drainage culverts, streetlights, public facilities, and construction maintenance). It connects on-site field inspectors operating under unreliable or zero connectivity with centralized operations.

---

## 1. Project Organization

```
d:/Fieldlog/
├── .claude/                       # Claude configuration
├── .vscode/                       # VS Code workspace settings
├── app/                           # Expo Router application screens (JSX)
│   ├── (auth)/
│   │   ├── _layout.jsx
│   │   └── login.jsx              # Field inspector sign-in with biometrics
│   ├── (tabs)/
│   │   ├── _layout.jsx            # Bottom navigation layout
│   │   ├── index.jsx              # Inspector dashboard & offline sync hub
│   │   ├── tasks.jsx              # Assigned tasks list & search filter
│   │   ├── reports.jsx            # Local & synced inspection reports feed
│   │   └── profile.jsx            # Inspector profile, biometrics & contacts
│   ├── inspection/
│   │   └── [taskId].jsx           # Field inspection form with camera & GPS
│   ├── tasks/
│   │   └── [id].jsx               # Inspection task detail view
│   └── _layout.jsx                # App root provider & offline banner
├── assets/                        # Icons, adaptive icons, and splash screens
├── backend/                       # Node.js + Express Central API & storage
├── components/                    # Reusable React Native UI components (JSX)
│   ├── OfflineNotice.jsx
│   ├── StatusBadge.jsx
│   ├── SyncBanner.jsx
│   └── TaskCard.jsx
├── constants/                     # Core configs, database, and API clients
│   ├── Colors.js
│   ├── Config.js
│   ├── api.js
│   ├── fileStore.js
│   ├── localAuth.js
│   ├── notifications.js
│   ├── secureStore.js
│   └── sqlite.js
├── hooks/                         # Custom React hooks & state stores
│   ├── useAuth.js
│   ├── useNativeFeatures.js
│   ├── useNetwork.js
│   └── useSync.js
├── node_modules/                  # Project dependencies
├── scripts/                       # Maintenance and seed scripts
├── .gitignore                     # Git ignore rules
├── AGENTS.md                      # AI agent coding guidelines
├── app.json                       # Expo app configuration
├── CLAUDE.md                      # Project reference documentation
├── eslint.config.js               # ESLint configuration
├── package-lock.json              # NPM dependency lockfile
├── package.json                   # Project scripts and dependencies
├── README.md                      # Documentation
└── tsconfig.json                  # Path alias & JSX TypeScript config
```

---

## 2. Quick Start

### Start Expo Mobile App
```bash
npm start
```
- Press `a` for Android Emulator
- Press `i` for iOS Simulator
- Press `w` for Web preview

### Start Backend API
```bash
npm run backend
```
Backend runs at `http://localhost:5000/api/v1`.

### Seed Sample Data
```bash
npm run seed
```

---

## 3. Demo Credentials
- **Inspector 1 (Roads)**: `jordan.rivera@fieldlog.org` / `FieldLog2026!`
- **Inspector 2 (Drainage)**: `samira.patel@fieldlog.org` / `FieldLog2026!`
- **Inspector 3 (Lighting)**: `marcus.vance@fieldlog.org` / `FieldLog2026!`
