import { useCallback, useEffect, useRef, useState } from 'react';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';

import MultiverseBackground from './components/MultiverseBackground.jsx';
import Navbar from './components/Navbar.jsx';
import LandingPage from './pages/LandingPage.jsx';
import RegisterPage from './pages/RegisterPage.jsx';
import GamePage from './pages/GamePage.jsx';
import ResultsPage from './pages/ResultsPage.jsx';
import LeaderboardPage from './pages/LeaderboardPage.jsx';
import AdminPage from './pages/AdminPage.jsx';
import { apiRequest, STORAGE_KEYS, useMultiverseSocket } from './lib/api.js';

function AppShell() {
  const location = useLocation();
  const isProjector = location.pathname === '/leaderboard' && new URLSearchParams(location.search).get('projector') === '1';

  const [token, setToken] = useState(() => localStorage.getItem(STORAGE_KEYS.PARTICIPANT_TOKEN) || '');
  const [config, setConfig] = useState(null);
  const [participant, setParticipant] = useState(null);
  const [attempt, setAttempt] = useState(null);
  const [cards, setCards] = useState([]);
  const [results, setResults] = useState(null);
  const [liveLeaderboard, setLiveLeaderboard] = useState(null);
  const configSnapRef = useRef('');

  const restoreSession = useCallback(async (sessionToken) => {
    if (!sessionToken) return;
    try {
      const data = await apiRequest('/api/session', { token: sessionToken });
      setParticipant(data.participant);
      setAttempt(data.attempt);
      setCards(data.cards || []);
      if (data.config) {
        const nextSnap = JSON.stringify(data.config);
        configSnapRef.current = nextSnap;
        setConfig(data.config);
      }
      if (data.results) setResults(data.results);
    } catch (err) {
      if (err?.status === 401) {
        localStorage.removeItem(STORAGE_KEYS.PARTICIPANT_TOKEN);
        setToken('');
        setParticipant(null);
        setAttempt(null);
        setCards([]);
        setResults(null);
      }
    }
  }, []);

  useEffect(() => {
    apiRequest('/api/config')
      .then((res) => {
        if (res.config) {
          configSnapRef.current = JSON.stringify(res.config);
          setConfig(res.config);
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (token) restoreSession(token);
  }, [token, restoreSession]);

  const connected = useMultiverseSocket((msg) => {
    if (msg.type === 'init') {
      if (msg.payload?.config) setConfig(msg.payload.config);
      if (msg.payload?.leaderboard) setLiveLeaderboard(msg.payload.leaderboard);
    } else if (msg.type === 'leaderboard_updated') {
      setLiveLeaderboard(msg.payload);
    } else if (msg.type === 'config_updated') {
      setConfig(msg.payload);
      if (token) restoreSession(token);
    } else if (msg.type === 'participant_reset') {
      if (participant && msg.payload?.participantId === participant.id) {
        setResults(null);
        restoreSession(token);
      }
    }
  });

  // Fallback HTTP polling when WebSocket is unavailable (e.g. serverless deployment)
  useEffect(() => {
    if (connected) return;
    const poll = setInterval(() => {
      if (document.hidden) return;
      apiRequest('/api/config')
        .then((res) => {
          if (res.config) {
            const nextSnap = JSON.stringify(res.config);
            if (nextSnap !== configSnapRef.current) {
              configSnapRef.current = nextSnap;
              setConfig(res.config);
            }
          }
        })
        .catch(() => {});
    }, 15000);
    return () => clearInterval(poll);
  }, [connected]);

  function handleRegistered(data) {
    localStorage.setItem(STORAGE_KEYS.PARTICIPANT_TOKEN, data.token);
    setToken(data.token);
    setParticipant(data.participant);
    setAttempt(data.attempt);
    setCards(data.cards || []);
    if (data.config) setConfig(data.config);
    setResults(null);
  }

  function handleAttemptUpdate(nextAttempt, nextCards) {
    setAttempt(nextAttempt);
    if (nextCards) setCards(nextCards);
  }

  function handleSubmitted(nextResults) {
    setResults(nextResults);
    setAttempt((prev) => (prev ? { ...prev, status: nextResults.attempt.status } : prev));
  }

  return (
    <div className="relative min-h-screen text-slate-100">
      <MultiverseBackground intense={location.pathname === '/'} />

      {!isProjector && (
        <Navbar
          connected={connected}
          participant={participant}
          eventStatus={config?.event_status}
        />
      )}

      <AnimatePresence mode="wait">
        <motion.main
          key={location.pathname}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.22 }}
        >
          <Routes location={location}>
            <Route
              path="/"
              element={<LandingPage config={config} participant={participant} />}
            />
            <Route
              path="/register"
              element={
                <RegisterPage
                  config={config}
                  participant={participant}
                  onRegistered={handleRegistered}
                />
              }
            />
            <Route
              path="/play"
              element={
                <GamePage
                  token={token}
                  participant={participant}
                  attempt={attempt}
                  cards={cards}
                  config={config}
                  onAttemptUpdate={handleAttemptUpdate}
                  onSubmitted={handleSubmitted}
                />
              }
            />
            <Route
              path="/results"
              element={<ResultsPage token={token} initialResults={results} />}
            />
            <Route
              path="/leaderboard"
              element={
                <LeaderboardPage
                  liveLeaderboard={liveLeaderboard}
                  connected={connected}
                  participant={participant}
                />
              }
            />
            <Route
              path="/admin"
              element={<AdminPage onConfigChanged={(nextCfg) => setConfig(nextCfg)} />}
            />
          </Routes>
        </motion.main>
      </AnimatePresence>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <AppShell />
    </BrowserRouter>
  );
}
