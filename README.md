# Airlax

## Requirements

| Tool | Version | Check |
|---|---|---|
| PHP (XAMPP works) | 8.3+ | `php -v` |
| Composer | 2.x | `composer --version` |
| Node.js | 22 LTS (22.12+) | `node -v` |
| Git | any | `git --version` |

PHP extensions: `pdo_sqlite`, `sqlite3`, `curl`, `openssl`, `fileinfo`, `mbstring`, `zip`.

- List enabled extensions: `php -m`
- Find `php.ini`: `php --ini`
- Enable an extension: remove the `;` before its `extension=` line in `php.ini`

## To run

### 1. Clone

```powershell
git clone https://github.com/senpaidell/airlax.git
cd airlax
```

Branch: `main` (default). The tag `phase-4` marks the older build with sample data and a drawn map.

### 2. Backend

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

- `migrate --seed`: tables, cities, advisories, test accounts, sample readings.
- `airlax:fetch-readings`: live readings from Open-Meteo. On `cURL error 60`, see Troubleshooting.

### 3. Frontend

```powershell
cd frontend
npm install
Copy-Item .env.example .env
npm run build
cd ..
```

Output goes to `backend/public/build`.

### 4. Start

```powershell
cd backend
php artisan serve
```

Open http://localhost:8000.

## To update after a pull

```powershell
git switch main
git pull
cd backend
composer install
php artisan migrate
cd ../frontend
npm install
npm run build
cd ..
```

`php artisan migrate` adds new tables and columns without deleting data.

For clones made before the switch to `main`, run once first:

```powershell
git fetch --prune
git switch main
```

## To log in

Test accounts (admin and viewer): comments at the bottom of `backend/.env.example`.

## To find OTP

Codes are not emailed. They are written to `backend/storage/logs/laravel.log`.

Latest code:

```powershell
Select-String -Path backend\storage\logs\laravel.log -Pattern 'class="code">(\d{6})' | Select-Object -Last 1 | ForEach-Object { $_.Matches[0].Groups[1].Value }
```

## To develop

One terminal each:

| Folder | Command | For |
|---|---|---|
| `backend/` | `php artisan serve` | API and app on port 8000 |
| `frontend/` | `npm run dev` | Live reload of React changes |
| `backend/` | `php artisan schedule:work` | New readings every 2 hours |

Open http://localhost:8000 (not the Vite port).

Before committing frontend changes:

```powershell
cd frontend
npm run lint
npm run build
```

## Commands

| Command (in `backend/`) | Does |
|---|---|
| `php artisan airlax:fetch-readings` | Fetch readings for all cities |
| `php artisan airlax:fetch-readings --city=3` | Fetch one city |
| `php artisan migrate:fresh --seed` | Reset the database (deletes accounts and saved places) |
| `php artisan route:list --path=api` | List API routes |

## Troubleshooting

| Problem | Fix |
|---|---|
| `cURL error 60: SSL certificate problem` | In `php.ini`, set `curl.cainfo` and `openssl.cafile` to `C:/xampp/apache/bin/curl-ca-bundle.crt` (or a bundle from https://curl.se/ca/cacert.pem). |
| `Vite manifest not found` or blank page | `npm run build` in `frontend/`, or keep `npm run dev` running. |
| `could not find driver` | Enable `pdo_sqlite` and `sqlite3` in `php.ini`, reopen the terminal. |
| `Failed to listen on 127.0.0.1:8000` | `php artisan serve --port=8001`, open http://localhost:8001. |
| `npm install` or Vite fails | Update Node.js to 22 LTS. |
| Old readings | `php artisan airlax:fetch-readings`, or keep `schedule:work` running. |

## Folders

```
airlax/
├── backend/                    Laravel API
│   ├── app/Console/Commands/   airlax:fetch-readings
│   ├── app/Http/Controllers/   controllers
│   ├── app/Services/           OpenMeteoService
│   ├── database/               migrations, seeders, SQLite file
│   ├── resources/views/        app shell, 404, code email
│   └── routes/                 api.php, web.php, console.php
├── frontend/src/               React app
│   ├── pages/                  one file per page
│   ├── components/             shared components
│   ├── api/                    Axios client and requests
│   ├── logic/                  helpers
│   ├── constants/              options, colours, levels
│   └── styles/main.css         Tailwind theme
└── docs/                       brief and mockups
```

## Credits

- Air quality, weather, place search: [Open-Meteo](https://open-meteo.com/) (CAMS data)
- Map tiles: © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors
