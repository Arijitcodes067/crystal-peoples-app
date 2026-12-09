# Crystal People (Prototype)

Monthly performance check-ins for a 20-person team. Managers score each employee from 1 to 5 on
**Output Quality**, **Attendance** and **Teamwork** and write a comment. Employees see their score history
and feedback in a timeline. Built with **Next.js**, **Supabase** and **Google Gemini** (free tier).

## Where the AI helps

| Feature | Who uses it | What it does |
| --- | --- | --- |
| **Feedback coach** | Manager, while writing a review | Runs automatically on submit, or on demand with "Check with AI". It flags scores that contradict the comment (e.g. Teamwork 2/5 next to "great team player") and large unexplained changes from last month. It also rates how specific the comment is and offers a rewrite that uses only the manager's own facts. Anything missing becomes a `[placeholder]` for the manager to fill in, so the AI never invents feedback. |
| **3-month trend summary** | Manager and employee | A plain-English summary of the last 3 reviews with strengths, focus areas and one practical action for each weak or declining area. The trend numbers are computed in code, and the AI only explains them. Summaries are cached in Supabase until a review changes, to save the free quota. |
| **Ask about your team** | Manager | Plain-English questions such as "Who hasn't been reviewed this month?" or "Whose attendance has dropped?" The answer comes only from the review data, which is sent with the question along with pre-computed facts. |

Every AI feature has a rule-based fallback, so the app still works if the key is missing or the free quota runs out.

## Demo accounts

All accounts use the password **`crystal123`**.

| Username | Role |
| --- | --- |
| `priya` | Manager |
| `aarav`, `diya`, `rohan`, `ananya`, `vikram`, `sneha`, `kabir`, `meera`, `arjun`, `isha`, `nikhil`, `pooja`, `rahul`, `tanvi`, `siddharth`, `kavya`, `aditya`, `riya`, `farhan`, `neha` | Employees |

The seed data covers the three previous months, with 6 of the 20 people already reviewed this month. It includes
deliberate patterns to try: Diya is improving, Rohan's attendance is slipping, one of Kabir's comments
contradicts his teamwork score, and Rahul has strong output but weak teamwork.

## Setup

### 1. Supabase
1. Create a dedicated demo project at [supabase.com](https://supabase.com) with the Data API enabled.
2. Open **SQL Editor**, paste in [`supabase/schema.sql`](supabase/schema.sql) and run it.
3. Run [`supabase/seed.sql`](supabase/seed.sql) in a separate query. Re-running it resets every employee, review and cached summary in these tables.
4. Copy the **Project URL** from **Connect** and a server-side secret key from **Project Settings → API Keys**. A legacy `service_role` key also works.

### 2. Gemini API key (optional)
Create a key at [aistudio.google.com/apikey](https://aistudio.google.com/apikey) for generated feedback, trend summaries and free-form questions. The review workflow and pending-review question also work without a Gemini key.

### 3. Run locally with Node.js 24
```bash
cp .env.example .env.local   # then fill in the values
npm ci
npm run dev
```
Open http://localhost:3000.

### 4. Deploy to Vercel
Import the GitHub repo in Vercel or run `vercel link` from this folder with an authenticated Vercel CLI. Keep the Next.js preset and use the directory containing `package.json` as the root. Add these variables in the Vercel project's settings.

| Variable | Value |
| --- | --- |
| `SUPABASE_URL` | Supabase Project URL |
| `SUPABASE_SECRET_KEY` | Supabase secret key. For a legacy key, set `SUPABASE_SERVICE_ROLE_KEY` |
| `SESSION_SECRET` | Required in production. Generate with `openssl rand -hex 32` |
| `GEMINI_API_KEY` | Optional for the first deploy. Enables generated AI features |
| `GEMINI_MODEL` | Optional. Defaults to `gemini-3.5-flash-lite` |
| `DEMO_PASSWORD` | Optional. Defaults to `crystal123`. A custom password hides the quick-login buttons |

The [Supabase Marketplace integration](https://vercel.com/marketplace/supabase/supabase) can set the Supabase URL and secret key for you. Run the schema and seed on the dedicated database before deploying.

Deploy from the dashboard or run `vercel deploy --prod`. Sign in as `priya` to check that 6 of 20 employees are reviewed and try the pending-reviews question. Sign in as `rohan` to verify employee review history. Use the public demo credentials with the supplied sample data only.

## How it's built

- **Data:** the `reviews` table has one row per employee per month (`unique(employee_id, review_month)`), holding the three scores, the comment and timestamps. Saving a review for a month that already has one updates it. The `employees` table holds the hardcoded demo users, and `ai_summaries` caches the trend summaries.
- **Security:** all Supabase and Gemini calls run in server-side API routes, so neither key reaches the browser. Row Level Security is on with no policies, so the public anon key can't read anything. Login sets a signed, httpOnly cookie, and every route checks the role: employees can only read their own reviews.
- **AI:** `lib/ai.js` calls Gemini with a JSON response schema, so the output is structured and predictable. `lib/heuristics.js` holds the rule-based checks. They run first, their findings are passed to the AI as hints, and they also act as the fallback.

```
app/                 pages and API routes (api/login, api/reviews, api/ai/{check,summary,ask})
components/          UI: dashboards, review form with AI coach, timeline, chart, Ask box
lib/                 Supabase client, session cookie, AI client, rule-based checks, score maths
supabase/            schema.sql and seed.sql
```
