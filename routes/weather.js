const express = require('express');
const { readJson } = require('../utils/jsonStore');

const router = express.Router();

function decodeWeatherCode(code) {
  const map = {
    0: { en: 'Clear Sky', ta: 'தெளிவான வானம்', icon: 'sun' },
    1: { en: 'Mainly Clear', ta: 'பெரும்பாலும் தெளிவு', icon: 'sun' },
    2: { en: 'Partly Cloudy', ta: 'ஓரளவு மேகமூட்டம்', icon: 'cloud-sun' },
    3: { en: 'Overcast', ta: 'மேகமூட்டம்', icon: 'cloud' },
    45: { en: 'Morning Mist / Fog', ta: 'காலை மூடுபனி', icon: 'mist' },
    48: { en: 'Dense Hill Fog', ta: 'அடர் மலை பனி', icon: 'mist' },
    51: { en: 'Light Drizzle', ta: 'லேசான தூறல்', icon: 'drizzle' },
    53: { en: 'Moderate Drizzle', ta: 'மிதமான தூறல்', icon: 'drizzle' },
    61: { en: 'Light Rain', ta: 'லேசான மழை', icon: 'rain' },
    63: { en: 'Moderate Rain', ta: 'மிதமான மழை', icon: 'rain' },
    65: { en: 'Heavy Rain', ta: 'கனமழை', icon: 'rain' },
    80: { en: 'Rain Showers', ta: 'மழைத் தூறல்கள்', icon: 'rain' },
    81: { en: 'Moderate Showers', ta: 'மிதமான மழைப்பொழிவு', icon: 'rain' },
    95: { en: 'Thunderstorm', ta: 'இடியுடன் கூடிய மழை', icon: 'storm' }
  };
  return map[code] || { en: 'Variable Sky', ta: 'மாறுபடும் வானிலை', icon: 'cloud-sun' };
}

function buildAgriAdvisory(current, daily) {
  const humidity = current.relative_humidity_2m ?? 60;
  const rainToday = daily?.precipitation_sum?.[0] ?? 0;
  const wind = current.wind_speed_10m ?? 8;

  const advisoriesEn = [];
  const advisoriesTa = [];

  if (rainToday >= 5 || current.precipitation > 0.5) {
    advisoriesEn.push('Rain expected today: postpone foliar fertilizer/pesticide spraying and pause canal/drip irrigation.');
    advisoriesTa.push('இன்று மழை வாய்ப்பு உள்ளது: இலை வழி உரம்/மருந்து தெளிப்பைத் தள்ளிவைத்து பாசனத்தை நிறுத்தவும்.');
  } else if (wind > 18) {
    advisoriesEn.push('Elevated wind speed: avoid herbicide/pesticide spraying to prevent drift.');
    advisoriesTa.push('காற்றின் வேகம் அதிகம்: மருந்து தெளிப்பதைத் தவிர்க்கவும்.');
  } else {
    advisoriesEn.push('Favorable spray window during early morning (6:30–9:30 AM) or late afternoon.');
    advisoriesTa.push('காலை 6:30–9:30 அல்லது மாலை நேரத்தில் பயிர் பாதுகாப்புத் தெளிப்பு மேற்கொள்ளலாம்.');
  }

  if (humidity >= 80) {
    advisoriesEn.push('High humidity alert: monitor Cumbum grapes for Downy Mildew and paddy/banana for fungal leaf spots.');
    advisoriesTa.push('அதிக காற்றின் ஈரப்பதம்: கம்பம் திராட்சையில் அடிச்சாம்பல் மற்றும் வாழை/நெல்லில் பூஞ்சண நோய்களைக் கண்காணிக்கவும்.');
  } else {
    advisoriesEn.push('Moderate humidity levels: maintain regular drip moisture schedules.');
    advisoriesTa.push('மிதமான ஈரப்பதம் உள்ளது: வழக்கமான சொட்டு நீர்ப்பாசனத்தைத் தொடரவும்.');
  }

  return { en: advisoriesEn, ta: advisoriesTa };
}

router.get('/', async (req, res) => {
  const localityId = String(req.query.locality || 'theni').trim().toLowerCase();
  const localities = readJson('localities.json') || [];
  const locality = localities.find((l) => l.id === localityId);

  if (!locality) {
    return res.status(400).json({
      ok: false,
      error: 'Weather lookup is restricted to verified Theni District localities.',
      error_ta: 'தேனி மாவட்டத்தில் உள்ள பகுதிகளுக்கு மட்டுமே வானிலை பார்க்க முடியும்.'
    });
  }

  const url =
    `https://api.open-meteo.com/v1/forecast?latitude=${locality.lat}&longitude=${locality.lon}` +
    `&current=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m` +
    `&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max` +
    `&timezone=Asia%2FKolkata&forecast_days=7`;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 7000);

  try {
    const response = await fetch(url, { signal: controller.signal });

    if (!response.ok) {
      throw new Error(`Open-Meteo HTTP ${response.status}`);
    }
    const data = await response.json();
    const current = data.current || {};
    const daily = data.daily || {};

    return res.json({
      ok: true,
      source: 'live',
      provider: 'Open-Meteo Live Weather API',
      fetched_at: new Date().toISOString(),
      locality,
      current: {
        temperature_c: current.temperature_2m,
        feels_like_c: current.apparent_temperature,
        humidity_pct: current.relative_humidity_2m,
        precipitation_mm: current.precipitation,
        wind_kmh: current.wind_speed_10m,
        condition: decodeWeatherCode(current.weather_code)
      },
      daily: (daily.time || []).map((date, idx) => ({
        date,
        temp_max_c: daily.temperature_2m_max?.[idx],
        temp_min_c: daily.temperature_2m_min?.[idx],
        rain_mm: daily.precipitation_sum?.[idx],
        rain_prob_pct: daily.precipitation_probability_max?.[idx],
        condition: decodeWeatherCode(daily.weather_code?.[idx])
      })),
      advisory: buildAgriAdvisory(current, daily)
    });
  } catch (err) {
    return res.json({
      ok: true,
      source: 'unavailable',
      provider: 'Open-Meteo Live Weather API (Currently Unreachable)',
      error_detail: err.message,
      message_en:
        'Live weather feed could not be reached from the server. No fake live weather is shown; displaying verified seasonal climate reference for this Theni locality instead.',
      message_ta:
        'நேரடி வானிலை சேவையைத் தொடர்பு கொள்ள முடியவில்லை. போலியான நேரடித் தரவுகள் காட்டப்படவில்லை; தேனி பகுதியின் சரிபார்க்கப்பட்ட பருவகாலத் தகவல் கீழே காட்டப்படுகிறது.',
      locality,
      climate_baseline: locality.climate_baseline
    });
  } finally {
    clearTimeout(timeout);
  }
});

module.exports = router;
