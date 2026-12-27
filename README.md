# Desk Companion

Turn an old tablet into a desk display. A Python hub on your PC serves a lightweight dashboard over home Wi-Fi. Glance at the weather, check a deadline, see which machines are online or pause Spotify without switching windows.

![Landscape dashboard with clock, weather, year progress, device status, tasks and a pinned note](docs/screenshots/home.png)

*Screenshots use fictional demo data. A fresh install starts with empty tasks and notes.*

[Quick start](#quick-start) · [Tablet](#tablet-setup) · [Integrations](#optional-integrations) · [Security](#security-and-privacy) · [Troubleshooting](#troubleshooting) · [Development](#development)

> **Trusted home networks only.** The hub uses HTTP. Keep it behind your firewall. Never forward its ports to the internet. GitHub hosts the source code. The dashboard needs the Python server running on your PC.

## What you get

| Screen | What you can do |
| --- | --- |
| Home | Read the local clock, weather, year dots, day progress and next tasks. Tap Pip, the animated SVG companion. |
| Devices | Inspect CPU by core, RAM, disk, network rates, uptime, recent history and the five largest processes by memory. Temperature and NVIDIA GPU readings depend on hardware support. |
| Network | On a supported iBall router, see WAN status, Wi-Fi name, connected clients, speeds and traffic counters. |
| Media | See the current track, artist, art, progress and playback device. Play, pause, skip and adjust supported volume controls. |
| Tasks | Group work by deadline, set priorities, mark items done, edit notes and pin one to Home. |
| Weather | Tap the clock for the next 12 hours, five-day outlook, sunrise, sunset and US AQI. |
| Settings | Personalize names, city, clock format, optional life-day count, reduced motion and dimming hours. Check browser and viewport details. |

![Tasks and notes with independent scrolling lists](docs/screenshots/tasks.png)

<details>
<summary>Portrait layout · 600 × 1024</summary>

<img src="docs/screenshots/portrait.png" alt="Two-column dashboard with bottom navigation" width="360">

</details>

## Quick start

Use Python 3.14 with pip and venv, a Windows or Linux PC, and a browser on the same trusted network. Run commands from the project root. No frontend build or Node.js installation is needed to use the dashboard.

### 1. Install dependencies

**Windows PowerShell**

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
```

**Linux**

```sh
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
```

### 2. Create a private configuration

Run this once from the project root. Use `python3` on Linux. It creates `.env` from [the blank template](.env.example) with four independent random tokens. It refuses to overwrite an existing file.

```sh
python -c "from pathlib import Path; import secrets; template=Path('.env.example').read_text(); f=open('.env','x'); f.writelines(line+(secrets.token_urlsafe(24) if line.endswith('_TOKEN=') else '')+chr(10) for line in template.splitlines()); f.close()"
```

On Linux, run `chmod 600 .env`. On Windows, keep the project in a folder accessible only to trusted users. Leave optional integration fields blank until needed.

| Variable | Who uses it |
| --- | --- |
| `TABLET_TOKEN` | The tablet browser and the local Spotify authorization form |
| `WINDOWS_TOKEN`, `LINUX_TOKEN` | One dedicated reporting token per remote PC slot |
| `IPHONE_TOKEN` | The iPhone battery Shortcut |
| `SPOTIFY_CLIENT_ID`, `SPOTIFY_CLIENT_SECRET` | The hub's Spotify app registration |
| `ROUTER_PASSWORD` | Optional iBall login, read by the hub only |
| `ROUTER_USERNAME` | Unused by the password-only iBall model |

Use strong random tokens. Keep the original values private. Restart the hub after changing device tokens.

### 3. Start the hub

Find your PC's active Wi-Fi or Ethernet IPv4 address using `ipconfig` on Windows or `ip -4 addr` on Linux. Replace `LAN_IP` below with that address. Use the PC address, not the router address.

**Windows**

```powershell
.\.venv\Scripts\python.exe run.py LAN_IP
```

**Linux**

```sh
.venv/bin/python run.py LAN_IP
```

Without an IP argument, the hub listens on loopback for PC-only testing. With a LAN address, open `http://LAN_IP:8765/` on the PC and tablet. The separate listener at `http://127.0.0.1:8000/` is for local use on the hub PC, including Spotify authorization.

Allow inbound TCP 8765 only from the trusted local subnet on your private network profile. Keep port 8000 local. Leave the terminal open and the PC awake. Press Ctrl+C to stop. Reserving the PC's address in DHCP helps keep bookmarks and agents working.

## Tablet setup

1. Open `http://LAN_IP:8765/` and enter the value of `TABLET_TOKEN` from the PC's `.env`. Only enter this token on your own hub.
2. Open **Settings**, enter your name, search for your city and choose the correct region. The clock uses the tablet's local time. The forecast uses the selected city's timezone.
3. Choose **Add to Home screen** and launch the shortcut. If the browser keeps its address bar, try [Fully Kiosk Browser](https://www.fully-kiosk.com/docs/en/getting-started/installation) with the dashboard as its start URL. A different browser needs pairing again.
4. Open **Tasks**, add an item and write a note. Wait for **Saved** before reloading. Tap **Pin to Home** to change the featured note.

The layout targets Chrome 55 compatibility and a 1024 × 600 tablet. A Samsung Galaxy Tab 3 Lite running Android 7.1.2 reported a 1024 × 512 viewport with browser controls visible. Layout tests use desktop Chrome at several sizes. Actual performance varies by browser and device.

## Optional integrations

### Weather and air quality

The hub uses [Open-Meteo geocoding](https://open-meteo.com/en/docs/geocoding-api), [forecast data](https://open-meteo.com/en/docs) and [CAMS air quality via Open-Meteo](https://open-meteo.com/en/docs/air-quality-api). No API key is configured for this personal setup. Searches send the city name to the provider. Forecast requests send the selected coordinates. The hub caches results for 15 minutes.

### Windows and Linux agents

The hub already reports its own PC. For another computer, copy only the `agent/` directory to it. Install `psutil` and `httpx` in its Python environment. From the directory containing `agent/`, set the variables below and start the sender. Each slot represents one computer.

**PowerShell**

```powershell
python -m pip install psutil httpx
$env:HUB_URL = 'http://LAN_IP:8765'
$env:DEVICE_ID = 'windows'
$env:DEVICE_TOKEN = [System.Net.NetworkCredential]::new('', (Read-Host 'Windows token' -AsSecureString)).Password
python -m agent.send
```

**Linux Bash** with a virtual environment active

```bash
python -m pip install psutil httpx
export HUB_URL=http://LAN_IP:8765
export DEVICE_ID=linux
read -rs -p 'Linux token: ' DEVICE_TOKEN
export DEVICE_TOKEN
python -m agent.send
```

Enter the corresponding `WINDOWS_TOKEN` or `LINUX_TOKEN` at the prompt. Senders report roughly every five seconds. After 30 seconds without a report, the hub marks that agent offline on the next status check. Temperature readings may be unavailable on Windows. GPU data requires `nvidia-smi`.

### iPhone battery with Shortcuts

1. Create a shortcut called **Desk Battery**. Add **Get Battery Level** or **Get Battery Status** set to battery level.
2. Add a **URL** action containing `http://LAN_IP:8765/api/v1/devices/iphone`.
3. Add **Get Contents of URL**, expand the options and choose **POST**.
4. Add the header `Authorization` with the value `Bearer YOUR_IPHONE_TOKEN`. Replace the placeholder with the actual `IPHONE_TOKEN`. Keep the space after `Bearer`.
5. Select a JSON request body. Add a **Number** field named `battery` and select the Battery Level output.
6. Run once on home Wi-Fi, grant local network access and check **Devices**. Optionally trigger it when connecting to a charger at home.

The iPhone card shows the last report and its age. It does not track continuous presence. See [Apple's Shortcuts guide](https://support.apple.com/en-eg/guide/shortcuts/apd58d46713f/ios).

### Spotify

1. Sign in to the [Spotify Developer Dashboard](https://developer.spotify.com/dashboard) with a Premium account. Create an app for personal use, enter a name and description and select Web API if prompted.
2. Add this exact redirect URI and save the app.

   ```text
   http://127.0.0.1:8000/api/v1/spotify/callback
   ```

3. Open the app's settings and copy the Client ID and Client Secret into the corresponding `SPOTIFY_CLIENT_ID` and `SPOTIFY_CLIENT_SECRET` fields in the PC's `.env`. Save the file. Keep existing device tokens intact.
4. On the hub PC, open [Connect Spotify](http://127.0.0.1:8000/api/v1/spotify/connect). Enter `TABLET_TOKEN` and approve Spotify's playback permissions. Registering the redirect URI alone does not authorize playback.
5. Start a track in Spotify and open **Media** on the tablet. Audio stays on the active Spotify device. Volume depends on that device's capabilities.

The hub handles authorization and token refresh. To revoke access, remove the app in [Spotify account settings](https://www.spotify.com/account/apps/). See [Spotify app requirements](https://developer.spotify.com/personal/documentation/web-api/concepts/apps) and [playback state](https://developer.spotify.com/personal/documentation/web-api/reference/get-information-about-the-users-current-playback).

### iBall iB-WRB333N router

This optional adapter targets the password-only interface at `http://192.168.1.1`. Use it only with your own compatible router on a trusted network. Confirm the address belongs to that router before setting `ROUTER_PASSWORD`. Leave the field empty on other networks or unsupported hardware.

The hub signs in and reads status, wireless, connected-client and traffic pages. It exposes no router settings or reboot actions. Tap **Network** on Home to see WAN connectivity, connection duration, Wi-Fi name, current speeds and per-client MB counters. WAN duration can differ from hardware uptime. The counter reset interval is unknown, so these numbers cannot establish monthly usage. Status is cached for 30 seconds. A failed request delays the next attempt by 90 seconds.

## Security and privacy

- Keep `.env`, `desk.sqlite` and sidecar files, logs, backups, and live screenshots out of Git. The database can contain personal notes, tasks, device reports, weather coordinates and a Spotify refresh token.
- HTTP carries bearer tokens and the router login without transport encryption. Use a trusted isolated LAN. Do not expose this service to public or guest networks. Treat an older Android browser as a dedicated display.
- The tablet stores its token and preferences in browser local storage. Use **Unpair** and clear site data before giving the tablet away. Rotate the token on the hub if a paired device is lost.
- Only share the token needed for each integration. Never send the entire `.env` to an agent. The tablet token grants organizer access, network visibility and playback controls.
- For a backup, stop the hub and securely copy `desk.sqlite` and `.env`. Restore both while stopped. Browser preferences are separate.
- Before publishing changes, inspect `git status --short` and `git diff --cached`. Ignore rules cannot remove previously committed credentials. Revoke exposed secrets immediately.

## Troubleshooting

| Symptom | Check |
| --- | --- |
| Tablet cannot connect | Test the LAN URL on the PC first. Confirm the PC is awake, the private IP is current, both devices share a reachable network and TCP 8765 is allowed. |
| Pairing fails | Check that the project-root file is named `.env`, restart after a token change and use the tablet token without quotation marks. |
| Weather is blank | Choose a city in Settings and check the hub's internet access. AQI can be unavailable independently. |
| Spotify says Not set up | Confirm both keys are saved in `.env`, then open the local connection page on the PC. |
| Spotify redirect fails | Match the exact loopback address, port and callback path. Use `127.0.0.1` instead of `localhost`. |
| Offline or conflicting edits | Keep the page open until saving succeeds. For a conflict, copy pending edits before reloading. This is a single-user organizer. |
| Router unavailable | Check model, address and password. Firmware differences may prevent reading the router UI. |

## Development

```text
Tablet browser ─── HTTP 8765 ──► FastAPI hub ──► SQLite
Windows / Linux agents ────────►     │
iPhone Shortcut ───────────────►     ├── PC stats via psutil
                                    ├── Open-Meteo and Spotify
                                    └── Optional iBall status pages
```

| Path | Purpose |
| --- | --- |
| `run.py` | LAN and loopback listeners served by one Uvicorn process |
| `server/` | FastAPI routes, SQLite, weather cache, Spotify and router clients |
| `agent/` | Cross-platform machine statistics and heartbeat sender |
| `web/` | Handwritten HTML, CSS, classic JavaScript widgets, manifest and local assets |
| `tests/` | Browser layout, pairing, persistence, agent and simulated Spotify checks |
| `docs/screenshots/` | Public demo images |

### API overview

All routes below use the `/api/v1` prefix. Authenticated requests send `Authorization: Bearer TOKEN`.

| Method and path | Access |
| --- | --- |
| `GET /state`, `GET /network` | Tablet |
| `GET /organizer`, `PUT /organizer` | Tablet, with revision checks on writes |
| `GET /cities?q=...`, `GET /weather?lat=...&lon=...` | Tablet |
| `POST /agents/heartbeat` | Matching Windows or Linux agent |
| `POST /devices/iphone` | iPhone |
| `GET /media`, `POST /media/{action}` | Tablet. Actions are play, pause, next, previous and volume with `?volume=0` through `100` |
| `GET/POST /spotify/connect`, `GET /spotify/callback` | Hub loopback only. Connection requires the tablet token and callback state validation. |

### Run tests

Install Chrome, Node.js and npm for browser tests. Activate the project's Python environment first with `.\.venv\Scripts\Activate.ps1` on Windows or `source .venv/bin/activate` in Bash.

```sh
npm install --no-save --package-lock=false playwright
python tests/serve_test.py
python -m tests.spotify_test
```

The browser suite uses a temporary database, isolated tokens and a loopback server. It checks pairing, edits, restart persistence and layouts including 1024 × 512 and 600 × 1024. Spotify tests simulate provider responses. They do not verify your Spotify account, physical tablet, remote agents or router.

## Credits and licensing

The interface bundles [Nunito under the SIL Open Font License](web/assets/fontsource-nunito-6.0.1.LICENSE) and [Material Symbols Rounded under Apache 2.0](web/assets/material-symbols-svg-400-0.51.0.LICENSE). Weather and air quality come from Open-Meteo and CAMS. Spotify remains an optional external service.

No separate license has been chosen for the original application code. The bundled asset licenses cover their respective assets.

