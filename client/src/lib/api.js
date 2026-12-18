import { useEffect, useRef, useState } from 'react';

const BASE_PATH = (import.meta.env.BASE_URL || '/').replace(/\/$/, '');
const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');

export function getApiUrl(path) {
  if (API_BASE) return `${API_BASE}${path}`;
  return `${BASE_PATH}${path}`;
}

export function getWsUrl() {
  if (import.meta.env.VITE_WS_URL) {
    return import.meta.env.VITE_WS_URL;
  }
  if (API_BASE) {
    return API_BASE.replace(/^http/i, 'ws');
  }
  const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  // In local dev on Vite port 5173, default backend is 3001
  if (window.location.port === '5173') {
    return `${proto}//${window.location.hostname}:3001`;
  }
  return `${proto}//${window.location.host}${BASE_PATH}/ws`;
}

export const STORAGE_KEYS = {
  PARTICIPANT_TOKEN: 'mts_participant_token',
  ADMIN_TOKEN: 'mts_admin_token',
  DRAFT_ORDER: 'mts_draft_order'
};

export async function apiRequest(path, options = {}) {
  const { method = 'GET', body, token, adminToken } = options;
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {})
  };
  if (token) headers['x-participant-token'] = token;
  if (adminToken) headers['Authorization'] = `Bearer ${adminToken}`;

  const res = await fetch(getApiUrl(path), {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined
  });

  const contentType = res.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await res.json() : await res.text();
  if (!res.ok) {
    const err = new Error(data?.error || `Request failed (${res.status})`);
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
}

export function useMultiverseSocket(onMessage) {
  const [connected, setConnected] = useState(false);
  const callbackRef = useRef(onMessage);
  callbackRef.current = onMessage;

  useEffect(() => {
    let ws = null;
    let reconnectTimer = null;
    let closed = false;
    let everOpened = false;
    let failures = 0;

    function connect() {
      if (closed) return;
      try {
        const adminToken = localStorage.getItem(STORAGE_KEYS.ADMIN_TOKEN);
        const baseWs = getWsUrl();
        const wsUrl = adminToken
          ? `${baseWs}?adminToken=${encodeURIComponent(adminToken)}`
          : baseWs;
        ws = new WebSocket(wsUrl);
        ws.onopen = () => {
          everOpened = true;
          failures = 0;
          setConnected(true);
        };
        ws.onclose = () => {
          setConnected(false);
          if (closed) return;
          failures += 1;
          if (!everOpened && failures >= 2) {
            // Serverless hosts (e.g. Vercel) do not support WebSockets; rely on HTTP polling
            return;
          }
          reconnectTimer = setTimeout(connect, everOpened ? 2500 : 4000);
        };
        ws.onerror = () => {
          setConnected(false);
        };
        ws.onmessage = (event) => {
          try {
            const msg = JSON.parse(event.data);
            callbackRef.current?.(msg);
          } catch {
            // ignore malformed frame
          }
        };
      } catch {
        setConnected(false);
        failures += 1;
        if (everOpened || failures < 2) {
          reconnectTimer = setTimeout(connect, 3000);
        }
      }
    }

    connect();
    return () => {
      closed = true;
      if (reconnectTimer) clearTimeout(reconnectTimer);
      if (ws) ws.close();
    };
  }, []);

  return connected;
}

export function formatDuration(seconds) {
  if (seconds === null || seconds === undefined) return '--:--';
  const s = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatModeLabel(mode) {
  switch (mode) {
    case 'infinity_saga':
      return 'Infinity Saga';
    case 'multiverse_saga':
      return 'Multiverse Saga';
    case 'complete_mcu':
      return 'Complete MCU Timeline';
    case 'mystery_challenge':
      return 'Mystery Challenge';
    case 'custom':
      return 'Custom Curated Round';
    default:
      return mode;
  }
}
