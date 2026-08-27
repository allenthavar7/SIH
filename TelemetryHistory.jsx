import { useEffect, useMemo, useState } from "react";

import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

import {
  getTelemetryHistory,
  getTelemetryCount,
} from "../data/telemetryApi";


// ============================================================
// TELEMETRY HISTORY
// ============================================================

export default function TelemetryHistory() {
  const [history, setHistory] = useState([]);
  const [count, setCount] = useState(0);

  const [parameter, setParameter] = useState("altitude");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);


  // ==========================================================
  // PARAMETERS
  // ==========================================================

  const parameterInfo = {
    altitude: {
      label: "ALTITUDE",
      unit: "m",
      decimals: 1,
    },

    airspeed: {
      label: "AIRSPEED",
      unit: "m/s",
      decimals: 1,
    },

    groundSpeed: {
      label: "GROUND SPEED",
      unit: "m/s",
      decimals: 1,
    },

    heading: {
      label: "HEADING",
      unit: "°",
      decimals: 0,
    },

    throttle: {
      label: "THROTTLE",
      unit: "%",
      decimals: 0,
    },

    roll: {
      label: "ROLL",
      unit: "°",
      decimals: 1,
    },

    pitch: {
      label: "PITCH",
      unit: "°",
      decimals: 1,
    },

    yaw: {
      label: "YAW",
      unit: "°",
      decimals: 1,
    },

    batteryVoltage: {
      label: "BATTERY",
      unit: "V",
      decimals: 2,
    },

    batteryRemaining: {
      label: "BATTERY REMAINING",
      unit: "%",
      decimals: 0,
    },
  };


  // ==========================================================
  // LOAD HISTORICAL TELEMETRY
  // ==========================================================

  async function loadHistory() {
    try {
      setError(null);

      const result = await getTelemetryHistory(100);

      // Backend should return:
      //
      // {
      //   data: [...]
      // }
      //

      const records = Array.isArray(result?.data)
        ? result.data
        : [];

      setHistory(records);

    } catch (err) {
      console.error(
        "Telemetry history error:",
        err
      );

      setError(
        "Unable to load telemetry history. Check that the backend is running."
      );
    }
  }


  // ==========================================================
  // LOAD TELEMETRY COUNT
  // ==========================================================

  async function loadCount() {
    try {
      const result = await getTelemetryCount();

      if (typeof result?.count === "number") {
        setCount(result.count);
      } else if (typeof result?.total === "number") {
        setCount(result.total);
      }

    } catch (err) {
      console.error(
        "Telemetry count error:",
        err
      );
    }
  }


  // ==========================================================
  // INITIAL LOAD + AUTO REFRESH
  // ==========================================================

  useEffect(() => {
    async function loadData() {
      setLoading(true);

      await Promise.all([
        loadHistory(),
        loadCount(),
      ]);

      setLoading(false);
    }

    loadData();


    // Refresh historical data every 2 seconds.
    //
    // This means new telemetry records will appear
    // without refreshing the browser.
    //

    const interval = setInterval(() => {
      loadHistory();
      loadCount();
    }, 2000);


    return () => {
      clearInterval(interval);
    };

  }, []);


  // ==========================================================
  // PREPARE CHART DATA
  // ==========================================================

  const chartData = useMemo(() => {

    return history
      .map((item, index) => {

        const rawValue = item?.[parameter];

        const numericValue =
          typeof rawValue === "number"
            ? rawValue
            : Number(rawValue);

        return {
          ...item,

          index: index + 1,

          time: item?.timestamp
            ? new Date(
                item.timestamp
              ).toLocaleTimeString()
            : `#${index + 1}`,

          value: Number.isFinite(numericValue)
            ? numericValue
            : null,
        };

      })
      .filter(
        (item) =>
          item.value !== null
      );

  }, [history, parameter]);


  // ==========================================================
  // CURRENT PARAMETER
  // ==========================================================

  const currentParameter =
    parameterInfo[parameter];


  // ==========================================================
  // LATEST VALUE
  // ==========================================================

  const latestRecord =
    history.length > 0
      ? history[history.length - 1]
      : null;


  const latestRawValue =
    latestRecord?.[parameter];


  const latestValue =
    typeof latestRawValue === "number"
      ? latestRawValue
      : Number(latestRawValue);


  const formattedLatestValue =
    Number.isFinite(latestValue)
      ? latestValue.toFixed(
          currentParameter.decimals
        )
      : "--";


  // ==========================================================
  // RENDER
  // ==========================================================

  return (
    <section className="telemetry-history">


      {/* ======================================================
          HEADER
      ====================================================== */}

      <div className="telemetry-history-header">

        <div>

          <h2>
            TELEMETRY HISTORY
          </h2>

          <span>
            STORED FLIGHT DATA
          </span>

        </div>


        {/* ====================================================
            PARAMETER SELECTOR
        ==================================================== */}

        <div className="telemetry-selector">

          <select
            value={parameter}
            onChange={(event) =>
              setParameter(
                event.target.value
              )
            }
          >

            {Object.entries(
              parameterInfo
            ).map(
              ([key, info]) => (

                <option
                  key={key}
                  value={key}
                >
                  {info.label}
                </option>

              )
            )}

          </select>

        </div>

      </div>


      {/* ======================================================
          STATUS BAR
      ====================================================== */}

      <div className="telemetry-history-status">

        <div>
          <span>
            RECORDS STORED
          </span>

          <strong>
            {count}
          </strong>
        </div>


        <div>
          <span>
            SHOWING
          </span>

          <strong>
            {history.length}
          </strong>
        </div>


        <div>
          <span>
            CURRENT PARAMETER
          </span>

          <strong>
            {currentParameter.label}
          </strong>
        </div>


        <div>
          <span>
            LATEST VALUE
          </span>

          <strong>
            {formattedLatestValue}{" "}
            <small>
              {currentParameter.unit}
            </small>
          </strong>
        </div>

      </div>


      {/* ======================================================
          LOADING
      ====================================================== */}

      {loading && (
        <div className="telemetry-message">

          LOADING HISTORICAL DATA...

        </div>
      )}


      {/* ======================================================
          ERROR
      ====================================================== */}

      {!loading && error && (
        <div className="telemetry-message error">

          {error}

        </div>
      )}


      {/* ======================================================
          EMPTY DATABASE
      ====================================================== */}

      {!loading &&
        !error &&
        history.length === 0 && (

          <div className="telemetry-message">

            NO HISTORICAL TELEMETRY AVAILABLE

          </div>
        )}


      {/* ======================================================
          CHART
      ====================================================== */}

      {!loading &&
        !error &&
        history.length > 0 && (

          <div className="telemetry-chart">


            {/* ================================================
                CHART HEADER
            ================================================= */}

            <div className="chart-title">

              <div>

                <strong>
                  {currentParameter.label}
                </strong>

                <span>
                  UNIT: {currentParameter.unit}
                </span>

              </div>


              <div className="chart-latest">

                <span>
                  LATEST
                </span>

                <strong>
                  {formattedLatestValue}{" "}
                  {currentParameter.unit}
                </strong>

              </div>

            </div>


            {/* ================================================
                RECHARTS
            ================================================= */}

            <ResponsiveContainer
              width="100%"
              height={320}
            >

              <LineChart
                data={chartData}
                margin={{
                  top: 10,
                  right: 20,
                  left: 0,
                  bottom: 10,
                }}
              >

                <CartesianGrid
                  strokeDasharray="3 3"
                />


                <XAxis
                  dataKey="time"
                  tick={{
                    fontSize: 11,
                  }}
                />


                <YAxis
                  tick={{
                    fontSize: 11,
                  }}

                  domain={[
                    "auto",
                    "auto",
                  ]}
                />


                <Tooltip
                  formatter={(value) => [
                    Number(value).toFixed(
                      currentParameter.decimals
                    ) +
                      ` ${currentParameter.unit}`,
                    currentParameter.label,
                  ]}
                />


                <Line
                  type="monotone"
                  dataKey="value"

                  strokeWidth={2}

                  dot={false}

                  isAnimationActive={false}

                  connectNulls={true}
                />

              </LineChart>

            </ResponsiveContainer>


            {/* ================================================
                RECORD INFORMATION
            ================================================= */}

            <div className="telemetry-chart-footer">

              <span>
                HISTORICAL RECORDS:{" "}
                {chartData.length}
              </span>

              <span>
                AUTO REFRESH: 2s
              </span>

            </div>

          </div>
        )}

    </section>
  );
}