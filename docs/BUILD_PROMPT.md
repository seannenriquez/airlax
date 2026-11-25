Build "Airlax", my ITELEC3C final project: a Laravel API with a React frontend in one project. Everything you need is in this message.

# 0. Setup
1. Project folder: C:\Users\Zenyth\Documents\4ITF Laravel\Final Project\airlax-handoff
   It already contains a mockups folder (the design screens) and two old files, CLAUDE.md and AIRLAX_BUILD_PROMPT.md. Build the Laravel app directly in this folder:
   - Move mockups out to a temporary folder first, and delete the two old .md files (this message replaces them).
   - Create the Laravel app (latest version) in this folder. If composer needs an empty folder, create it in a temporary folder and move everything in.
   - Put the mockups back at docs/mockups inside the project. Do not serve them.
2. Before installing anything, check PHP, Composer, Node and npm, and tell me the versions. If one is missing, stop and tell me what to install.
3. Create CLAUDE.md in the project root and copy sections 1 to 3 of this message into it word for word. Follow it for all work.
4. Stack: Laravel API with Sanctum, React (Vite) in resources/js, mounted by one Blade view (resources/views/app.blade.php), Tailwind CSS imported through resources/js/styles/main.css, SQLite, and the "log" mail driver for now. The course requires Blade templates and a CSS framework, so keep the Blade shell and Tailwind.
5. Start a local git repo. .gitignore must cover .env, vendor, node_modules, public/build and database/*.sqlite. Ask me before the first commit.

# Mockups
docs/mockups holds one .dc.html file per screen from my design canvas. Read each one as the visual reference for its page: layout, sizes, spacing, colours, wording and behaviour. Ignore the canvas template syntax (<x-dc>, <helmet>, <sc-if>, <sc-for>, {{...}} holes, support.js): it is not code to copy, and the files look broken if opened in a browser. If I add .png screenshots to that folder, use them for the overall look.
- V4.dc.html: Home (map and advisory panel)
- Forecast.dc.html: Forecast
- Guide.dc.html: AQI guide
- Login.dc.html: Log in
- Register.dc.html and RegisterCode.dc.html: Create account and its email code step
- ForgotPassword.dc.html, ForgotPasswordCode.dc.html, ForgotPasswordReset.dc.html: Forgot password steps
- SavedPlaces.dc.html: Saved places
- Main.dc.html: Admin Advisories (desktop)
- Phone.dc.html: Admin Advisories (phone)
- AddUser.dc.html: Admin Add user popup

# 1. Project
Airlax is a Metro Manila air quality and advisory web app for ITELEC3C (Back-End Frameworks for Web Applications Development), section 4ITF.
It supports SDG 3 (Good Health and Well-Being) and SDG 13 (Climate Action).
Target users: commuters, students, PWDs. Viewing is free and needs no account. Accounts let people save places and get alerts.
Course requirements: registration, login, role-based access (admin and regular user), full CRUD on a key resource, Eloquent and migrations, server-side validation with friendly errors, a RESTful API, secure data handling (hashed passwords, validation), responsive design (desktop, tablet, phone), a CSS framework.
Stack: Laravel API with Sanctum, React (Vite) in resources/js mounted by one Blade view, Tailwind CSS through resources/js/styles/main.css, SQLite.

# 2. Coding guidelines

## General
- Beginner-friendly: no shortcuts, no "pro" tricks, no clever one-liners. I must be able to explain every line in a demo.
- Full descriptive names, no abbreviations: getAllStudents, addStudent, studentCountLabel, index (not i), error (not err), response (not res).
- No magic numbers or colours inline: put them in named constants (SEARCH_DELAY, BUTTON_ICON_SIZE, DEFAULT_API_URL).
- Plain loops: use for...of, never forEach. A .map or .filter of one or two simple steps is fine; anything longer becomes a named const or a loop.
- Objects with 2+ properties: one property per line. CSS: one property per line.
- Comments: none, or a one-line title only (// Load students). Never a sentence explaining why. Linter directives like eslint-disable stay.
- Validate on both sides: in the browser before sending, and on the server.
- Every action has a loading state, an error state with the exact reason, and an empty state.

## Laravel (API)
- Routes written out one by one in routes/api.php, each pointing to a descriptive controller method, with ->where('id', '[0-9]+') and ->name(...). No apiResource.
- Validate inline in the controller: $validatedData = $request->validate([...]) with array-form rules and custom messages. Restrict query parameters to allowed values with in:.
- Find the record; if it's missing return JSON 404. Set fields one by one, then ->save().
- Every response has the same shape: response()->json(['success' => ..., 'message' => ..., 'data' => ...], status) with proper codes (200, 201, 401, 404, 422).
- Models use #[Fillable([...])]. Use Eloquent (where, orWhere, orderBy, paginate), never raw SQL built from input.
- Login with Sanctum Bearer tokens; protected routes inside auth:sanctum.
- Small private helper methods for repeated work (like recordChange).

## Laravel style to copy
- Group controller methods under one-line section titles: // Admin and // User.
- Validation rules as arrays with one rule per line, then a second array of custom messages written for people:
    $validatedData = $request->validate([
        'title' => [
            'required',
            'string',
            'min:3',
            'max:150'
        ],
    ], [
        'title.required' => 'Give the advisory a title.',
    ]);
- Create with Model::create([...]), one field per line, each taken from $validatedData (or Auth::user()), then return the JSON shape with 201 and a message naming the record:
    $advisory = Advisory::create([
        'title' => $validatedData['title'],
        'aqi_min' => $validatedData['aqi_min'],
        'aqi_max' => $validatedData['aqi_max'],
        'advice' => $validatedData['advice'],
        'created_by' => Auth::user()->id,
    ]);

    return response()->json([
        'success' => true,
        'message' => 'Advisory "' . $validatedData['title'] . '" created.',
        'data' => $advisory,
    ], 201);
- Update flow: validate, find the record (404 JSON if missing), set fields one by one, then if (!$advisory->isDirty()) return 422 with the message "Nothing changed.", then save.
- Wrap saves that touch other tables or files in try { ... } catch (\Throwable $e) { clean up; throw $e; }.
- Messages name the record in quotes: Advisory "Wear a mask on your commute" updated.
- Soft delete wording: delete = "moved to Recently deleted", restore = "restored", force delete = "deleted for good".
- Lists: Model::with('relation')->latest()->paginate(10). Trash lists: onlyTrashed()->latest('deleted_at')->paginate(10).
- Private helpers go at the bottom of the controller.

## React (frontend)
- Small function components written as named functions (function StudentsPage() {...}).
- Folders by kind: pages/ (one file per page), components/, logic/ (small helper functions), api/ (one Axios client + request functions), constants/ (dropdown options), styles/ (all CSS, one main.css imported before App).
- State with useState; loading with useEffect. A deliberate "run only when X changes" effect gets // eslint-disable-next-line react-hooks/exhaustive-deps.
- One Axios client with the base URL from .env (with a fallback) that adds the login token to every request.
- Ternaries are fine for simple if/else inside JSX.
- No Prettier and no Pint: format by hand to match the file.

## Testing and honesty
- After each change: lint, build, and test the API with real requests (curl or a script), and check the UI at phone (375 px) and desktop (1280 px) widths.
- Delete any test records you create.
- Every finish message lists what was tested and how, and what was NOT tested.

## Git
- Local repo only, no push unless I say.
- Experiments (like a new colour scheme) go on a separate branch so I can compare.
- Ask before committing. No AI attribution in commit messages.
- Never commit .env, vendor, node_modules, build output or the database file.

# 3. Design rules

## Avoid (these look AI-made)
- Coloured dots as legends, thin coloured accent lines.
- Coloured avatar circles (use one grey circle for everyone).
- Colour-coded status or category pills (use one grey tag style).
- Bouncy or decorative animations.
- Fully round 999px pill buttons everywhere.
- Big success banners above tables.
- Small description lines under page, card or form titles. A title stands alone.
- The middle dot character (·) to separate information. Use spacing (a flex row with a gap) instead.
- Shadows of any kind (drop or inset) and gradients, except the one AQI scale gradient.

## Do
- Concentric radii: inner radius = outer radius minus padding (panels 10, buttons and fields 8, small items 6, tags 4).
- Near-monochrome colours; the primary colour only for the active page and main buttons; delete buttons black, not red; logout grey.
- Show data instead of messages (Created, Updated, Last change columns, history popup).
- Motion only when I click something (sidebar collapse, popup fade of about 160 ms), never decoration.
- One popup for viewing and editing, fields locked (read-only, light grey background) in view mode.
- Success shown inside the popup: check icon in a thin black circle, the server's message, a list of what changed (field, old → new), a Done button.
- Confirm before delete and log out; clicking outside a popup closes it.
- Forms stacked vertically, show-password eye, live password rule checklist (8+ characters, one uppercase, one number, one symbol, passwords match; each line shows a dash when not met and a check when met).

## Phone layout (375 px)
- Sticky top bar, page titles hidden.
- One row of icon buttons: search, filter (with a dot when a filter is on), deleted, add.
- Row actions pinned to the right, panels edge to edge.
- Pagination fixed to the bottom of the screen, separate from the table, no shadow, total count shown.

## Pagination (all widths)
- Fixed to the bottom of the viewport, separate from the table, white with a 1 px top border, no shadow.
- Left: "Showing 1–10 of 24 advisories". Right: Previous, "Page 1 of 3", Next. Disabled buttons use the disabled colour.
- Its left edge follows the side menu when the menu opens or closes. Page content has enough bottom padding to scroll past it.

## Colours (shadcn/ui light, neutral)
Put these in main.css as Tailwind theme tokens and in constants/ where JavaScript needs them. Never type a hex value in a component.
- background #FFFFFF (page and panels)
- foreground #09090B (main text)
- primary #18181B (active menu item, main buttons, delete buttons, the selected city on the map)
- primary-foreground #FFFFFF
- muted #F4F4F5 (tags, segmented control track, selected row)
- muted-subtle #FAFAFA (read-only fields, page background behind auth cards)
- muted-foreground #71717A (labels, secondary text)
- border #E4E4E7 (every border and divider)
- disabled #A1A1AA
- avatar #D4D4D8 (the one grey avatar circle)
- overlay rgba(9, 9, 11, 0.4) (popup backdrop)
- aqi-scale-start #2563EB and aqi-scale-end #CA8A04 (the AQI scale only)

## Type and sizes
- Font Inter 400, 500, 600. Numbers in stats and tables use tabular figures.
- Page titles 28 px semibold. Card titles 16 px medium. Labels 12 to 13 px in muted-foreground.
- Buttons and fields 38 to 40 px tall with radius 8. Panels radius 10 with a 1 px border. Tags radius 4 on muted. Icon-only buttons have an aria-label.
- Icons are simple 2 px stroke line icons, no emoji.
- Date and time format everywhere: 16:05 25/11/2026 (24-hour time, then day/month/year).

## AQI scale
- US AQI levels: 0–50 Good, 51–100 Moderate, 101–150 Unhealthy for sensitive groups, 151–200 Unhealthy, 201–300 Very unhealthy, 301+ Hazardous.
- The scale bar: 10 px tall, radius 4, a horizontal gradient from aqi-scale-start to aqi-scale-end, split into six equal segments with the labels 0, 51, 101, 151, 201, 301+ underneath, and a small ▼ above it at the current reading. The marker's position is the segment index plus the reading's place inside that segment, divided by 6.
- The big AQI number is one solid colour: the bar's colour at the marker position (mix the two end colours by the marker fraction). No gradient text.

# 4. Pages

## Shared side menu (Home, Forecast, AQI guide, Saved places)
- 72 px wide with icons only, white with a right border. Clicking the logo (a 44 px black circle with a white wind icon) opens it to 200 px with labels; motion only on that click.
- Items: Map, Forecast, AQI guide, Saved places. The active item has a primary background and white icon. At the bottom: the grey avatar circle and Log in (or the user's name and Log out when logged in).
- Admin users also see Advisories, Cities and Users.

## Home (map)
- Full-height layout: side menu, then the map area, then a 440 px right panel with a left border. At phone width the panel stacks under the map.
- Map area (phase 2 version): a light, flat map of Metro Manila with Manila Bay on the left and Laguna de Bay at the bottom right in a pale grey (#EEF0F3), a thin grey coastline, and one round marker per city showing its number. Unselected markers are white with a grey border, 34 px. The selected one is 56 px, primary, with white text. Clicking a marker selects that city.
- Top left of the map: a city search box (search icon inside, placeholder "Search a city"). Typing shows a dropdown of matching cities with their AQI; picking one selects it. No match shows "No city matches "...".
- Bottom of the map: a segmented control AQI / Temperature / Wind that changes what the markers show; zoom + and − buttons; "Lat 14.6760" and "Lon 121.0440" with a gap between them.
- Right panel, top to bottom:
  1. Title "Weather Air Advisory", under it "Updated 16:05 25/11/2026" in muted text.
  2. A "Location" select (all cities) next to a "Save place" button with a bookmark icon. If the city is already saved, the button reads "Saved" with a filled icon and links to Saved places.
  3. Advisory card: title "Advisory" with the level name on the right in muted text, then three numbered actions. The advisory is the same for everyone and depends only on the AQI level.
  4. Main Statistics card: title row with "Forecast →" link on the right. Then the AQI number (64 px, coloured from the scale) with the level name and "Main pollutant PM2.5" beside it. Then "US AQI scale" with an info icon button (ⓘ) on the right that goes to the AQI guide, and the scale bar. Then a three-column row: Temperature 32°C, Humidity 68%, Wind 12 km/h. Then "AQI, last 24 hours" with 24 thin grey bars, the newest in primary, labels "24 h ago", "12 h ago", "Now".
  5. A muted box: "Save your home, school or work to get advice for your own places." with a primary "Create free account" button and a "Log in" link.

## Forecast
- Title "Forecast for Quezon City" (the chosen city), "Updated ..." under it. On the right: the city search box and the Save place button.
- "Next 24 hours" card: a row of 12 small cards (scrolls sideways on phone), each with the time, a weather icon (sun, cloud, rain, moon), temperature, "20% rain", and a grey "AQI 78" tag. The current hour has a primary border.
- "Next 4 days" table: Day, Weather (icon and words), High, Low, Rain chance, Wind, Expected AQI (number and a grey level tag), Mask ("Not needed", "Optional" or "Wear N95"; bold when a mask is needed).

## AQI guide
- Title "AQI guide" only, no description.
- A card with the scale bar and the six level names with their ranges under it.
- A table with columns AQI, Level (grey tag), What it means, Mask. Mask values: Not needed / Optional, on busy roads / Wear an N95 or KN95 / Wear an N95 and stay indoors (bold when a mask is needed).

## Save place popup (from Home and Forecast)
- Title "Save Quezon City". Fields: Place name (placeholder "Home, School, Work…") and "Alert me when AQI goes above" (number, default 100). Cancel and a primary "Save place" button, disabled until a name is typed.
- Success inside the popup: check icon, "Place saved.", a list (Place name, City, Alert above, Created), a "Go to saved places" link and a Done button.
- Logged-out users are sent to Log in first and come back afterwards.

## Saved places (logged in)
- Title "Saved places". To the right: a search box that filters by place name or city, and "+ Add place" (primary).
- Table in a bordered panel: Place, City, AQI now (number and grey level tag), Alert me above, Created, Updated, and actions on the right (View outline button, black icon-only Delete button).
- View/Edit popup: Place name, City select, Alert threshold; locked in view mode with "View only" tag; Edit unlocks and shows Cancel and Save changes. "Created ..." and "Updated ..." under the fields, separated by spacing.
- Delete asks first: "Delete "Home"?" with Cancel and a black Delete button, then moves it to Recently deleted.
- "No saved place matches "..."" when the search finds nothing. Pagination fixed to the bottom.

## Log in, Create account, Forgot password
- No side menu. A centred white card (max 400 to 440 px, radius 10, border) on a muted-subtle page. Inside the card at the top: the black logo circle and "Airlax" (links home), then the title. No description under titles.
- Log in: Email, Password (with eye), Remember me checkbox and "Forgot password?" link on one row, a full-width primary "Log in" button, then "No account yet? Create one, it's free". Empty fields show a message under the field. Wrong details show "These details don't match an account. Check them and try again." in a bordered box above the button.
- Create account: Full name, Email, Home city (select), Password with eye and the live checklist, Confirm password, "Create account" (disabled until valid), "Already have an account? Log in".
- Then the code step: title "Check your email", the sentence "Enter the 6-digit code we sent to name@email.com.", six square boxes (52 px tall) that fill as you type (one hidden numeric input behind them; the next empty box has a primary border), a "Verify" button (disabled until 6 digits), and a row with "Resend code in 0:45" and a "Change email" link. After verifying: success with check icon, "Account created.", a list of what was saved, and Done.
- Forgot password: title "Forgot password" with the one line "Enter the email you signed up with and we'll send you a 6-digit code." (the only allowed description), Email, "Send code", "Back to log in". Then the same code step. Then "Set a new password" with the eye, checklist and confirm field, "Update password". Then "Password updated." with the account and change time, and a Log in button.
- Codes are stored hashed in a verification_codes table, expire after 10 minutes, allow 5 tries, and can be resent after 45 seconds. Unverified accounts cannot log in.

## Admin (role admin; regular users get 403 on admin API routes and never see admin pages)
- Desktop layout: a 232 px white sidebar with a collapse button (collapses to 64 px with icons only): Dashboard, Cities, Advisories, Users. Active item is primary. At the bottom: grey avatar circle with name and "Admin", and a grey Log out button that asks first.
- Advisories page: title "Advisories". Toolbar: search box (left), a "Deleted (2)" outline button, and "+ Add advisory" (primary) on the right. Table in a bordered panel with columns Advisory, AQI range, Created, Updated, Last change (name), and actions: View (outline), History (icon button), Delete (black icon button). Pagination fixed to the bottom.
- View/Edit popup: Title, AQI range (min and max), Advice text (textarea). "View only" or "Editing" tag in the top right. Success shows "Advisory updated.", what changed (old → new), Done.
- History popup: title "History", the advisory name under it, then a list of entries: time, who, and what changed. It reads from an advisory_changes table filled by a private recordChange helper on every create, update, delete, restore.
- Cities page: same pattern, with name, latitude, longitude, active.
- Users page: same pattern, with name, email, role, verified, created. "Add user" popup: Full name, Email, Role (Admin, Viewer), Password with eye and checklist, Confirm, "Create user"; success shows "User created successfully." and what was saved.
- Phone layout for admin pages: sticky top bar with a menu button and "Airlax", then the icon row: search, filter (dot when a filter is on), deleted, add (primary). Rows are edge to edge: title, a grey tag and the AQI range, "Updated 25/11/2026 by Luna, E." under it, and a View and a black Delete icon button pinned right. Pagination bar fixed to the bottom with Previous and Next icon buttons and "Page 1 of 4" and "24 total" with a gap between them.

## Recently deleted (soft deletes)
- Advisories, cities, users and saved places use SoftDeletes.
- Each list has a Recently deleted view (the "Deleted" button on desktop, the trash icon on phone) showing only trashed records, newest deleted first, with a "Deleted on" column.
- Each row has Restore and "Delete for good". Delete for good asks first and says it can't be undone.
- Admins manage trashed advisories, cities and users. Users see only their own trashed saved places.
- API routes per resource, written one by one, for example:
  DELETE /api/advisories/{id} -> destroyAdvisory
  GET /api/advisories/deleted -> getDeletedAdvisories
  PATCH /api/advisories/{id}/restore -> restoreAdvisory
  DELETE /api/advisories/{id}/force -> forceDeleteAdvisory

# 5. Data
- Tables:
  - users (name, email, password, role, home_city_id, email_verified_at, soft deletes)
  - cities (name, latitude, longitude, is_active, soft deletes)
  - readings (city_id, aqi, category, dominant_pollutant, pm25, pm10, o3, no2, co, so2, temperature, humidity, wind_speed, wind_direction, rain_chance, source, recorded_at)
  - forecasts (city_id, forecast_for, aqi, temperature, rain_chance, wind_speed, weather)
  - advisories (title, aqi_min, aqi_max, advice, created_by, updated_by, soft deletes)
  - advisory_changes (advisory_id, user_id, action, changes as JSON, created_at)
  - saved_places (user_id, city_id, label, alert_above, soft deletes)
  - verification_codes (email, purpose, code_hash, attempts, expires_at)
- Seed these 14 cities with these coordinates (latitude, longitude):
  Quezon City 14.676, 121.044; Manila 14.599, 120.984; Caloocan 14.735, 121.030; Valenzuela 14.700, 120.983; Malabon 14.662, 120.957; Marikina 14.650, 121.103; Pasig 14.576, 121.085; Mandaluyong 14.582, 121.036; Makati 14.552, 121.020; Pasay 14.535, 121.000; Taguig 14.517, 121.050; Parañaque 14.479, 121.019; Las Piñas 14.445, 120.993; Muntinlupa 14.408, 121.041.
- Seed one admin, one regular user, advisories for all six AQI levels (three actions each), 24 hours of sample readings and 4 days of sample forecasts per city, so every page works without an API key. Put the seeded logins in .env.example comments, not in chat.
- Sample advice for Moderate: "Outdoor activities are fine for most people.", "People with asthma or heart conditions: limit long time outdoors.", "Bring a mask for busy roads like EDSA."

# 6. Google Air Quality API (phase 5)
- Use Google's Air Quality API for current conditions, hourly history and forecasts.
- An artisan command airlax:fetch-readings saves readings for every active city, scheduled every 2 hours (14 cities × 12 runs × 30 days is about 5,000 calls a month, under the 10,000 free per month).
- Replace the drawn map with Google Maps JavaScript API (a light grey map style), our city markers on top, and the Air Quality heatmap tile overlay. Show me the heatmap palette options first and pick the one closest to our blue-to-yellow scale.
- Keys only in .env: GOOGLE_AIR_QUALITY_KEY (server) and VITE_GOOGLE_MAPS_KEY (browser). Remind me to restrict the browser key to my site in the Google Cloud console and to set a daily quota.
- Make ONE test call for Manila first and show me the response, to confirm the Philippines is covered, before building the rest.
- Show "Estimated by Google" with the update time next to readings.
- If the key is missing or the API fails, keep working on the last saved readings and say so on the page.

# 7. Work in phases
Stop after each phase, show me what you built, and list what was tested and how, and what was not tested.
1. Setup, CLAUDE.md, database, models, seeders, auth API (register, code, login, logout, forgot password), tested with curl.
2. Public pages: Home, Forecast, AQI guide, checked at 375 px and 1280 px.
3. Accounts UI and Saved places, including Recently deleted.
4. Admin: Advisories (with history), Cities, Users, each with Recently deleted.
5. Google Air Quality API and the Google Maps heatmap.
