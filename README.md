# Airlax

Metro Manila air quality and advisory web app for ITELEC3C (section 4ITF).
Laravel API (Sanctum, SQLite) in `backend/`, React (Vite, Tailwind CSS) in `frontend/`, loaded through one Blade view.

## Branches

| Branch | What it has |
|---|---|
| `open-meteo-leaflet` | **Use this one.** Live air quality from Open-Meteo and a real Leaflet map. |
| `master` | Phase 4 version: sample data only and a drawn map. |

## 1. Install these first

| Tool | Version | Check with |
|---|---|---|
| PHP (XAMPP is fine) | 8.3 or newer | `php -v` |
| Composer | 2.x | `composer --version` |
| Node.js | 22 LTS (22.12 or newer) | `node -v` |
| Git | any | `git --version` |

PHP needs these extensions turned on in `php.ini` (XAMPP has most of them on already): `pdo_sqlite`, `sqlite3`, `curl`, `openssl`, `fileinfo`, `mbstring`, `zip`.
To see which are on, run `php -m`. To turn one on, open `php.ini` (run `php --ini` to find it) and remove the `;` in front of its `extension=` line.

## 2. Get the code

```powershell
git clone <repository link>
cd airlax
git switch open-meteo-leaflet
```

## 3. Set up the backend (Laravel)

```powershell
cd backend
composer install
Copy-Item .env.example .env
php artisan key:generate
New-Item database\database.sqlite -ItemType File
php artisan migrate --seed
php artisan airlax:fetch-readings
cd ..
```

- `migrate --seed` creates the tables, the 14 cities, the admin and viewer accounts, the advisories, and sample readings.
- `airlax:fetch-readings` replaces the sample readings with live data from Open-Meteo (free, no key needed). If it fails with **cURL error 60**, see Troubleshooting.

## 4. Set up the frontend (React)

```powershell
cd frontend
npm install
Copy-Item .env.example .env
npm run build
cd ..
```

`npm run build` puts the finished frontend into `backend/public/build`, which Laravel serves.

## 5. Run it

```powershell
cd backend
php artisan serve
```

Open **http://localhost:8000**.

While you are changing frontend code, also run this in a second terminal so changes show up without rebuilding:

```powershell
cd frontend
npm run dev
```

To keep the air quality updating every 2 hours, run this in a third terminal and leave it open:

```powershell
cd backend
php artisan schedule:work
```

## Logging in

The seeded admin and viewer accounts (email and password) are listed in the comments at the bottom of `backend/.env.example`.

There is no real email yet. When you create an account or use Forgot password, the 6-digit code is written to `backend/storage/logs/laravel.log`. Open that file and search for `class="code"`, or run:

```powershell
Select-String -Path backend\storage\logs\laravel.log -Pattern 'class="code">(\d{6})' | Select-Object -Last 1 | ForEach-Object { $_.Matches[0].Groups[1].Value }
```

## Troubleshooting

| Problem | Fix |
|---|---|
| `cURL error 60: SSL certificate problem` when fetching readings | PHP cannot check HTTPS certificates. In `php.ini`, set `curl.cainfo` and `openssl.cafile` to a certificate bundle, for example XAMPP's: `curl.cainfo = "C:/xampp/apache/bin/curl-ca-bundle.crt"` and `openssl.cafile = "C:/xampp/apache/bin/curl-ca-bundle.crt"`. A current bundle can be downloaded from https://curl.se/ca/cacert.pem. |
| `Vite manifest not found` or a blank page | Run `npm run build` in `frontend`, or keep `npm run dev` running. |
| `could not find driver` or SQLite errors | Turn on `pdo_sqlite` and `sqlite3` in `php.ini`, then restart the terminal. |
| `Failed to listen on 127.0.0.1:8000` | Port 8000 is busy. Run `php artisan serve --port=8001` and open http://localhost:8001. |
| `npm install` fails or Vite refuses to start | Update Node.js to 22 LTS. |
| Old data after a few days | Run `php artisan airlax:fetch-readings`, or keep `php artisan schedule:work` running. |
| Want a clean database | In `backend`: `php artisan migrate:fresh --seed`, then `php artisan airlax:fetch-readings`. This deletes all accounts and saved places. |

## Where things are

- `backend/routes/api.php`: every API route.
- `backend/app/Http/Controllers`: the controllers.
- `backend/app/Services/OpenMeteoService.php`: the only place the server calls an outside API.
- `backend/resources/views`: the Blade views (app shell, 404 page, code email).
- `frontend/src/pages`: one file per page.
- `CLAUDE.md`: project rules and current status.
