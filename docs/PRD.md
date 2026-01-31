# Product Requirements Document (PRD)

## Product Name
**CoupleSync**

## Platform
Mobile Application (iOS & Android) - Built with Expo

## Version
v1.0 (MVP)

## Package Manager
**pnpm** (Strictly enforced)

---

## 1. Purpose
This Product Requirements Document (PRD) defines the scope, functionality, design principles, and technical foundation for **CoupleSync**, a private mobile application for couples. The goal is to deliver a focused, emotionally meaningful experience through minimal, intentional features that encourage daily connection without social pressure or cognitive overload.

## 2. Product Vision
CoupleSync is a private, intimate mobile app for couples who want to stay connected through small, meaningful interactions—without the noise of social media or complex tools. It is designed for partners who value simplicity, whether they live together or across time zones.

*   **Core Promise:** Reduce daily friction. Increase daily connection.
*   **Positioning:** The anti-app for couples. No feeds. No scores. No pressure. Just you two.

## 3. Goals & Objectives

### Primary Goals
*   Enable effortless daily expressions of affection.
*   Reduce friction in routine coordination between partners.
*   Provide emotional value without habit-forming mechanics.

### Success Criteria
*   **Performance:** App opens in under 500ms.
*   **Ease of Use:** Sending a "nudge" takes 1 tap.
*   **Efficiency:** Adding a list item takes under 3 seconds.
*   **Emotional Impact:** Users report feeling closer without feeling obligated.

## 4. Target Users
*   **Primary:** Couples in long-distance relationships or with busy/asynchronous schedules.
*   **Secondary:** Couples living together who want lightweight shared tools.
*   **Traits:** Privacy-conscious, ages 18–40.

## 5. Core Mobile UX Principles
*   **Thumb-Zone First:** All primary actions reachable with one hand.
*   **Glanceable:** Key information visible in under 2 seconds.
*   **Emotion Over Data:** Gestures matter more than metrics.
*   **Zero Learning Curve:** Intuitive from first launch.
*   **Quiet by Default:** No unnecessary notifications.
*   **Offline-Ready:** Works without connection, syncs automatically.

## 6. Navigation Model

### Primary Navigation
**Bottom Tab Bar (2 Tabs Only)**
| Tab | Purpose |
| :--- | :--- |
| **Home** | Nudge system, partner status, daily connection. |
| **Lists** | Shared groceries and todos. |

*Rationale:* Limiting navigation to two tabs reduces cognitive load and keeps focus on emotional connection.

### Secondary Flows (Modal / Overlay)
*   **Settings:** Accessed via profile avatar on the Home screen.
*   **Pairing Flow:** Pre-home, one-time setup.

---

## 7. Feature Requirements (v1 MVP)

### 7.1 Authentication & Pairing
*   **Description:** Users authenticate and pair with exactly one partner via a one-time code.
*   **Method:** Email or Phone authentication (Magic Link or OTP recommended).
*   **Pairing Flow:**
    1.  User enters app and authenticates.
    2.  User chooses to **"Generate Pair Code"** or **"Enter Pair Code"**.
    3.  A 6-character alphanumeric code is generated for sharing.
    4.  Once the partner enters the code, a "Pairing Success" animation triggers (two dots merge into a heart).
*   **States:**
    *   *Solo Mode:* Prompt to pair; core features locked.
    *   *Paired Mode:* Full access.

### 7.2 Home Screen – Nudge System
*   **Description:** A wordless interaction to say "thinking of you."
*   **UI Components:**
    *   Header: Both partners' avatars.
    *   Center: Large, pulse-responsive **NUDGE** button.
    *   Status: "Today's Nudges" count for both partners.
    *   Timestamp: "Last nudge sent [Time] ago."
*   **Micro-Interactions:**
    *   Ripple effect and haptic feedback on tap.
    *   Avatar glow when the partner is "active" (app foregrounded).
    *   Counts reset automatically at local midnight.

### 7.3 Shared Lists
*   **Description:** Two dedicated shared lists: **Groceries** and **Todos**.
*   **Interactions:**
    *   Tap checkbox to complete; swipe left to delete (with undo).
    *   Inline entry (no separate "Add" screen).
    *   Indicator showing who added/completed the item.
*   **Constraints:**
    *   No nesting, no categories.
    *   Completed items auto-clear after 24 hours.

### 7.4 Settings
*   Profile: Update display name & avatar.
*   Relationship: **Unpair** (requires confirmation; archived data becomes read-only or deleted).
*   Account: Log out.
*   Notification: Toggle "Nudge" notifications.

---

## 8. Technical Specification

### 8.1 Tech Stack (Mandatory)
*   **Package Manager:** pnpm
*   **Frontend:** React Native (Expo)
*   **Navigation:** Expo Router (File-based)
*   **Styling:** NativeWind (Tailwind CSS for Native)
*   **State Management:** Zustand
*   **Backend & Sync:** **Convex** (Mandatory for real-time and persistence)
*   **Persistence:** Convex + Client-side Cache
*   **Animations:** React Native Reanimated
*   **Haptics:** Expo Haptics

### 8.2 Data Schema (Conceptual)
| Table | Description |
| :--- | :--- |
| **Users** | `id`, `email`, `display_name`, `avatar_url`, `pair_id`, `last_active_at` |
| **Pairs** | `id`, `user1_id`, `user2_id`, `created_at` |
| **Nudges** | `id`, `sender_id`, `target_id`, `timestamp` |
| **ListItems** | `id`, `pair_id`, `creator_id`, `type` (grocery/todo), `text`, `is_completed`, `completed_at` |

### 8.3 Notification Strategy
*   **Partner Nudge:** "💕 [Name] is thinking of you." (Push notification)
*   **List Updates:** Silent background sync.

---

## 9. Visual & Interaction Design
*   **Visual Mood:** Warm, intimate, calm.
*   **Color Palette:**
    *   Primary: Soft Coral (`#F87171`) / Muted Rose
    *   Background: Off-white / Warm Gray (`#F5F5F4`)
    *   Text: Charcoal (`#292524`)
*   **Typography:** Rounded sans-serif (e.g., Quicksand or Lexend) for headers; clean sans-serif for body.
*   **Haptics:** Light confirmation on nudge and list completion.

---

## 10. Roadmap (Future)
*   **v1.1:** Custom list names, Dark Mode, Long-press nudge variations (Hug, Kiss).
*   **v2.0:** Shared calendar, Mood check-ins, Ephemeral photo sharing, iOS/Android Widgets.