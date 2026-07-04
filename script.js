// script.js

// ---- Elements ----
const form   = document.getElementById("searchForm");
const input  = document.getElementById("cityInput");
const btn    = document.getElementById("searchBtn");
const result = document.getElementById("result");
const recentsBox = document.getElementById("recents");

// ---- WMO weather_code lookup: code -> [description, icon] ----
const WEATHER = {
  0: ["Clear sky", "☀️"],
  1: ["Mainly clear", "🌤️"],
  2: ["Partly cloudy", "⛅"],
  3: ["Overcast", "☁️"],
  45: ["Fog", "🌫️"], 48: ["Rime fog", "🌫️"],
  51: ["Light drizzle", "🌦️"], 53: ["Drizzle", "🌦️"], 55: ["Heavy drizzle", "🌦️"],
  61: ["Light rain", "🌧️"], 63: ["Rain", "🌧️"], 65: ["Heavy rain", "🌧️"],
  71: ["Light snow", "🌨️"], 73: ["Snow", "🌨️"], 75: ["Heavy snow", "🌨️"],
  80: ["Rain showers", "🌦️"], 81: ["Rain showers", "🌦️"], 82: ["Violent showers", "⛈️"],
  95: ["Thunderstorm", "⛈️"], 96: ["Thunderstorm + hail", "⛈️"], 99: ["Thunderstorm + hail", "⛈️"]
};

const RECENTS_KEY = "station.recentCities";

// ---- Main flow ----
async function getWeather(cityArg) {
  const city = (cityArg || input.value).trim();
  if (city === "") return;

  input.value = city;
  result.innerHTML = '<p class="loading">Taking a reading…</p>';
  btn.disabled = true;

  try {
    // STEP A — name -> coordinates
    const geoRes = await fetch(
      "https://geocoding-api.open-meteo.com/v1/search?name=" +
      encodeURIComponent(city) + "&count=1"
    );
    if (!geoRes.ok) throw new Error("Geocoding failed: " + geoRes.status);

    const geoData = await geoRes.json();
    if (!geoData.results || geoData.results.length === 0) {
      result.innerHTML = '<p class="error">City not found. Check the spelling.</p>';
      return;
    }
    const place = geoData.results[0];

    // STEP B — coordinates -> current weather
    const wRes = await fetch(
      "https://api.open-meteo.com/v1/forecast?latitude=" + place.latitude +
      "&longitude=" + place.longitude +
      "&current=temperature_2m,weather_code,wind_speed_10m,relative_humidity_2m"
    );
    if (!wRes.ok) throw new Error("Weather request failed: " + wRes.status);

    const wData = await wRes.json();
    const c = wData.current;

    render(place, c);
    saveRecent(place.name);
  } catch (err) {
    result.innerHTML = '<p class="error">Something went wrong. Please try again.</p>';
    console.error(err);
  } finally {
    btn.disabled = false;
  }
}

// ---- Render the reading ----
function render(place, c) {
  const info = WEATHER[c.weather_code] || ["Unknown", "❓"];
  const temp = Math.round(c.temperature_2m);
  const location = place.name + (place.country ? ", " + place.country : "");

  result.innerHTML =
    '<div class="reading">' +
      '<span class="icon">' + info[1] + '</span>' +
      '<span class="temp">' + temp + '<sup>°C</sup></span>' +
    '</div>' +
    '<div class="place">' + location + '</div>' +
    '<div class="cond">' + info[0] + '</div>' +
    '<div class="stats">' +
      '<div class="stat"><span class="k">Humidity</span><span class="v">' + c.relative_humidity_2m + '%</span></div>' +
      '<div class="stat"><span class="k">Wind</span><span class="v">' + c.wind_speed_10m + ' km/h</span></div>' +
    '</div>';
}

// ---- Stretch: remember the last few cities ----
function getRecents() {
  try {
    return JSON.parse(localStorage.getItem(RECENTS_KEY)) || [];
  } catch {
    return [];
  }
}

function saveRecent(name) {
  let list = getRecents().filter((c) => c.toLowerCase() !== name.toLowerCase());
  list.unshift(name);
  list = list.slice(0, 5);
  localStorage.setItem(RECENTS_KEY, JSON.stringify(list));
  renderRecents();
}

function renderRecents() {
  const list = getRecents();
  recentsBox.innerHTML = "";
  list.forEach((name) => {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = name;
    b.addEventListener("click", () => getWeather(name));
    recentsBox.appendChild(b);
  });
}

// ---- Wire up the form (covers both the button and the Enter key) ----
form.addEventListener("submit", (e) => {
  e.preventDefault();
  getWeather();
});

renderRecents();