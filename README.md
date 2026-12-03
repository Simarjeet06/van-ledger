# Van Ledger

Daily expense, earnings and driver-salary records for the Amul van, replacing the
paper register. Built with Next.js 16, Supabase (Postgres, Auth, Storage) and
Tailwind, on free tiers only.

## Fleets

Each **fleet** is one vehicle (name, number plate, vehicle, route, notes). Drivers,
entries and fixed costs belong to a fleet, so more vans can be added later without
mixing up their money. Admins land on the **Fleets** page (every van with this
month's earnings, expenses and profit) and open a van to see its Dashboard,
Entries, Drivers, Fixed costs and Details.

## Roles

- **Admin** (papa, brother, cousin): sign up once with an allowed phone number.
  Full access to every fleet: dashboards, all entries (edit/delete), drivers,
  advances, fixed costs, van details.
- **Driver** (one van, Day or Night shift): account created by an admin with a PIN.
  Can only add expenses for their own van and shift, for today or yesterday.
  Income (payments received) is admin-only: drivers can neither add nor see it.

Everyone logs in with **phone number + password/PIN**. The role is read from the
account, and the app opens the matching screen.

## Setup

1. Create a free project at [supabase.com](https://supabase.com).
2. In **SQL Editor**, run `supabase/migrations/0001_init.sql`, then
   `supabase/migrations/0002_fleets.sql`.
3. Edit `supabase/seed_admins.sql` with the three admin phone numbers and run it.
4. Copy `.env.example` to `.env.local` and fill in the values from
   **Project Settings → API Keys**.
5. `npm install` then `npm run dev`, and open http://localhost:3000/signup.

## How the numbers work

- Every entry is tagged **Day**, **Night** or **Common** (EMI, insurance…).
- Diesel is counted under the shift that paid for it.
- **Substitute pay** is an expense on the shift it covered, and is taken off that
  regular driver's salary.
- **Driver balance** = monthly salary − substitute pay − advances − salary paid.
- **Monthly profit** = payments received − expenses − driver salaries, where each
  driver's salary is counted under their own shift, net of substitute pay (so a
  covered shift is never paid for twice).

## Security

Access rules are enforced in the database with row-level security, not just in
the UI. Every insert, edit and delete is written to `audit_log` with who did it.
Bill photos are compressed on the phone and stored in a private bucket.
