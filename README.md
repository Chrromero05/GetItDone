# GetItDone

GetItDone is a small, dark-themed daily planner built with Electron, React, TypeScript, Vite, and Tailwind CSS.

## Requirements

- Node.js 20.19+ or 22.12+
- npm

## Run locally

```powershell
npm install
npm run dev
```

## Build

```powershell
npm run build
```

Activities are stored in the application's local storage and repeat as a daily plan. Completion is tracked per day. Activity starts trigger a desktop notification while the app is running. When a Work activity starts, a repeating alarm and blocking prompt continue until the user selects **Stop alarm & start work**.
