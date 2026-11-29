# SITA Tour & Travels

Responsive travel and tourism website with serverless API integrations.

## Website features
- Responsive navigation, destinations, packages and itineraries
- Booking request form with server-side email notifications
- Google Maps destination pins and driving directions
- Gemini-powered AI travel assistant
- Live destination weather from Open-Meteo
- Currency conversion from Frankfurter

## Deploy (required for API features)
This project uses Vercel serverless functions in the `/api` folder.

1. Import this GitHub repository into Vercel.
2. Deploy the project using the default settings (static HTML at the root and serverless functions in `/api`).
3. Add the environment variables below in Vercel Project Settings → Environment Variables.
4. Redeploy after adding or changing environment variables.

## Environment variables

Copy the names from `.env.example` into Vercel. Add actual values only in Vercel, never in GitHub.

| Variable | Required for | Notes |
|---|---|---|
| `GOOGLE_MAPS_BROWSER_KEY` | Google Maps | Browser key; restrict by HTTP referrer to your deployed domains and restrict API access to Maps JavaScript API. Enable billing in Google Cloud. |
| `GEMINI_API_KEY` | AI travel assistant | Secret key from Google AI Studio. Used only by `/api/gemini`. |
| `GEMINI_MODEL` | AI travel assistant | Optional; defaults to `gemini-2.5-flash`. |
| `RESEND_API_KEY` | Booking emails | Secret key from Resend. |
| `SITA_BOOKING_EMAIL` | Booking emails | Inbox that receives new booking requests. |
| `SITA_FROM_EMAIL` | Booking emails | Sender address/domain verified in Resend. |

## API endpoints
- `GET /api/config` — returns the public Maps browser key only.
- `POST /api/gemini` — sends a customer question to Gemini without exposing the key.
- `POST /api/bookings` — validates a booking request and sends a request receipt to the customer and a notification to SITA.

## External services
- Google Maps Platform: API key, billing account and referrer/API restrictions required.
- Gemini API: API key required; usage quotas and billing depend on the Google AI Studio plan.
- Open-Meteo: no key is required for non-commercial use; review its terms and attribution requirements before commercial use.
- Frankfurter: no API key is needed for the public exchange-rate endpoint; rates are indicative and are not a bank/payment quote.
- Resend: API key and verified sender domain/address required.

## Important production notes
- The booking endpoint sends email notifications; it does **not** create a persistent booking database, take payment, or confirm availability. A database (for example, Supabase or PostgreSQL) and a real booking/payment workflow are still needed for production bookings.
- Add server-side rate limiting and bot protection (for example, Cloudflare Turnstile) before publicly advertising the booking and AI endpoints. Monitor API quotas and set spending limits.
- Do not put Gemini or Resend secrets in `index.html`, client-side JavaScript, or committed files.
- The Google Maps key is visible in the browser by design; protect it with website referrer restrictions and API restrictions.
- Test the deployed site over HTTPS. Opening `index.html` directly with `file://` will not run the `/api/*` serverless endpoints.

## Run locally
For the full API experience, deploy to Vercel or use Vercel CLI locally. Opening `index.html` directly only displays the static page; API-backed features require the serverless endpoints.

**Project:** SITA Tour & Travels (website currently branded Wanderly Travel).
