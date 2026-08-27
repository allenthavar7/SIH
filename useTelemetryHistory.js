import { useEffect, useState } from "react";

const API_URL = "http://127.0.0.1:8765";

export default function useTelemetryHistory() {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let mounted = true;

    async function fetchHistory() {
      try {
        const response = await fetch(
          `${API_URL}/api/telemetry/history`
        );

        if (!response.ok) {
          throw new Error(
            `HTTP ${response.status}`
          );
        }

        const result = await response.json();

        if (!mounted) return;

        /*
         * Support either:
         *
         * [...]
         *
         * or:
         *
         * { data: [...] }
         */

        const telemetryData = Array.isArray(result)
          ? result
          : result.data ?? [];

        setHistory(telemetryData);
        setError(null);

      } catch (err) {
        console.error(
          "Failed to load telemetry history:",
          err
        );

        if (mounted) {
          setError(err.message);
        }

      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    }

    fetchHistory();

    return () => {
      mounted = false;
    };
  }, []);

  return {
    history,
    loading,
    error,
  };
}