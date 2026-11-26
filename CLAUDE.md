# FieldLog Mobile & Backend System

## Commands
- Start Expo Mobile: `npm start`
- Start Android Emulator: `npm run android`
- Start iOS Simulator: `npm run ios`
- Start Web Preview: `npm run web`
- Start Backend Server: `npm run backend`
- Seed Database: `npm run seed`

## Project Structure
- `app/`: Expo Router pages and layouts in `.jsx`.
- `components/`: Reusable React Native components in `.jsx`.
- `constants/`: App constants, theme tokens, SQLite database helper, API clients, and native storage utilities.
- `hooks/`: React hooks for authentication, synchronization, network monitoring, and device capabilities.
- `backend/`: Node.js Express API with offline sync endpoint (`/reports/sync`) and SQLite storage.
- `assets/`: Application icons and splash screen media.
- `scripts/`: Development and maintenance scripts.
