# QuietRoute 🧘

Sensory-safe navigation app that prioritizes **quiet, calm routes** for users with anxiety, autism, or PTSD.

## Features

| Core | Wellness | Accessibility |
|------|----------|---------------|
| 🗺️ Stress-aware routing | 🧘 Breathing exercises | ♿ Color blind modes |
| 🎚️ Adjustable sensitivity | 📊 Noise exposure log | 🔇 Reduced motion |
| 📍 Community reports | 🌤️ Weather widget | 🔆 High contrast |
| 🔄 Route comparison | 🕐 Time awareness | 🌙 Dark mode |

## Tech Stack

- **Next.js 14** + TypeScript + Tailwind CSS
- **Leaflet** for maps
- **OpenRouteService** for routing
- **Supabase** for database (optional)

## Quick Start

```bash
# Install
npm install

# Configure (create .env.local)
ORS_API_KEY=your_key_here

# Run
npm run dev
```

## Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `ORS_API_KEY` | ✅ Yes | [Get free key](https://openrouteservice.org/dev/#/signup) |
| `NEXT_PUBLIC_SUPABASE_URL` | ❌ No | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | ❌ No | Supabase anon key |

## Deploy to Vercel

1. Push to GitHub
2. Import to [Vercel](https://vercel.com)
3. Add `ORS_API_KEY` in environment variables
4. Deploy

## Database Setup (Optional)

Run in Supabase SQL Editor:

```sql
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

CREATE TABLE user_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category TEXT NOT NULL CHECK (category IN ('noise', 'construction', 'crime', 'lighting', 'other')),
  severity INT NOT NULL CHECK (severity BETWEEN 1 AND 5),
  note TEXT,
  lat DOUBLE PRECISION NOT NULL,
  lng DOUBLE PRECISION NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE stress_hotspots ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_reports ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public read" ON stress_hotspots FOR SELECT TO anon USING (true);
CREATE POLICY "Public read" ON user_reports FOR SELECT TO anon USING (true);
CREATE POLICY "Public insert" ON user_reports FOR INSERT TO anon WITH CHECK (true);
```

## Security

- ✅ Rate limiting on all endpoints
- ✅ Input validation & sanitization
- ✅ API keys server-side only
- ✅ OWASP best practices

## License

MIT
