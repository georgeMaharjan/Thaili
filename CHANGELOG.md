# Changelog

All notable changes to Thaili. Newest first. Each section is also the GitHub release note for that version.

## [Unreleased]

### Google Play

- A Google Play build (`bundleRelease -PplayStore`) that gets its updates from Play instead of GitHub. See docs/PLAY-STORE.md.

## [1.7.6] - 2026-12-19

### New

- Insights: Week and Month now have a second switch, This week / Last 7 days and This month / Last 30 days. Totals, comparisons, the spending chart and "Where it goes" all follow it, and tapping a category or account opens Transactions on exactly those days. Week now opens on This week, which starts on Sunday.

### Fixes

- Custom date range in Transactions: picking a To day earlier than From no longer replaces From. The two days are put in date order.
- The search field in Transactions no longer shows a second border around the box and its icon when you tap it.

## [1.7.5] - 2026-12-16

### New

- If SMS or notification access is off, Home shows a card that opens a short list of only the permissions still missing.
- Home remembers whether you collapsed the accounts list, even after closing the app.

### Look and feel

- More of the app reads in Nepali when you choose नेपाली: buttons, labels, empty screens and the add-transaction form.
- Easier to read: stronger borders on text fields, clearer chart bars, and slightly larger small Nepali text. Expense bars are striped, so they stand apart from income without relying on colour.
- Dark mode uses a clearer green for income and softer grey for secondary text.

### Fixes

- During setup, a bank that still needs its last four digits now has a field to type them in. Before, the account form asked for the digits but didn't show the field, so setup couldn't continue.
- With a large font size, the setup screens now scroll and keep their buttons at the bottom of the screen, so nothing is cut off. A scrollbar shows when there is more to see.

## [1.7.4] - 2026-12-13

### Fixes

- The Monthly budget screen no longer shows "Rs Rs" in front of the available and used amounts.
- Screen readers now announce the keypad's delete key instead of an unlabelled button.

### Look and feel

- The budget pace chart on Insights draws your spending in navy, keeping red for actions.

## [1.7.3] - 2026-12-11

### Fixes

- Your monthly expense goal now stays set when you reopen Thaili or restore a backup. Before, it was lost every time the app restarted.
- Category creation dates are kept when you back up and restore.

### Privacy

- The recent-apps screen no longer shows your balances or transactions. On Android 13 and later Thaili's preview is skipped; on older versions it shows blank.

### Backups

- Before saving a backup, Thaili checks that the file can be restored, so it never saves one it couldn't read back.
- Restoring rejects files that are too large or have out-of-range amounts, with a clear message for each problem. Files saved by an editor that adds a byte-order mark still restore.

## [1.7.2] - 2026-12-10

### New

- After an update, Thaili shows what's new in that version once, so you can see the latest features.

## [1.7.1] - 2026-12-10

### Fixes

- Thaili no longer keeps asking for the Alarms & reminders permission. Budget, weekly and bill notifications use normal timing and may arrive a few minutes late.
- Promotional notifications, such as wallet offers to win prizes, are no longer recorded as transactions or announced as "Money received". Promotions are recognised in Nepali and English.

### Look and feel

- The Total balance card is navy in light and dark themes, so red stays for actions.
- Added a brand guideline (docs/BRAND.md) for colour, type, logo and voice.

If a promotion was recorded as a transaction in 1.7.0, delete it from Transactions.

## [1.7.0] - 2026-12-09

### Insights

- Budget pace: a line of this month's spending against an even pace to your budget, projected to month end, with an On track or Heading over badge.
- The spending chart is a clean bar chart with gridlines, an average line and the peak day highlighted.
- Switch the chart to Income vs expenses to compare the last six months, with this month's savings rate.
- Where it goes: your top spending by category or account, with each one's share, change from last period and a tap through to its transactions.
- Regular bills: merchants you pay once a month at a steady amount, the usual amount and whether this month's payment has gone out.

### Notifications

- Budget alerts at 80% and 100% of the monthly budget, once each per month.
- A weekly summary every Saturday at 6 PM that opens Insights on the Week view.
- A reminder at 9 AM the day before a regular bill is usually paid.
- The Settings switch is now "Thaili notifications" and turns every Thaili notification on or off.

### Look and feel

- Every bank and wallet shows its own logo, bundled with the app; a monogram stands in where no logo is available.
- The Total balance card uses Thaili red, and cards share one border and shadow style.
- Choosing a bank or wallet when adding an account shows each option with its logo.

### Fixes

- Insights totals add up in paisa, so decimal amounts no longer drift.
- Removed unused code.

## [1.6.0] - 2026-12-08

### Borrowed and lent money

- Record money you borrowed or lent, with the person's name.
- Record repayments against an open loan or lend; a repayment can't exceed what is still owed.
- See every record, its progress and its linked transactions on the new Borrowed & lent screen, with a summary on Home.

### Transfers

- Link two transactions on different accounts as one transfer, from Add or from a transaction's type.
- Deleting or retyping one side of a transfer or loan turns the linked entries back into plain income or expense.

### Totals and insights

- Spending, income, budgets and insights count only income and expenses; loans, lending and transfers no longer inflate them.
- Insights shows the period's net flow, and weekly and monthly windows stop at today.
- Category rows in Insights use each category's own colour and icon.

### Categories

- Give a new category a colour (Classic, Pastel or Mono palette) and an icon.
- Search categories, and show all of them when the list is long.

### Accounts and setup

- Show institution logos on account rows; Home accounts start expanded.
- Setup is saved once you finish it, so an unfinished setup no longer blocks restoring a backup.
- Onboarding preselects six common categories.
- The app asks to unlock as soon as it returns to the foreground.

### Changes

- Remove the Needs review filter from Transactions.

## [1.5.0] - 2026-11-27

### Home and accounts

- Expand the Home balance card to see account balances without leaving Home.
- Open an account's detail screen directly from its balance row.
- Show savings accounts before spending accounts.
- Keep account management available from the expanded list.

### Privacy

- Cover the app with the Thaili mark in Android Recents.
- Keep app lock active when returning from the background.

### Cleanup

- Remove unused view-model values and imports.

## [1.4.9] - 2026-11-27

### Bank SMS import

- Choose the exact SMS sender for each selected bank. Thaili imports transactions only from those senders.
- Improve transaction amount and direction detection when messages also contain balances or fees.
- Avoid merging wallet entries when their transaction references conflict.

### Categories and accounts

- Add a category while entering or recategorizing a transaction.
- See category icons and colors in both category pickers.
- Keep bank and account type fixed while editing an existing account.

### Budget and notifications

- Round the daily spending allowance down so it does not exceed the remaining budget.
- Open the matching transaction from a transaction notification, or the recent list when there is no unique match.

### Privacy and app lock

- Show the Thaili mark over app content in the Android app switcher.
- Use one Unlock action with Android's biometric and device-credential fallback.

## [1.4.8] - 2026-11-27

### Updates and app access

- Check for, download, and start installing Android updates from inside Thaili. Android still asks you to confirm installation.
- Choose fingerprint or your phone PIN, pattern, or password when unlocking the app.
- App lock waits for your choice instead of opening an authentication prompt automatically.

### Accounts and categories

- Edit an account using its current balance, with account number and institution fields hidden when they are not needed.
- Browse more category icons, including icons for transfers, income, expenses, loans, and lending.
- Find the account screen from the Home balance card.

### Insights and Settings

- See income and expenses first, followed by budget use and top spending categories.
- Review savings and spending patterns in grouped sections, with a clearer budget progress bar.
- Find settings under Money plan, App & alerts, and Data & privacy.

### Daily review reminder

- Schedule the 9:00 review reminder without requesting Android’s exact-alarm access.

## [1.4.7] - 2026-11-24

- Pick an icon for each category; category colours are clearer in transaction lists.
- Removed default demo data and placeholders.

## [1.4.6] - 2026-11-23

- Fixed-amount and income-percentage budgets with monthly spending details.
- Savings goal and a compact budget summary on Home.
- Custom categories, category colours and filtering transactions by account.
- Better income and expense insights, transaction details and bank SMS selection.
- A daily 9:00 reminder to review insights and uncategorised transactions.

## [1.4.5] - 2026-11-18

- Monthly expense goal as a fixed amount or a percentage of income; Home shows spending over it as overspent.
- Reset all Thaili data from Settings after confirmation and phone authentication.

## [1.4.4] - 2026-11-11

- The Add new button is centred and raised on the bottom bar, with two tabs on each side.

## [1.4.3] - 2026-11-11

- Add new floats above the bottom navigation, and the four tabs share the bar equally.

## [1.4.2] - 2026-11-11

- Bank SMS controls moved to their own screen (Settings → Permissions → Bank SMS access).
- Reading bank and wallet alerts and sending Thaili's own alerts are separate, clearly named settings.

## [1.4.1] - 2026-11-11

- Clearer Settings layout for SMS and notification access, bank selection and missed-SMS recovery.

## [1.4] - 2026-11-11

- Choose which banks' SMS Thaili may read; message bodies are read only for selected banks.
- Settings shows SMS and notification-reading permissions.
- Check for missed bank SMS from the last 90 days.
- Removed Firebase, excluded app data from Android cloud backup, capped the notification replay buffer and added an offline English/Nepali privacy policy.

## [1.3] - 2026-11-08

- Export all data to a backup file, and restore it after a reinstall.
- Fixed the app closing while saving a backup.

## [1.2] - 2026-11-08

- Add wallets with just their balance, without a phone number.
- In-app updates from Settings → App update.

## [1.1] - 2026-11-08

- Notifications for received money and wallet loads, even while the app is closed.
- Wallet loads paired with the bank debit that funds them, so they aren't counted twice.
- Filter Insights between essential and optional spending; delete categories.

## [1.0] - 2026-11-07

- First public release.
