# Pro Shop Scheduler (mobile)

The phone app version of the Pro Shop schedule, built so **any golf course** can use it. It's separate
from The Quarry's website (golferup.golf) and uses its own database, so nothing here touches The Quarry's
live schedule.

- **Managers** create an account (email and password, confirmed by email), then answer a few questions: the course name, **how many shifts
  they run each day**, each shift's **name and time range** (and optionally whether it's an opening, mid
  or closing shift, and how many people it needs each weekday), and who's on the team. They get a
  6-letter course code to share.
- **Staff** create an account the same way, type the course code, and pick their name.
- Managers start a month, tap **Fill** to build it automatically (fair, nobody over 5 days a week, a fair
  mix of early and late shifts, days off respected), adjust any cell, and **Publish** it.
- Staff see **My shifts**, the **Day** and the **Month**, and send **Requests** (a day off or a swap) that
  managers approve.
- **Try the demo course** works without any account or database: a sample club with ten staff, on the
  phone only. Under More, the demo can switch between the manager's and a staff member's view.

Built with Expo (React Native), so one code base runs on iPhone and Android.

## Try it on your phone today (demo mode)

1. Install [Node.js](https://nodejs.org) (version 20 or later) if you don't have it.
2. In Terminal:
   ```sh
   cd ~/Code/proshop-scheduler-mobile
   npm install
   npx expo start
   ```
3. Install **Expo Go** from the App Store or Google Play, then scan the QR code Terminal shows
   (iPhone: with the Camera app). The app opens on your phone; tap **Try the demo course**.

Press `w` in Terminal to open it in a browser instead.

## Connect the real database (multi-course)

1. Create a **new** Supabase project (don't reuse The Quarry's), e.g. "proshop-scheduler".
2. SQL Editor → New query → paste all of `supabase/schema.sql` → **Run**. It's safe to run again.
3. Authentication → **Sign In / Providers** → Email: keep it on, with **Confirm email** on. The app uses
   email + password: people create an account, Supabase sends its standard **Confirm your signup** email,
   they tap the link, then sign in. Leave the email templates (Authentication → **Emails**) at Supabase's
   defaults.
4. Authentication → **URL Configuration** → **Redirect URLs** → add these, so the links in the emails
   open **this app** (its sign-in link screen, `app/auth.js`), not a website:
   - `proshopscheduler://**` (the installed app)
   - `exp://**` (Expo Go, while testing)

   Tapping **Confirm your mail** on the phone opens the app already signed in. "Forgot your password?"
   works the same way: the link opens the app, which asks for a new password. If someone taps the link
   on a computer instead, their email is still confirmed; they just sign in on the phone.
5. Supabase's built-in email only reaches your own Supabase team (about 2 emails an hour), which is fine
   for testing; connect a sending service (Authentication → **Emails** → SMTP settings, e.g. Resend)
   before other courses sign up.
6. Copy `.env.example` to `.env` and fill in the project URL and publishable key from
   Project Settings → API.
7. Restart `npx expo start`. The welcome screen now shows **Sign in** and **Create account**.

How the database keeps courses apart: every table has a `course_id`, and row-level security only lets
people see courses they belong to (`members`). Managers can change everything in their course; staff
only see published months, their team and their own requests. Joining happens through two functions
(`lookup_course`, `join_course`) so nobody can browse other courses.

## Putting it in the App Store and Google Play (later)

Use Expo's build service: `npx eas-cli@latest build` makes the iPhone and Android apps in the cloud
(no Xcode needed), and `npx eas-cli@latest submit` sends them to the stores. You'll need an Apple
Developer account ($99/year) and a Google Play developer account. The app id is set to
`golf.golferup.scheduler` in `app.json`; change it before your first store build if you want another.

## Where things are

| Path | What it is |
| --- | --- |
| `app/` | Screens (Expo Router: each file is a screen). `welcome`, `start`, `setup` (manager onboarding), `join` (staff), `(tabs)/` (My shifts, Month, Day, Requests, More), and pop-ups `cell`, `build`, `person`, `request-new`, plus `shifts` and `team`. |
| `src/lib/fill.js` | The fill engine. Works with any number of shifts and any times. |
| `src/lib/time.js` | Dates and times. |
| `src/data/api.js` | All data calls, with two backends: live (Supabase) and demo (on the phone). |
| `src/data/AppContext.js` | Who's signed in, the open course, its shifts, team and the month on screen. |
| `src/ui/` | Look and shared pieces: theme, buttons and fields, time picker, shift editor, month grid. |
| `supabase/schema.sql` | The multi-course database and its security rules. |
| `test/fill.test.mjs` | Fill checks on three different course setups (`npm test`). |

## Not in this first version yet

From the Quarry web app, still to bring over: weekly mixes (e.g. 2 opens, 1 mid, 2 closes) with extra
closes in turns, pair rules (never both off / opposite shifts), always-works days, requests entered ahead
by managers, events and event leads, shift times that change by month, Excel and calendar downloads.
Also planned: push notifications when a schedule is published or a request is answered, inviting
another manager, and billing.
