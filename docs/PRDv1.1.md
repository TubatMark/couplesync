# Product Requirements Document: CoupleSync v1.1 (The Pulse Edition)

## 1. Product Vision
CoupleSync is a minimalist, private sanctuary for couples. It prioritizes **"Presence over Messaging,"** allowing partners to feel each other’s existence through real-time haptic and visual feedback, eliminating the pressure of digital conversation.

---

## 2. Core Feature: "The Pulse"
"The Pulse" replaces the static Nudge system. It is a real-time, shared interactive canvas located on the Home Screen.

### 2.1 Interaction Mechanics
*   **Presence Awareness:** When a partner opens the app, their avatar on the other person’s screen pulses with a soft glow.
*   **The Synchronized Touch:** When both partners hold the center circle simultaneously:
    *   The background transitions from a solid color to a soft, shifting gradient.
    *   **Haptic Heartbeat:** Both devices trigger a synchronized heartbeat vibration via Expo Haptics.
*   **Ephemeral Strokes:** Users can "draw" simple gestures (hearts, initials) using their finger. These strokes appear on the partner's screen in real-time and dissolve (fade out) after 2 seconds.

### 2.2 Technical Logic (Convex + Reanimated + Skia)
*   **Presence Tracking:** The app uses Convex to subscribe to a `presence` table. When a user is active, `is_online` is set to `true` with a heartbeat-style TTL.
*   **Gesture Streaming:** Touch coordinates $(x, y)$ are streamed via Convex mutations to a high-frequency `strokes` table. 
*   **Visual Performance:** 
    *   **@shopify/react-native-skia** handles the fluid, "liquid" drawing layer.
    *   **React Native Reanimated** ensures 60fps animations for the glow and pulse effects.
*   **Concurrency:** Conflicts in drawing are handled by simple "last-write-wins" or by rendering both partners' paths in distinct colors.

---

## 3. Revised Navigation Model

### Bottom Tab Bar (2 Tabs)
| Tab | Purpose | Feature Set |
| :--- | :--- | :--- |
| **The Pulse** | Real-time connection | Live Canvas, Presence, Quick Nudge, Daily Count. |
| **The Hub** | Shared Coordination | Groceries, Todos, and "Moments" (v1.1 addition). |

---

## 4. Feature Requirements

### 4.1 The Pulse (Home Screen)
*   **Live Indicator:** A "Both Online" status badge appears when both partners are actively in the app.
*   **Quick Nudge:** A double-tap on the Pulse area sends a standard "Thinking of you" push notification if the partner is offline.
*   **Visual Feedback:** The Pulse area uses a "Liquid" aesthetic where touches look like ripples in water, implemented with Skia shaders.

### 4.2 The Hub (Lists & Tasks)
*   **Unified View:** A single-scroll view containing two cards: **Groceries** and **Tasks**.
*   **Live Typing:** "Partner is typing..." indicator appears when a partner is actively editing a list item.
*   **Auto-Archive:** Completed items remain visible for 24 hours to ensure mutual recognition of contributions, then they are auto-archived.

### 4.3 "Moments" (New Micro-Feature)
*   **Description:** A single, shared photo of the day.
*   **Constraint:** Only **one** photo can exist at a time for the couple. Uploading a new one replaces the old one.
*   **Purpose:** To share a "glance" of your environment without the burden of maintaining a feed or album.

---

## 5. Technical Specification

### 5.1 The Stack
*   **Package Manager:** pnpm
*   **Frontend:** Expo (SDK 50+)
*   **Real-time Engine:** Convex (Sub-100ms sync for gestures)
*   **Graphics & Animation:** `@shopify/react-native-skia` + `react-native-reanimated`
*   **State Management:** Zustand (Local UI state)

### 5.2 Updated Data Schema
| Table | Fields |
| :--- | :--- |
| **Presence** | `userId`, `pairId`, `lastActive`, `isDrawing`, `currentX`, `currentY` |
| **Moments** | `pairId`, `imageUrl`, `storageId`, `timestamp`, `caption` |
| **ListItems** | `id`, `pair_id`, `type` (grocery/task), `content`, `status`, `lastModifiedBy` |
| **Strokes** | `pairId`, `points` (array of x,y), `color`, `timestamp` |

---

## 6. Success Metrics
*   **Co-presence Sessions:** Frequency of simultaneous app usage.
*   **Pulse Engagement:** Average interactions with the shared canvas per user per day.
*   **Connection Quality:** Qualitative feedback on "Presence over Messaging."