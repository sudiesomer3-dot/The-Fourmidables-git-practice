// Renders the dashboard: bed cards, irrigation today, alerts, weather.
Auth.requireLogin();

const bedName = id => (CONFIG.BEDS.find(b => b.id === id) || {}).name || id;
const fmtTime = iso => new Date(iso).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });

const METRICS = [
  { key: 'soil_moisture', label: 'Soil moisture', unit: '%',   threshold: 'soilMoisture' },
  { key: 'temperature',   label: 'Temperature',   unit: '°F',  threshold: 'temperature' },
  { key: 'humidity',      label: 'Humidity',      unit: '%',   threshold: 'humidity' },
  { key: 'light',         label: 'Light',         unit: ' lux', threshold: 'light' },
];

function isOutOfRange(metric, value) {
  const t = CONFIG.THRESHOLDS[metric.threshold];
  return value < t.min || value > t.max;
}

// ---------- Bed cards ----------
function renderBeds(readings) {
  const html = CONFIG.BEDS.map(bed => {
    const r = readings.find(x => x.bed_id === bed.id);
    const rows = METRICS.map(m => {
      const v = r ? r[m.key] : null;
      const bad = v !== null && isOutOfRange(m, v);
      const shown = v === null ? '-' : `${m.key === 'light' ? v.toLocaleString() : v}${m.unit}`;
      return `<div class="metric"><span>${m.label}</span><span class="value ${bad ? 'bad' : ''}">${shown}</span></div>`;
    }).join('');
    return `
      <article class="card bed-card">
        <h2>${bed.name}</h2>
        <p class="crop">${bed.crop} <span class="muted small">· ${bed.nodeId}</span></p>
        ${rows}
      </article>`;
  }).join('');
  document.getElementById('beds').innerHTML = html;
}

// ---------- Irrigation today ----------
function renderIrrigation(events) {
  const list = CONFIG.BEDS.map(bed => {
    const mine = events.filter(e => e.bed_id === bed.id);
    if (!mine.length) return `<li><strong>${bed.name}:</strong> no watering scheduled</li>`;
    const done = mine.filter(e => e.status === 'done');
    const gallons = done.reduce((s, e) => s + e.gallons, 0);
    const runs = mine.map(e =>
      `<span class="pill ${e.status}">${fmtTime(e.start_time)} · ${e.duration_min} min${e.status === 'done' ? ' ✓' : ''}</span>`
    ).join(' ');
    return `<li><strong>${bed.name}:</strong> ${gallons.toFixed(1)} gal used ${runs}</li>`;
  });
  const total = events.filter(e => e.status === 'done').reduce((s, e) => s + e.gallons, 0);
  list.push(`<li class="muted">Total water used today: <strong>${total.toFixed(1)} gal</strong></li>`);
  document.getElementById('irrigation').innerHTML = list.join('');
}

// ---------- Alerts ----------
function buildAlerts(readings, weather) {
  const alerts = [];
  for (const r of readings) {
    for (const m of METRICS) {
      const v = r[m.key];
      const t = CONFIG.THRESHOLDS[m.threshold];
      if (v < t.min) alerts.push({ level: 'warn', text: `${bedName(r.bed_id)}: ${m.label.toLowerCase()} is low (${v}${m.unit}, min ${t.min}${m.unit})` });
      if (v > t.max) alerts.push({ level: 'warn', text: `${bedName(r.bed_id)}: ${m.label.toLowerCase()} is high (${v}${m.unit}, max ${t.max}${m.unit})` });
    }
  }
  if (weather) {
    if (weather.rainChanceToday >= 60 || weather.rainChanceTomorrow >= 60) {
      alerts.push({ level: 'info', text: `Rain likely (${Math.max(weather.rainChanceToday, weather.rainChanceTomorrow)}% chance). Consider skipping the next watering.` });
    }
    if (weather.lowTomorrow <= CONFIG.THRESHOLDS.temperature.min) {
      alerts.push({ level: 'warn', text: `Frost risk: tomorrow's low is ${weather.lowTomorrow}°F. Cover the beds overnight.` });
    }
  }
  return alerts;
}

function renderAlerts(alerts) {
  document.getElementById('alerts').innerHTML = alerts.length
    ? alerts.map(a => `<li class="alert ${a.level}">${a.text}</li>`).join('')
    : '<li class="alert ok">All readings normal.</li>';
}

// ---------- Weather ----------
function renderWeather(w) {
  const el = document.getElementById('weather');
  if (!w) {
    el.innerHTML = `<span class="muted">Weather unavailable right now.</span>`;
    return;
  }
  el.innerHTML = `
    <div class="weather-main">
      <span class="weather-temp">${w.temp}°F</span>
      <div>
        <strong>${w.condition}</strong>
        <div class="muted small">${CONFIG.LOCATION.name}</div>
      </div>
    </div>
    <div class="weather-stats">
      <div><span class="muted small">High / Low</span><strong>${w.high}° / ${w.low}°</strong></div>
      <div><span class="muted small">Humidity</span><strong>${w.humidity}%</strong></div>
      <div><span class="muted small">Wind</span><strong>${w.wind} mph</strong></div>
      <div><span class="muted small">Rain today</span><strong>${w.rainChanceToday}%</strong></div>
    </div>`;
}

// ---------- Main loop ----------
let weatherCache = null;

async function refresh() {
  try {
    const [readings, irrigation] = await Promise.all([
      DataSource.getLatestReadings(),
      DataSource.getIrrigationToday(),
    ]);
    renderBeds(readings);
    renderIrrigation(irrigation);
    renderAlerts(buildAlerts(readings, weatherCache));
    const src = CONFIG.USE_DUMMY_DATA ? 'dummy data' : 'live sensors';
    document.getElementById('last-updated').textContent =
      `Last updated ${new Date().toLocaleTimeString()} · ${src}`;
  } catch (err) {
    console.error(err);
    document.getElementById('last-updated').textContent = `Couldn't load sensor data: ${err.message}`;
  }
}

async function refreshWeather() {
  try {
    weatherCache = await Weather.get();
  } catch (err) {
    console.error(err);
    weatherCache = null;
  }
  renderWeather(weatherCache);
}

document.getElementById('user-label').textContent = Auth.currentUser();
document.getElementById('logout-btn').addEventListener('click', () => Auth.logout());

(async () => {
  await refreshWeather();
  await refresh();
  setInterval(refresh, CONFIG.REFRESH_MS);
  setInterval(refreshWeather, 15 * 60 * 1000); // weather every 15 min
})();
