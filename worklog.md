---
Task ID: 1
Agent: main
Task: Update Pakasir API integration to simplified configuration (PROJECT_SLUG + API_KEY only)

Work Log:
- Updated src/lib/pakasir.ts: Simplified config from 4 fields to 3 (project_slug, api_key, callback_url). Added project field to API request body.
- Updated src/lib/seed.ts: Replaced pakasir_merchant_id and pakasir_secret_key with pakasir_project_slug
- Updated src/components/AdminPanel.tsx SettingsTab: Changed from 4 fields to 3 fields with helpful descriptions
- Updated src/app/api/transaction/create/route.ts: Proper handling for Pakasir response format data.data.qr_url
- Updated src/app/api/pakasir/callback/route.ts: Support for order_id format, EXPIRED/CANCELLED statuses, duplicate prevention
- Migrated existing DB settings, preserved API key, set project_slug from old merchant_id
- Lint passes, dev server running, all APIs working

Stage Summary:
- Pakasir integration now uses simplified config: PROJECT_SLUG + API_KEY (callback_url optional)
- API request body includes project: PROJECT_SLUG as required by Pakasir
- Response properly handles nested data.data.qr_url format
- Webhook callback more robust with multiple status type support
