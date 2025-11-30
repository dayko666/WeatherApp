const API_KEY = "2ecb8612f0af1b85891f71bd04b16097";

const dict = {
  ru: {
    subtitle: "Текущая погода и прогноз",
    cityPlaceholder: "Введите город",
    find: "Найти",
    myLocation: "Мое местоположение",
    feels: "Ощущается как",
    humidity: "Влажность",
    wind: "Ветер",
    pressure: "Давление",
    forecast: "Прогноз на 5 дней"
  },
  en: {
    subtitle: "Current weather and forecast",
    cityPlaceholder: "Enter city name",
    find: "Search",
    myLocation: "My location",
    feels: "Feels like",
    humidity: "Humidity",
    wind: "Wind",
    pressure: "Pressure",
    forecast: "5-day forecast"
  }
};

const statusDict = {
  ru: {
    loading: "Загружаю...",
    notFound: "Город не найден",
    network: "Ошибка сети",
    empty: "Введите город",
    geoError: "Геолокация недоступна"
  },
  en: {
    loading: "Loading...",
    notFound: "City not found",
    network: "Network error",
    empty: "Enter city",
    geoError: "Geolocation unavailable"
  }
};

const langSelect = document.getElementById("lang-select");

function applyLang(lang) {
  document.querySelectorAll("[data-i]").forEach(el => {
    const key = el.getAttribute("data-i");
    el.textContent = dict[lang][key];
  });
  document.querySelectorAll("[data-i-placeholder]").forEach(el => {
    const key = el.getAttribute("data-i-placeholder");
    el.placeholder = dict[lang][key];
  });
}

applyLang("ru");

langSelect.addEventListener("change", () => {
  applyLang(langSelect.value);
});

function detectTheme() {
  if (window.matchMedia && window.matchMedia("(prefers-color-scheme: light)").matches) {
    return "light";
  }
  const hour = new Date().getHours();
  if (hour >= 7 && hour <= 19) {
    return "light";
  }
  return "dark";
}

function applyTheme(mode) {
  document.body.setAttribute("data-theme", mode);
}

applyTheme(detectTheme());

if (window.matchMedia) {
  const mq = window.matchMedia("(prefers-color-scheme: light)");
  mq.addEventListener("change", e => {
    applyTheme(e.matches ? "light" : "dark");
  });
}

const form = document.getElementById("search-form");
const cityInput = document.getElementById("city-input");
const statusEl = document.getElementById("status");
const loaderEl = document.getElementById("loader");
const cardEl = document.getElementById("weather-card");
const historyEl = document.getElementById("history");
const useLocationBtn = document.getElementById("use-location-btn");

const cityNameEl = document.getElementById("city-name");
const countryCodeEl = document.getElementById("country-code");
const updatedTimeEl = document.getElementById("updated-time");
const tempMainEl = document.getElementById("temp-main");
const tempFeelsEl = document.getElementById("temp-feels");
const weatherTextEl = document.getElementById("weather-text");
const weatherIconEl = document.getElementById("weather-icon");
const humidityEl = document.getElementById("humidity");
const windSpeedEl = document.getElementById("wind-speed");
const pressureEl = document.getElementById("pressure");
const forecastEl = document.getElementById("forecast");

function showLoader(flag) {
  if (flag) {
    loaderEl.classList.add("visible");
  } else {
    loaderEl.classList.remove("visible");
  }
}

function setStatusKey(key) {
  const lang = langSelect.value;
  const text = statusDict[lang][key] || "";
  setStatus(text);
}

function setStatus(text) {
  statusEl.textContent = text;
  statusEl.classList.remove("show");
  if (text) {
    setTimeout(() => statusEl.classList.add("show"), 10);
  }
}

function loadHistory() {
  const h = JSON.parse(localStorage.getItem("history") || "[]");
  historyEl.innerHTML = "";
  h.forEach(city => {
    const div = document.createElement("div");
    div.className = "history-item";
    div.textContent = city;
    div.onclick = () => fetchWeatherByCity(city);
    historyEl.appendChild(div);
  });
}

function addHistory(city) {
  let h = JSON.parse(localStorage.getItem("history") || "[]");
  h = [city, ...h.filter(c => c !== city)].slice(0, 5);
  localStorage.setItem("history", JSON.stringify(h));
  loadHistory();
}

async function fetchWeatherByCity(city) {
  const value = city.trim();
  if (!value) {
    setStatusKey("empty");
    return;
  }
  showLoader(true);
  setStatusKey("loading");
  try {
    const url = `https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(
      value
    )}&appid=${API_KEY}&units=metric&lang=${langSelect.value}`;
    const r = await fetch(url);
    if (!r.ok) {
      showLoader(false);
      setStatusKey("notFound");
      return;
    }
    const d = await r.json();
    renderWeather(d);
    await fetchForecast(d.name);
    addHistory(d.name);
    showLoader(false);
    setStatus("");
  } catch {
    showLoader(false);
    setStatusKey("network");
  }
}

async function fetchForecast(city) {
  try {
    const url = `https://api.openweathermap.org/data/2.5/forecast?q=${encodeURIComponent(
      city
    )}&appid=${API_KEY}&units=metric&lang=${langSelect.value}`;
    const r = await fetch(url);
    if (!r.ok) return;
    const d = await r.json();
    renderForecast(d.list);
  } catch {}
}

function renderWeather(d) {
  cardEl.classList.add("visible");
  cityNameEl.textContent = d.name;
  countryCodeEl.textContent = d.sys.country;
  tempMainEl.textContent = Math.round(d.main.temp);
  tempFeelsEl.textContent = Math.round(d.main.feels_like);
  humidityEl.textContent = d.main.humidity;
  windSpeedEl.textContent = d.wind.speed;
  pressureEl.textContent = d.main.pressure;
  weatherTextEl.textContent = d.weather[0].description;
  weatherIconEl.src = `https://openweathermap.org/img/wn/${d.weather[0].icon}@2x.png`;
  weatherIconEl.classList.add("animate");
  setTimeout(() => weatherIconEl.classList.remove("animate"), 400);
  const lang = langSelect.value === "ru" ? "ru-RU" : "en-US";
  updatedTimeEl.textContent = new Date().toLocaleTimeString(lang, {
    hour: "2-digit",
    minute: "2-digit"
  });
}

function renderForecast(list) {
  const days = {};
  list.forEach(item => {
    const date = item.dt_txt.split(" ")[0];
    if (!days[date]) days[date] = [];
    days[date].push(item);
  });
  const keys = Object.keys(days).slice(0, 5);
  forecastEl.innerHTML = "";
  keys.forEach(date => {
    const arr = days[date];
    const avg =
      arr.reduce((sum, el) => sum + el.main.temp, 0) / arr.length;
    const icon = arr[0].weather[0].icon;
    const text = arr[0].weather[0].description;
    const div = document.createElement("div");
    div.className = "forecast-day";
    div.innerHTML = `
      <div>${date.slice(5)}</div>
      <img src="https://openweathermap.org/img/wn/${icon}.png">
      <div>${Math.round(avg)}°C</div>
      <div>${text}</div>
    `;
    forecastEl.appendChild(div);
  });
}

form.addEventListener("submit", e => {
  e.preventDefault();
  fetchWeatherByCity(cityInput.value);
});

useLocationBtn.addEventListener("click", () => {
  if (!navigator.geolocation) {
    setStatusKey("geoError");
    return;
  }
  showLoader(true);
  setStatusKey("loading");
  navigator.geolocation.getCurrentPosition(
    pos => {
      fetchWeatherByCoords(pos.coords.latitude, pos.coords.longitude);
    },
    () => {
      showLoader(false);
      setStatusKey("geoError");
    }
  );
});

async function fetchWeatherByCoords(lat, lon) {
  try {
    const url = `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${API_KEY}&units=metric&lang=${langSelect.value}`;
    const r = await fetch(url);
    if (!r.ok) {
      showLoader(false);
      setStatusKey("network");
      return;
    }
    const d = await r.json();
    renderWeather(d);
    await fetchForecast(d.name);
    addHistory(d.name);
    showLoader(false);
    setStatus("");
  } catch {
    showLoader(false);
    setStatusKey("network");
  }
}

cityInput.addEventListener("input", () => {
  if (cityInput.value.trim()) {
    cityInput.classList.add("typing");
  } else {
    cityInput.classList.remove("typing");
  }
});

loadHistory();
