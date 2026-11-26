# Agent Guidelines

## Architecture Overview
This workspace is organized as a unified full-stack mobile application repository:
- `app/`: Expo Router application screens, written in `.jsx` format.
- `components/`: Modular React Native UI components (`.jsx`).
- `constants/`: Configuration, theme colors, SQLite offline database, and API clients (`.js`).
- `hooks/`: Custom React hooks, state management (Zustand), network monitoring, and device feature integrations (`.js`).
- `assets/`: App icons, adaptive icons, and splash assets.
- `backend/`: Express.js backend API and SQLite database server.
- `scripts/`: Maintenance and data seed scripts.

## Coding Conventions
1. All React components and screens must be written as `.jsx` files.
2. Helper functions, stores, and hooks should be written in JavaScript (`.js`).
3. Keep the root folder structure clean without introducing unnecessary root directories.
