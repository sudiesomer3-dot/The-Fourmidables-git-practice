# AgriMaster Dashboard

Web dashboard for AgriMaster. It follows the Login and Dashboard screens from our design doc. Right now it runs on **dummy sensor data** plus **live weather** from Open-Meteo.

## Run it

**Easiest:** In VS Code, install the **Live Server** extension. Right-click `index.html` and pick **Open with Live Server**.

**Or:** Double-click `index.html` to open it in a browser.

Demo logins: `sponsor` or `fourmidables`

## Files

| File | What it does |
|---|---|
| `index.html` | Login screen |
| `dashboard.html` | Main dashboard: bed cards, irrigation today, alerts, weather |
| `js/config.js` | **All settings**: beds, thresholds, location, dummy/live switch |
| `js/data.js` | Dummy data generator + real API calls |
| `js/weather.js` | Open-Meteo weather API (free, no key) |
| `js/dashboard.js` | Draws everything and refreshes every 30s |
| `js/auth.js` | Placeholder login (no real auth yet) |
| `css/styles.css` | Styling |

## Switching to real sensor data

1. Build the backend endpoints below. They're the contract between the Pi/database side and this dashboard.
2. In `js/config.js`, set `USE_DUMMY_DATA: false` and set `API_BASE_URL`.

Nothing else needs to change.

### `GET /readings/latest`
Latest reading per sensor node:
```json
[
  {
    "node_id": "NODE-01",
    "bed_id": "carrot",
    "timestamp": "2026-11-29T22:15:00Z",
    "soil_moisture": 54.2,
    "temperature": 61.3,
    "humidity": 65.1,
    "light": 32000
  }
]
```
Units: soil_moisture %, temperature °F, humidity %, light lux.

### `GET /irrigation/today`
```json
[
  {
    "bed_id": "carrot",
    "start_time": "2026-11-29T12:00:00Z",
    "duration_min": 10,
    "gallons": 1.5,
    "status": "done"
  }
]
```
`status` is `"done"` or `"scheduled"`.

### `GET /readings?hours=24`
Same shape as `/readings/latest`, with every reading from the last N hours. This one's for charts later.

## Notes / to-do
- Alert thresholds in `config.js` are placeholders. Confirm them with the sponsor.
- `LOCATION` defaults to Denton, TX. Update it to the test bed's actual location.
- The dummy lettuce bed is set to dry out later in the day on purpose, so the alerts have something to show.
- Login is a placeholder. Real auth comes with the backend.
