// All 31 Karnataka districts.
// zone: agro-climatic grouping used in the UI. soil: dominant soil.
// clim: sample climate baseline (t = mean temp C, h = mean relative humidity %, r = annual rainfall mm),
//       used only when NASA POWER is offline.
// trad: crop ids famous in that district (ids come from crops.js).
// lat/lon: district-centre point for NASA POWER lookups.
const ZONES = ['kalyana', 'kittur', 'central', 'oldmysuru', 'coastal'];

const DISTRICTS = [
  { name: 'Bagalkot', kn: 'ಬಾಗಲಕೋಟೆ', lat: 16.18, lon: 75.70, zone: 'kittur', soil: 'Black Cotton', clim: { t: 27.5, h: 55, r: 580 }, trad: ['sugarcane', 'pomegranate', 'grapes', 'sorghum', 'sunflower'] },
  { name: 'Ballari', kn: 'ಬಳ್ಳಾರಿ', lat: 15.14, lon: 76.92, zone: 'kalyana', soil: 'Black Cotton', clim: { t: 28, h: 55, r: 580 }, trad: ['drychilli', 'sorghum', 'cotton', 'groundnut', 'rice'] },
  { name: 'Belagavi', kn: 'ಬೆಳಗಾವಿ', lat: 15.85, lon: 74.50, zone: 'kittur', soil: 'Black Cotton', clim: { t: 24.5, h: 68, r: 1200 }, trad: ['sugarcane', 'soybean', 'potato', 'maize', 'rice'] },
  { name: 'Bengaluru Rural', kn: 'ಬೆಂಗಳೂರು ಗ್ರಾಮಾಂತರ', lat: 13.20, lon: 77.70, zone: 'oldmysuru', soil: 'Red Loam', clim: { t: 24, h: 66, r: 800 }, trad: ['ragi', 'tomato', 'frenchbeans', 'marigold', 'avare'] },
  { name: 'Bengaluru Urban', kn: 'ಬೆಂಗಳೂರು ನಗರ', lat: 12.97, lon: 77.59, zone: 'oldmysuru', soil: 'Red Loam', clim: { t: 24, h: 66, r: 900 }, trad: ['ragi', 'tomato', 'frenchbeans', 'marigold'] },
  { name: 'Bidar', kn: 'ಬೀದರ್', lat: 17.91, lon: 77.52, zone: 'kalyana', soil: 'Black Cotton', clim: { t: 26, h: 60, r: 880 }, trad: ['pigeonpea', 'soybean', 'chickpea', 'greengram', 'blackgram'] },
  { name: 'Chamarajanagar', kn: 'ಚಾಮರಾಜನಗರ', lat: 11.92, lon: 76.94, zone: 'oldmysuru', soil: 'Red Loam', clim: { t: 25, h: 62, r: 750 }, trad: ['turmeric', 'banana', 'ragi', 'maize'] },
  { name: 'Chikkaballapur', kn: 'ಚಿಕ್ಕಬಳ್ಳಾಪುರ', lat: 13.43, lon: 77.73, zone: 'oldmysuru', soil: 'Red Loam', clim: { t: 24.5, h: 62, r: 750 }, trad: ['tomato', 'potato', 'mulberry', 'frenchbeans', 'ragi'] },
  { name: 'Chikkamagaluru', kn: 'ಚಿಕ್ಕಮಗಳೂರು', lat: 13.32, lon: 75.77, zone: 'central', soil: 'Laterite', clim: { t: 22.5, h: 75, r: 1900 }, trad: ['arecanut', 'blackpepper', 'cardamom', 'ginger', 'rice'] },
  { name: 'Chitradurga', kn: 'ಚಿತ್ರದುರ್ಗ', lat: 14.23, lon: 76.40, zone: 'central', soil: 'Red Loam', clim: { t: 26, h: 58, r: 600 }, trad: ['onion', 'maize', 'groundnut', 'sunflower', 'banana'] },
  { name: 'Dakshina Kannada', kn: 'ದಕ್ಷಿಣ ಕನ್ನಡ', lat: 12.87, lon: 74.88, zone: 'coastal', soil: 'Laterite', clim: { t: 27.5, h: 82, r: 3800 }, trad: ['arecanut', 'coconut', 'rice', 'blackpepper', 'cashew'] },
  { name: 'Davanagere', kn: 'ದಾವಣಗೆರೆ', lat: 14.47, lon: 75.92, zone: 'central', soil: 'Black Cotton', clim: { t: 26.5, h: 60, r: 650 }, trad: ['maize', 'rice', 'arecanut', 'onion', 'sunflower'] },
  { name: 'Dharwad', kn: 'ಧಾರವಾಡ', lat: 15.46, lon: 75.01, zone: 'kittur', soil: 'Black Cotton', clim: { t: 24.5, h: 65, r: 800 }, trad: ['drychilli', 'wheat', 'sorghum', 'cotton', 'soybean'] },
  { name: 'Gadag', kn: 'ಗದಗ', lat: 15.43, lon: 75.63, zone: 'kittur', soil: 'Black Cotton', clim: { t: 27, h: 55, r: 620 }, trad: ['onion', 'drychilli', 'sorghum', 'chickpea', 'wheat'] },
  { name: 'Hassan', kn: 'ಹಾಸನ', lat: 13.00, lon: 76.10, zone: 'central', soil: 'Red Loam', clim: { t: 23.5, h: 70, r: 1000 }, trad: ['ragi', 'coconut', 'potato', 'ginger', 'maize'] },
  { name: 'Haveri', kn: 'ಹಾವೇರಿ', lat: 14.79, lon: 75.40, zone: 'kittur', soil: 'Black Cotton', clim: { t: 25.5, h: 65, r: 850 }, trad: ['drychilli', 'maize', 'cotton', 'groundnut', 'rice'] },
  { name: 'Kalaburagi', kn: 'ಕಲಬುರಗಿ', lat: 17.33, lon: 76.83, zone: 'kalyana', soil: 'Black Cotton', clim: { t: 27.5, h: 55, r: 750 }, trad: ['pigeonpea', 'chickpea', 'sorghum', 'greengram', 'blackgram'] },
  { name: 'Kodagu', kn: 'ಕೊಡಗು', lat: 12.42, lon: 75.74, zone: 'central', soil: 'Laterite', clim: { t: 21.5, h: 82, r: 2700 }, trad: ['blackpepper', 'cardamom', 'ginger', 'rice', 'arecanut'] },
  { name: 'Kolar', kn: 'ಕೋಲಾರ', lat: 13.14, lon: 78.13, zone: 'oldmysuru', soil: 'Red Loam', clim: { t: 25, h: 62, r: 750 }, trad: ['tomato', 'mango', 'potato', 'ragi', 'frenchbeans'] },
  { name: 'Koppal', kn: 'ಕೊಪ್ಪಳ', lat: 15.35, lon: 76.15, zone: 'kalyana', soil: 'Black Cotton', clim: { t: 27.5, h: 55, r: 600 }, trad: ['rice', 'sorghum', 'pigeonpea', 'pomegranate', 'drychilli'] },
  { name: 'Mandya', kn: 'ಮಂಡ್ಯ', lat: 12.52, lon: 76.90, zone: 'oldmysuru', soil: 'Alluvial', clim: { t: 25.5, h: 65, r: 700 }, trad: ['sugarcane', 'rice', 'ragi', 'coconut'] },
  { name: 'Mysuru', kn: 'ಮೈಸೂರು', lat: 12.30, lon: 76.65, zone: 'oldmysuru', soil: 'Red Loam', clim: { t: 25, h: 65, r: 800 }, trad: ['rice', 'ragi', 'maize', 'sugarcane', 'tomato'] },
  { name: 'Raichur', kn: 'ರಾಯಚೂರು', lat: 16.20, lon: 77.36, zone: 'kalyana', soil: 'Black Cotton', clim: { t: 28, h: 52, r: 620 }, trad: ['rice', 'cotton', 'sorghum', 'pigeonpea', 'drychilli'] },
  { name: 'Ramanagara', kn: 'ರಾಮನಗರ', lat: 12.72, lon: 77.28, zone: 'oldmysuru', soil: 'Red Loam', clim: { t: 25, h: 64, r: 850 }, trad: ['mulberry', 'ragi', 'mango', 'coconut'] },
  { name: 'Shivamogga', kn: 'ಶಿವಮೊಗ್ಗ', lat: 13.93, lon: 75.57, zone: 'central', soil: 'Laterite', clim: { t: 24.5, h: 75, r: 1800 }, trad: ['arecanut', 'rice', 'maize', 'ginger', 'blackpepper'] },
  { name: 'Tumakuru', kn: 'ತುಮಕೂರು', lat: 13.34, lon: 77.10, zone: 'oldmysuru', soil: 'Red Loam', clim: { t: 25, h: 60, r: 700 }, trad: ['ragi', 'coconut', 'groundnut', 'avare'] },
  { name: 'Udupi', kn: 'ಉಡುಪಿ', lat: 13.34, lon: 74.75, zone: 'coastal', soil: 'Laterite', clim: { t: 27, h: 82, r: 4000 }, trad: ['rice', 'coconut', 'arecanut', 'cashew', 'pineapple'] },
  { name: 'Uttara Kannada', kn: 'ಉತ್ತರ ಕನ್ನಡ', lat: 14.80, lon: 74.40, zone: 'kittur', soil: 'Laterite', clim: { t: 26, h: 78, r: 2800 }, trad: ['rice', 'arecanut', 'mango', 'cashew', 'coconut'] },
  { name: 'Vijayapura', kn: 'ವಿಜಯಪುರ', lat: 16.83, lon: 75.72, zone: 'kittur', soil: 'Black Cotton', clim: { t: 27.5, h: 52, r: 570 }, trad: ['grapes', 'pomegranate', 'sorghum', 'chickpea', 'sugarcane'] },
  { name: 'Vijayanagara', kn: 'ವಿಜಯನಗರ', lat: 15.33, lon: 76.46, zone: 'kalyana', soil: 'Black Cotton', clim: { t: 27.5, h: 55, r: 600 }, trad: ['rice', 'drychilli', 'maize', 'sunflower', 'cotton'] },
  { name: 'Yadgir', kn: 'ಯಾದಗಿರಿ', lat: 16.77, lon: 77.14, zone: 'kalyana', soil: 'Black Cotton', clim: { t: 28, h: 54, r: 700 }, trad: ['pigeonpea', 'cotton', 'sorghum', 'rice', 'greengram'] }
];

module.exports = { DISTRICTS, DISTRICT_NAMES: DISTRICTS.map(d => d.name), ZONES };