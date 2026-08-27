const API_BASE_URL = "http://127.0.0.1:9000";

async function apiFetch(url) {
  const response = await fetch(url, {
    method: "GET",
    headers: {
      Accept: "application/json",
    },
  });

  if (!response.ok) {
    throw new Error(
      `API request failed: ${response.status} ${response.statusText}`
    );
  }

  return response.json();
}

export async function getTelemetryHistory(limit = 100) {
  return apiFetch(
    `${API_BASE_URL}/api/telemetry/history?limit=${limit}`
  );
}

export async function getLatestTelemetry() {
  return apiFetch(
    `${API_BASE_URL}/api/telemetry/latest`
  );
}

export async function getTelemetryCount() {
  return apiFetch(
    `${API_BASE_URL}/api/telemetry/count`
  );
}