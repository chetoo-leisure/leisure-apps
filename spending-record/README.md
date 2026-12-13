# 🐧 正能量企鵝信用卡記帳本 (`spending-record`) — Sanitized Source Code

Google Apps Script (`Code.gs` + `Index.html`) & local helper scripts for the mobile-first **Koupen-chan Credit Card, RewardCash & Asia Miles Tracker**.

## ✨ Key Features
- **Automatic Statement Cut-Off Rollover & Monthly Archive**: Tracks dual credit cards with independent monthly cut-off days (e.g., 10th & 1st) and archives past statement cycles automatically.
- **Mobile-First Symbolic Koupen-chan UI**: Bottom 4-action dock (`影單 OCR`, `快記`, `同步 Gmail`, `對數`), top-right settings popover, APNG animated reactions, and Japanese audio cheers.
- **iPhone Apple Pay 1-Second Auto-Logging**: Supports an iOS `Shortcuts` (`When Wallet Card is Tapped`) `POST` write-only webhook endpoint.

## 🛡️ Privacy Notice
All real personal transaction histories (`penguin_db.json`, `initial_data.js`, `preview.html`), private Google Sheet IDs, and live Apple Pay webhook keys (`webhook_info.json`) are excluded via `.gitignore` and stored only inside your private Google Sheet (`App_Settings` tab).

## 🚀 Deployment (Google Apps Script)
1. Create a private Google Sheet and open **Extensions → Apps Script**.
2. Paste `Code.gs` and `Index.html`.
3. Deploy **Web App #1** (*Execute as: Me*, *Who has access: Only myself*) for your iPhone home-screen tracker.
4. (Optional) Deploy **Web App #2** (*Execute as: Me*, *Who has access: Anyone*) for the write-only iPhone Apple Pay Shortcut webhook (owner-only read guard in `doGet` blocks any read access, while `handleApplePayWebhook_` verifies your private `apple_pay_webhook_key` stored in `App_Settings`).
