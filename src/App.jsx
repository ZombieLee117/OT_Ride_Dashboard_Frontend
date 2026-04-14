import { useEffect, useMemo, useState } from "react";

const initialAssets = [
  { id: "PLC-01", name: "Ride PLC", zone: "Ride Control", type: "PLC", status: "Online", ip: "10.10.1.10", risk: "Medium" },
  { id: "HMI-01", name: "Operator HMI", zone: "Operations", type: "HMI", status: "Online", ip: "10.10.1.20", risk: "Medium" },
  { id: "EWS-01", name: "Engineering Workstation", zone: "Maintenance", type: "Workstation", status: "Online", ip: "10.10.1.30", risk: "High" },
  { id: "RTU-01", name: "Pump RTU", zone: "Pump Skid", type: "RTU", status: "Online", ip: "10.10.2.10", risk: "Low" },
  { id: "FLOW-01", name: "Flow Sensor", zone: "Pump Skid", type: "Sensor", status: "Online", ip: "10.10.2.40", risk: "Low" },
  { id: "SAFE-01", name: "Safety Interlock", zone: "Safety", type: "Safety Controller", status: "Online", ip: "10.10.3.5", risk: "Critical" },
];

const initialAlerts = [
  {
    id: 1,
    time: "08:41:12",
    severity: "Critical",
    title: "Unauthorized start command blocked",
    asset: "PLC-01",
    source: "10.10.9.77",
    detail: "Command origin was not in the approved engineering subnet.",
  },
  {
    id: 2,
    time: "08:43:07",
    severity: "High",
    title: "Pump ON but no flow detected",
    asset: "RTU-01",
    source: "FLOW-01",
    detail: "Process anomaly persisted for 6 seconds beyond threshold.",
  },
  {
    id: 3,
    time: "08:46:51",
    severity: "Medium",
    title: "Rapid start/stop cycling detected",
    asset: "PLC-01",
    source: "HMI-01",
    detail: "Three state changes occurred inside the configured rate window.",
  },
  {
    id: 4,
    time: "08:49:18",
    severity: "Low",
    title: "Controller heartbeat restored",
    asset: "SAFE-01",
    source: "SAFE-01",
    detail: "Safety I/O resumed normal heartbeat polling.",
  },
];

const severityColor = {
  Critical: "#ef4444",
  High: "#f97316",
  Medium: "#eab308",
  Low: "#3b82f6",
};

const riskColor = {
  Critical: "#ef4444",
  High: "#f97316",
  Medium: "#eab308",
  Low: "#3b82f6",
};

function formatTime(date) {
  return date.toLocaleTimeString([], { hour12: false });
}

function cardStyle() {
  return {
    background: "rgba(255,255,255,0.05)",
    border: "1px solid rgba(255,255,255,0.08)",
    borderRadius: "18px",
    padding: "18px",
    boxShadow: "0 8px 30px rgba(0,0,0,0.25)",
    backdropFilter: "blur(6px)",
  };
}

function StatCard({ title, value, subtext }) {
  return (
    <div style={cardStyle()}>
      <div style={{ fontSize: 13, color: "#94a3b8" }}>{title}</div>
      <div style={{ fontSize: 34, fontWeight: 800, marginTop: 10 }}>{value}</div>
      <div style={{ fontSize: 12, color: "#94a3b8", marginTop: 8 }}>{subtext}</div>
    </div>
  );
}

function Badge({ text, color }) {
  return (
    <span
      style={{
        display: "inline-block",
        padding: "5px 10px",
        borderRadius: 999,
        fontSize: 12,
        fontWeight: 700,
        background: `${color}22`,
        color,
        border: `1px solid ${color}66`,
      }}
    >
      {text}
    </span>
  );
}

function SimpleTrend({ data }) {
  const width = 1000;
  const height = 260;
  const pad = 24;
  const maxVal = Math.max(...data.map((d) => Math.max(d.alerts, d.anomalies)), 1);

  const makePoints = (key) =>
    data
      .map((d, i) => {
        const x = pad + (i * (width - pad * 2)) / Math.max(data.length - 1, 1);
        const y = height - pad - (d[key] / maxVal) * (height - pad * 2);
        return `${x},${y}`;
      })
      .join(" ");

  return (
    <div style={{ width: "100%", height: 280 }}>
      <svg viewBox={`0 0 ${width} ${height}`} style={{ width: "100%", height: "100%" }}>
        <rect x="0" y="0" width={width} height={height} fill="transparent" />
        {[0, 1, 2, 3].map((n) => {
          const y = pad + ((height - pad * 2) / 3) * n;
          return <line key={n} x1={pad} x2={width - pad} y1={y} y2={y} stroke="rgba(255,255,255,0.08)" />;
        })}
        <polyline fill="none" stroke="#22d3ee" strokeWidth="4" points={makePoints("alerts")} />
        <polyline fill="none" stroke="#f59e0b" strokeWidth="4" points={makePoints("anomalies")} />
        {data.map((d, i) => {
          const x = pad + (i * (width - pad * 2)) / Math.max(data.length - 1, 1);
          return (
            <text key={d.time} x={x} y={height - 4} fill="#94a3b8" fontSize="12" textAnchor="middle">
              {d.time}
            </text>
          );
        })}
      </svg>
      <div style={{ display: "flex", gap: 18, marginTop: 8, fontSize: 13, color: "#cbd5e1" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span style={{ width: 12, height: 12, background: "#22d3ee", borderRadius: 999 }} />
          Alerts
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span style={{ width: 12, height: 12, background: "#f59e0b", borderRadius: 999 }} />
          Anomalies
        </div>
      </div>
    </div>
  );
}

function SimpleBars({ values }) {
  const max = Math.max(...values.map((v) => v.total), 1);

  return (
    <div style={{ display: "grid", gap: 16 }}>
      {values.map((item) => (
        <div key={item.name}>
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8, fontSize: 14 }}>
            <span style={{ color: "#cbd5e1" }}>{item.name}</span>
            <span style={{ color: "#94a3b8" }}>{item.total}</span>
          </div>
          <div style={{ height: 14, background: "rgba(255,255,255,0.08)", borderRadius: 999, overflow: "hidden" }}>
            <div
              style={{
                width: `${(item.total / max) * 100}%`,
                height: "100%",
                background: severityColor[item.name],
                borderRadius: 999,
              }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

export default function App() {
const [assets, setAssets] = useState([]);
const [alerts, setAlerts] = useState([]);
const [search, setSearch] = useState("");
const [pumpRunning, setPumpRunning] = useState(true);
const [flowRate, setFlowRate] = useState(62);
const [estop, setEstop] = useState(false);
const [autoRefresh, setAutoRefresh] = useState(true);
const [lastUpdated, setLastUpdated] = useState(new Date());
const [trend, setTrend] = useState([
  { time: "08:00", alerts: 1, anomalies: 0 },
  { time: "08:05", alerts: 2, anomalies: 1 },
  { time: "08:10", alerts: 3, anomalies: 1 },
  { time: "08:15", alerts: 2, anomalies: 2 },
  { time: "08:20", alerts: 4, anomalies: 2 },
  { time: "08:25", alerts: 5, anomalies: 3 },
  { time: "08:30", alerts: 3, anomalies: 2 },
  { time: "08:35", alerts: 6, anomalies: 4 },
]);
  useEffect(() => {
  fetch("https://ot-ride-dashboard-backend.onrender.com/assets")
    .then((res) => res.json())
    .then((data) => setAssets(data))
    .catch((err) => console.error("Error loading assets:", err));

  fetch("https://ot-ride-dashboard-backend.onrender.com/alerts")
    .then((res) => res.json())
    .then((data) => setAlerts(data))
    .catch((err) => console.error("Error loading alerts:", err));
}, []);
  
  useEffect(() => {
    if (!autoRefresh) return;

    const timer = setInterval(() => {
      const now = new Date();
      setLastUpdated(now);

      setFlowRate((current) => {
        if (estop || !pumpRunning) return 0;
        const next = Math.max(0, Math.min(100, current + (Math.random() * 20 - 10)));
        return Math.round(next);
      });

      if (Math.random() > 0.7) {
        const pool = [
          {
            severity: "High",
            title: "Unauthorized Modbus write attempt",
            asset: "PLC-01",
            source: "10.10.9.88",
            detail: "Write request targeted protected register range and was denied.",
          },
          {
            severity: "Medium",
            title: "Abnormal polling frequency detected",
            asset: "RTU-01",
            source: "10.10.1.30",
            detail: "Polling rate rose above engineering baseline for 30 seconds.",
          },
          {
            severity: "Low",
            title: "Maintenance session opened",
            asset: "EWS-01",
            source: "10.10.1.30",
            detail: "Authorized session established from engineering workstation.",
          },
        ];

        const item = pool[Math.floor(Math.random() * pool.length)];
        setAlerts((current) => [
          { id: Date.now(), time: formatTime(now), ...item },
          ...current,
        ].slice(0, 8));
      }

      setTrend((current) => {
        const next = [
          ...current.slice(1),
          {
            time: formatTime(now).slice(0, 5),
            alerts: Math.floor(Math.random() * 6) + 1,
            anomalies: Math.floor(Math.random() * 4),
          },
        ];
        return next;
      });
    }, 3000);

    return () => clearInterval(timer);
  }, [autoRefresh, estop, pumpRunning]);

  useEffect(() => {
    if (pumpRunning && flowRate < 10 && !estop) {
      const now = new Date();
      const anomaly = {
        id: Date.now(),
        time: formatTime(now),
        severity: "Critical",
        title: "Process mismatch: pump ON with no flow",
        asset: "RTU-01",
        source: "FLOW-01",
        detail: "Physical process did not match commanded run state.",
      };
      setAlerts((current) => [anomaly, ...current].slice(0, 8));
    }
  }, [flowRate, pumpRunning, estop]);

  const filteredAssets = useMemo(() => {
    const q = search.toLowerCase();
    return assets.filter(
      (a) =>
        a.id.toLowerCase().includes(q) ||
        a.name.toLowerCase().includes(q) ||
        a.zone.toLowerCase().includes(q) ||
        a.type.toLowerCase().includes(q)
    );
  }, [assets, search]);

  const criticalCount = alerts.filter((a) => a.severity === "Critical").length;
  const healthyAssets = assets.filter((a) => a.status === "Online").length;
  const safetyState = estop ? "TRIPPED" : "ARMED";
  const networkStatus = criticalCount > 1 ? "Degraded" : "Stable";

  const severityBars = [
    { name: "Critical", total: alerts.filter((a) => a.severity === "Critical").length || 1 },
    { name: "High", total: alerts.filter((a) => a.severity === "High").length || 1 },
    { name: "Medium", total: alerts.filter((a) => a.severity === "Medium").length || 1 },
    { name: "Low", total: alerts.filter((a) => a.severity === "Low").length || 1 },
  ];

  return (
    <div
      style={{
        minHeight: "100vh",
        background:
          "radial-gradient(circle at top, #0f172a 0%, #020617 55%, #01040b 100%)",
        color: "white",
        fontFamily: "Arial, Helvetica, sans-serif",
      }}
    >
      <div style={{ maxWidth: 1300, margin: "0 auto", padding: 24 }}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            gap: 20,
            flexWrap: "wrap",
            marginBottom: 24,
          }}
        >
          <div>
            <div
              style={{
                display: "inline-block",
                padding: "8px 14px",
                borderRadius: 999,
                border: "1px solid rgba(34,211,238,0.25)",
                background: "rgba(34,211,238,0.08)",
                color: "#a5f3fc",
                fontSize: 12,
                fontWeight: 700,
                marginBottom: 12,
              }}
            >
              OT Threat Dashboard • Theme Park Ride Demo
            </div>
            <h1 style={{ margin: 0, fontSize: 40, lineHeight: 1.1 }}>
              Operational Technology Threat Monitor
            </h1>
            <p style={{ color: "#94a3b8", maxWidth: 760, marginTop: 12, fontSize: 16 }}>
              Live web-style GUI for monitoring ride control assets, process anomalies,
              command abuse, safety interlocks, and incident activity.
            </p>
          </div>

          <div style={{ display: "flex", gap: 10, alignItems: "flex-start", flexWrap: "wrap" }}>
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search assets, zones, types..."
              style={{
                background: "rgba(255,255,255,0.05)",
                color: "white",
                border: "1px solid rgba(255,255,255,0.1)",
                borderRadius: 12,
                padding: "12px 14px",
                minWidth: 240,
                outline: "none",
              }}
            />
            <button
              onClick={() => setAutoRefresh((v) => !v)}
              style={{
                background: "rgba(255,255,255,0.06)",
                color: "white",
                border: "1px solid rgba(255,255,255,0.1)",
                borderRadius: 12,
                padding: "12px 14px",
                cursor: "pointer",
                fontWeight: 700,
              }}
            >
              {autoRefresh ? "Auto Refresh On" : "Auto Refresh Off"}
            </button>
            <button
              onClick={() => {
                const now = new Date();
                setAlerts((current) => [
                  {
                    id: Date.now(),
                    time: formatTime(now),
                    severity: "Critical",
                    title: "Simulated unauthorized command injection",
                    asset: "PLC-01",
                    source: "192.168.56.66",
                    detail: "Red-team simulation attempted remote command execution against ride controller.",
                  },
                  ...current,
                ].slice(0, 8));
              }}
              style={{
                background: "#22d3ee",
                color: "#082f49",
                border: "none",
                borderRadius: 12,
                padding: "12px 16px",
                cursor: "pointer",
                fontWeight: 800,
              }}
            >
              Simulate Attack
            </button>
          </div>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 16, marginBottom: 20 }}>
          <StatCard title="Total Active Alerts" value={alerts.length} subtext="Current event window" />
          <StatCard title="Critical Alerts" value={criticalCount} subtext="Immediate investigation" />
          <StatCard title="Healthy Assets" value={`${healthyAssets}/${assets.length}`} subtext="Reporting online" />
          <StatCard title="Safety State" value={safetyState} subtext={networkStatus === "Stable" ? "Interlocks nominal" : "Monitor conditions"} />
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: 16, marginBottom: 20 }}>
          <div style={cardStyle()}>
            <h2 style={{ marginTop: 0 }}>Threat & Anomaly Trend</h2>
            <div style={{ color: "#94a3b8", fontSize: 14, marginBottom: 12 }}>
              Live alert and anomaly activity over time
            </div>
            <SimpleTrend data={trend} />
          </div>

          <div style={cardStyle()}>
            <h2 style={{ marginTop: 0 }}>Process State</h2>
            <div style={{ color: "#94a3b8", fontSize: 14, marginBottom: 14 }}>
              Physical process validation
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 16 }}>
              <div style={{ background: "rgba(0,0,0,0.18)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 14, padding: 14 }}>
                <div style={{ color: "#94a3b8", fontSize: 12 }}>Pump State</div>
                <div style={{ fontSize: 28, fontWeight: 800, marginTop: 8 }}>
                  {pumpRunning ? "RUNNING" : "STOPPED"}
                </div>
              </div>
              <div style={{ background: "rgba(0,0,0,0.18)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 14, padding: 14 }}>
                <div style={{ color: "#94a3b8", fontSize: 12 }}>Flow Rate</div>
                <div style={{ fontSize: 28, fontWeight: 800, marginTop: 8 }}>
                  {flowRate} L/min
                </div>
              </div>
            </div>

            <div style={{ marginBottom: 8, display: "flex", justifyContent: "space-between", color: "#94a3b8", fontSize: 14 }}>
              <span>Flow Health</span>
              <span>{flowRate}%</span>
            </div>
            <div style={{ height: 14, background: "rgba(255,255,255,0.08)", borderRadius: 999, overflow: "hidden", marginBottom: 16 }}>
              <div
                style={{
                  width: `${flowRate}%`,
                  height: "100%",
                  background: "#22d3ee",
                  borderRadius: 999,
                }}
              />
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 10 }}>
              <button
                onClick={() => {
                  setPumpRunning(true);
                  if (!estop) setFlowRate(62);
                }}
                style={{
                  background: "#22c55e",
                  color: "#052e16",
                  border: "none",
                  borderRadius: 12,
                  padding: "12px 14px",
                  cursor: "pointer",
                  fontWeight: 800,
                }}
              >
                Start Pump
              </button>
              <button
                onClick={() => {
                  setPumpRunning(false);
                  setFlowRate(0);
                }}
                style={{
                  background: "rgba(255,255,255,0.06)",
                  color: "white",
                  border: "1px solid rgba(255,255,255,0.1)",
                  borderRadius: 12,
                  padding: "12px 14px",
                  cursor: "pointer",
                  fontWeight: 800,
                }}
              >
                Stop Pump
              </button>
            </div>

            <button
              onClick={() => {
                const next = !estop;
                setEstop(next);
                if (next) {
                  setPumpRunning(false);
                  setFlowRate(0);
                }
              }}
              style={{
                width: "100%",
                background: estop ? "#ef4444" : "#f59e0b",
                color: "#111827",
                border: "none",
                borderRadius: 12,
                padding: "12px 14px",
                cursor: "pointer",
                fontWeight: 900,
              }}
            >
              {estop ? "Reset E-Stop" : "Trigger E-Stop"}
            </button>
          </div>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: 16, marginBottom: 20 }}>
          <div style={cardStyle()}>
            <h2 style={{ marginTop: 0 }}>OT Assets</h2>
            <div style={{ color: "#94a3b8", fontSize: 14, marginBottom: 14 }}>
              Controllers, HMIs, sensors, and engineering systems
            </div>

            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 14 }}>
                <thead>
                  <tr style={{ color: "#94a3b8", textAlign: "left", borderBottom: "1px solid rgba(255,255,255,0.08)" }}>
                    <th style={{ paddingBottom: 12 }}>Asset</th>
                    <th style={{ paddingBottom: 12 }}>Zone</th>
                    <th style={{ paddingBottom: 12 }}>Type</th>
                    <th style={{ paddingBottom: 12 }}>IP</th>
                    <th style={{ paddingBottom: 12 }}>Status</th>
                    <th style={{ paddingBottom: 12 }}>Risk</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredAssets.map((asset) => (
                    <tr key={asset.id} style={{ borderBottom: "1px solid rgba(255,255,255,0.05)" }}>
                      <td style={{ padding: "14px 0" }}>
                        <div style={{ fontWeight: 800 }}>{asset.id}</div>
                        <div style={{ fontSize: 12, color: "#94a3b8", marginTop: 4 }}>{asset.name}</div>
                      </td>
                      <td>{asset.zone}</td>
                      <td>{asset.type}</td>
                      <td>{asset.ip}</td>
                      <td><Badge text={asset.status} color="#22c55e" /></td>
                      <td><Badge text={asset.risk} color={riskColor[asset.risk]} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div style={cardStyle()}>
            <h2 style={{ marginTop: 0 }}>Alert Severity</h2>
            <div style={{ color: "#94a3b8", fontSize: 14, marginBottom: 18 }}>
              Current alert distribution
            </div>
            <SimpleBars values={severityBars} />
          </div>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: 16 }}>
          <div style={cardStyle()}>
            <h2 style={{ marginTop: 0 }}>Recent Incident Feed</h2>
            <div style={{ color: "#94a3b8", fontSize: 14, marginBottom: 14 }}>
              Latest OT security and process events
            </div>

            <div style={{ display: "grid", gap: 12 }}>
              {alerts.map((alert) => (
                <div
                  key={alert.id}
                  style={{
                    background: "rgba(0,0,0,0.18)",
                    border: "1px solid rgba(255,255,255,0.08)",
                    borderRadius: 16,
                    padding: 16,
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
                    <div>
                      <div style={{ display: "flex", gap: 10, alignItems: "center", marginBottom: 10 }}>
                        <Badge text={alert.severity} color={severityColor[alert.severity]} />
                        <span style={{ color: "#94a3b8", fontSize: 12 }}>{alert.time}</span>
                      </div>
                      <div style={{ fontWeight: 800, fontSize: 18, marginBottom: 8 }}>{alert.title}</div>
                      <div style={{ color: "#94a3b8", fontSize: 14 }}>{alert.detail}</div>
                    </div>
                    <div style={{ fontSize: 14, color: "#94a3b8", minWidth: 180 }}>
                      <div><span style={{ color: "#64748b" }}>Asset:</span> {alert.asset}</div>
                      <div style={{ marginTop: 6 }}><span style={{ color: "#64748b" }}>Source:</span> {alert.source}</div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div style={cardStyle()}>
            <h2 style={{ marginTop: 0 }}>Zone Visibility</h2>
            <div style={{ color: "#94a3b8", fontSize: 14, marginBottom: 16 }}>
              Observed activity by area
            </div>

            <div style={{ display: "grid", gap: 12 }}>
              {[
                { name: "Ride Control", value: 3, color: "#22d3ee" },
                { name: "Operations", value: 2, color: "#3b82f6" },
                { name: "Pump Skid", value: 4, color: "#f59e0b" },
                { name: "Safety", value: 1, color: "#ef4444" },
              ].map((zone) => (
                <div key={zone.name}>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
                    <span>{zone.name}</span>
                    <span style={{ color: "#94a3b8" }}>{zone.value} events</span>
                  </div>
                  <div style={{ height: 12, background: "rgba(255,255,255,0.08)", borderRadius: 999, overflow: "hidden" }}>
                    <div
                      style={{
                        width: `${zone.value * 20}%`,
                        height: "100%",
                        background: zone.color,
                        borderRadius: 999,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div
          style={{
            ...cardStyle(),
            marginTop: 20,
            paddingTop: 14,
            paddingBottom: 14,
            color: "#94a3b8",
            fontSize: 14,
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
            <div>Last updated: <span style={{ color: "white" }}>{lastUpdated.toLocaleTimeString()}</span></div>
            <div>Network Status: <span style={{ color: "white" }}>{networkStatus}</span></div>
            <div>Safety Interlocks: <span style={{ color: "white" }}>{safetyState}</span></div>
          </div>
        </div>
      </div>
    </div>
  );
}