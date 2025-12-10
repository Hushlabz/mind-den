# Mind Den - AI-Powered Problem Solving App

An intelligent, personalized problem-solving app that generates mind-bending challenges to sharpen your cognitive abilities. Built for those who want to think like engineers at Google, Meta, Amazon, and NVIDIA.

## Features

### Authentication & Onboarding
- Email/password authentication via Better Auth
- Interactive onboarding questionnaire:
  - Occupation selection (Student, Developer, Trader, etc.)
  - Learning goals input
  - Interest areas selection (Blockchain, Trading, Programming, etc.)

### Main Dashboard
- Welcome message with user's name
- Three difficulty buttons: EASY (green), MEDIUM (orange), HARD (red)
- Stats display: Daily streak, Total problems solved, Accuracy rate
- Level progress bar with points tracking
- Quick access to Edit Profile

### Problem Generation
- AI-powered problem generation via Claude API (with elite-level interview question prompts)
- **Mind-bending, psychologically challenging problems** inspired by top tech company interviews (Google, Meta, Amazon, NVIDIA)
- Problems personalized based on user's selected interests
- Problem categories include:
  - Probability Paradoxes (Monty Hall variations, Birthday Problem)
  - Graph Theory & Network Analysis
  - Combinatorics & Counting Problems
  - Logic Puzzles with Constraints
  - Game Theory & Strategic Reasoning
  - Statistics & Bayesian Inference
  - Computational Complexity & Optimization
  - Trading & Risk Analysis
  - Blockchain & Distributed Systems
- Difficulty calibration:
  - **EASY**: Counter-intuitive but solvable with careful reasoning (Google L3 level) - +10 pts
  - **MEDIUM**: Multi-step logical chains, requires insight moment (Google L4-L5 level) - +25 pts
  - **HARD**: Multiple interlocking constraints, expert-level reasoning (Google L6+ level) - +50 pts
- All problems designed to **twist users psychologically, logically, and statistically** to improve cognitive ability, mental awareness, and problem-solving skills

### Problem Interface
- Clear problem statement display
- 2-minute countdown timer
- Progressive hints system (with point penalty)
- Skip option to generate new problems
- Answer submission with validation
- Detailed explanations on submission

### Problem History
- View all attempted problems
- Filter by difficulty (Easy/Medium/Hard)
- See correct/incorrect status
- Time taken and points awarded
- Tap to view full problem details

### Statistics & Analytics
- Total points and problems solved
- Current and best streak tracking
- Weekly activity chart
- Success rate by difficulty (Easy/Medium/Hard)
- Performance breakdown by topic

### Profile Management
- View and edit profile information
- Update interests and learning goals
- Sign out functionality

## Tech Stack

### Frontend
- Expo SDK 53 + React Native
- React Navigation 7 (Bottom Tabs + Native Stack)
- NativeWind (TailwindCSS)
- Zustand for state management
- React Native Reanimated for animations
- Lucide React Native for icons

### Backend
- Bun + Hono server
- Prisma ORM with SQLite
- Better Auth for authentication
- Claude API integration for AI problem generation

## Project Structure

```
/src
  /screens
    - HomeScreen.tsx        # Main dashboard with difficulty selection
    - OnboardingScreen.tsx  # User profile setup questionnaire
    - ProblemScreen.tsx     # Problem solving interface
    - ProblemDetailScreen.tsx # View problem history details
    - HistoryScreen.tsx     # Problem history with filtering
    - StatsScreen.tsx       # Statistics and analytics
    - ProfileScreen.tsx     # User profile view
    - EditProfileScreen.tsx # Edit profile settings
  /navigation
    - RootNavigator.tsx     # Navigation configuration
    - types.ts              # Navigation type definitions
  /state
    - appStore.ts           # Zustand store for app state
  /lib
    - api.ts                # API client
    - authClient.ts         # Auth client configuration

/backend
  /src
    /routes
      - profile.ts          # User profile API routes
      - problems.ts         # Problem generation & submission routes
    - index.ts              # Hono server setup
  /prisma
    - schema.prisma         # Database schema

/shared
  - contracts.ts            # Shared types and Zod schemas
```

## Database Models

### UserProfile
- User occupation, learning goals, interests
- Stats: total points, problems solved, streaks
- Difficulty-specific accuracy tracking
- Level progression (Beginner -> Expert)

### Problem
- Problem statement, correct answer, explanation
- Hints array
- User's answer and result
- Time taken, points awarded

## API Endpoints

### Profile
- `GET /api/profile` - Get user profile
- `POST /api/profile` - Create/update profile

### Problems
- `POST /api/problems/generate` - Generate new problem
- `POST /api/problems/submit` - Submit answer
- `POST /api/problems/skip` - Skip problem
- `GET /api/problems/history` - Get problem history
- `POST /api/problems/favorite` - Toggle favorite
- `GET /api/problems/stats` - Get user statistics

## Environment Variables

Add the following to your environment via the ENV tab:
- `ANTHROPIC_API_KEY` - Claude API key for AI problem generation (optional, falls back to sample problems)

## Design

- Dark theme with slate/indigo color palette
- Gradient backgrounds
- Card-based layouts
- Color-coded difficulty levels
- Smooth animations and haptic feedback
