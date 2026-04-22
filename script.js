const RAIN_THRESHOLD_MM = 0.1;
const HOURS_TO_CHECK = 72;

const cityInput = document.getElementById("cityInput");
const searchBtn = document.getElementById("searchBtn");
const geoBtn = document.getElementById("geoBtn");
const locationLabel = document.getElementById("locationLabel");
const countdownEl = document.getElementById("countdown");
const targetTimeEl = document.getElementById("targetTime");
const messageEl = document.getElementById("message");

let countdownTimer = null;

function setStatus(message) {
  messageEl.textContent = message;
}

function stopCountdown() {
  if (countdownTimer !== null) {
    clearInterval(countdownTimer);
    countdownTimer = null;
  }
}

function startCountdown(targetDate, rainAmount) {
  stopCountdown();

  const tick = () => {
    const now = Date.now();
    const diffMs = targetDate.getTime() - now;

    if (diffMs <= 0) {
      countdownEl.textContent = "0 秒";
      setStatus("雨が降り始める予報時刻です。最新予報を再取得してください。");
      stopCountdown();
      return;
    }

    const seconds = Math.floor(diffMs / 1000);
    countdownEl.textContent = `${seconds.toLocaleString("ja-JP")} 秒`;
  };

  targetTimeEl.textContent = `予報: ${targetDate.toLocaleString("ja-JP")} ごろ (降水量 ${rainAmount.toFixed(
    1
  )} mm)`;
  setStatus("1時間単位の予報から算出した目安です。");

  tick();
  countdownTimer = setInterval(tick, 1000);
}

async function fetchForecast(lat, lon) {
  const url = new URL("https://api.open-meteo.com/v1/forecast");
  url.searchParams.set("latitude", String(lat));
  url.searchParams.set("longitude", String(lon));
  url.searchParams.set("hourly", "precipitation");
  url.searchParams.set("forecast_days", "7");
  url.searchParams.set("timezone", "auto");

  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`天気APIエラー: ${res.status}`);
  }

  return res.json();
}

function pickNextRainHour(hourly) {
  const now = Date.now();
  const times = hourly?.time ?? [];
  const precipitation = hourly?.precipitation ?? [];
  const limit = Math.min(times.length, precipitation.length, HOURS_TO_CHECK);

  for (let i = 0; i < limit; i += 1) {
    const timeStr = times[i];
    const mm = Number(precipitation[i]);
    const when = new Date(timeStr);

    if (Number.isNaN(when.getTime()) || Number.isNaN(mm)) {
      continue;
    }

    if (when.getTime() > now && mm >= RAIN_THRESHOLD_MM) {
      return { when, mm };
    }
  }

  return null;
}

async function geocodeCity(name) {
  const url = new URL("https://geocoding-api.open-meteo.com/v1/search");
  url.searchParams.set("name", name);
  url.searchParams.set("count", "1");
  url.searchParams.set("language", "ja");
  url.searchParams.set("format", "json");

  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`地名検索APIエラー: ${res.status}`);
  }

  const data = await res.json();
  const hit = data?.results?.[0];
  if (!hit) {
    throw new Error("都市が見つかりませんでした。英語表記でも試してください。");
  }

  return {
    lat: hit.latitude,
    lon: hit.longitude,
    label: [hit.name, hit.admin1, hit.country].filter(Boolean).join(", "),
  };
}

async function updateByCoordinates(lat, lon, label) {
  locationLabel.textContent = `場所: ${label}`;
  countdownEl.textContent = "...";
  targetTimeEl.textContent = "予報取得中";
  setStatus("最新の予報データを取得しています...");

  try {
    const forecast = await fetchForecast(lat, lon);
    const nextRain = pickNextRainHour(forecast.hourly);

    if (!nextRain) {
      stopCountdown();
      countdownEl.textContent = "-- 秒";
      targetTimeEl.textContent = "予報期間内に雨の予報なし";
      setStatus(`今後${HOURS_TO_CHECK}時間では雨が見つかりませんでした。`);
      return;
    }

    startCountdown(nextRain.when, nextRain.mm);
  } catch (error) {
    stopCountdown();
    countdownEl.textContent = "-- 秒";
    targetTimeEl.textContent = "予報取得に失敗";
    setStatus(error instanceof Error ? error.message : "予期しないエラーが発生しました。");
  }
}

searchBtn.addEventListener("click", async () => {
  const city = cityInput.value.trim();
  if (!city) {
    setStatus("都市名を入力してください。");
    return;
  }

  try {
    setStatus("地名を検索しています...");
    const point = await geocodeCity(city);
    await updateByCoordinates(point.lat, point.lon, point.label);
  } catch (error) {
    stopCountdown();
    countdownEl.textContent = "-- 秒";
    targetTimeEl.textContent = "地名検索に失敗";
    setStatus(error instanceof Error ? error.message : "地名検索でエラーが発生しました。");
  }
});

geoBtn.addEventListener("click", () => {
  if (!navigator.geolocation) {
    setStatus("このブラウザは位置情報に対応していません。");
    return;
  }

  setStatus("現在地を取得しています...");

  navigator.geolocation.getCurrentPosition(
    async (pos) => {
      const { latitude, longitude } = pos.coords;
      const label = `現在地 (${latitude.toFixed(3)}, ${longitude.toFixed(3)})`;
      await updateByCoordinates(latitude, longitude, label);
    },
    (err) => {
      setStatus(`現在地の取得に失敗: ${err.message}`);
    },
    { timeout: 10000 }
  );
});
