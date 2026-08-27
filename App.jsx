import { useState } from "react";

import useTelemetry from "./data/useTelemetry";

import UAVScene from "./components/UAVScene";
import EngineScroll from "./components/EngineScroll";
import TelemetryHistory from "./components/TelemetryHistory";

import TelemetryCharts from "./components/TelemetryCharts";
import useTelemetryHistory from "./data/useTelemetryHistory";


/* ============================================================
   ENGINE VIEW
============================================================ */

function EngineView({ onBack, telemetry }) {
  return (
    <div className="engine-screen">

      <header className="engine-header">

        <div>
          <h1>AERO PISTON ENGINE</h1>

          <span>
            DIGITAL TWIN — PROPULSION SYSTEM
          </span>
        </div>

        <button
          className="back-button"
          onClick={onBack}
        >
          ← UAV OVERVIEW
        </button>

      </header>


      <div className="engine-content">

        <section className="engine-viewport">

          <div className="engine-title">

            <span>
              LIVE ENGINE DIGITAL TWIN
            </span>

            <small>
              SCROLL TO EXPLORE
            </small>

          </div>


          <EngineScroll />


          <div className="engine-controls">

            <button>
              EXPLODED VIEW
            </button>

            <button>
              X-RAY VIEW
            </button>

          </div>

        </section>


        {/* ENGINE / LIVE TELEMETRY */}

        <aside className="engine-data">

          <h2>
            ENGINE PARAMETERS
          </h2>


          <div className="parameter">

            <span>
              ALTITUDE
            </span>

            <strong>
              {telemetry.altitude?.toFixed(1) ?? "--"}
              {" "}
              <small>m</small>
            </strong>

          </div>


          <div className="parameter">

            <span>
              AIRSPEED
            </span>

            <strong>
              {telemetry.airspeed?.toFixed(1) ?? "--"}
              {" "}
              <small>m/s</small>
            </strong>

          </div>


          <div className="parameter">

            <span>
              GROUND SPEED
            </span>

            <strong>
              {telemetry.groundSpeed?.toFixed(1) ?? "--"}
              {" "}
              <small>m/s</small>
            </strong>

          </div>


          <div className="parameter">

            <span>
              HEADING
            </span>

            <strong>
              {telemetry.heading ?? "--"}
              {" "}
              <small>°</small>
            </strong>

          </div>


          <div className="parameter">

            <span>
              ROLL
            </span>

            <strong>
              {telemetry.roll?.toFixed(1) ?? "--"}
              {" "}
              <small>°</small>
            </strong>

          </div>


          <div className="parameter">

            <span>
              PITCH
            </span>

            <strong>
              {telemetry.pitch?.toFixed(1) ?? "--"}
              {" "}
              <small>°</small>
            </strong>

          </div>


          <div className="parameter">

            <span>
              YAW
            </span>

            <strong>
              {telemetry.yaw?.toFixed(1) ?? "--"}
              {" "}
              <small>°</small>
            </strong>

          </div>


          <div className="parameter">

            <span>
              THROTTLE
            </span>

            <strong>
              {telemetry.throttle ?? "--"}
              {" "}
              <small>%</small>
            </strong>

          </div>


          <div className="parameter">

            <span>
              BATTERY
            </span>

            <strong>
              {telemetry.batteryVoltage?.toFixed(2) ?? "--"}
              {" "}
              <small>V</small>
            </strong>

          </div>


          <div className="parameter">

            <span>
              BATTERY REMAINING
            </span>

            <strong>
              {telemetry.batteryRemaining ?? "--"}
              {" "}
              <small>%</small>
            </strong>

          </div>

        </aside>

      </div>


      {/* ENGINE STATUS */}

      <div className="engine-bottom">

        <div className="health-card">

          <span>
            ENGINE HEALTH
          </span>

          <strong>
            92%
          </strong>

          <div className="health-line">
            <div></div>
          </div>

          <small>
            NORMAL
          </small>

        </div>


        <div className="diagnostics-card">

          <span>
            AI DIAGNOSTICS
          </span>

          <strong>
            ALL SYSTEMS NORMAL
          </strong>

          <p>
            No anomalies detected
          </p>

          <p>
            RUL estimate: 120 hrs
          </p>

        </div>

      </div>

    </div>
  );
}


/* ============================================================
   TELEMETRY VIEW
============================================================ */

function TelemetryView({ onBack }) {

  const {
    history,
    loading,
    error,
  } = useTelemetryHistory();


  return (
    <div className="telemetry-screen">

      {/* HEADER */}

      <header className="engine-header">

        <div>

          <h1>
            FLIGHT TELEMETRY
          </h1>

          <span>
            HISTORICAL TELEMETRY ANALYSIS
          </span>

        </div>


        <button
          className="back-button"
          onClick={onBack}
        >
          ← UAV OVERVIEW
        </button>

      </header>


      {/* TELEMETRY CONTENT */}

      <main className="telemetry-page">

        {/* LOADING */}

        {loading && (
          <div className="telemetry-loading">

            Loading telemetry history...

          </div>
        )}


        {/* ERROR */}

        {error && (
          <div className="telemetry-error">

            Unable to load telemetry:

            {" "}

            {error}

          </div>
        )}


        {/* CHARTS */}

        {!loading && !error && (
          <TelemetryCharts
            data={history}
          />
        )}

      </main>

    </div>
  );
}


/* ============================================================
   MAIN APP
============================================================ */

function App() {

  const [view, setView] = useState("uav");

  /*
   * Live telemetry coming from ArduPilot
   */
  const telemetry = useTelemetry();


  /* ==========================================================
     ENGINE VIEW
  ========================================================== */

  if (view === "engine") {

    return (
      <EngineView
        onBack={() => setView("uav")}
        telemetry={telemetry}
      />
    );

  }


  /* ==========================================================
     TELEMETRY HISTORY VIEW
  ========================================================== */

  if (view === "telemetry") {

    return (
      <TelemetryView
        onBack={() => setView("uav")}
      />
    );

  }


  /* ==========================================================
     UAV OVERVIEW
  ========================================================== */

  return (

    <div className="app">


      {/* ======================================================
         TOP BAR
      ====================================================== */}

      <header className="topbar">

        <div>

          <h1>
            AERO-DT
          </h1>

          <span>
            MALE UAV DIGITAL TWIN
          </span>

        </div>


        <div className="mission">

          <span>
            MISSION
          </span>

          <strong>
            ALPHA-07
          </strong>

        </div>


        <div className="system-status">

          <span className="status-dot"></span>

          SYSTEM NOMINAL

        </div>

      </header>


      {/* ======================================================
         NAVIGATION
      ====================================================== */}

      <nav className="navigation">

        <button
          className="active"
          onClick={() => setView("uav")}
        >
          UAV OVERVIEW
        </button>


        <button
          onClick={() => setView("engine")}
        >
          ENGINE
        </button>


        <button
          onClick={() => setView("telemetry")}
        >
          TELEMETRY
        </button>


        <button>
          AI DIAGNOSTICS
        </button>


        <button>
          SIMULATION
        </button>


        <button>
          MISSION REPLAY
        </button>

      </nav>


      {/* ======================================================
         MAIN DASHBOARD
      ====================================================== */}

      <main className="dashboard">


        {/* ====================================================
           LEFT PANEL
        ==================================================== */}

        <aside className="panel left-panel">

          <h2>
            UAV STATUS
          </h2>


          <div className="status-item">

            <span>
              Aircraft
            </span>

            <strong>
              MALE UAV
            </strong>

          </div>


          <div className="status-item">

            <span>
              Autopilot
            </span>

            <strong className="green">
              ENGAGED
            </strong>

          </div>


          <div className="status-item">

            <span>
              Data Link
            </span>

            <strong className="green">
              CONNECTED
            </strong>

          </div>


          <div className="status-item">

            <span>
              GPS
            </span>

            <strong className="green">
              LOCKED
            </strong>

          </div>


          <div className="health">

            <span>
              ENGINE HEALTH
            </span>

            <strong>
              92%
            </strong>

            <div className="health-bar">

              <div></div>

            </div>

          </div>

        </aside>


        {/* ====================================================
           3D UAV VIEW
        ==================================================== */}

        <section className="uav-view">

          <div className="view-label">

            <span>
              LIVE DIGITAL TWIN
            </span>

            <small>
              3D VIEW
            </small>

          </div>


          <div className="uav-canvas">

            <UAVScene
              telemetry={telemetry}
              onEngineSelect={() => setView("engine")}
            />

          </div>


          <div className="camera-controls">

            <button>
              FRONT
            </button>

            <button className="selected">
              ISOMETRIC
            </button>

            <button>
              TOP
            </button>

            <button>
              SIDE
            </button>

          </div>

        </section>


        {/* ====================================================
           RIGHT LIVE TELEMETRY
        ==================================================== */}

        <aside className="panel right-panel">

          <h2>
            FLIGHT TELEMETRY
          </h2>


          {/* ALTITUDE */}

          <div className="data-card">

            <span>
              ALTITUDE
            </span>

            <strong>
              {telemetry.altitude?.toFixed(1) ?? "--"}
              {" "}
              <small>m</small>
            </strong>

          </div>


          {/* AIRSPEED */}

          <div className="data-card">

            <span>
              AIRSPEED
            </span>

            <strong>
              {telemetry.airspeed?.toFixed(1) ?? "--"}
              {" "}
              <small>m/s</small>
            </strong>

          </div>


          {/* GROUND SPEED */}

          <div className="data-card">

            <span>
              GROUND SPEED
            </span>

            <strong>
              {telemetry.groundSpeed?.toFixed(1) ?? "--"}
              {" "}
              <small>m/s</small>
            </strong>

          </div>


          {/* HEADING */}

          <div className="data-card">

            <span>
              HEADING
            </span>

            <strong>
              {telemetry.heading ?? "--"}
              {" "}
              <small>°</small>
            </strong>

          </div>


          {/* THROTTLE */}

          <div className="data-card">

            <span>
              THROTTLE
            </span>

            <strong>
              {telemetry.throttle ?? "--"}
              {" "}
              <small>%</small>
            </strong>

          </div>


          {/* =================================================
             ATTITUDE
          ================================================= */}

          <div className="telemetry-section">

            <h3>
              ATTITUDE
            </h3>


            <div className="data-card">

              <span>
                ROLL
              </span>

              <strong>
                {telemetry.roll?.toFixed(1) ?? "--"}
                {" "}
                <small>°</small>
              </strong>

            </div>


            <div className="data-card">

              <span>
                PITCH
              </span>

              <strong>
                {telemetry.pitch?.toFixed(1) ?? "--"}
                {" "}
                <small>°</small>
              </strong>

            </div>


            <div className="data-card">

              <span>
                YAW
              </span>

              <strong>
                {telemetry.yaw?.toFixed(1) ?? "--"}
                {" "}
                <small>°</small>
              </strong>

            </div>

          </div>


          {/* =================================================
             POWER
          ================================================= */}

          <div className="telemetry-section">

            <h3>
              POWER
            </h3>


            <div className="data-card">

              <span>
                BATTERY
              </span>

              <strong>
                {telemetry.batteryVoltage?.toFixed(2) ?? "--"}
                {" "}
                <small>V</small>
              </strong>

            </div>


            <div className="data-card">

              <span>
                REMAINING
              </span>

              <strong>
                {telemetry.batteryRemaining ?? "--"}
                {" "}
                <small>%</small>
              </strong>

            </div>

          </div>

        </aside>

      </main>


      {/* ======================================================
         BOTTOM PANELS
      ====================================================== */}

      <section className="bottom-panels">


        {/* ====================================================
           PROPULSION SYSTEM
        ==================================================== */}

        <div className="panel">

          <h2>
            PROPULSION SYSTEM
          </h2>


          <div className="propulsion-status">


            <div>

              <span>
                ENGINE
              </span>

              <strong className="green">
                NORMAL
              </strong>

            </div>


            <div>

              <span>
                OIL SYSTEM
              </span>

              <strong className="green">
                NORMAL
              </strong>

            </div>


            <div>

              <span>
                FUEL SYSTEM
              </span>

              <strong className="green">
                NORMAL
              </strong>

            </div>


            <div>

              <span>
                VIBRATION
              </span>

              <strong className="green">
                NORMAL
              </strong>

            </div>

          </div>

        </div>


        {/* ====================================================
           SYSTEM ALERTS
        ==================================================== */}

        <div className="panel alert-panel">

          <h2>
            SYSTEM ALERTS
          </h2>


          <p>

            <span className="status-dot"></span>

            No active faults detected

          </p>


          <small>
            Digital Twin synchronized with
            simulated telemetry
          </small>

        </div>

      </section>


      {/* ======================================================
         EXISTING TELEMETRY HISTORY
      ====================================================== */}

      <TelemetryHistory />

    </div>

  );
}


export default App; 