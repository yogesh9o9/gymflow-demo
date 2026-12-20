# GymFlow · Gym membership manager

A full-stack demo for the front desk of a small gym. A member picks a plan and adds a photo. Staff can then record a payment, check the member in and see the updated figures on the dashboard.

**React · TypeScript · Vinext · Cloudflare Workers · D1 · R2**

![Iron Club demo artwork](public/club.webp)

## Try a two-minute walkthrough

The app starts with 128 fictional members. Use test details and the sample portrait. No WhatsApp account, payment gateway or API keys are needed.

1. Open **Dashboard → Open form**. Enter a fictional name and a test mobile number, choose **Quarterly**, then select **Use a sample photo** and finish registration.
2. Check that the new member appears as **Pending**. Simulate a ₹4,000 online payment, then open the profile to see the receipt and new expiry date.
3. Select **Check in**. Today's count increases by one. A second check-in for the same member on the same day is blocked.
4. Open **WhatsApp** and run `report`. Try `paid Rahul`, review the member and amount, then confirm the simulated cash payment. Run `report` again to see the change.
5. Use **Settings → Reset demo** to restore the sample data.

## Local setup

Use Node.js 22.13 or later and npm. In the project directory, run the following once.

```sh
npm ci
npm run build
npm run db:init
npm run dev
```

Open the local URL printed in the terminal. The build generates the configuration for the local D1 database. On later runs, start with `npm run dev`. The database and photo storage are emulated locally.

The QR code is generated in the browser from the running site's address. A localhost URL works only on the same device. Use **Open form** locally. A phone needs access to the host to scan the QR. Live camera capture requires permission and HTTPS or localhost. A file upload and a sample photo are also available.

## Design decisions

| Problem | Implementation |
| --- | --- |
| A renewal starts on the 31st | Calendar arithmetic clamps expiry to the last valid day of the target month. |
| Two dashboard tabs save changes at once | The API checks the stored revision on update. A stale edit gets a conflict response instead of overwriting newer changes. |
| A member wants to retake a selfie | The browser previews and crops the image. Submission stores the JPEG separately in R2. D1 keeps the photo reference. |
| A fee is paid before expiry | Renewal extends from the remaining paid term. A lapsed plan restarts from the payment date. |
| An owner needs a daily report | The dashboard calculates attendance in Indian Standard Time, splits monthly receipts into online and cash totals, and exports filtered records as CSV. |

## Code guide

- [Registration and camera](app/register.tsx) handles the three-step form, preview, consent and upload.
- [Club API](app/api/club/route.ts) handles validation, membership changes, daily check-ins and reminder simulation.
- [Membership rules](app/model.ts) calculates expiry, status and reports.
- [Dashboard](app/page.tsx), [charts](app/widgets.tsx) and [activity logs](app/logs.tsx) present the staff workflow.
- [Tests](tests/membership.test.mjs) cover date boundaries, membership states and reporting totals.

Run `npm test` for the business rules and `npx tsc --noEmit` for the TypeScript check.

## Demo boundaries

The payment buttons record simulated transactions. The WhatsApp outbox previews messages for opted-in members three days before expiry, on the expiry date and three days later. Reminder checks run when the app is open. There is no live delivery or background scheduler.

This repository contains fictional records and synthetic portraits. Local development uses a demo identity. Keep the development server private and use test data only. A production version would need trusted authentication, separate member and staff permissions, a photo retention policy, verified payment events and an approved messaging integration.
