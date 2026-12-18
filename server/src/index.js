import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { createServer } from 'node:http';
import { randomUUID } from 'node:crypto';
import { existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { WebSocketServer } from 'ws';

import { createDatabase } from './db/index.js';
import { generateSessionToken, safeComparePassword, signToken, verifyToken } from './utils/auth.js';
import {
  calculateAttemptScore,
  sanitizeCardForClient,
  selectRoundTitles,
  shuffleIds,
  sortLeaderboardRows,
  sortTitlesChronologically
} from './utils/gameLogic.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 3001);

function getAdminPassword() {
  return process.env.TIMELINE_ADMIN_PASSWORD || process.env.ADMIN_PASSWORD || 'tva-multiverse-admin';
}

export const app = express();
app.use(
  cors({
    origin: process.env.CLIENT_URL ? [process.env.CLIENT_URL, 'http://localhost:5173'] : true,
    credentials: true
  })
);
app.use(express.json({ limit: '1mb' }));

let db = null;
let dbInitPromise = null;
let wss = null;

export async function initDatabase() {
  if (db) return db;
  if (!dbInitPromise) {
    dbInitPromise = createDatabase().then((instance) => {
      db = instance;
      return instance;
    });
  }
  return dbInitPromise;
}

app.use(async (_req, _res, next) => {
  try {
    await initDatabase();
    next();
  } catch (err) {
    next(err);
  }
});

function broadcast(type, payload, { adminOnly = false } = {}) {
  if (!wss) return;
  const message = JSON.stringify({ type, payload, timestamp: new Date().toISOString() });
  for (const client of wss.clients) {
    if (client.readyState === 1 && (!adminOnly || client.isAdmin)) {
      client.send(message);
    }
  }
}

function publicConfigView(config) {
  return {
    event_title: config.event_title,
    event_status: config.event_status,
    countdown_target: config.countdown_target,
    game_mode: config.game_mode,
    difficulty: config.difficulty,
    card_count: config.card_count,
    timer_seconds: config.timer_seconds,
    speed_bonus_enabled: config.speed_bonus_enabled,
    speed_bonus_threshold_seconds: config.speed_bonus_threshold_seconds,
    require_access_code: config.require_access_code,
    shuffle_seed: config.shuffle_seed
  };
}

async function buildLeaderboardData() {
  const [participants, attempts, config] = await Promise.all([
    db.listParticipants(),
    db.listAttempts(),
    db.getConfig()
  ]);

  const participantMap = new Map(participants.map((p) => [p.id, p]));
  const completed = attempts
    .filter((a) => a.status === 'submitted' || a.status === 'expired')
    .map((a) => {
      const p = participantMap.get(a.participant_id);
      return {
        attempt_id: a.id,
        participant_id: a.participant_id,
        full_name: p?.full_name || 'Unknown Agent',
        department: p?.department || '',
        participant_code: p?.participant_code || '',
        game_mode: a.game_mode,
        difficulty: a.difficulty,
        score: a.score,
        base_points: a.base_points,
        full_bonus: a.full_bonus,
        speed_bonus: a.speed_bonus,
        tiebreaker_points: a.tiebreaker_points,
        correct_count: a.correct_count,
        total_count: a.total_count,
        accuracy: a.accuracy,
        completion_seconds: a.completion_seconds,
        submitted_at: a.submitted_at
      };
    });

  const sorted = sortLeaderboardRows(completed).map((row, idx) => ({
    ...row,
    rank: idx + 1
  }));

  const activeCount = attempts.filter((a) => a.status === 'in_progress').length;
  const readyCount = attempts.filter((a) => a.status === 'ready').length;

  return {
    entries: sorted,
    stats: {
      totalParticipants: participants.length,
      activeCount,
      readyCount,
      submittedCount: sorted.length,
      event_status: config.event_status,
      event_title: config.event_title,
      game_mode: config.game_mode
    }
  };
}

async function buildAttemptResultsPayload(attempt, includeRank = false) {
  const titles = await db.listTitles();
  const titleMap = new Map(titles.map((t) => [t.id, t]));
  const selectedTitles = attempt.title_ids.map((id) => titleMap.get(id)).filter(Boolean);

  const scored = calculateAttemptScore({
    selectedTitles,
    submittedOrderIds: attempt.submitted_order,
    completionSeconds: attempt.completion_seconds,
    speedBonusEnabled: attempt.speed_bonus > 0 || true,
    speedBonusThresholdSeconds: 180
  });

  let rank = null;
  let totalRanked = null;
  if (includeRank) {
    const leaderboard = await buildLeaderboardData();
    const rankEntry = leaderboard.entries.find((e) => e.attempt_id === attempt.id);
    rank = rankEntry?.rank || null;
    totalRanked = leaderboard.entries.length;
  }

  const participant = await db.findParticipantById(attempt.participant_id);

  return {
    attempt: {
      id: attempt.id,
      status: attempt.status,
      game_mode: attempt.game_mode,
      difficulty: attempt.difficulty,
      score: attempt.score,
      base_points: attempt.base_points,
      full_bonus: attempt.full_bonus,
      speed_bonus: attempt.speed_bonus,
      tiebreaker_points: attempt.tiebreaker_points,
      correct_count: attempt.correct_count,
      total_count: attempt.total_count,
      accuracy: attempt.accuracy,
      completion_seconds: attempt.completion_seconds,
      duration_seconds: attempt.duration_seconds,
      started_at: attempt.started_at,
      submitted_at: attempt.submitted_at
    },
    participant: participant
      ? {
          id: participant.id,
          full_name: participant.full_name,
          department: participant.department,
          participant_code: participant.participant_code
        }
      : null,
    rank,
    totalRanked,
    placements: scored.placements,
    correctTimeline: sortTitlesChronologically(selectedTitles)
  };
}

function createFreshAttemptPayload(participantId, allTitles, config) {
  const selected = selectRoundTitles(allTitles, config);
  const orderedIds = selected.map((t) => t.id);
  const shuffled = shuffleIds(orderedIds, config.shuffle_seed || 1);

  return {
    id: randomUUID(),
    participant_id: participantId,
    game_mode: config.game_mode,
    difficulty: config.difficulty,
    status: 'ready',
    title_ids: orderedIds,
    draft_order: shuffled,
    submitted_order: [],
    correct_order: orderedIds,
    shuffle_count: 0,
    score: 0,
    base_points: 0,
    full_bonus: 0,
    speed_bonus: 0,
    tiebreaker_points: 0,
    correct_count: 0,
    total_count: orderedIds.length,
    accuracy: 0,
    completion_seconds: null,
    duration_seconds: Number(config.timer_seconds || 600),
    started_at: null,
    submitted_at: null,
    created_at: new Date().toISOString()
  };
}

async function mapCardsForAttempt(attempt) {
  const titles = await db.listTitles();
  const titleMap = new Map(titles.map((t) => [t.id, t]));
  const order = attempt.draft_order?.length ? attempt.draft_order : attempt.title_ids;
  return order.map((id) => titleMap.get(id)).filter(Boolean).map(sanitizeCardForClient);
}

async function requireParticipant(req, res, next) {
  const token = req.headers['x-participant-token'];
  if (!token || typeof token !== 'string') {
    return res.status(401).json({ error: 'Participant session token missing.' });
  }
  const decoded = verifyToken(token);
  if (!decoded || decoded.role !== 'participant') {
    return res.status(401).json({ error: 'Invalid or expired participant session.' });
  }
  const participant = await db.findParticipantById(decoded.participantId);
  if (!participant || participant.session_token !== decoded.sessionKey) {
    return res.status(401).json({ error: 'Participant session no longer active.' });
  }
  req.participant = participant;
  next();
}

function requireAdmin(req, res, next) {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;
  const decoded = verifyToken(token);
  if (!decoded || decoded.role !== 'admin') {
    return res.status(403).json({ error: 'Admin authorization required.' });
  }
  req.admin = decoded;
  next();
}

// ==================== PUBLIC ROUTES ====================

app.get('/api/health', async (_req, res) => {
  res.json({ ok: true, dbMode: db.mode, timestamp: new Date().toISOString() });
});

app.get('/api/config', async (_req, res) => {
  const config = await db.getConfig();
  res.json({ config: publicConfigView(config) });
});

app.get('/api/preview-cards', async (_req, res) => {
  const titles = await db.listTitles();
  const showcaseIds = [
    'iron-man-2008',
    'avengers-2012',
    'avengers-endgame-2019',
    'loki-s1-2021',
    'spider-man-no-way-home-2021',
    'deadpool-and-wolverine-2024'
  ];
  const map = new Map(titles.map((t) => [t.id, t]));
  const cards = showcaseIds
    .map((id) => map.get(id))
    .filter(Boolean)
    .map((t) => ({
      id: t.id,
      title: t.title,
      category: t.category,
      saga: t.saga,
      accent_color: t.accent_color,
      code_tag: t.code_tag
    }));
  res.json({ cards });
});

app.get('/api/leaderboard', requireAdmin, async (_req, res) => {
  const data = await buildLeaderboardData();
  res.json(data);
});

// ==================== PARTICIPANT & GAME ROUTES ====================

app.post('/api/participants/register', async (req, res) => {
  try {
    const fullName = String(req.body?.full_name || '').trim();
    const department = String(req.body?.department || '').trim();
    const participantCode = String(req.body?.participant_code || '').trim();
    const accessCode = String(req.body?.access_code || '').trim();

    if (fullName.length < 2) {
      return res.status(400).json({ error: 'Full Name must be at least 2 characters.' });
    }
    if (participantCode.length < 2) {
      return res.status(400).json({ error: 'Unique Participant ID is required.' });
    }

    const config = await db.getConfig();
    if (config.event_status === 'ended') {
      return res.status(403).json({ error: 'This multiverse event has already ended.' });
    }
    if (config.require_access_code && config.access_code) {
      if (!safeComparePassword(accessCode, config.access_code)) {
        return res.status(403).json({ error: 'Invalid event registration code.' });
      }
    }

    const existing = await db.findParticipantByCode(participantCode);
    if (existing) {
      return res.status(409).json({
        error: `Participant ID "${participantCode}" is already registered. Duplicate participation is not permitted.`
      });
    }

    const sessionKey = generateSessionToken();
    const participant = await db.createParticipant({
      id: randomUUID(),
      full_name: fullName,
      department,
      participant_code: participantCode.toUpperCase(),
      session_token: sessionKey,
      registered_at: new Date().toISOString()
    });

    const allTitles = await db.listTitles();
    const attemptPayload = createFreshAttemptPayload(participant.id, allTitles, config);
    const attempt = await db.createAttempt(attemptPayload);
    const cards = await mapCardsForAttempt(attempt);

    const token = signToken(
      {
        role: 'participant',
        participantId: participant.id,
        sessionKey
      },
      60 * 60 * 12
    );

    broadcast('participant_registered', {
      participantId: participant.id,
      full_name: participant.full_name
    });

    res.status(201).json({
      token,
      participant: {
        id: participant.id,
        full_name: participant.full_name,
        department: participant.department,
        participant_code: participant.participant_code
      },
      attempt: {
        id: attempt.id,
        status: attempt.status,
        game_mode: attempt.game_mode,
        difficulty: attempt.difficulty,
        shuffle_count: attempt.shuffle_count,
        duration_seconds: attempt.duration_seconds,
        started_at: attempt.started_at,
        submitted_at: attempt.submitted_at,
        total_count: attempt.total_count
      },
      cards,
      config: publicConfigView(config)
    });
  } catch (err) {
    console.error('Register error:', err);
    res.status(500).json({ error: 'Failed to register participant.' });
  }
});

app.get('/api/session', requireParticipant, async (req, res) => {
  const config = await db.getConfig();
  let attempt = await db.findAttemptByParticipantId(req.participant.id);

  if (!attempt) {
    const allTitles = await db.listTitles();
    attempt = await db.createAttempt(createFreshAttemptPayload(req.participant.id, allTitles, config));
  }

  // Check if in-progress attempt expired while disconnected
  if (attempt.status === 'in_progress' && attempt.started_at) {
    const elapsed = Math.floor((Date.now() - new Date(attempt.started_at).getTime()) / 1000);
    if (elapsed >= attempt.duration_seconds) {
      attempt = await finalizeAttempt(attempt, attempt.draft_order, config, true);
    }
  }

  const response = {
    participant: {
      id: req.participant.id,
      full_name: req.participant.full_name,
      department: req.participant.department,
      participant_code: req.participant.participant_code
    },
    attempt: {
      id: attempt.id,
      status: attempt.status,
      game_mode: attempt.game_mode,
      difficulty: attempt.difficulty,
      shuffle_count: attempt.shuffle_count,
      duration_seconds: attempt.duration_seconds,
      started_at: attempt.started_at,
      submitted_at: attempt.submitted_at,
      total_count: attempt.total_count
    },
    cards: attempt.status === 'submitted' || attempt.status === 'expired' ? [] : await mapCardsForAttempt(attempt),
    config: publicConfigView(config)
  };

  if (attempt.status === 'submitted' || attempt.status === 'expired') {
    response.results = await buildAttemptResultsPayload(attempt);
  }

  res.json(response);
});

app.post('/api/game/shuffle', requireParticipant, async (req, res) => {
  const attempt = await db.findAttemptByParticipantId(req.participant.id);
  if (!attempt) return res.status(404).json({ error: 'Attempt not found.' });
  if (attempt.status !== 'ready') {
    return res.status(400).json({ error: 'Shuffle is only allowed before the challenge begins.' });
  }

  const reshuffled = shuffleIds(attempt.title_ids, Date.now());
  const updated = await db.updateAttempt(attempt.id, {
    draft_order: reshuffled,
    shuffle_count: attempt.shuffle_count + 1
  });

  const cards = await mapCardsForAttempt(updated);
  res.json({ attempt: updated, cards });
});

app.post('/api/game/start', requireParticipant, async (req, res) => {
  const config = await db.getConfig();
  if (config.event_status === 'lobby') {
    return res.status(403).json({ error: 'The event has not started yet. Wait for the host to open the multiverse.' });
  }
  if (config.event_status === 'paused') {
    return res.status(403).json({ error: 'The event is currently paused by the host.' });
  }
  if (config.event_status === 'ended') {
    return res.status(403).json({ error: 'The event has ended.' });
  }

  const attempt = await db.findAttemptByParticipantId(req.participant.id);
  if (!attempt) return res.status(404).json({ error: 'Attempt not found.' });
  if (attempt.status === 'submitted' || attempt.status === 'expired') {
    return res.status(400).json({ error: 'You have already submitted your timeline.' });
  }

  if (attempt.status === 'in_progress') {
    return res.json({ attempt, cards: await mapCardsForAttempt(attempt) });
  }

  const updated = await db.updateAttempt(attempt.id, {
    status: 'in_progress',
    started_at: new Date().toISOString()
  });

  broadcast('attempt_started', { participantId: req.participant.id });
  res.json({ attempt: updated, cards: await mapCardsForAttempt(updated) });
});

app.patch('/api/game/draft', requireParticipant, async (req, res) => {
  const attempt = await db.findAttemptByParticipantId(req.participant.id);
  if (!attempt) return res.status(404).json({ error: 'Attempt not found.' });
  if (attempt.status !== 'in_progress' && attempt.status !== 'ready') {
    return res.status(400).json({ error: 'Timeline is locked after submission.' });
  }

  const order = req.body?.order;
  if (!isValidPermutation(order, attempt.title_ids)) {
    return res.status(400).json({ error: 'Invalid timeline card arrangement.' });
  }

  await db.updateAttempt(attempt.id, { draft_order: order });
  res.json({ ok: true });
});

async function finalizeAttempt(attempt, submittedOrder, config, isTimeout = false) {
  const titles = await db.listTitles();
  const titleMap = new Map(titles.map((t) => [t.id, t]));
  const selectedTitles = attempt.title_ids.map((id) => titleMap.get(id)).filter(Boolean);

  const startedMs = attempt.started_at ? new Date(attempt.started_at).getTime() : Date.now();
  const rawElapsed = Math.max(1, Math.round((Date.now() - startedMs) / 1000));
  const completionSeconds = Math.min(rawElapsed, attempt.duration_seconds);

  const validOrder = isValidPermutation(submittedOrder, attempt.title_ids)
    ? submittedOrder
    : attempt.draft_order;

  const scored = calculateAttemptScore({
    selectedTitles,
    submittedOrderIds: validOrder,
    completionSeconds,
    speedBonusEnabled: config.speed_bonus_enabled,
    speedBonusThresholdSeconds: config.speed_bonus_threshold_seconds || 180
  });

  const updated = await db.updateAttempt(attempt.id, {
    status: isTimeout ? 'expired' : 'submitted',
    draft_order: validOrder,
    submitted_order: validOrder,
    correct_order: scored.correctOrderIds,
    score: scored.score,
    base_points: scored.basePoints,
    full_bonus: scored.fullBonus,
    speed_bonus: scored.speedBonus,
    tiebreaker_points: scored.tiebreakerPoints,
    correct_count: scored.correctCount,
    total_count: scored.totalCount,
    accuracy: scored.accuracy,
    completion_seconds: completionSeconds,
    submitted_at: new Date().toISOString()
  });

  const leaderboard = await buildLeaderboardData();
  broadcast('leaderboard_updated', leaderboard, { adminOnly: true });
  return updated;
}

function isValidPermutation(candidate, expectedIds) {
  if (!Array.isArray(candidate) || candidate.length !== expectedIds.length) return false;
  const expectedSet = new Set(expectedIds);
  const candidateSet = new Set(candidate);
  if (candidateSet.size !== expectedSet.size) return false;
  for (const id of expectedSet) {
    if (!candidateSet.has(id)) return false;
  }
  return true;
}

app.post('/api/game/submit', requireParticipant, async (req, res) => {
  const config = await db.getConfig();
  const attempt = await db.findAttemptByParticipantId(req.participant.id);
  if (!attempt) return res.status(404).json({ error: 'Attempt not found.' });

  if (attempt.status === 'submitted' || attempt.status === 'expired') {
    return res.status(409).json({
      error: 'Multiple submissions are not allowed. Your timeline is already locked.',
      results: await buildAttemptResultsPayload(attempt)
    });
  }

  if (attempt.status !== 'in_progress') {
    return res.status(400).json({ error: 'Start the challenge before submitting.' });
  }

  const submittedOrder = req.body?.order;
  if (!isValidPermutation(submittedOrder, attempt.title_ids)) {
    return res.status(400).json({ error: 'Submitted timeline does not match your assigned cards.' });
  }

  const isTimeout = Boolean(req.body?.isTimeout);
  const finalized = await finalizeAttempt(attempt, submittedOrder, config, isTimeout);
  const results = await buildAttemptResultsPayload(finalized);
  res.json({ results });
});

app.get('/api/game/results', requireParticipant, async (req, res) => {
  const attempt = await db.findAttemptByParticipantId(req.participant.id);
  if (!attempt) return res.status(404).json({ error: 'Attempt not found.' });
  if (attempt.status !== 'submitted' && attempt.status !== 'expired') {
    return res.status(403).json({ error: 'Complete and submit your timeline before viewing results.' });
  }
  const results = await buildAttemptResultsPayload(attempt);
  res.json({ results });
});

// ==================== ADMIN ROUTES ====================

app.post('/api/admin/login', (req, res) => {
  const password = String(req.body?.password || '');
  if (!safeComparePassword(password, getAdminPassword())) {
    return res.status(401).json({ error: 'Invalid TVA Admin credentials.' });
  }
  const token = signToken({ role: 'admin', issuedAt: Date.now() }, 60 * 60 * 12);
  res.json({ token });
});

app.get('/api/admin/overview', requireAdmin, async (_req, res) => {
  const [config, titles, participants, attempts, leaderboard] = await Promise.all([
    db.getConfig(),
    db.listTitles(),
    db.listParticipants(),
    db.listAttempts(),
    buildLeaderboardData()
  ]);

  const attemptByParticipant = new Map();
  for (const a of attempts) {
    if (!attemptByParticipant.has(a.participant_id)) {
      attemptByParticipant.set(a.participant_id, a);
    }
  }

  const participantDetails = participants.map((p) => {
    const attempt = attemptByParticipant.get(p.id) || null;
    return {
      ...p,
      session_token: undefined,
      attempt
    };
  });

  res.json({
    config,
    titles,
    participants: participantDetails,
    leaderboard
  });
});

app.patch('/api/admin/config', requireAdmin, async (req, res) => {
  const allowedKeys = [
    'event_title',
    'event_status',
    'countdown_target',
    'game_mode',
    'difficulty',
    'card_count',
    'timer_seconds',
    'speed_bonus_enabled',
    'speed_bonus_threshold_seconds',
    'require_access_code',
    'access_code',
    'selected_title_ids',
    'shuffle_seed'
  ];

  const patch = {};
  for (const key of allowedKeys) {
    if (req.body[key] !== undefined) {
      patch[key] = req.body[key];
    }
  }

  const updated = await db.updateConfig(patch);

  // Sync any 'ready' (not yet started) attempts with new round settings if mode/cards/timer changed
  const [allTitles, attempts] = await Promise.all([db.listTitles(), db.listAttempts()]);
  for (const attempt of attempts) {
    if (attempt.status === 'ready') {
      const fresh = createFreshAttemptPayload(attempt.participant_id, allTitles, updated);
      await db.updateAttempt(attempt.id, {
        game_mode: fresh.game_mode,
        difficulty: fresh.difficulty,
        title_ids: fresh.title_ids,
        draft_order: fresh.draft_order,
        correct_order: fresh.correct_order,
        total_count: fresh.total_count,
        duration_seconds: fresh.duration_seconds
      });
    }
  }

  broadcast('config_updated', publicConfigView(updated));
  res.json({ config: updated });
});

app.post('/api/admin/shuffle-round', requireAdmin, async (_req, res) => {
  const current = await db.getConfig();
  const updated = await db.updateConfig({ shuffle_seed: (current.shuffle_seed || 1) + 1 });
  const [allTitles, attempts] = await Promise.all([db.listTitles(), db.listAttempts()]);

  for (const attempt of attempts) {
    if (attempt.status === 'ready') {
      const fresh = createFreshAttemptPayload(attempt.participant_id, allTitles, updated);
      await db.updateAttempt(attempt.id, {
        title_ids: fresh.title_ids,
        draft_order: fresh.draft_order,
        correct_order: fresh.correct_order,
        total_count: fresh.total_count,
        shuffle_count: attempt.shuffle_count + 1
      });
    }
  }

  broadcast('config_updated', publicConfigView(updated));
  res.json({ config: updated });
});

app.post('/api/admin/titles', requireAdmin, async (req, res) => {
  const title = String(req.body?.title || '').trim();
  const category = req.body?.category === 'Series' ? 'Series' : 'Movie';
  const saga = req.body?.saga === 'Multiverse Saga' ? 'Multiverse Saga' : 'Infinity Saga';
  const phase = String(req.body?.phase || 'Phase 4').trim();
  const releaseDate = String(req.body?.release_date || '').trim();

  if (!title || !/^\d{4}-\d{2}-\d{2}$/.test(releaseDate)) {
    return res.status(400).json({ error: 'Title and valid YYYY-MM-DD release_date are required.' });
  }

  const slug = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  const id = `${slug}-${releaseDate.slice(0, 4)}-${randomUUID().slice(0, 4)}`;

  const created = await db.createTitle({
    id,
    title,
    category,
    saga,
    phase,
    release_date: releaseDate,
    poster_url: String(req.body?.poster_url || '').trim(),
    accent_color: String(req.body?.accent_color || '#a855f7').trim(),
    code_tag: String(req.body?.code_tag || 'MCU').trim().toUpperCase().slice(0, 12),
    difficulty_tier: ['easy', 'medium', 'hard'].includes(req.body?.difficulty_tier)
      ? req.body.difficulty_tier
      : 'medium',
    is_tiebreaker: Boolean(req.body?.is_tiebreaker),
    is_active: req.body?.is_active !== false
  });

  res.status(201).json({ title: created });
});

app.patch('/api/admin/titles/:id', requireAdmin, async (req, res) => {
  const existing = await db.getTitleById(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Title not found.' });

  const patch = {};
  const fields = [
    'title',
    'category',
    'saga',
    'phase',
    'release_date',
    'poster_url',
    'accent_color',
    'code_tag',
    'difficulty_tier',
    'is_tiebreaker',
    'is_active'
  ];
  for (const field of fields) {
    if (req.body[field] !== undefined) patch[field] = req.body[field];
  }

  if (patch.release_date && !/^\d{4}-\d{2}-\d{2}$/.test(patch.release_date)) {
    return res.status(400).json({ error: 'release_date must be YYYY-MM-DD.' });
  }

  const updated = await db.updateTitle(req.params.id, patch);
  res.json({ title: updated });
});

app.delete('/api/admin/titles/:id', requireAdmin, async (req, res) => {
  const existing = await db.getTitleById(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Title not found.' });
  await db.deleteTitle(req.params.id);
  res.json({ ok: true });
});

app.get('/api/admin/participants/:id/timeline', requireAdmin, async (req, res) => {
  const attempt = await db.findAttemptByParticipantId(req.params.id);
  if (!attempt) return res.status(404).json({ error: 'Attempt not found for participant.' });
  const details = await buildAttemptResultsPayload(attempt, true);
  res.json({ details });
});

app.post('/api/admin/participants/:id/reset', requireAdmin, async (req, res) => {
  const participant = await db.findParticipantById(req.params.id);
  if (!participant) return res.status(404).json({ error: 'Participant not found.' });

  const config = await db.getConfig();
  const allTitles = await db.listTitles();
  await db.deleteAttemptByParticipantId(participant.id);
  const attempt = await db.createAttempt(createFreshAttemptPayload(participant.id, allTitles, config));

  const leaderboard = await buildLeaderboardData();
  broadcast('leaderboard_updated', leaderboard, { adminOnly: true });
  broadcast('participant_reset', { participantId: participant.id });

  res.json({ ok: true, attempt });
});

app.post('/api/admin/leaderboard/reset', requireAdmin, async (_req, res) => {
  await db.resetAllAttempts();
  const leaderboard = await buildLeaderboardData();
  broadcast('leaderboard_updated', leaderboard, { adminOnly: true });
  res.json({ ok: true, leaderboard });
});

app.get('/api/admin/export-csv', requireAdmin, async (_req, res) => {
  const { entries } = await buildLeaderboardData();
  const headers = [
    'Rank',
    'Full Name',
    'Participant ID',
    'College / Department',
    'Game Mode',
    'Difficulty',
    'Total Score',
    'Base Points',
    'Full Bonus',
    'Speed Bonus',
    'Tiebreaker Points',
    'Correct Titles',
    'Total Titles',
    'Accuracy (%)',
    'Completion Time (s)',
    'Submitted At'
  ];

  const escapeCsv = (val) => {
    const str = String(val ?? '');
    if (/[",\n]/.test(str)) return `"${str.replace(/"/g, '""')}"`;
    return str;
  };

  const rows = entries.map((e) =>
    [
      e.rank,
      e.full_name,
      e.participant_code,
      e.department,
      e.game_mode,
      e.difficulty,
      e.score,
      e.base_points,
      e.full_bonus,
      e.speed_bonus,
      e.tiebreaker_points,
      e.correct_count,
      e.total_count,
      e.accuracy,
      e.completion_seconds ?? '',
      e.submitted_at ?? ''
    ]
      .map(escapeCsv)
      .join(',')
  );

  const csv = [headers.join(','), ...rows].join('\n');
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="marvel-timeline-scramble-results.csv"');
  res.send(csv);
});

export async function createApp() {
  const database = await initDatabase();
  return { app, db: database };
}

const isDirectRun =
  process.argv[1] &&
  resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url));

if (isDirectRun) {
  await initDatabase();

  // Serve built frontend in production when client/dist exists
  const clientDist = join(__dirname, '../../client/dist');
  if (existsSync(clientDist)) {
    app.use(express.static(clientDist));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api')) return next();
      res.sendFile(join(clientDist, 'index.html'));
    });
  }

  const httpServer = createServer(app);
  wss = new WebSocketServer({ server: httpServer });

  wss.on('connection', async (ws, req) => {
    try {
      const reqUrl = new URL(req.url || '/', 'http://localhost');
      const adminTokenParam = reqUrl.searchParams.get('adminToken');
      const decoded = verifyToken(adminTokenParam);
      ws.isAdmin = Boolean(decoded && decoded.role === 'admin');

      const config = await db.getConfig();
      const initPayload = {
        config: publicConfigView(config)
      };
      if (ws.isAdmin) {
        initPayload.leaderboard = await buildLeaderboardData();
      }

      ws.send(
        JSON.stringify({
          type: 'init',
          payload: initPayload
        })
      );
    } catch (err) {
      console.error('WebSocket init error:', err);
    }
  });

  httpServer.listen(PORT, () => {
    console.log(`[Multiverse API] Running on http://localhost:${PORT} (DB: ${db.mode})`);
  });
}
