# Be Closer AI

## Overview
Be Closer AI is a relationship conflict coaching application designed to help couples navigate disagreements more effectively. It provides AI-powered guidance, conflict analysis reports, and structured sessions to improve communication and de-escalation skills. The project aims to offer a comprehensive solution for relationship betterment, leveraging technology to provide accessible and personalized coaching, with a business vision to lead the market in AI-driven relationship support.

## User Preferences
I want iterative development.
I prefer detailed explanations.
Ask before making major changes.

## System Architecture

### UI/UX Decisions
The application features a premium "Be Closer AI" design system with:
-   **Typography**: Inter for body text, Playfair Display for headings, italic serif highlights via `.emotional-highlight` class.
-   **Colors**: Primary gradient #5A67FF → #7C3AED (indigo-to-violet), Teal #2FB8A6, Gold #F4B942. CSS variables for gradient-start/end, glass-bg/border.
-   **Glassmorphism**: `.glass-card` (backdrop-blur-16px, layered box-shadows, semi-transparent backgrounds). `.layered-shadow` and `.layered-shadow-lg` for depth.
-   **Motion**: Framer-motion page transitions (fade-up), staggered card entry, CSS keyframes (meter-glow, gradient-shift, shimmer, streak-pop, fade-up, float, pulse-ring).
-   **Haptics**: `client/src/lib/haptics.ts` provides vibrateLight, vibrateMedium, vibrateSuccess using navigator.vibrate.
-   **Home Screen Modules**: Relationship Pulse (emotional tone + stats), Weekly Heat Trend (7-day sparkline), AI Insight of the Day (rotating tips), Session Streak (flame badge), Quick Repair Buttons (3 micro-actions), Therapist Sync Status (linked badge).
-   **Personality System**: Dynamic greeting using partner names from coupleProfile, emotional tone mapping (calm/warm/tense/heated) based on avgDecibel, adaptive gradient colors.
-   **Navigation**: Glass-style bottom tab with gradient active indicators. Legal compliance screens and full internationalization (English and Hebrew, including RTL support) are implemented.

### Technical Implementations

#### Backend (`/server`)
-   **API Server**: Express.js.
-   **Database**: PostgreSQL with Drizzle ORM.
-   **AI Integration**: OpenAI for conflict analysis and live guidance.
-   **Shared Definitions**: Route definitions are shared between backend and frontend.

#### Database Schema
The database manages `users`, `coupleProfiles`, `sessions`, `conflictLogs`, `reports`, and `guidanceReports`.

#### AI Guidance System (Firebase Cloud Functions)
-   Handles AI interactions using `gpt-4o-mini` with structured JSON prompts/responses.
-   Supports "live_guidance" for real-time coaching and "end_report" for post-session summaries.
-   Uses Zod schema validation for data integrity.

#### Web Frontend (React + Vite)
-   Manages user authentication with Firebase email/password.
-   Features a dynamic home screen with personalized greetings, a relationship snapshot, and CTAs.
-   Includes screens for profile management, session history, and therapist sharing/dashboard.
-   A bottom navigation bar provides access to Home, History, Therapists, and Profile.
-   Risk flags trigger prominent crisis warnings.

#### Mobile App (`/mobile`) (React Native with Expo)
-   **State Management**: Zustand stores manage authentication, theme, session data, subscriptions, and i18n.
-   **Content Engine**: A remote JSON Content Engine with Zod validation and a three-tier fallback system (Firestore → AsyncStorage → built-in defaults) supports dynamic content like question banks, flows, and scoring rules. It handles bilingual content (English/Hebrew) and branching logic.
-   **HeatEngine**: A pure TypeScript module for real-time voice intensity analysis, utilizing EMA smoothing, hysteresis, and break triggers based on decibel thresholds (calm, rising, high, dangerous).
-   **HeatBandEngine**: Real-time intervention system layered on HeatEngine, detecting three heat bands (LOW, MID, HIGH) with EMA smoothing and hysteresis. It manages band-specific cooldowns and priority-based intervention selection.
-   **InterventionModal**: In-session UI for interventions, triggered by HeatBandEngine. Records responses to Firestore.
-   **SessionStore**: Zustand store for active sessions, managing Firestore writes, HeatEngine/HeatBandEngine integration, guided steps, and intervention tracking.
-   **ConflictSessionScreen**: Integrates real-time engines, dynamic content flows, intervention modals, and metrics.
-   **Subscription & Monetization**: Integrates RevenueCat for subscription management, trials, purchase/restore flows, and entitlement checks. Features premium gating for advanced features.
-   **Therapist Collaboration System**: Manages linking couples with therapists, sharing sanitized session summaries (Level 1) or patterns (Level 2), and therapist notes. Privacy is maintained by sharing only derived, clean data.
-   **Firestore Data Layer**: Uses TypeScript interfaces and typed CRUD functions for secure data interaction with Firestore.
-   **Security**: Firestore security rules enforce least-privilege access and data ownership.

#### Session Setup Flow
-   A 5-step pre-session wizard (topics, goals, avoids, needs, triggers) with dynamic content and optional context input.
-   Supports skipping setup and editing tags post-session.

### Feature Specifications
-   **Subscription Tiers**: Free (limited sessions, basic reports) and Premium (unlimited sessions, full reports, AI guidance, pattern analysis, therapist collaboration, session export).
-   **Internationalization**: Full support for English and Hebrew, including RTL layouts.
-   **Real-time Monitoring**: HeatMeter visualizes emotional intensity during conflict sessions.

## External Dependencies

-   **OpenAI**: For AI-powered conflict analysis and live guidance.
-   **PostgreSQL**: Primary database for the backend server, used with Drizzle ORM.
-   **Firebase**:
    -   **Firebase Authentication**: User authentication and session management.
    -   **Firebase Cloud Functions**: Hosts AI processing functions.
    -   **Firestore**: Primary database for the mobile application.
-   **Express.js**: Backend API framework.
-   **React/Vite**: Web frontend development.
-   **React Native/Expo**: Mobile application development framework.
-   **Zustand**: State management library for the mobile application.
-   **RevenueCat**: Subscription and monetization platform for iOS/Android in-app purchases and subscription lifecycle management.