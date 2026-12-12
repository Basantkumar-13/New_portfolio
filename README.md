# Basant Yadav — Engineering Portfolio & Command Center

A high-performance personal portfolio, systems showcase, and developer command center built with React 19, Vite, Tailwind CSS v4, and Motion. Designed with an **Obsidian & Mint Glassmorphism** aesthetic, featuring physical spring dynamics, interactive modals, responsive navigation, and strict separation between UI and data.

---

## 1. Project Architecture & Folder Structure

The project follows a clean, modular, and beginner-friendly structure adhering to modern React engineering principles:

```text
new_portfolio/
├── backend/                     # FastAPI server for live GitHub & LeetCode telemetry
└── frontend/                    # React 19 + Vite application
    ├── public/                  # Static web assets
    │   └── assets/
    │       └── workspace-3d.png # 3D workspace graphic (Hero section)
    ├── src/
    │   ├── components/          # Modular, reusable UI components
    │   │   ├── analytics/       # Developer observability widgets (Charts, 1-year Heatmap, Cards)
    │   │   ├── common/          # Shared design system atoms
    │   │   ├── home/            # Home page domain sections
    │   │   ├── layout/          # Application frame & navigation
    │   │   └── projects/        # Engineering projects showcase
    │   ├── context/             # Global React contexts (ThemeContext)
    │   ├── data/                # Single sources of truth for static data
    │   ├── hooks/               # Custom hooks (useDeveloperAnalytics, useMediaQuery)
    │   ├── pages/               # Route-level page components
    │   ├── styles/              # Theme constants & motion physics
    │   ├── App.jsx              # Centralized route definitions & Suspense fallback
    │   ├── index.css            # Tailwind CSS v4 design tokens & custom variants
    │   └── main.jsx             # Application entry point
    ├── index.html
    ├── package.json
    ├── pnpm-lock.yaml
    └── vite.config.js           # Vite config with /api proxy -> http://127.0.0.1:8000
```

---

## 2. Pages & Component Composition

Each page component in `src/pages/` is responsible for composing its domain components and subscribing to centralized data:

| Route | Page Component | Composed Sections / Components | Primary Data Source |
| :--- | :--- | :--- | :--- |
| `/` | `Home.jsx` | `Hero`, `MetricsRow`, `AboutSection`, `FeaturedProjects` | `profile.js`, `analytics.js`, `projects.js` |
| `/skills` | `Skills.jsx` | `SectionHeader`, `TechLogo` | `skills.js` |
| `/projects` | `Projects.jsx` | `SectionHeader`, m run dev
`ProjectCard`, `ProjectModal` | `projects.js` |
| `/analytics` | `Analytics.jsx` | `StatsCard`, `ProgressChart`, `ActivityHeatmap`, `PlatformCard` | `analytics.js` |
| `/achievements` | `Achievements.jsx` | `SectionHeader`, Credential Cards | `achievements.js` |
| `/experience` | `Experience.jsx` | `SectionHeader`, Timeline Cards | `experience.js` |
| `/contact` | `Contact.jsx` | `SectionHeader`, Direct Channels, Form, `SocialLinks` | `profile.js` |
| `/about` | `About.jsx` | `AboutSection` | `profile.js` |

---

## 3. Routing Architecture

Routing is configured using **React Router v7**:
1. **Entry Point** (`src/main.jsx`): `<BrowserRouter>` is instantiated once at the root level, wrapping `<ThemeProvider>` and `<App />`.
2. **Centralized Route Declarations** (`src/App.jsx`):
   - All routes are lazy-loaded via `React.lazy()` and wrapped in `<Suspense fallback={<RouteLoadingFallback />}>` for optimal code-splitting and instantaneous initial page loads.
   - The primary route structure nests under `MainLayout`:
     ```jsx
     <Routes>
       <Route path="/" element={<MainLayout />}>
         <Route index element={<Home />} />
         <Route path="about" element={<About />} />
         <Route path="projects" element={<Projects />} />
         <Route path="skills" element={<Skills />} />
         <Route path="experience" element={<Experience />} />
         <Route path="analytics" element={<Analytics />} />
         <Route path="achievements" element={<Achievements />} />
         <Route path="contact" element={<Contact />} />
         <Route path="*" element={<NotFound />} />
       </Route>
     </Routes>
     ```
3. **Layout Rendering**: `MainLayout` hosts the persistent desktop `Sidebar`, top header (with resume download and theme toggle), mobile `MobileNavigation`, and renders active route content through `<Outlet />`.

---

## 4. Shared Component Architecture

- **`components/common/`**:
  - `Button.jsx`: Accessible button with primary/secondary/ghost variants and active tap feedback.
  - `Icons.jsx`: Vector SVGs for external brands (GitHub, LinkedIn, Twitter, YouTube).
  - `SectionHeader.jsx`: Standardized title block with category badge, heading, subtitle, and action slot.
  - `SocialLinks.jsx`: Circular social links connected directly to `profileData.socials`.
  - `TechLogos.jsx`: Authentic vector logos for all 25+ technologies across the platform.
- **`components/projects/`**:
  - `ProjectCard.jsx`: Displays a visually dominant 16:9 blueprint preview, status badge, technology chips with authentic logos, GitHub link, and Live Demo button.
  - `ProjectModal.jsx`: Full-screen accessible modal dialog featuring extended technical overview, checklist of key architectural capabilities, complete technology ecosystem, and action triggers.
- **`components/analytics/`**:
  - Modularized observability widgets ready for direct hydration from GitHub or LeetCode APIs without requiring frontend redesign.

---

## 5. Data Architecture & Separation of Concerns

All content and telemetry are decoupled from the presentation layer:
- `src/data/profile.js`: Personal bio, credentials, academic history (PSIT Kanpur), pillars, location, and social links.
- `src/data/projects.js`: Full systems specifications (Neuron, StepWise, Razorpay Clone, AI Content Creator, VaaniERP) including tags, key features, and live URLs.
- `src/data/skills.js`: Structured into 6 categories (Programming Languages, AI & ML, Generative AI, Frontend, Databases, Developer Tools) with zero artificial percentages.
- `src/data/achievements.js`: Verified milestones, issuer data, and credential dates.
- `src/data/experience.js`: Chronological career history and technical contributions.
- `src/data/analytics.js`: Home page summary metrics (`homeMetricsData`). Live telemetry on `/analytics` is fetched from FastAPI via `src/hooks/useDeveloperAnalytics.js`.

---

## 6. FastAPI Analytics Backend (`backend/`)

The `/analytics` dashboard connects to a Python FastAPI service under `backend/` that queries public GitHub and LeetCode APIs with 30-minute in-memory caching (`CACHE_TTL_SECONDS=1800`):

```text
backend/
├── app/
│   ├── main.py                      # FastAPI app, CORS, /api/health
│   ├── config.py                    # Settings loaded from backend/.env
│   ├── dependencies.py              # Shared TTLCache and service singletons
│   ├── routes/
│   │   ├── github.py                # /api/github/{profile,repositories,activity,contributions}
│   │   └── leetcode.py              # /api/leetcode/{overview,profile,solved,calendar,contest,recent-submissions}
│   ├── schemas/
│   │   ├── github.py                # Pydantic response models for GitHub
│   │   └── leetcode.py              # Pydantic response models for LeetCode
│   └── services/
│       ├── cache.py                 # Async-safe TTLCache (30-min default TTL)
│       ├── github_service.py        # GitHub REST + optional GraphQL client
│       └── leetcode_service.py      # Public LeetCode GraphQL client (no auth cookies)
├── .env.example                     # Sample backend environment file
└── requirements.txt                 # Frozen Python dependencies
```

### Environment Variables Setup

1. Copy the template file:
   ```bash
   cp backend/.env.example backend/.env
   ```
2. Configure variables in `backend/.env` (never commit `.env` and never expose tokens in React):
   - `GITHUB_USERNAME=BasantKumar-13`
   - `GITHUB_TOKEN=` *(Optional personal access token with `read:user` scope. Without it, public REST endpoints still work within GitHub's 60 req/hr unauthenticated limit, and `/api/github/contributions` falls back to GitHub's public contribution calendar (`source: "public_calendar"`, `requires_token: true`) while leaving commit/PR/issue/review breakdowns `null`. With it, rate limit increases to 5,000 req/hr and full GitHub GraphQL contribution breakdowns are enabled.)*
   - `LEETCODE_USERNAME=basant_yadvv` *(Uses public LeetCode GraphQL queries without authentication.)*
   - `CACHE_TTL_SECONDS=1800` *(30 minutes)*
   - `CACHE_MAX_ENTRIES=128` *(caps in-memory cache growth)*
   - `REFRESH_COOLDOWN_SECONDS=120` *(minimum cooldown between forced upstream refreshes)*
   - `ENABLE_API_DOCS=false` *(keeps `/docs`, `/redoc`, and `/openapi.json` disabled in production)*
   - `ALLOW_USERNAME_OVERRIDE=false` *(locks API routes to the configured profile usernames)*
   - `RATE_LIMIT_REQUESTS_PER_MINUTE=60` *(per-IP sliding-window limit on `/api/*`)*
   - `CORS_ORIGINS=http://localhost:5173,http://127.0.0.1:5173` *(set to your deployed `https://...` frontend origin before deploying)*

### Production Deployment Checklist
- Set `VITE_API_BASE_URL` when building `frontend/` (or configure a reverse-proxy rewrite for `/api/*` -> FastAPI, since `vite.config.js` proxy only runs in `vite dev`).
- Add `frontend/public/resume.pdf` before deploying so the **Download Resume** button serves your PDF.

### Starting the Backend

```bash
# Create virtual environment and install dependencies
python -m venv backend/.venv
backend/.venv/Scripts/pip install -r backend/requirements.txt

# Run FastAPI (http://127.0.0.1:8000)
backend/.venv/Scripts/uvicorn app.main:app --app-dir backend --host 127.0.0.1 --port 8000
```

---

## 7. Frontend Installation & Development Commands

### Prerequisites
- **Node.js**: `v18+` or `v20+`
- **Python**: `3.11+` (for FastAPI analytics backend)
- **Package Manager**: `pnpm` (recommended), `npm`, or `yarn`

### Setup
```bash
# Clone the repository
git clone <repository-url>
cd new_portfolio

# Install frontend dependencies
pnpm --dir frontend install
```

### Development Server
```bash
# Start Vite development server with /api proxy -> http://127.0.0.1:8000
pnpm --dir frontend run dev
```
The site will be available at `http://localhost:5173/`.

### Production Build & Preview
```bash
# Build optimized production bundle to frontend/dist
pnpm --dir frontend run build

# Preview production build locally
pnpm --dir frontend run preview
```

---

## 8. Verification & Build Quality

- **Zero Bundle Warnings**: Complete tree-shaking and module resolution with 0 errors.
- **TypeScript & React 19 Ready**: Adheres to modern React component composition.
- **Accessibility & Contrast**: Conforms to WCAG AA color contrast standards across both obsidian dark and light modes.
