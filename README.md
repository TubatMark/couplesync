# CoupleSync

A private mobile app for couples to stay connected through small, meaningful interactions.

## Tech Stack

- **React Native** with **Expo**
- **Expo Router** - File-based navigation
- **NativeWind** - Tailwind CSS styling
- **Convex** - Real-time backend & database
- **Zustand** - State management
- **React Native Reanimated** - Animations
- **Expo Haptics** - Haptic feedback

## Getting Started

### Prerequisites

- Node.js 18+
- pnpm (`npm install -g pnpm`)
- Expo Go app on your phone (for testing)
- Convex account (https://convex.dev)

### Installation

1. Install dependencies:
```bash
pnpm install
```

2. Set up Convex:
```bash
npx convex dev
```
This will prompt you to log in and create a new project. Copy the deployment URL.

3. Create `.env` file:
```bash
cp .env.example .env
```
Add your Convex URL:
```
EXPO_PUBLIC_CONVEX_URL=https://your-project.convex.cloud
```

4. Start the development server:
```bash
pnpm start
```

5. Scan the QR code with Expo Go (iOS/Android)

## Project Structure

```
app/                    # Expo Router screens
  (auth)/               # Authentication flow
    login.tsx           # Login screen
    pairing.tsx         # Partner pairing
  (tabs)/               # Main app tabs
    index.tsx           # Home - Nudge system
    lists.tsx           # Shared lists
  settings.tsx          # Settings modal
  _layout.tsx           # Root layout
  index.tsx             # Entry redirect

components/             # Reusable components
convex/                 # Convex backend
  schema.ts             # Database schema
  users.ts              # User queries/mutations
  pairs.ts              # Pairing logic
  nudges.ts             # Nudge system
  listItems.ts          # Shared lists
hooks/                  # Custom hooks
stores/                 # Zustand stores
lib/                    # Utilities
```

## Features

### Nudge System
- One-tap nudge to say "thinking of you"
- Haptic feedback and animations
- Daily nudge counts (reset at midnight)
- Real-time sync between partners

### Shared Lists
- Groceries and Todos
- Inline item entry
- Swipe to delete
- Shows who added/completed items
- Auto-clear completed items after 24h

### Pairing
- Generate 6-character pair codes
- Share code with partner
- Secure partner linking

## Design

- **Color Palette:**
  - Primary: Soft Coral (#F87171)
  - Background: Warm Gray (#F5F5F4)
  - Text: Charcoal (#292524)

## Next Steps

1. Add authentication provider (Clerk or Convex Auth)
2. Configure push notifications
3. Add profile avatar upload
4. Implement dark mode (v1.1)
