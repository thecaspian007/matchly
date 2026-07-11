# ⚽ FIFA World Cup 2026 Predictor

Predict FIFA World Cup 2026 match scores, earn points for accuracy, and climb the leaderboard. Challenge your friends in the ultimate football prediction game!

## 🌟 Features

- **Score Predictions** — Predict exact match scores with +/- controls
- **Smart Scoring** — Exact match = 10pts, proximity-based scoring using Manhattan distance
- **Live Leaderboard** — Daily, weekly, monthly, and all-time rankings
- **Country Flags** — Real flags for all 48 participating nations
- **Prediction Windows** — Open 10 hours before kickoff, locked at match start
- **One prediction per match** — No changes allowed after submission
- **Responsive Design** — Works on desktop and mobile browsers

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | Next.js 14 (App Router), TypeScript, Vanilla CSS |
| Backend | Next.js API Routes |
| Database | Supabase (PostgreSQL) |
| Auth | Custom JWT (jose + bcryptjs) |
| Match Data | WorldCup26.ir API |
| Flags | flagcdn.com |
| Hosting | Vercel |

## 🚀 Getting Started

### Prerequisites
- Node.js 18+ and npm
- A [Supabase](https://supabase.com) account (free tier)
- WorldCup26.ir API token (see below)

### 1. Clone and Install

```bash
git clone <your-repo-url>
cd fifa-world-cup-prediction
npm install
```

### 2. Set Up Supabase

1. Go to [supabase.com](https://supabase.com) → Create a new project
2. Go to **SQL Editor** → Paste the contents of `supabase-schema.sql` → Run
3. Go to **Settings > API** → Copy:
   - Project URL → `NEXT_PUBLIC_SUPABASE_URL`
   - `anon` public key → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `service_role` secret key → `SUPABASE_SERVICE_ROLE_KEY`

### 3. Get WorldCup26.ir API Token

```bash
curl -X POST https://worldcup26.ir/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name": "Your Name", "email": "you@email.com", "password": "your_password"}'
```

Copy the `token` from the response.

### 4. Configure Environment

Edit `.env.local` with your values:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
JWT_SECRET=any_random_secret_string
WORLDCUP_API_TOKEN=your_worldcup_api_token
```

### 5. Run Locally

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

## 🌐 Deploy to Vercel

### Step-by-step:

1. **Push to GitHub:**
   ```bash
   git init
   git add .
   git commit -m "Initial commit: FIFA WC 2026 Predictor"
   git remote add origin <your-github-repo-url>
   git push -u origin main
   ```

2. **Import to Vercel:**
   - Go to [vercel.com/dashboard](https://vercel.com/dashboard)
   - Click **"Add New Project"** → Import your GitHub repo

3. **Add Environment Variables:**
   In the Vercel project settings, add these environment variables:
   | Variable | Value |
   |----------|-------|
   | `NEXT_PUBLIC_SUPABASE_URL` | Your Supabase project URL |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Your Supabase anon key |
   | `SUPABASE_SERVICE_ROLE_KEY` | Your Supabase service role key |
   | `JWT_SECRET` | Any random secret string |
   | `WORLDCUP_API_TOKEN` | Your WorldCup26.ir JWT token |

4. **Deploy!**
   - Click **Deploy** — Vercel auto-builds and gives you a URL like `your-app.vercel.app`
   - Share this URL with your friends!

## 📊 Scoring System

| Scenario | Points |
|----------|--------|
| Exact score match | **10** |
| Off by 1 goal total | 7 |
| Off by 2 goals total | 6 |
| Off by 3 goals total | 5 |
| Off by 4 goals total | 4 |
| Off by 5 goals total | 3 |
| Off by 6 goals total | 2 |
| Off by 7 goals total | 1 |
| Off by 8+ goals total | 0 |

**Formula:** `points = max(0, 8 - manhattan_distance)` where `distance = |pred_home - actual_home| + |pred_away - actual_away|`

## 📁 Project Structure

```
src/
├── app/
│   ├── api/
│   │   ├── auth/register/route.ts    # User registration
│   │   ├── auth/login/route.ts       # User login
│   │   ├── matches/route.ts          # Match fixtures proxy
│   │   ├── predictions/route.ts      # Prediction CRUD
│   │   ├── leaderboard/route.ts      # Leaderboard rankings
│   │   └── scores/evaluate/route.ts  # Score evaluation
│   ├── fixtures/page.tsx             # Match fixtures
│   ├── predict/[matchId]/page.tsx    # Prediction UI
│   ├── leaderboard/page.tsx          # Leaderboard
│   ├── profile/page.tsx              # User profile
│   ├── register/page.tsx             # Registration
│   ├── login/page.tsx                # Login
│   ├── page.tsx                      # Landing page
│   ├── layout.tsx                    # Root layout
│   └── globals.css                   # Design system
├── components/
│   └── Navbar.tsx
├── context/
│   └── AuthContext.tsx
└── lib/
    ├── supabase.ts                   # Supabase client
    ├── auth.ts                       # JWT utilities
    ├── worldcup-api.ts               # WorldCup API client
    ├── scoring.ts                    # Scoring engine
    └── country-codes.ts              # FIFA → ISO code map
```

## 📄 License

MIT
