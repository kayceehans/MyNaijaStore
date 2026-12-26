# MyNaijaStore

## Setup
1. Create a Firebase project. Enable Email/Password auth, Firestore and Storage.
   Check current plan terms: Storage may require the pay-as-you-go (Blaze) plan.
2. `cp .env.example .env.local` and fill it in. The Firebase web values are under Project settings.
   `FIREBASE_SERVICE_ACCOUNT_KEY` is the service account JSON on one line. Keep it secret.
3. Publish `firestore.rules` and `storage.rules` in the Firebase console (allow the Storage-to-Firestore permission prompt).
4. `npm install && npm run dev`
5. Admin: register kazeem.hassan@outlook.com, click the verification email, then create Firestore
   document `users/{your uid}` with boolean `isAdmin: true`. Log out and in, then open /admin.
6. Deploy to Vercel or Netlify with the same variables. Add your domain under Firebase Auth authorized domains.
7. In ALATPay set the webhook URL to `https://YOUR-DOMAIN/api/webhooks/alatpay`.

## Test before going live
- Confirm the checkout script URL and `Alatpay.setup` options against your ALATPay dashboard docs.
- Send a sandbox payment. Confirm the signature header and encoding, the payload fields, and that
  `metadata.vendorId` comes back. Ignored events are logged.
- If possible, also verify each transaction with ALATPay's server-side requery API (not included).
- Check the rules: a pending, expired or suspended store must be unreadable when logged out.

## Data
`stores/{uid}` public store and subscription; `vendors/{uid}` private KYC; `slugs/{slug}` unique links;
`products`; `payments`; `users` admin flag.

Early renewals add 30 days to the remaining time.
