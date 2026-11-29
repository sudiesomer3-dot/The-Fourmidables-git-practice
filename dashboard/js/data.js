// Data layer for the dashboard.
// Everything the page shows comes through DataSource. Right now it generates dummy
// readings. When the Pi + database are ready, set CONFIG.USE_DUMMY_DATA = false and
// the same functions call the real API instead. The JSON shapes are the same either way
// (see README.md), so dashboard.js doesn't change.

const DataSource = (() => {
  // ---------- Dummy data model ----------
  // Watering schedule per bed (24h clock) + gallons per run.
  const IRRIGATION = {
    carrot:  { times: [6, 18],  gallons: 1.5, durationMin: 10, dryRate: 14, floor: 35 },
    kale:    { times: [6.5, 18.5], gallons: 1.8, durationMin: 12, dryRate: 12, floor: 32 },
    // Lettuce is only watered once a day and dries faster,
    // so it drops below the moisture threshold later in the day (shows off the alerts).
    lettuce: { times: [7],     gallons: 1.2, durationMin: 8,  dryRate: 6,  floor: 15 },
  };
  const TEMP_OFFSET = { carrot: 0, kale: -1.5, lettuce: 1 };

  // Small repeatable "random" wobble so numbers look real but don't jump on every refresh.
  function noise(seed) {
    let h = 0;
    for (const c of seed) h = (h * 31 + c.charCodeAt(0)) | 0;
    const x = Math.sin(h) * 10000;
    return x - Math.floor(x) - 0.5; // -0.5 .. 0.5
  }

  function hourOfDay(d) {
    return d.getHours() + d.getMinutes() / 60;
  }

  function hoursSinceLastWatering(bedId, at) {
    const h = hourOfDay(at);
    const times = IRRIGATION[bedId].times;
    const todayPast = times.filter(t => t <= h);
    if (todayPast.length) return h - Math.max(...todayPast);
    return h + (24 - Math.max(...times)); // last one was yesterday
  }

  function reading(bed, at) {
    const cfg = IRRIGATION[bed.id];
    const slot = Math.floor(at.getTime() / (15 * 60 * 1000)); // changes every 15 min
    const n = k => noise(`${bed.id}-${k}-${slot}`);
    const h = hourOfDay(at);

    const sinceWater = hoursSinceLastWatering(bed.id, at);
    const moisture = cfg.floor + 50 * Math.exp(-sinceWater / cfg.dryRate) + n('m') * 2;

    // Late-November North Texas: ~58°F average, warmest around 3 PM.
    const temp = 58 + 10 * Math.cos((2 * Math.PI * (h - 15)) / 24) + TEMP_OFFSET[bed.id] + n('t') * 1.5;
    const humidity = 70 - 1.6 * (temp - 58) + n('h') * 4;
    const light = h > 7 && h < 17.5
      ? Math.max(0, 55000 * Math.sin((Math.PI * (h - 7)) / 10.5) + n('l') * 4000)
      : 0;

    return {
      node_id: bed.nodeId,
      bed_id: bed.id,
      timestamp: at.toISOString(),
      soil_moisture: round(moisture, 1),   // %
      temperature: round(temp, 1),         // °F
      humidity: round(clamp(humidity, 0, 100), 1), // %
      light: Math.round(light),            // lux
    };
  }

  function irrigationToday(now) {
    const h = hourOfDay(now);
    const events = [];
    for (const bed of CONFIG.BEDS) {
      const cfg = IRRIGATION[bed.id];
      for (const t of cfg.times) {
        const start = new Date(now);
        start.setHours(Math.floor(t), Math.round((t % 1) * 60), 0, 0);
        events.push({
          bed_id: bed.id,
          start_time: start.toISOString(),
          duration_min: cfg.durationMin,
          gallons: cfg.gallons,
          status: t <= h ? 'done' : 'scheduled',
        });
      }
    }
    return events;
  }

  // ---------- Helpers ----------
  function round(v, d) { const p = 10 ** d; return Math.round(v * p) / p; }
  function clamp(v, lo, hi) { return Math.min(hi, Math.max(lo, v)); }

  async function getJSON(path) {
    const res = await fetch(`${CONFIG.API_BASE_URL}${path}`);
    if (!res.ok) throw new Error(`API ${path} returned ${res.status}`);
    return res.json();
  }

  // ---------- Public API (same for dummy + real) ----------
  return {
    // Latest reading for each sensor node -> GET /readings/latest
    async getLatestReadings() {
      if (!CONFIG.USE_DUMMY_DATA) return getJSON('/readings/latest');
      const now = new Date();
      return CONFIG.BEDS.map(bed => reading(bed, now));
    },

    // Today's watering runs (done + scheduled) -> GET /irrigation/today
    async getIrrigationToday() {
      if (!CONFIG.USE_DUMMY_DATA) return getJSON('/irrigation/today');
      return irrigationToday(new Date());
    },

    // Readings every 15 min for the last N hours -> GET /readings?hours=N
    // (not on the wireframe yet, but ready for charts later)
    async getHistory(hours = 24) {
      if (!CONFIG.USE_DUMMY_DATA) return getJSON(`/readings?hours=${hours}`);
      const out = [];
      const end = Date.now();
      for (let t = end - hours * 3600000; t <= end; t += 15 * 60000) {
        for (const bed of CONFIG.BEDS) out.push(reading(bed, new Date(t)));
      }
      return out;
    },
  };
})();
