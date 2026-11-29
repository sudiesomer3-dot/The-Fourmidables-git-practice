// AgriMaster dashboard settings — change things here, not in the other files.
const CONFIG = {
  // true  = use generated dummy data (for now)
  // false = pull from the real backend at API_BASE_URL (once the Pi + database are up)
  USE_DUMMY_DATA: true,
  API_BASE_URL: 'http://localhost:5000/api',

  // How often the dashboard refreshes (ms)
  REFRESH_MS: 30000,

  // Placeholder login until real auth exists
  VALID_USER_IDS: ['sponsor', 'fourmidables'],

  // Test bed location for the weather API (default: Denton, TX — update to the real site)
  LOCATION: { name: 'Denton, TX', lat: 33.2148, lon: -97.1331 },

  // One entry per bed in the wireframe
  BEDS: [
    { id: 'carrot',  name: 'Carrot bed',  crop: 'Carrots', nodeId: 'NODE-01' },
    { id: 'kale',    name: 'Kale bed',    crop: 'Kale',    nodeId: 'NODE-02' },
    { id: 'lettuce', name: 'Lettuce bed', crop: 'Lettuce', nodeId: 'NODE-03' },
  ],

  // Alert thresholds (abnormal condition alerts). Confirm real values with the sponsor.
  THRESHOLDS: {
    soilMoisture: { min: 30, max: 80 },   // %
    temperature:  { min: 35, max: 90 },   // °F (35 = frost risk)
    humidity:     { min: 25, max: 90 },   // %
    light:        { min: 0,  max: 90000 } // lux
  },
};
