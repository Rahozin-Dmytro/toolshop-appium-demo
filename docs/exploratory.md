# Toolshop mobile — exploratory session notes

Durable record of the exploratory work that the tests and AI rules in this repo are based on. Screens were read with
`adb shell uiautomator dump` on the emulator; the API was checked with `curl`. Throwaway `@example.com` users only.

## 1. Sessions

| Item     | Value                                                                                                                               |
| -------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| First    | 2026-12-12, ~23:00 UTC (2026-12-13 ~01:00 Kyiv): walkthrough of every screen, APK and backend check                                 |
| Second   | 2026-12-13, ~09:50–10:00 UTC (11:50–12:00 Kyiv): drawer, Sign In, greeting; `POST /users/register` and `/users/login`               |
| Third    | 2026-12-13, ~21:25–21:30 UTC (23:25–23:30 Kyiv): wrong password, Logout                                                             |
| Fourth   | 2026-12-13 ~23:38 – 2026-12-14 ~00:00 UTC (01:38–02:00 Kyiv): catalog — search, Filter & Sort, details; API v4; web bug cross-check |
| Fifth    | 2026-12-14, ~12:00–13:25 UTC (14:00–15:25 Kyiv): cart — add, quantity, remove, restart, sign-in/out, app storage; web bug check     |
| Sixth    | 2026-12-14, ~15:38–15:40 UTC (17:38–17:40 Kyiv): checkout — order, payment check, API v4 orders                                     |
| Seventh  | 2026-12-14, ~17:07–17:15 UTC (19:07–19:15 Kyiv): account — Invoices, invoice details, Favorites, the heart; API v4; web bug check   |
| Accounts | A new user registered through the API for each check; no shared or seeded accounts                                                  |
| Secrets  | No tokens or passwords recorded                                                                                                     |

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
- The session is the store `user-storage` in the app's AsyncStorage: `{token, user, error, invoices, favorites}`
  (version 0), the token being the JWT of `POST /users/login` and `user` the profile of `GET /users/me`. A session
  written there makes the app greet the user, but its requests get 401 although the token is valid (`GET /users/me`
  with it: 200; 2026-12-14), so tests sign in through the UI. After a real sign-in and a restart the requests work.
- **Shared database:** the users are wiped every hour at about :02 UTC. Measured 2026-12-14/15 by signing in a probe
  user every 30 s: it worked at 23:01:23 and got 401 at 23:02:28, worked at 00:01:48 and got 401 at 00:02:18. After the
  wipe the API can be down for a while: connection errors, then `HTTP 500`, at 00:08:16–00:09:40, back at 00:09:40.
  Short outages come at other minutes too: connection errors at 22:54:58 and 23:00:32 (one probe each), and an empty
  catalog (200 with no products) at 22:14:39 that failed CAT-06 in CI. A 401 for a user created minutes ago means a
  wipe, not a test bug. During a wipe the Sign In form can also answer `Login failed: invalid response from server`
  (2026-12-14 ~12:09 UTC; the same login worked a minute later). CI starts its shards only between :10 and :45
  (`scripts/wait-outside-db-reset.sh`); the outages at other minutes cannot be avoided, and the Allure report groups
  such failures under the category `Shared API down or reset` (`allurerc.mjs`).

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

| Element             | `resource-id`                                    | `content-desc`                                                        |
| ------------------- | ------------------------------------------------ | --------------------------------------------------------------------- |
| Filter and sort     | `filter-sort-button`                             | `Filter and sort`                                                     |
| Search              | `search-input`                                   | –                                                                     |
| Grid / list toggle  | `toggle-view-button`                             | `Switch to grid view`                                                 |
| List                | `product-list` (ScrollView)                      | –                                                                     |
| Card                | `product-item-<n>`                               | –                                                                     |
| Card details button | `product-details-<n>`                            | `View details for <name>`                                             |
| Title / price       | `product-title`, `product-price`                 | –                                                                     |
| Quantity            | `decrease-button`, `quantity`, `increase-button` | `Decrease quantity`, `Increase quantity`                              |
| Add to cart         | `add-to-cart-button`                             | `Add product to cart`                                                 |
| Favorite (heart)    | `favorite-button`                                | `Favorite this product` in both states (TM-018); disabled for a guest |

`product-title`, `product-price` and the buttons repeat in every card: find the card by `View details for <name>`,
then its children. `<n>` is the API product id (v4 ids are integers: `product-item-9` is Thor Hammer), not a list
position; cards stay in the order of the answer.

| Element / state          | `resource-id`                  | Notes                                                                    |
| ------------------------ | ------------------------------ | ------------------------------------------------------------------------ |
| Clear search             | `clear-search-button`          | `content-desc="Clear search"`; only while the box has text               |
| Nothing found            | `empty-product-list`           | text `No products found :(`                                              |
| End of the list          | `end-of-product-list`          | footer after the last loaded card                                        |
| Cards on screen          | `product-title` (one per card) | UiAutomator reports only the cards in the visible part of `product-list` |
| Rental found by a search | –                              | card with `product-price` `$153.50 per hour` (TM-002)                    |

### Filter & Sort (modal)

No test ids except the close button. Each dropdown opens with a search box focused, so the keyboard comes up and the
modal moves; while the keyboard is up, the first tap on an option only closes the keyboard.

| Element                     | Locator                                                                                                               |
| --------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| Close                       | `close-filter-sort` (`content-desc="Close filter and sort"`)                                                          |
| Dropdowns                   | text `Select Sorting Option`, `Select Categories`, `Select Brands`; after a choice `… (1 selected)`                   |
| Sort options                | `content-desc` = label: `Name (A-Z)`, `Name (Z-A)`, `Price (Low-High)`, `Price (High-Low)`                            |
| Category options            | `Hammer`, `Hand Saw`, `Wrench`, `Screwdriver`, `Pliers`, `Grinder`, `Sander`, `Saw`, `Drill` (no parents, no `Other`) |
| Brand options               | `Brand name 1`, `Brand name 2`                                                                                        |
| Chosen option (open list)   | `content-desc` becomes `<label>, <check glyph>`                                                                       |
| Submit (categories, brands) | `content-desc="Submit"`; sorting takes one option and closes by itself                                                |
| Chosen values               | chips with the label as text and a remove button whose `content-desc` is an icon glyph (TM-005)                       |
| Apply                       | `content-desc="APPLY"`                                                                                                |

### Product details (modal)

| Element      | `resource-id`                                    | Notes                                                                                      |
| ------------ | ------------------------------------------------ | ------------------------------------------------------------------------------------------ |
| Close        | `close-button`                                   | `content-desc="Close product details"`                                                     |
| Title, price | `product-title`, `product-price`                 | same ids as the cards; the cards are not in the tree while the modal is open               |
| Image        | –                                                | `content-desc="<name> product image"`                                                      |
| Description  | `product-description`                            | the API `description` in full                                                              |
| Quantity     | `decrease-button`, `quantity`, `increase-button` |                                                                                            |
| Add to cart  | `add-to-cart-button`                             | `content-desc="Add to Cart"`; enabled even with `stock: 0` (TM-004)                        |
| Favorite     | `favorite-button`                                | `Add to favorites`, after the tap `Remove from favorites` (once `POST /favorites` answers) |

### Cart

Opened by `cart-button` in the header. The header of the cart screen is native: `Navigate up` (back arrow) and the
title `Cart`.

| Element             | `resource-id`                                    | Notes                                                                                                           |
| ------------------- | ------------------------------------------------ | --------------------------------------------------------------------------------------------------------------- |
| Empty state         | `empty-cart`                                     | text `Your cart is empty`, below it `Browse the store and add some tools.` (no id)                              |
| Swipe hint          | `swipe-hint`                                     | text `Swipe an item left to remove it`                                                                          |
| Line                | –                                                | `content-desc` `<name>, <quantity>, <line price>`; a rental `<name>, Item for rent, 1, …`                       |
| Line content        | `cart-item`                                      | inside the line: `product-name`, `rental-text` (`Item for rent`), `item-total-price`                            |
| Line quantity       | `decrease-button`, `quantity`, `increase-button` | `Decrease Quantity`, `Increase Quantity` (capital Q, unlike the cards); `-` at 1 stays enabled and does nothing |
| Remove              | `remove-cart-item-<product id>`                  | `content-desc="Remove from cart"`, text `Remove`; under the line until the line is swiped left                  |
| Item count          | –                                                | text `<n> item(s)` next to the total                                                                            |
| Total               | `total-price`                                    | e.g. `$40.31`                                                                                                   |
| Proceed to Checkout | `proceed-button`                                 | `content-desc="Proceed to Checkout"`; not shown for an empty cart                                               |
| Badge (header)      | `cart-quantity`                                  | sum of the quantities, `99+` above 99; the cart button reads `Cart with <n> item(s)`                            |

The line, `cart-item` and their children are a real subtree, so a line's elements are found inside the line found by
its label. Product cards are not: `product-item-<id>` has no children and the title, quantity and Add to Cart of all
cards are siblings under one group, so a card's own buttons cannot be scoped to it. In the product details the ids are
unique; there `-` is disabled at 1, and Add to Cart adds the chosen quantity and closes the details.

### Checkout

Cart → Proceed to Checkout opens the Sign In step, then Address, then Payment; each has the native back arrow
`Navigate up`. Every step's main button has the id `proceed-button` (cart, Sign In step, Address): wait for the next
screen's own element.

| Step    | Element   | `resource-id`                                                                   | Notes                                                                                                                                                           |
| ------- | --------- | ------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Sign In | guest     | `email-input`, `password-input`, `login-button`, `go-to-register`               | title `Sign in to continue`, `We need an account to process your order.`                                                                                        |
| Sign In | signed in | `nav-welcome`, `proceed-button`                                                 | `You're signed in`, `Hello <first name>, ready to checkout?`, `Proceed to Checkout`                                                                             |
| Address | fields    | `address-input`, `city-input`, `state-input`, `country-input`, `postcode-input` | filled from the profile; an empty field reports its placeholder (`123 Main St`) as text                                                                         |
| Address | error     | `address-input-error`                                                           | `This field is required` (only the street was checked)                                                                                                          |
| Address | continue  | `proceed-button`                                                                | `Continue to Payment`                                                                                                                                           |
| Payment | total     | –                                                                               | text `Order total: $14.15`                                                                                                                                      |
| Payment | method    | `payment-method-picker`                                                         | native Spinner, value in `android:id/text1`; options in a dialog, by text: Bank Transfer (default), Cash on Delivery, Credit Card, Buy Now Pay Later, Gift Card |
| Payment | details   | `account-name-input`, `account-number-input`                                    | the same two for every method (TM-013); placeholders `Jane Doe`, `NL00 BANK 0000 0000 00`                                                                       |
| Payment | validate  | `validate-button`                                                               | `POST /payment/check`                                                                                                                                           |
| Payment | result    | `confirmation-message`, `error-message`                                         | `Payment was successful`; `Network error during validation.`, `Network error while placing order.`                                                              |
| Payment | confirm   | `checkout-button`                                                               | `Confirm Checkout`; `Confirm Checkout, busy` and disabled while the order is sent                                                                               |
| Order   | success   | `order-success`, `confirmation-message`, `home-button`                          | `Order placed!`, `Thanks for your order! Your invoice number is INV-…`, `Back to Home`                                                                          |

### Invoices and Favorites

Both open from the drawer of a signed-in user and load their list from the API every time they open. Header:
`back-button` (`Go back`) and `header-title` (`Invoices`, `Favorites`).

| Screen    | Element     | `resource-id`                                                              | Notes                                                                                                                                        |
| --------- | ----------- | -------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| Invoices  | list        | `invoice-list`                                                             | `GET /invoices`, newest first; footer `end-of-invoice-list`                                                                                  |
| Invoices  | row         | `invoice-item-<invoice number>`                                            | `content-desc` `Invoice <number>, <date>, total <total>`; a real subtree                                                                     |
| Invoices  | row content | `invoice-number`, `invoice-total`, `invoice-date`                          | `#INV-2026000004`, `$40.31`, `2026-12-14 17:07:55` (UTC as is, TM-016); `3 items` (sum of quantities) and `<street>, <city>` have no id      |
| Invoices  | details     | `close-button` (`Close invoice details`), `invoice-number`, `invoice-date` | modal after a tap on a row; lines: `quantity` (`2×`), `product-name`, `product-price` (line price); `total-price`, `billing-address-summary` |
| Invoices  | payment     | `payment-method`, `payment-account-name`, `payment-account-number`         | in the details; the account number in full (TM-017)                                                                                          |
| Favorites | list        | `favorite-list`                                                            | `GET /favorites`; hint `swipe-hint` `Swipe a favorite left to remove it`                                                                     |
| Favorites | row         | `favorite-item-<product id>`                                               | its parent's `content-desc` is `<name> product image, Product name: <name>`                                                                  |
| Favorites | title       | `product-title`                                                            | `content-desc` `Product name: <name>`; a sibling of `favorite-item-<id>`, not inside it                                                      |
| Favorites | remove      | `remove-favorite-<favorite id>`                                            | `Remove favorite`, text `Remove`; under the row until it is swiped left; `DELETE /favorites/<id>`, the row goes once the answer is in        |
| Favorites | empty       | `empty-favorite-list`                                                      | `No Favorites Found`                                                                                                                         |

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

### Catalog requests and API v4 facts

| Action                       | Request the app sends (logcat `ReactNativeJS`)                                                 |
| ---------------------------- | ---------------------------------------------------------------------------------------------- |
| Start                        | `GET /products?page=1`; scrolling loads `page=2`, `page=3` ahead of the end                    |
| Search (Enter)               | `GET /products/search?q=<term>&page=1`, then `page=2` at once (also for 4 hits)                |
| APPLY                        | `GET /products?by_category=<id,…>&by_brand=<id>&sort=price,asc&page=1` (keys only when chosen) |
| Search with a filter or sort | `GET /products/search?q=<term>&by_brand=2&sort=price,asc&page=1`: the filters go along         |
| APPLY during a search        | `GET /products/search?q=<term>&by_brand=<id>&page=1`; the old cards stay until the answer      |
| Clear search                 | `GET /products?<active filters>&page=1`                                                        |
| Open details                 | none: the details show the data of the list                                                    |

- Catalog: 26 products on 3 pages of 9, ids 1–26, no rentals; rentals are ids 27–29 (Excavator, Bulldozer, Crane).
  Prices and names are unique. Only `Long Nose Pliers` has `stock: 0`. Categories: parents Hand Tools, Power Tools,
  Other; the modal lists only the sub-categories. Brands: `Brand name 1`, `Brand name 2` (Bolt Cutters and Slip Joint
  Pliers).
- v4 product fields: `stock` (a number, shown to guests), no `in_stock`, `co2_rating`, `is_eco_friendly` (those are
  v5). The app bundle has the texts `Out of stock` and `Out of Stock`, so its out-of-stock state exists but does not
  react to v4 data (TM-004).
- `GET /products/search` matches the beginning of words of the name, case ignored (`plier` → 4, `hammer` → 6 without
  Sledgehammer); several words are OR'ed (`Thor Hammer` → 6, the exact name first); spaces are trimmed; `%` and `_` are
  plain characters. It returns rentals (`crane`, `bull`; TM-002) and ignores `by_brand`, `by_category` and `sort`
  (TM-003). Its items have no `brand` and `category`.
- The Products tab shows no result count, no caption and no sign that a filter or sort is applied (only the modal shows
  it). The list keeps its scroll position across a search.
- The UI tree holds only the cards on screen: 3 whole cards and the top of the 4th (cards are 464 px high on the
  1080×2400 AVD). `allowInvisibleElements` adds none: React Native drops the cards off screen. A scroll gesture up at
  the top of the list sends no request (no pull-to-refresh; logcat, 2026-12-14 08:24 UTC).
- List states: a search keeps the old cards until the answer; APPLY empties the list and shows `No products found :(`
  while loading (TM-006). A tap on the search box of a list that fits on one screen loads the next page and closes the
  keyboard (TM-008).
- `GET /products?sort=name,asc`, pages 1–3: 26 different ids (no product twice, unlike web TS-067).

### Cart facts (2026-12-14)

- The cart lives only on the device: adding, changing and removing items logs no request, and API v4 has no cart
  endpoints (`POST /carts` → 404; v4 orders are `POST /invoices` with `invoicelines[]` of `product_id`, `unit_price`,
  `quantity` and a `total` sent by the client).
- The cart is a persisted store in the app's AsyncStorage: SQLite `/data/data/<package>/databases/RKStorage`, table
  `catalystLocalStorage`, key `cart-storage`, value
  `{"state":{"billingAddress":null,"paymentDetails":null,"cartItems":[{"productId":1,"name":"Combination Pliers","is_rental":false,"price":14.15,"quantity":2}]},"version":0}`.
  The app reads it on start and shows the stored names and prices. The release build has no `run-as`, but the Google
  APIs emulator image has `su`: `seedCart()` writes this entry with `su 0 sqlite3` while the app is stopped (a
  database the app has created, so the file keeps its owner). Checked: 99 + 1 units written → badge `99+`, the lines
  and the total `$1412.86` as expected. The checkout data (`billingAddress`, `paymentDetails`) lives in the same entry.
- Line price = unit price × quantity, total = sum of the lines (checked: 2 × $14.15 = $28.30; + $12.01 → $40.31; at 3
  → $42.45 and $54.46). No discount for a rental with a product: the discounts of the web are v5 rules.
- Adding a product that is in the cart already adds the quantity to its line. The card keeps the chosen quantity after
  Add to Cart (2 stays 2). No message or toast after adding: only the badge changes.
- No upper limit: the cart took 103 × Combination Pliers (stock 11), the badge showed `99+` (TM-009). No limit text in
  the app bundle.
- The cart survives a restart (force-stop and launch), sign-in (the guest's cart stays) and logout (TM-010: the user's
  cart stays and passes to the next user who signs in). The web keeps its cart in `sessionStorage` and does not tie it
  to the user either, but there it ends with the browser tab.
- Swiping a line left uncovers Remove; a tap on Remove deletes the line at once (no confirmation). A swipe of any length
  (890 px, slow or fast) stops at the same open position, the width of Remove: swiping alone never deletes. Removing the
  last line shows `Your cart is empty` and the badge goes away.
- No `ReactNativeJS` errors or warnings in logcat while adding, changing and removing items.

### Checkout facts (2026-12-14)

- Ordering needs an account: a guest's Proceed to Checkout opens Sign In (`We need an account to process your order.`).
  API v4 has no guest orders (the web's `POST /invoices/guest` is v5). A signed-in user passes the same step (greeting,
  Proceed to Checkout).
- The address step is filled from the stored profile at once; an empty field blocks it with `This field is required`.
  There is no postcode lookup (the web's lookup is v5).
- v4 `POST /payment/check` takes `{method, account_name, account_number}` and answers 200 `Payment was successful` to
  anything: empty fields, `{}`, the method `bitcoin` (TM-011). `POST /invoices` needs a token and takes `user_id`,
  `total`, `billing_*`, `payment_*` and `invoicelines[]` (`product_id`, `unit_price`, `quantity`) from the client
  (TM-014, TM-015). The order of a normal checkout stored the line, the price, the address and the payment the app
  showed (INV-2026000003, 2026-12-14 15:38 UTC).
- After the order: `Order placed!` with the invoice number; the cart is empty and the badge gone; `cart-storage` keeps
  `billingAddress` (the profile address) and `paymentDetails` (the last check) after the order and after logout
  (TM-010). The next user does not see them: the address step shows their own profile, the payment form is empty.
- No network: Validate shows `Network error during validation.` at once. Confirm showed `Confirm Checkout, busy` for over
  20 s and `Network error while placing order.` only after the network was back, then Confirm again (once; whether an
  order was stored was not checked).

### Account facts (2026-12-14)

- Invoices and Favorites load from the API every time they open: an order or a favorite made through the API shows at
  once. The app logs no request URLs for them (logcat shows only the product requests).
- `invoice_date` is the server time in UTC without a zone (`2026-12-14 17:07:55` for an order placed at 17:07:55
  UTC). The app shows it as it is, in the list, the row label and the details, on a device whose clock reads 19:07
  (Europe/Bucharest, UTC+2; TM-016). The answer of `POST /invoices` writes the same time with dashes (`17-07-55`),
  `GET /invoices` with colons: tests read the expected time from `GET`.
- The invoice details show the payment as stored: a Credit Card order with the account number `4111111111111111`
  shows it in full, and `GET /invoices` returns it in plain text (TM-017). The order status (`AWAITING_FULFILLMENT`)
  is not shown.
- The heart: on the cards and in the product details (`favorite-button`), disabled on the cards for a guest. A tap
  sends `POST /favorites {product_id}`, and the heart changes only after the answer; without network nothing changes
  and no message comes (TM-019). On a card the label is `Favorite this product` in both states, only the icon glyph
  changes (TM-018); in the details the label tells the state.
- The card hearts show the favorites the app loaded at start: a favorite added through the API shows in Favorites at
  once, on its card only after a restart.
- v4 favorites: the same product again → 409 `Duplicate Entry`; another user's `GET /favorites/<id>` → 200 with the
  favorite (web TS-003); `DELETE /favorites/<id>` → 204 for an unknown id and for another user's favorite, which stays
  (web TS-014). Another user's `GET /invoices/<id>` → 200 `[]`; `GET /invoices/<number>/download-pdf` → 404 (v4 has no
  invoice PDFs).
- The session outlived the token's `expires_in` of 300 s: six minutes after sign-in, Favorites still loaded a favorite
  added through the API.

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

### Boot race: the app returns to its first screen during a test (investigated 2026-12-23)

Symptom: once in CI (nightly E2E on `main`, run 51330523599, shard 2/2, CART-04, the second test after the emulator
started) the cart opened and closed by itself: `Navigate up` was found, then `stale element reference`, and the
screenshot shows the Products tab with the badge `2`.

Mechanism, from logcat (UTC):

1. The emulator starts from a snapshot saved right after `sys.boot_completed`, when Android is still delivering its boot
   broadcasts: `Finished processing BOOT_COMPLETED` came at 12:22:37, 73 s after the emulator started.
2. Appium installs the app at 12:22:02. Its `PACKAGE_ADDED` waits in the same busy queue while the tests start.
3. At 12:22:33 `OverlayManagerService` handles it and calls `scheduleApplicationInfoChanged`: Android restarts the
   activity in the same process (`finishDrawing of relaunch: … MainActivity`, a second `Running "main"`). The app does not
   restore its navigation, so it is back on Products. The cart itself is kept.

The fix waits for the state instead of the time: `adb shell am wait-for-broadcast-idle` returns when every pending
broadcast is delivered. The `before` hook of `wdio.conf.ts` calls it once the session has installed the app
(`waitForBroadcastIdle`), and `e2e.yml` calls it before it saves the snapshot.

Reproduced on the ARM64 AVD: restart the Android system, install the app at `sys.boot_completed`, launch it at once. The
activity restarted in 2 of 6 launches; with the wait between install and launch (3–8 s) in 0 of 8.

### Open: Sign In left by itself in CI (2026-12-15)

Once in CI (E2E on `main`, shard 1/2, the first test after the emulator started): `loginViaUi` opened Sign In, the
email field was found and cleared at 06:26:18 UTC, and at 06:26:19 typing into it failed with `stale element
reference`; the screenshot shows the Products tab with the drawer closed. The same test passed in the 3 runs before,
10 of 10 locally after a cold boot and 10 of 10 on a single-core emulator; logcat of those 20 tests shows exactly one app
start per session and per `launchCleanApp`, no restart in between. The CI artifacts had no device log, so the cause is
not proven: since then a failed test gets the end of logcat in its Allure report (`recentDeviceLog`). Probably the boot
race above: the same symptom, also right after the emulator started.

### Header under the status bar after a restart (2026-12-20, investigated 2026-12-25)

Symptom: once in CI (nightly E2E on `main`, run 50615520586, shard 2/2, CART-03), after `seedCart` restarted the app,
`drawer-button` was not found for 30 s, although the screenshot shows it. Logcat shows a normal start: `Displayed …
+822ms`, no kill, no crash, the catalog request went out.

Why the button was not found: on the screenshot the app is drawn without the top inset, exactly 136 px higher than in
another CI run. `drawer-button` is normally at y 152–267 (measured on the local AVD), so it was at y 16–131, completely
under the status bar (y 0–136). Android marks an element that another window covers completely as not visible to the user
(`adjustIsVisibleToUserIfNeeded` in `AccessibilityInteractionController`), and UiAutomator2 skips such elements: every
lookup answered `no such element` (median 33 ms). The position is calculated: that run saved no page source.

Checked on the ARM64 AVD with the same UiAutomator2 server (10.7.6) and a small probe app, by accessibility id: a button
at y 16–131 was not found in 3 of 3 lookups, a button of the same size at y 22–137 (1 px out of the status bar) was found
in 3 of 3. `adb shell
uiautomator dump` lists the covered button too, so it cannot be used to check this.

Open: why the inset was lost. It looks like a race at the start of the app. `react-native-safe-area-context` has a
similar known problem (issue 738: the inset is 0 for one frame), but there it comes back at once and here it did not for
30 s. The clock in the status bar was also moved to the left edge, so the emulator itself may be the cause. Not
reproduced: 40 `seedCart` restarts, and 47 more restarts, 35 of them with processor load or a slowed thread (in 4 of the
35 the header had not appeared yet when the check ended; 20 of the 47 checks ended at the first normal header, so a later
shift would have been missed).

The test stays as it is: a second restart would only hide the problem. How to recognise it next time: on the screenshot
the header overlaps the clock; in the page source `drawer-button` should be missing and `product-list` should start
136 px higher than usual (y 350 instead of 486). The page source part is an expectation, it was not checked.

## 6. Bug registry

Severity: **High** — security or data loss; **Medium** — wrong behaviour a user can hit; **Low** — wrong status or
message with no further harm, cosmetic.

| ID     | Area                       | Steps                                                                                                                                     | Expected                                                                                                                                                 | Actual                                                                                                                                                                                                                                                                                                                                                             | Severity |
| ------ | -------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------- |
| TM-001 | Sign In                    | Guest; a registered user; drawer → Sign In, correct email, wrong password, Login                                                          | The form stays open with `Invalid email or password` (as the web app, web AUTH-06)                                                                       | The form stays open (correct), the error reads `Unauthorized`: the raw `error` field of `401 {"error":"Unauthorized"}`                                                                                                                                                                                                                                             | Low      |
| TM-002 | Search                     | Clean app; Products tab, search `crane` (or `bull`)                                                                                       | `No products found :(`: rentals are listed in the Rentals tab, the Products list has none (web CAT-39)                                                   | A `Crane` card, `$153.50 per hour`, with quantity and Add to Cart; `GET /products/search?q=crane` returns the rental. Same as web TS-066                                                                                                                                                                                                                           | Low      |
| TM-003 | Search with filter or sort | Filter by brand `Brand name 1` (APPLY), search `pliers` (or search first, then APPLY the brand); sort `Price (Low-High)`, search `hammer` | Only that brand's pliers (Combination Pliers, Long Nose Pliers, Pliers); the hammers cheapest first: the app sends `by_brand` and `sort` with the search | Also Slip Joint Pliers (`Brand name 2`); hammers in search order. `GET /products/search` ignores `by_brand`, `by_category` and `sort` (`GET /products?q=pliers&by_brand=1` gives the 3). Same effect as web TS-050                                                                                                                                                 | Medium   |
| TM-004 | Product details            | Clean app; open `Long Nose Pliers` (`stock: 0` in the API), tap Add to Cart                                                               | `Out of stock`, Add to Cart disabled (as the web app)                                                                                                    | No stock state, Add to Cart enabled, the cart badge shows 1. The bundle has the `Out of stock` texts: the app likely reads v5 `in_stock`, which v4 does not send. Web TS-009 is the API side                                                                                                                                                                       | Medium   |
| TM-005 | Filter & Sort (a11y)       | Choose a sort and a category; read the view tree                                                                                          | Chip remove buttons and chosen options have labels (`Remove Hammer`, a selected state)                                                                   | A remove button's `content-desc` is only an icon glyph; a chosen option is `Hammer, <icon glyph>`. Like web TS-057                                                                                                                                                                                                                                                 | Low      |
| TM-006 | Filter & Sort              | Choose category `Hammer`, APPLY                                                                                                           | A loading state until the answer, then the hammers                                                                                                       | For 0.2–1.2 s the list shows `No products found :(`, then the hammers (2 of 2 traced runs); a search keeps the old cards instead                                                                                                                                                                                                                                   | Low      |
| TM-007 | Filter & Sort              | Open Filter and sort, tap `Select Brands`                                                                                                 | The search box of the brand list reads `Search Brands...`                                                                                                | It reads `Search Categories...` (2 of 2 checks)                                                                                                                                                                                                                                                                                                                    | Low      |
| TM-008 | Search                     | Filter by brand `Brand name 2` (2 cards), tap the search box                                                                              | The keyboard opens and stays; the user types the term                                                                                                    | The keyboard opens and closes within 0.3 s: the smaller list reaches its end, the app loads `page=2` and hides the keyboard (logcat `onRequestHide … HIDE_SOFT_INPUT`); a second tap works. 3 of 4 runs                                                                                                                                                            | Medium   |
| TM-009 | Cart quantity              | Clean app; add Combination Pliers; in the cart tap `+` until 99, then once more                                                           | The quantity stays at 99, as on the web (`You can order at most 99 of this product.`; API v5 accepts `quantity` 1–99)                                    | 100, 101, …: no limit (103 seen, while the API stock is 11); the badge shows `99+`; the bundle has no limit text. v4 takes the order quantity as the client sends it (`invoicelines[].quantity`)                                                                                                                                                                   | Low      |
| TM-010 | Cart and logout            | Clean app; user A signs in, adds Combination Pliers, logs out; user B signs in on the same device, opens the cart                         | Logout clears the user's cart (and the checkout data kept with it); B starts with an empty cart                                                          | A's line is in B's cart (2026-12-14 13:22 UTC, new users via API): logout keeps the cart, sign-in keeps the cart found on the device. After an order the same entry keeps `billingAddress` and `paymentDetails` through logout; the next user does not see them (checkout facts). The web keeps its `sessionStorage` cart after sign-out too, but only for the tab | Medium   |
| TM-011 | Payment                    | Checkout to the payment step; Bank Transfer (any method) with account name and number empty; Validate                                     | Validate disabled while the account name and number are empty: the web does not confirm empty details (web CHK-16)                                       | `Payment was successful` and Confirm Checkout; the order is stored without details. `POST /payment/check` answers 200 to `{}` and to the method `bitcoin` (web TS-027, TS-036)                                                                                                                                                                                     | Medium   |
| TM-012 | Payment                    | Validate Gift Card with empty fields (`Payment was successful`), switch to Bank Transfer, type the account name `A`, Confirm Checkout     | Confirm Checkout disappears until the changed method or details are validated again (web TS-028)                                                         | Confirm stays offered; the order is stored as Bank Transfer, `A`, no number, while the check was for Gift Card (INV-2026000003, 2026-12-14 15:38 UTC)                                                                                                                                                                                                              | Medium   |
| TM-013 | Payment                    | Payment step; choose each method                                                                                                          | Each method asks for what it needs: nothing for Cash on Delivery, card data for Credit Card (as the web)                                                 | Every method shows the same `Account name` and `Account number` with the bank placeholder `NL00 BANK 0000 0000 00`; v4 takes only these two fields                                                                                                                                                                                                                 | Low      |
| TM-014 | API v4 / orders            | Signed-in user: `POST /invoices` with `total` 0.01 and a line of Combination Pliers with `unit_price` 0.01                                | The catalog price is stored (web PAY-01: totals come from the cart), or 422                                                                              | 201: INV-2026000004 stored with total 0.01 and unit price 0.01 (2026-12-14 15:40 UTC). The app computes the total itself and sends it                                                                                                                                                                                                                              | High     |
| TM-015 | API v4 / orders            | Test user A: `POST /invoices` with `user_id` of test user B                                                                               | The order belongs to the caller (the token), or 403 (web PAY-02)                                                                                         | 201: INV-2026000005 stored for user B. `user_id` is a required field of the body                                                                                                                                                                                                                                                                                   | High     |
| TM-016 | Invoices                   | Signed-in user with an order; device time zone Europe/Bucharest (UTC+2); open Invoices                                                    | The time the device's clock read when the order was placed (`19:07:55`), or the time with its zone                                                       | `2026-12-14 17:07:55`: the API's UTC `invoice_date` as it is, without a zone, in the list, the row label and the details. Near midnight the date is a day off too                                                                                                                                                                                                  | Medium   |
| TM-017 | Invoice details            | Order by Credit Card with the account number `4111111111111111` (every method asks for an account number, TM-013); Invoices → the order   | At most the last 4 digits, on the screen and in the API (web TS-029; PCI DSS 3.3)                                                                        | The number in full in `payment-account-number`; `GET /invoices` returns it in plain text (INV-2026000006, 2026-12-14 17:13 UTC)                                                                                                                                                                                                                                    | High     |
| TM-018 | Products (a11y)            | Signed in; tap the heart of a card; read the view tree                                                                                    | The card heart tells its state (`Remove from favorites`, a selected state), as the heart in the details does                                             | `content-desc` stays `Favorite this product`, `selected` and `checked` stay false; only the icon glyph changes                                                                                                                                                                                                                                                     | Low      |
| TM-019 | Favorites offline          | Signed in; product details; airplane mode on; tap the heart                                                                               | A message that the favorite was not saved, as Validate's `Network error during validation.`                                                              | Nothing: the heart stays `Add to favorites`, no message; nothing is stored (2026-12-14 ~17:16 UTC)                                                                                                                                                                                                                                                                 | Low      |

Tests of the registered bugs (`it.skip` until the fix):

| Bug    | Case    | Spec                                        |
| ------ | ------- | ------------------------------------------- |
| TM-001 | AUTH-03 | `test/specs/auth/login.e2e.ts`              |
| TM-002 | CAT-07  | `test/specs/catalog/search.e2e.ts`          |
| TM-003 | CAT-08  | `test/specs/catalog/search.e2e.ts`          |
| TM-004 | CAT-27  | `test/specs/catalog/product-details.e2e.ts` |
| TM-009 | CART-10 | `test/specs/cart/cart.e2e.ts`               |
| TM-010 | CART-11 | `test/specs/cart/persistence.e2e.ts`        |
| TM-011 | CHK-05  | `test/specs/checkout/checkout.e2e.ts`       |
| TM-012 | CHK-06  | `test/specs/checkout/checkout.e2e.ts`       |
| TM-016 | ACC-02  | `test/specs/account/invoices.e2e.ts`        |

No test, on purpose: TM-005 and TM-018 are accessibility labels with no user-visible behaviour to assert; the
empty-state flash of TM-006 lasts under a second (a test would race it); TM-007 is a cosmetic placeholder; whether the
keyboard of TM-008 closes depends on when `page=2` is requested (CAT-08 filters to a longer list to stay clear of it);
TM-013 is Low; TM-014 and TM-015 are API bugs, outside this UI suite; TM-017 and TM-019 stay out of the small account
set (TM-019 needs the network off for one tap).

### To re-check before registering

Seen once in the first walkthrough; steps and results not re-verified yet, so they have no id:

- Registration through the UI shows success, but the user does not exist in API v4.
- An expired session shows the raw `Unauthorized` with no way back to Sign In.
- After Back out of the app and opening it again, the search box still shows the last term (`xyz123`) while the list
  shows the whole catalog (2026-12-14, once).

### Web bugs checked on mobile (2026-12-14)

The catalog bugs of the [web registry](https://github.com/Rahozin-Dmytro/toolshop-playwright-demo/blob/main/docs/exploratory.md)
checked against the app and API v4 (the web runs v5):

| Web                           | Web bug                                                                      | Mobile                                                                                                |
| ----------------------------- | ---------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| TS-066                        | A search lists rentals                                                       | Reproduced in the app and API → TM-002                                                                |
| TS-050                        | The sort shows as chosen, but the search request drops it                    | Same effect, other cause: the app sends sort and filters, `/products/search` ignores them → TM-003    |
| TS-009                        | The cart API accepts an out-of-stock product (the web UI disables it)        | The app does not disable it → TM-004; v4 has no cart API (see the cart table below)                   |
| TS-057                        | Catalog accessibility                                                        | Chip remove buttons and chosen options without labels → TM-005                                        |
| TS-006                        | Unknown sort column → 500                                                    | Reproduced in v4 (`sort=foo,asc` → 500); the app sends only its 4 sorts: API only, no TM              |
| TS-061                        | `sort=stock,asc` leaks the stock order                                       | Reproduced in v4 (Long Nose Pliers first); v4 also returns `stock` itself: API only, no TM            |
| TS-064                        | `page=abc` silently gives page 1                                             | Reproduced in v4; API only, no TM                                                                     |
| TS-048, TS-056, TS-059        | Full names not found; spaces not trimmed; `%` and `_` as wildcards           | Not reproduced in v4 (`Claw Hammer with Shock Reduction Grip` found first, `  pliers  ` → 4, `%` → 0) |
| TS-067                        | A product twice across sorted pages                                          | Not seen in v4 (`sort=name,asc`, 26 different ids); the app's paging is CAT-16 (later)                |
| TS-049                        | A term under 3 characters does nothing                                       | Not checked in the app yet (CAT-10, later); v4 answers `a` with 18 products                           |
| TS-047                        | After a search, sort and filters query `/products` with `q` (other matching) | Not checked yet: the app was seen only filtering before a search                                      |
| TS-051–TS-055, TS-058, TS-065 | Pagination, price slider, eco filter, category pages, grid state             | No such UI in the app                                                                                 |

The cart bugs of the web registry (2026-12-14):

| Web    | Web bug                                           | Mobile                                                                                                                         |
| ------ | ------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| TS-009 | The cart API accepts an out-of-stock product      | v4 has no cart API (`POST /carts` → 404); the app itself adds it → TM-004                                                      |
| TS-010 | The cart's remove control has no accessible name  | Not reproduced: `Remove from cart` with the test id `remove-cart-item-<id>`; it stays in the accessibility tree under the line |
| TS-019 | Console errors while the cart loads               | Not reproduced: no `ReactNativeJS` errors or warnings in logcat                                                                |
| TS-020 | No empty-cart message when there never was a cart | Not reproduced: a fresh app shows `Your cart is empty` (CART-07)                                                               |
| –      | Web rule, not a bug: at most 99 of a product      | No limit in the app → TM-009                                                                                                   |

The checkout bugs of the web registry (2026-12-14):

| Web            | Web bug                                                                               | Mobile                                                                                              |
| -------------- | ------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| TS-027, TS-036 | Empty payment fields give `Unknown error`; `/payment/check` accepts any method        | Worse: empty details pass (`Payment was successful`); v4 answers 200 to `{}` and `bitcoin` → TM-011 |
| TS-028         | Details changed after a successful check are not checked again                        | Reproduced → TM-012                                                                                 |
| –              | Web rules, not bugs: totals from the cart (PAY-01), the owner from the token (PAY-02) | v4 takes both from the client → TM-014, TM-015                                                      |

Not applicable in the app: guest checkout, postcode lookup and card fields (TS-038–TS-040, TS-044–TS-046). Not checked:
the other order endpoints (TS-029, TS-031–TS-035).

The account bugs of the web registry (2026-12-14):

| Web    | Web bug                                                      | Mobile                                                                                                    |
| ------ | ------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------- |
| TS-029 | Card and account data in plain text on the invoice           | Reproduced: the invoice details show the number in full → TM-017                                          |
| TS-003 | Another user's favorite readable by id                       | Reproduced in v4 (200); API only, no TM                                                                   |
| TS-014 | `DELETE /favorites/{id}` answers 204 when nothing is deleted | Reproduced in v4 (unknown id, another user's favorite); API only, no TM                                   |
| –      | Not applicable, not reproduced, not checked                  | TS-034: v4 has no invoice PDFs (404). TS-011, TS-012: the session outlived the token. TS-035: not checked |
