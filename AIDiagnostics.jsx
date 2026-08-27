function getDiagnosis(telemetry) {
  if (telemetry.vibration > 3) {
    return {
      status: "HIGH VIBRATION",
      cause: "Possible crankshaft imbalance",
      severity: "MEDIUM",
    };
  }

  if (telemetry.oilPressure < 3) {
    return {
      status: "LOW OIL PRESSURE",
      cause: "Possible lubrication system issue",
      severity: "HIGH",
    };
  }

  if (telemetry.exhaustTemp > 750) {
    return {
      status: "HIGH EXHAUST TEMPERATURE",
      cause: "Possible combustion or exhaust issue",
      severity: "MEDIUM",
    };
  }

  return {
    status: "ALL SYSTEMS NORMAL",
    cause: "No anomalies detected",
    severity: "NORMAL",
  };
}