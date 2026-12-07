# 1. Project
Airlax is a Metro Manila air quality and advisory web app for ITELEC3C (Back-End Frameworks for Web Applications Development), section 4ITF.
It supports SDG 3 (Good Health and Well-Being) and SDG 13 (Climate Action).
Target users: commuters, students, PWDs. Viewing is free and needs no account. Accounts let people save places.
Course requirements: registration, login, role-based access (admin and regular user), full CRUD on a key resource, Eloquent and migrations, server-side validation with friendly errors, a RESTful API, secure data handling (hashed passwords, validation), responsive design (desktop, tablet, phone), a CSS framework.
Stack: Laravel API with Sanctum, React (Vite) in frontend/src mounted by one Blade view, Tailwind CSS through frontend/src/styles/main.css, SQLite.

## Folders
- backend/: the Laravel app (API, Sanctum, SQLite, migrations, seeders). The Blade view backend/resources/views/app.blade.php loads React with @vite.
- frontend/: React (Vite) and Tailwind. `npm run build` writes into backend/public/build; `npm run dev` serves it live through the same Blade view.
- docs/mockups/: design screens. docs/BUILD_PROMPT.md: the original full brief (pages, data, phases).
- Run in two terminals: `php artisan serve` in backend/, `npm run dev` in frontend/. Open http://localhost:8000.

## Status
- Phase 1 done and committed: database, models, seeders, auth API. Seeded logins are in backend/.env.example comments.
- Phase 2 done and committed: public API (GET /api/cities, /api/cities/{id}, /api/cities/{id}/forecast), Home (drawn map and advisory panel), Forecast, AQI guide, side menu and phone top bar, Blade email for codes (emails/verification-code), Blade 404 (errors/404). Page routes are listed one by one in backend/routes/web.php; any other address gets the Blade 404.
- Phase 3 done and committed: Saved places API (/api/saved-places with search, city-ids, deleted, restore, force) limited to the logged-in user's own places; Log in, Create account with code step, Forgot password (email, code, new password); Save place popup and "Saved" state on Home and Forecast; Saved places page with View/Edit popup, delete confirm, Recently deleted, fixed pagination that follows the side menu.
- Phase 4 done and committed: `admin` middleware (403 for viewers); admin API for advisories (with history in advisory_changes via recordChange), cities (/api/admin/cities) and users, each with deleted, restore and force; /api/admin/summary. Admin pages: Dashboard, Cities, Advisories, Users. They use the same side menu as every page (admins see Dashboard, Advisories, Cities, Users under the public links; on phones admins get a drop-down menu instead of the icon row), shared AdminToolbar, AdminRecords and RecordPopup, Add user popup, History popup. AdminRoute keeps viewers and logged-out people out.
- Phase 5 built with free services instead of Google (the user's choice, may switch to Google later): Open-Meteo for air quality and weather, Leaflet with OpenStreetMap tiles (grey filter) for the map. Now on main (the default branch, formerly master, fast-forwarded to open-meteo-leaflet). The tag phase-4 marks the old phase 4 commit, so a Google version can start from there.
  - Every outside call from the server is in backend/app/Services/OpenMeteoService.php (two requests per run cover all cities). The URLs are in config/services.php (OPEN_METEO_* in .env). The browser only loads map tiles, URL in frontend/src/constants/map.js.
  - `php artisan airlax:fetch-readings` saves the current reading, fills the past 24 hours, and replaces upcoming forecasts. Scheduled every 2 hours in routes/console.php (run `php artisan schedule:work` locally).
  - XAMPP's PHP has no certificate bundle set, so HTTPS calls fail with cURL error 60 until php.ini sets curl.cainfo and openssl.cafile (the user decides). For one run: `php -d curl.cainfo="C:\xampp\apache\bin\curl-ca-bundle.crt" -d openssl.cafile="C:\xampp\apache\bin\curl-ca-bundle.crt" artisan airlax:fetch-readings`.
  - Pages show "Estimated by Open-Meteo (CAMS)" and, when the newest reading is over 3 hours old, a "last saved reading" notice. Open-Meteo's grid is about 11 km, so nearby cities can share a value.
- Searching and saving towns outside Metro Manila (place-search and compact-frontend branches): /api/places/* asks Open-Meteo live (cached 1 hour). POST /api/saved-places/town adds the town to cities with is_featured = false (hidden from the map list, the admin Cities page and the dashboard count), saves the place, then runs airlax:fetch-readings --city=<id> so it has a reading at once. After that the scheduler fetches it with the other cities. GET /api/saved-places/towns returns the logged-in user's saved towns, drawn as extra pins on the Home map (smallest zoom is 6 so the whole country fits). Saved places no longer have an alert threshold (alert_above column dropped).
- Refresh button beside the "Updated" line (Map and Forecast pages): POST /api/cities/{id}/refresh (throttle:place-search) runs airlax:fetch-readings --city=<id> and returns the same data as GET /api/cities/{id}. Searched places send refresh=1 to /api/places/*, which skips the 1-hour cache. Open-Meteo updates air quality hourly, so the time only changes once a new hour is out.
- Advisory ranges can't overlap (only one advisory shows per AQI, the lowest aqi_min wins): create and update return 422 with data.overlapping_advisories (every advisory that overlaps), and restore is blocked the same way. The form swaps (no fade) to an InfoPopup "Range already covered" listing them as a LinkList; clicking one opens it in edit mode with the new advice lines added, Back returns to the form with the typed values. Popup takes fadeIn=false when it replaces another popup so the backdrop does not flash. Record popups no longer show a View only / Editing tag. Seeded admin is named "Admin". Sidebar no longer links Dashboard or Cities (pages still exist at /admin and /admin/cities). Existing advisory #10 (10–50) still overlaps #1 and stays hidden until its range is changed.
- Sample readings and forecasts are relative to when the seeder ran: run `php artisan migrate:fresh --seed` (then the fetch command) before a demo.

# 2. Coding guidelines

## General
- Beginner-friendly: I must be able to explain every line in a demo. Short modern syntax is allowed (see Short forms below), but no clever tricks beyond it.
- Full descriptive names, no abbreviations: getAllStudents, addStudent, studentCountLabel, index (not i), error (not err), response (not res).
- No magic numbers or colours inline: put them in named constants (SEARCH_DELAY, BUTTON_ICON_SIZE, DEFAULT_API_URL).
- Plain loops: use for...of, never forEach. A .map or .filter of one or two simple steps is fine; anything longer becomes a named const or a loop.
- Small objects (about 4 short properties) may sit on one line; bigger ones get one property per line. CSS: one property per line.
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
- Components and pages are named functions (function StudentsPage() {...}); everything inside them (handlers, helpers, callbacks) uses arrow functions.
- Short forms allowed: arrow functions, shorthand properties ({ name }), destructuring (({ isActive }) => ...), template literals (`Forecast for ${name}`), ?. and ??, spread ([...list], { ...values }), and `condition && <Thing />` in JSX.
- Components are grouped by topic, not one per file: components/Layout.jsx (user context, page frames, menus, AdminRoute), Feedback.jsx (popups, messages, skeletons), FormFields.jsx (auth card and fields), AirQuality.jsx (map, search, cards, charts), Records.jsx (record popup, toolbar, table, pagination, Save place), Icons.jsx. Lists of records reuse RecordsToolbar, RecordsTable and RecordPopup with the useAdminList hook.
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
- Shadows of any kind (drop or inset) and gradients, except the AQI scale and temperature scale gradients.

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
- temperature-scale-start #0284C7, temperature-scale-middle #CA8A04 and temperature-scale-end #DC2626 (the temperature scale only: Cool 16-23, Comfortable 24-27, Warm 28-31, Hot 32-35, Very hot 36+)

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
