import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";

export default function TelemetryCharts({ data }) {
  if (!data || data.length === 0) {
    return (
      <div className="telemetry-empty">
        No historical telemetry available.
      </div>
    );
  }

  const chartData = data.map((item, index) => ({
    ...item,
    time: item.timestamp
      ? new Date(item.timestamp).toLocaleTimeString()
      : index,
  }));

  return (
    <div className="telemetry-charts">

      {/* ALTITUDE */}
      <div className="telemetry-chart-card">
        <h3>ALTITUDE</h3>

        <ResponsiveContainer width="100%" height={250}>
          <LineChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" />

            <XAxis dataKey="time" />

            <YAxis />

            <Tooltip />

            <Line
              type="monotone"
              dataKey="altitude"
              strokeWidth={2}
              dot={false}
              name="Altitude"
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* AIRSPEED */}
      <div className="telemetry-chart-card">
        <h3>AIRSPEED</h3>

        <ResponsiveContainer width="100%" height={250}>
          <LineChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" />

            <XAxis dataKey="time" />

            <YAxis />

            <Tooltip />

            <Line
              type="monotone"
              dataKey="airspeed"
              strokeWidth={2}
              dot={false}
              name="Airspeed"
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* GROUND SPEED */}
      <div className="telemetry-chart-card">
        <h3>GROUND SPEED</h3>

        <ResponsiveContainer width="100%" height={250}>
          <LineChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" />

            <XAxis dataKey="time" />

            <YAxis />

            <Tooltip />

            <Line
              type="monotone"
              dataKey="groundSpeed"
              strokeWidth={2}
              dot={false}
              name="Ground Speed"
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* ATTITUDE */}
      <div className="telemetry-chart-card">
        <h3>ATTITUDE</h3>

        <ResponsiveContainer width="100%" height={280}>
          <LineChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" />

            <XAxis dataKey="time" />

            <YAxis />

            <Tooltip />

            <Legend />

            <Line
              type="monotone"
              dataKey="roll"
              strokeWidth={2}
              dot={false}
              name="Roll"
            />

            <Line
              type="monotone"
              dataKey="pitch"
              strokeWidth={2}
              dot={false}
              name="Pitch"
            />

            <Line
              type="monotone"
              dataKey="yaw"
              strokeWidth={2}
              dot={false}
              name="Yaw"
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* THROTTLE */}
      <div className="telemetry-chart-card">
        <h3>THROTTLE</h3>

        <ResponsiveContainer width="100%" height={250}>
          <LineChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" />

            <XAxis dataKey="time" />

            <YAxis />

            <Tooltip />

            <Line
              type="monotone"
              dataKey="throttle"
              strokeWidth={2}
              dot={false}
              name="Throttle"
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* BATTERY */}
      <div className="telemetry-chart-card">
        <h3>BATTERY VOLTAGE</h3>

        <ResponsiveContainer width="100%" height={250}>
          <LineChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" />

            <XAxis dataKey="time" />

            <YAxis />

            <Tooltip />

            <Line
              type="monotone"
              dataKey="batteryVoltage"
              strokeWidth={2}
              dot={false}
              name="Battery Voltage"
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

    </div>
  );
}