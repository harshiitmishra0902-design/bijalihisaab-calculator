# BijliHisab — Chhattisgarh Meter & Bill Calculator

A product by **TeamZero9** (Founder & CEO: **Harshit Mishra**) · Developed by **Harshit Mishra**.

## Project Structure
- **Frontend**: `index.html`, `styles.css`, `auth-splash.css`, `app.js`, `auth-splash.js`, `tariff.js`, `assets/bijlihisab-logo.jpg`
- **Backend**: `server.js` (Node.js server + `/api/health` and `/api/bills` REST endpoints)
- **Supabase**: `supabase-config.js` (client keys) and `supabase/schema.sql` (Postgres `bills` table + RLS policies)

## Run in VS Code
1. Open the `cg-bill-calculator` folder in VS Code.
2. Open the integrated terminal (`Ctrl + \``) and run:
   ```bash
   npm start
   ```
3. Open `https://bijlihisab-pi.vercel.app/` in your browser.

## Connect Supabase (Optional for Live Email OTP)
1. Paste your Supabase **Project URL** and **Anon Key** into `supabase-config.js`.
2. Run `supabase/schema.sql` in your Supabase **SQL Editor**.
3. Under **Authentication → Email Templates**, add `{{ .Token }}` to **Confirm signup** and **Reset password**.
