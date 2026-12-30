/**
 * DEMONSTRATION CYBERSECURITY RECORDS — NOT REAL INTRUSION DETECTIONS
 * Replace with real IDS / anomaly model stream once backend is connected.
 */

export const SECURITY_SUMMARY = {
  overallStatus: 'Protected (Sample)',
  postureScore: 94,
  activeWarnings: 2,
  criticalAlerts: 0,
  normalEvents24h: 1284,
  packetsInspectedLabel: '48.2K frames (sample)',
  lastScan: 'Sample snapshot • 2 mins ago',
}

export const ANOMALY_SCORE_SERIES = [
  { time: '00:00', score: 0.14, threshold: 0.65 },
  { time: '02:00', score: 0.18, threshold: 0.65 },
  { time: '04:00', score: 0.12, threshold: 0.65 },
  { time: '06:00', score: 0.21, threshold: 0.65 },
  { time: '08:00', score: 0.34, threshold: 0.65 },
  { time: '10:00', score: 0.72, threshold: 0.65 },
  { time: '12:00', score: 0.41, threshold: 0.65 },
  { time: '14:00', score: 0.29, threshold: 0.65 },
  { time: '16:00', score: 0.69, threshold: 0.65 },
  { time: '18:00', score: 0.37, threshold: 0.65 },
  { time: '20:00', score: 0.24, threshold: 0.65 },
  { time: '22:00', score: 0.19, threshold: 0.65 },
]

export const THREAT_CATEGORY_DATA = [
  { category: 'CAN Frame Timing', count: 14, color: '#06b6d4' },
  { category: 'Auth / Access Probes', count: 9, color: '#3b82f6' },
  { category: 'Telemetry Replay', count: 5, color: '#8b5cf6' },
  { category: 'Abnormal BMS Signal', count: 7, color: '#f59e0b' },
  { category: 'Charger Handshake', count: 3, color: '#ef4444' },
]

export const SECURITY_EVENTS = [
  {
    id: 'SEC-9041',
    timestamp: '2026-12-30 14:32:18',
    eventType: 'Normal communication activity',
    source: 'BMS-Gateway-CAN0',
    severity: 'normal',
    riskScore: 12,
    action: 'Allowed',
    details: 'Routine heartbeat frames matched expected 50 ms periodicity in sample trace.',
    recommendation: 'No action required. Maintain baseline monitoring.',
  },
  {
    id: 'SEC-9040',
    timestamp: '2026-12-30 14:18:05',
    eventType: 'Unusual network traffic',
    source: 'TCU-MQTT-Uplink',
    severity: 'warning',
    riskScore: 69,
    action: 'Flagged for Review',
    details: 'Burst of outbound TLS packets 2.4× higher than sample hourly baseline.',
    recommendation: 'Inspect telemetry polling interval and verify certificate pinning once backend is active.',
  },
  {
    id: 'SEC-9039',
    timestamp: '2026-12-30 13:51:44',
    eventType: 'Suspicious access attempt',
    source: 'OBD-II Diagnostic Port',
    severity: 'critical',
    riskScore: 88,
    action: 'Simulated Block',
    details: 'Repeated unauthenticated UDS SecurityAccess seed requests in demonstration log.',
    recommendation: 'Enforce signed diagnostic sessions and rate limiting on physical gateway.',
  },
  {
    id: 'SEC-9038',
    timestamp: '2026-12-30 12:40:12',
    eventType: 'Abnormal battery communication pattern',
    source: 'BMS-CellNode-09',
    severity: 'warning',
    riskScore: 64,
    action: 'Monitored',
    details: 'Brief 180 ms voltage-report latency spike deviated from cell bus baseline.',
    recommendation: 'Cross-check harness impedance and CAN bus termination noise.',
  },
  {
    id: 'SEC-9037',
    timestamp: '2026-12-30 11:15:30',
    eventType: 'Normal communication activity',
    source: 'EVSE-ISO15118',
    severity: 'normal',
    riskScore: 8,
    action: 'Verified',
    details: 'Simulated Plug & Charge TLS handshake completed with valid sample token.',
    recommendation: 'No action required.',
  },
  {
    id: 'SEC-9036',
    timestamp: '2026-12-30 09:47:02',
    eventType: 'Unusual network traffic',
    source: 'OTA-Staging-Agent',
    severity: 'warning',
    riskScore: 58,
    action: 'Rate Limited',
    details: 'Repeated manifest metadata requests logged outside scheduled window (demo record).',
    recommendation: 'Confirm OTA polling schedule and keep cryptographic signatures enforced.',
  },
  {
    id: 'SEC-9035',
    timestamp: '2026-12-30 08:04:51',
    eventType: 'Normal communication activity',
    source: 'BMS-Thermal-Loop',
    severity: 'normal',
    riskScore: 10,
    action: 'Allowed',
    details: 'Thermal pump telemetry frames verified within expected range.',
    recommendation: 'No action required.',
  },
]

export const SECURITY_POSTURE_CHECKS = [
  { name: 'CAN Bus Frame Validation', status: 'normal', coverage: 98 },
  { name: 'EVSE Handshake Integrity', status: 'normal', coverage: 96 },
  { name: 'Diagnostic Port Access Policy', status: 'warning', coverage: 84 },
  { name: 'OTA Signature Verification', status: 'normal', coverage: 100 },
]
