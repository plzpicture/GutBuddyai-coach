
# GutBuddy — AI-Powered Gut Health Tracker

A mobile-first web app that helps users log meals, bowel movements, and symptoms, with simulated AI insights to identify food triggers and improve gut health.

## Design System — Soft & Playful
- **Primary**: Soft blue (#79ADDC) for headers, accents, and health elements
- **Dark text/contrast**: Charcoal (#333232) for text and dark elements
- **Backgrounds**: Light cream (#FFF8F0) and soft white
- **Secondary accents**: Soft pastels for charts and categories
- **Style**: Large rounded corners (16px+), soft drop shadows, playful emoji icons, bubbly button shapes, friendly typography
- **Mobile-first**: Designed for 375px screens, responsive to larger

## Phase 1: Foundation & Onboarding
- Bottom tab navigation with 5 tabs: Home 🏠, Log 📝, Insights 📊, AI Coach 🤖, Profile 👤
- 8-step onboarding flow with animated progress bar:
  1. Welcome screen with logo and tagline
  2. Name input
  3. Gender selection (card-style)
  4. Main goal picker
  5. Current symptoms multi-select
  6. Bowel frequency selection
  7. Reminder time picker
  8. Celebration screen with profile summary
- All data stored in localStorage and used throughout the app

## Phase 2: Home Tab
- Personalized greeting "👋 Hey [Name]!" with soft blue gradient header
- Circular Gut Score ring (0-100), color-coded: green 75+, yellow 50-74, red <50
- AI Recommendation card with a playful tip
- Today's nutrition summary: calories + 4 progress bars (carbs, protein, fat, fiber)
- Two large quick-action buttons: "📷 Log Meal" and "🚽 Quick Stool Log"
- 🔥 Streak counter badge

## Phase 3: Log Tab
- Toggle tabs at top for sub-sections:
  - **Meal Log**: Meal type tabs, photo upload placeholder, simulated AI analysis with loading animation, manual food entry, nutrition display, save button
  - **Stool Log**: Bristol Stool Scale visual selector (Types 1-7, Type 4 highlighted as ideal), time picker, symptom tag chips, notes, save button
  - **Daily Wellness**: 5-emoji mood picker, water intake tracker with +/- buttons, save button

## Phase 4: Insights Tab
- Weekly bar chart of daily gut scores with color coding and emojis
- Monthly calendar view with colored dots on logged days; tapping a day shows summary
- Monthly summary card: Good/Okay/Bad day distribution with progress bars and motivational message
- Food-Symptom Correlation card: top trigger foods with percentage badges
- "📋 Generate Doctor Report" button → formatted report page with date range, stats, Bristol chart, simulated PDF share

## Phase 5: AI Coach Tab
- Full-screen chat UI with bubble messages (AI on left, user on right)
- Personalized welcome message
- Horizontal quick-suggestion chips
- Simulated AI responses (10-15 varied gut health topics) with typing indicator
- Fixed bottom input bar with send button

## Phase 6: Profile Tab & Gamification
- Profile header: avatar, name, level badge, goal
- XP leveling system (Lv.1 🌱 Seedling → Lv.5 👑 Gut Master) with progress bar
- EXP from logging meals (+10), stool (+10), daily check (+5), weekly streaks (+20)
- Badges grid (6 badges, earned = colorful, locked = grayed)
- Settings list: notifications, language, dark mode, data export, privacy, help, logout (no pricing section)

## Technical Notes
- All data in localStorage, no backend
- Pre-populated mock data so charts and insights look alive from the start
- Smooth animations, skeleton loaders, friendly empty states
- No auth, no real AI, no payment processing
