# Toolshop mobile — exploratory session notes

Durable record of the exploratory work that the tests and AI rules in this repo are based on. Screens were read with
`adb shell uiautomator dump` on the emulator; the API was checked with `curl`. Throwaway `@example.com` users only.

## 1. Sessions

| Item     | Value                                                                                                                 |
| -------- | --------------------------------------------------------------------------------------------------------------------- |
| First    | 2026-12-12, ~23:00 UTC (2026-12-13 ~01:00 Kyiv): walkthrough of every screen, APK and backend check                   |
| Second   | 2026-12-13, ~09:50–10:00 UTC (11:50–12:00 Kyiv): drawer, Sign In, greeting; `POST /users/register` and `/users/login` |
| Third    | 2026-12-13, ~21:25–21:30 UTC (23:25–23:30 Kyiv): wrong password, Logout                                               |
| Accounts | A new user registered through the API for each check; no shared or seeded accounts                                    |
| Secrets  | No tokens or passwords recorded                                                                                       |

## 2. Environment and versions

- App: `io.testsmith.practicesoftwaretesting` 1.0.0 (versionCode 1), React Native + Expo SDK 53 + Hermes, minSdk 24,
  targetSdk 35, ABIs arm64-v8a and x86_64. The APK is downloaded by `npm run app:fetch` and checked against
  `APP_SHA256` from `.env.example`.
- Backend: the public API v4 `https://api-v4.practicesoftwaretesting.com`, hardcoded in the app. A local Docker backend
  would need a repackaged APK (the API URL is in `assets/app.config` and the Hermes bundle, cleartext HTTP is not allowed).
- Device: AVD `Toolshop_API_34_ARM64`, Android 14 (API 34), Google APIs, arm64, 1080×2400.
- Tooling: Appium 3.9.1, UiAutomator2 driver 8.7.3 (server 10.7.6), WebdriverIO 9.33.1, Node 22.

## 3. Sessions, auth and app state

- **No screen deep links.** The only URL scheme is Expo's `exp+practice-software-testing-mobile-app`, so a signed-in
  state is reached through the UI: drawer → Sign In.
- The token is kept on the device: after a force-stop and a relaunch the user is still signed in. Only clearing the app
  data (`mobile: clearApp`) gives a guest.
- `POST /users/login` → 200 `{"access_token", "token_type":"bearer", "expires_in":300}`; a wrong password →
  401 `{"error":"Unauthorized"}` (the web build of Toolshop answers with `message`, not `error`).
- `POST /users/register` needs a full profile as flat strings: `dob`, `address`, `city`, `state`, `country`,
  `postcode`. Without them → 422; a nested `address` object → 422 `The address field must be a string`.
  A weak password (`password123`) and digits in a name are accepted.
- After a successful login the app returns to the Products tab. Logout has no confirmation: the drawer closes and the
  current tab stays.
- **Shared database:** wiped about once an hour, right after the hour starts (seen 23:02–23:10 and 23:53–00:10 UTC on
  2026-12-12/13). A 401 for a user created minutes ago means a reset, not a test bug.

## 4. Locator map

React Native `testID` = Android `resource-id` **without** the package prefix, so the session needs the setting
`disableIdLocatorAutocompletion` (in `wdio.conf.ts`). Elements without a test id are found by `content-desc`
(accessibility id). Helpers: `byTestId()`, `byA11y()`, `byText()` in `test/helpers/selectors.ts`.

### Header and tabs

| Element                | `resource-id`                             | `content-desc`                            |
| ---------------------- | ----------------------------------------- | ----------------------------------------- |
| Drawer button          | `drawer-button`                           | `Open navigation drawer`                  |
| Cart                   | `cart-button`                             | `Cart`                                    |
| Cart badge (not empty) | `cart-quantity`                           | –                                         |
| Products / Rentals tab | `products-tab`, `rentals-tab` (icon text) | `…, Products`, `…, Rentals` on the parent |

### Products tab

| Element             | `resource-id`                                    | `content-desc`                           |
| ------------------- | ------------------------------------------------ | ---------------------------------------- |
| Filter and sort     | `filter-sort-button`                             | `Filter and sort`                        |
| Search              | `search-input`                                   | –                                        |
| Grid / list toggle  | `toggle-view-button`                             | `Switch to grid view`                    |
| List                | `product-list` (ScrollView)                      | –                                        |
| Card                | `product-item-<n>`                               | –                                        |
| Card details button | `product-details-<n>`                            | `View details for <name>`                |
| Title / price       | `product-title`, `product-price`                 | –                                        |
| Quantity            | `decrease-button`, `quantity`, `increase-button` | `Decrease quantity`, `Increase quantity` |
| Add to cart         | `add-to-cart-button`                             | `Add product to cart`                    |
| Favorite            | `favorite-button`                                | `Favorite this product`                  |

`product-title`, `product-price` and the buttons repeat in every card: find the card by `View details for <name>`,
then its children. `<n>` is a list position, not a product id.

### Drawer

An overlay `content-desc="Close drawer"` covers the screen while the drawer is open.

| State     | Items (`resource-id`, or `content-desc` when there is no id)                                                   |
| --------- | -------------------------------------------------------------------------------------------------------------- |
| Guest     | `nav-register`, `nav-sign-in`, `nav-contact`                                                                   |
| Signed in | `nav-welcome` (text `Hello, <first name>!`), `Home`, `Favorites`, `Invoices` (content-desc only), `nav-logout` |

### Sign In

| Element       | `resource-id`    | Notes                                                                    |
| ------------- | ---------------- | ------------------------------------------------------------------------ |
| Back          | `back-button`    | `content-desc="Go back"`                                                 |
| Title         | `header-title`   | text `Sign In`                                                           |
| Email         | `email-input`    | placeholder `you@example.com` is reported as the field's text when empty |
| Password      | `password-input` | `password="true"`                                                        |
| Field error   | `password-error` | `This field is required`                                                 |
| Server error  | `error`          | the `error` field of the API response as is (TM-001)                     |
| Login         | `login-button`   | `content-desc="Login"`                                                   |
| Register link | `go-to-register` | `content-desc="Create an account"`                                       |

The form moves up when the keyboard opens: element positions change between typing and tapping.

## 5. Launch and timing

- A cold start after clearing the app data takes 5–7 s to the first frame (`Displayed +5…7s` in logcat) and
  10–14 s until UiAutomator2 sees the rendered Products screen. `launchCleanApp` waits for the header (drawer
  button) with its own 30 s budget; the product list loads from the API after that.
  Every other wait keeps the global 10 s.

### Launch race (investigated 2026-12-14)

Symptom: rarely (about 1 launch in 40), the first wait after `launchCleanApp` failed with
`Timed out … waiting for the root AccessibilityNodeInfo`: there was no app window at all.

Mechanism, from logcat:

1. The app is stopped while its window is on screen (`terminateApp`, or the first force-stop inside `pm clear`), so
   Android starts the close animation of its window.
2. The second force-stop inside `pm clear` (`clearApp`) force-removes that activity while it still animates out:
   `Force removing ActivityRecord{… t212 f} isExiting`.
3. About 1.0 s later: `Destroy timeout of remove-task, attempt to kill Task{… #212}`. Android kills the processes of
   the package that are not attached to an activity yet.
4. If `activateApp` started the new process a few tens of milliseconds before that, it dies before it attaches:
   `Killing <pid> … remove task`, `failed to attach`, `Launch timeout has expired`. A process started earlier has already
   attached to its new task and survives (or is restarted), which is why the failure itself is rare while step 2 is not.

`dumpsys activity activities` does not show the pending removal (the task disappears from it 0.1–0.9 s after the stop,
before the timeout), so it cannot serve as a wait condition.

Measured on fresh sessions, counting step 2 (`isExiting` force-removals) in logcat:

| `launchCleanApp` variant                                          | Sessions | Step 2 seen |
| ----------------------------------------------------------------- | -------- | ----------- |
| `terminateApp` → `clearApp` → `activateApp` (before the fix)      | 30       | 16          |
| Same, window and transition animations off                        | 15       | 1           |
| Home → wait for background → `terminateApp` → `clearApp` → launch | 15       | 0           |
| Same without `terminateApp` (`clearApp` hit the Home animation)   | 15       | 1           |
| Animations off + Home → background → `terminateApp` → `clearApp`  | 30       | 0           |

The fix is the last row: `appium:disableWindowAnimation` in `wdio.conf.ts` and the Home step in `launchCleanApp`.
Without shell access the tests cannot see when a window animation ends, so this removes the cause instead of waiting for it.
After the fix: all specs 3 times each, 9 of 9 passed, no `isExiting` force-removal in logcat.

On API 26+ the driver turns animations off only through `am instrument --no-window-animation`: Android sets the three
scales to 0 while the UiAutomator2 server runs and restores window and transition afterwards, but leaves
`animator_duration_scale` at `0.0` (checked by sampling the settings before, during and after a session). The AVD is
for tests, so this is harmless; before exploring the app by hand, turn the animations back on:
`adb shell settings delete global animator_duration_scale`.

## 6. Bug registry

Severity: **High** — security or data loss; **Medium** — wrong behaviour a user can hit; **Low** — wrong status or
message with no further harm, cosmetic.

| ID     | Area    | Steps                                                                            | Expected                                                                           | Actual                                                                                                                 | Severity |
| ------ | ------- | -------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- | -------- |
| TM-001 | Sign In | Guest; a registered user; drawer → Sign In, correct email, wrong password, Login | The form stays open with `Invalid email or password` (as the web app, web AUTH-06) | The form stays open (correct), the error reads `Unauthorized`: the raw `error` field of `401 {"error":"Unauthorized"}` | Low      |

Covered by: TM-001 — AUTH-03 in `test/specs/auth/login.e2e.ts` (`it.skip`).

### To re-check before registering

Seen once in the first walkthrough; steps and results not re-verified yet, so they have no id:

- Registration through the UI shows success, but the user does not exist in API v4.
- The cart survives a logout.
- An expired session shows the raw `Unauthorized` with no way back to Sign In.
- Payment: switching to Credit Card keeps the bank fields; `/payment/check` accepts empty details.
- Invoice dates are shown in UTC without a time zone.
- The favorite state is not exposed to accessibility; the filter chip remove button has no label.
