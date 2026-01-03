# QuietRoute 🧘

A map-based navigation tool that prioritizes **sensory safety** over speed for users with anxiety, autism, or PTSD.

![QuietRoute Demo](https://via.placeholder.com/800x400?text=QuietRoute+Demo)

## Features

- **Stress-Aware Routing**: Automatically avoids high-stress areas like construction zones, loud traffic, and poorly lit paths
- **Adjustable Sensitivity**: Control how much to prioritize quietness vs distance
- **Community Reports**: Help others by reporting stressful areas
- **Visual Hotspot Map**: See stress hotspots color-coded by category and severity
- **Route Comparison**: Compare fastest vs quietest routes with detailed stats

## Tech Stack

- **Frontend**: Next.js 14 (App Router) + TypeScript + Tailwind CSS
- **Mapping**: Leaflet + React-Leaflet
- **Routing**: OpenRouteService API (server-side)
- **Database**: Supabase (PostgreSQL + Row Level Security)
- **Deployment**: Vercel

---

## Prerequisites

- Node.js 18+ and npm
- [OpenRouteService API Key](https://openrouteservice.org/dev/#/signup) (free tier available)
- [Supabase Account](https://supabase.com/) (free tier available)

---

## Local Development Setup

### 1. Clone and Install

```bash
git clone https://github.com/YOUR_USERNAME/quiet-route.git
cd quiet-route
npm install
```

### 2. Set Up Supabase

1. Create a new project at [supabase.com](https://supabase.com)
2. Go to **SQL Editor** and run the following SQL:

```sql
-- Create stress_hotspots table
CREATE TABLE stress_hotspots (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('noise', 'construction', 'crime', 'lighting', 'other')),
  severity INT NOT NULL CHECK (severity BETWEEN 1 AND 5),
  lat DOUBLE PRECISION NOT NULL,
  lng DOUBLE PRECISION NOT NULL,
  radius_m INT NOT NULL,
  source TEXT DEFAULT 'seed',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create user_reports table
CREATE TABLE user_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category TEXT NOT NULL CHECK (category IN ('noise', 'construction', 'crime', 'lighting', 'other')),
  severity INT NOT NULL CHECK (severity BETWEEN 1 AND 5),
  note TEXT,
  lat DOUBLE PRECISION NOT NULL,
  lng DOUBLE PRECISION NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable Row Level Security
ALTER TABLE stress_hotspots ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_reports ENABLE ROW LEVEL SECURITY;

-- Policies for stress_hotspots (public read only)
CREATE POLICY "Allow public read on stress_hotspots" 
  ON stress_hotspots FOR SELECT TO anon USING (true);

-- Policies for user_reports (public read and insert)
CREATE POLICY "Allow public read on user_reports" 
  ON user_reports FOR SELECT TO anon USING (true);

CREATE POLICY "Allow public insert on user_reports" 
  ON user_reports FOR INSERT TO anon WITH CHECK (true);
```

### 3. Seed Demo Data

Run this SQL to add sample hotspots for Chennai:

```sql
INSERT INTO stress_hotspots (name, category, severity, lat, lng, radius_m) VALUES
  ('Chennai Central Station', 'noise', 5, 13.0827, 80.2755, 200),
  ('T Nagar Shopping Area', 'noise', 4, 13.0418, 80.2341, 300),
  ('Koyambedu Bus Terminal', 'noise', 5, 13.0694, 80.1948, 250),
  ('Anna Salai Traffic', 'noise', 4, 13.0600, 80.2500, 150),
  ('Marina Beach Crowds', 'noise', 3, 13.0500, 80.2824, 400),
  ('Guindy Industrial Area', 'construction', 4, 13.0067, 80.2206, 300),
  ('OMR Tech Park Construction', 'construction', 4, 12.9500, 80.2400, 200),
  ('Metro Construction Nungambakkam', 'construction', 5, 13.0600, 80.2400, 150),
  ('Perungudi Signal Junction', 'construction', 4, 12.9600, 80.2450, 100),
  ('Besant Nagar Beach Road (Dim)', 'lighting', 4, 13.0000, 80.2700, 200),
  ('Adyar Underpass', 'lighting', 5, 13.0060, 80.2570, 100),
  ('Velachery Back Roads', 'lighting', 4, 12.9800, 80.2200, 250),
  ('Parrys Corner', 'crime', 4, 13.0900, 80.2880, 150),
  ('Egmore Station Area (Night)', 'crime', 4, 13.0785, 80.2604, 200),
  ('Tambaram Railway Crossing', 'other', 4, 12.9250, 80.1270, 150);
```

### 4. Get API Keys

1. **Supabase**: Go to Project Settings → API → Copy `Project URL` and `anon public` key
2. **OpenRouteService**: Sign up at [openrouteservice.org](https://openrouteservice.org/dev/#/signup) and get your API key

### 5. Configure Environment

Create `.env.local` file:

```bash
cp .env.example .env.local
```

Edit `.env.local`:

```env
ORS_API_KEY=your_openrouteservice_api_key
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key
```

### 6. Run Locally

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

---

## Deploy to Vercel

### 1. Push to GitHub

```bash
git init
git add .
git commit -m "Initial commit - QuietRoute"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/quiet-route.git
git push -u origin main
```

### 2. Import to Vercel

1. Go to [vercel.com](https://vercel.com) and sign in with GitHub
2. Click **"Add New Project"**
3. Import your `quiet-route` repository
4. **Before deploying**, add environment variables:
   - `ORS_API_KEY` = your OpenRouteService key
   - `NEXT_PUBLIC_SUPABASE_URL` = your Supabase URL
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` = your Supabase anon key
5. Click **Deploy**

### ⚠️ Important: Environment Variable Changes

If you update environment variables in Vercel after the initial deploy, you **must redeploy** for changes to take effect. Go to Deployments → click "..." on latest → Redeploy.

---

## How It Works

### Routing Algorithm

1. **Fetch Hotspots**: Query Supabase for stress hotspots in the route corridor
2. **Generate Candidates**: Request multiple routes from ORS using `avoid_polygons` to avoid high-severity hotspots
3. **Calculate Stress**: Sample points along each route and compute:
   - Hotspot proximity stress (0-3)
   - Road class heuristic stress (0-2)
   - Total capped at 5
4. **Score Routes**: `cost = distance_m × (1 + sensitivity × avgStress)`
5. **Return Results**: Both fastest and quietest routes with comparison stats

### Stress Model

- **Hotspot Stress**: `(severity/5) × (1 - distance/radius) × 3` when within radius
- **Road Stress**: Higher near main road corridors (heuristic)
- **Combined**: Capped at 5 per sample point

---

## Demo Area

The app is configured for **Chennai** metropolitan area:
- Bounding Box: `[80.05, 12.85, 80.35, 13.25]`
- Covers major areas: T Nagar, Anna Nagar, Adyar, Velachery, OMR, ECR, etc.
- Routes outside this area will show a friendly error message

To change the demo area, edit `lib/env.ts`:

```typescript
export const DEMO_CONFIG = {
  BBOX: [minLng, minLat, maxLng, maxLat],
  CENTER: { lat: centerLat, lng: centerLng },
  // ...
};
```

---

## Known Limitations

- **Demo Area Only**: Currently restricted to VIT Vellore campus
- **Heuristic Road Stress**: Uses simplified main road corridors, not actual road classifications
- **No Real-Time Data**: Hotspots are static/user-reported, not live feeds
- **Walking Mode Only**: Only supports pedestrian routing

---

## Future Improvements

- [ ] Real crime/construction data integration
- [ ] Street lighting data from municipal sources
- [ ] User accounts and personalized sensitivity profiles
- [ ] Multiple travel modes (cycling, driving)
- [ ] Time-based stress (rush hours, nighttime)
- [ ] Mobile app (React Native)

---

## Test Checklist

- [x] Start/end selection works (click map)
- [x] Quiet route differs from fast route when hotspots exist
- [x] Report submission inserts row and appears on map
- [x] ORS key not exposed in browser (check Network tab)
- [x] Deployed Vercel app works with environment variables

---

## License

MIT License - feel free to use for hackathons and projects!

---

Built with 💙 for people who need a quieter path.
