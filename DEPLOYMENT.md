# YourMart portfolio demo deployment

This deployment is configured for a **portfolio demonstration**, not commercial sales. Checkout is a simulator: it does not collect card details or charge money. Successful demo checkouts create orders with a `simulated` payment status and reserve stock in the demo database.

## 1. Deploy the backend to Render

1. Push this repository to GitHub and create a Render Blueprint from the repository root using `render.yaml`.
2. Set the prompted secret values:
   - `MONGO_URI`: a dedicated MongoDB Atlas database URI. Configure Atlas network access for Render; never use a production customer database for this demo.
   - `CORS_ORIGIN`: `https://your-mart-e-commerce-project.vercel.app`. Add any other production/preview origins as comma-separated values only when needed.
   - `BREVO_API_KEY` and `EMAIL_USER`: a verified Brevo sender is required for email OTP registration.
   - `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET`: required for product image uploads.
3. Keep the generated access/refresh token secrets private. Do not copy secrets into source files or commit a `.env` file.

The Blueprint explicitly enables the demo checkout in production using both `ENABLE_TEST_PAYMENTS` and `ALLOW_DEMO_CHECKOUT_IN_PRODUCTION`. Do not describe this as real payment processing.

## 2. Connect Vercel to Render

1. Create a Vercel project from the same repository and set its **Root Directory** to `frontend`.
2. Keep the Vite build command (`npm run build`) and output directory (`dist`).
3. After Render creates the API service, update the API rewrite destination in `frontend/vercel.json` from `yourmart-api.onrender.com` to the exact Render service hostname if it differs.
4. Do not set `VITE_API_BASE_URL` in Vercel. Production defaults to same-origin `/api` requests, which the Vercel rewrite proxies to Render and avoids relying on cross-site browser cookies.
5. Confirm Render's `CORS_ORIGIN` is `https://your-mart-e-commerce-project.vercel.app`, then redeploy the backend. A trailing slash is normalized.

For Vercel preview deployments, add each preview origin to `CORS_ORIGIN` only if you intend to use it. The API rejects unlisted browser origins.

## 3. Bootstrap the admin account (optional)

The production admin bootstrap is disabled unless explicitly enabled, and refuses to run if an admin already exists. To create the first admin, run `npm run seed:admin` from `Backend` in a trusted local shell connected to the demo database. Provide `MONGO_URI`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_USERNAME`, `ADMIN_PHONE_NUMBER`, and `ADMIN_ADDRESS` as uncommitted environment variables, plus `NODE_ENV=production` and `ALLOW_PRODUCTION_ADMIN_BOOTSTRAP=true`. Remove the bootstrap flag and temporary credentials immediately afterward.

Do not run `npm run seed:demo` against production; the script intentionally refuses production environments.

## 4. Verify the deployment

- Check `https://<render-service>.onrender.com/` returns `API running`.
- Open the Vercel site directly at `/`, `/infoproduct`, and `/dashboard` to verify SPA routing.
- Register using an email address you control, sign in, add a product to the cart, and complete a demo checkout.
- Confirm the resulting order is marked **Simulated — no payment processed** in the admin order details.
- Check product image upload only after Cloudinary is configured.

This repository contains demo seed data and a demo payment simulator. It is not ready to accept real orders or money.
