import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { rmSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import WebSocket from 'ws';

const __dirname = dirname(fileURLToPath(import.meta.url));
const TEST_PORT = 3912;
const BASE_URL = `http://127.0.0.1:${TEST_PORT}`;
const TEST_DB_PATH = join(__dirname, '../data/e2e-test.db');

async function waitForServer() {
  for (let i = 0; i < 30; i++) {
    try {
      const r = await fetch(`${BASE_URL}/api/health`);
      if (r.ok) return await r.json();
    } catch {
      // retry
    }
    await new Promise((res) => setTimeout(res, 200));
  }
  throw new Error('Server did not become healthy in time');
}

async function jsonReq(path, { method = 'GET', body, headers = {} } = {}) {
  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    headers: { 'Content-Type': 'application/json', ...headers },
    body: body !== undefined ? JSON.stringify(body) : undefined
  });
  const text = await res.text();
  let data = text;
  try {
    data = JSON.parse(text);
  } catch {
    // raw text
  }
  return { status: res.status, data };
}

const serverProc = spawn(process.execPath, ['src/index.js'], {
  cwd: join(__dirname, '..'),
  env: {
    ...process.env,
    PORT: String(TEST_PORT),
    NODE_ENV: 'test',
    DB_MODE: 'sqlite',
    SQLITE_DB_PATH: TEST_DB_PATH
  },
  stdio: 'pipe'
});

let exitError = null;
try {
  const health = await waitForServer();
  assert.equal(health.ok, true);
  assert.equal(health.dbMode, 'sqlite');

  // Connect WebSocket client
  const wsEvents = [];
  const ws = new WebSocket(`ws://127.0.0.1:${TEST_PORT}`);
  await new Promise((resolve, reject) => {
    ws.on('open', resolve);
    ws.on('error', reject);
  });
  ws.on('message', (buf) => {
    wsEvents.push(JSON.parse(buf.toString()));
  });

  // 1. Register participant
  const reg = await jsonReq('/api/participants/register', {
    method: 'POST',
    body: {
      full_name: 'Tony Stark',
      department: 'MIT Robotics',
      participant_code: 'E2E-STARK-01'
    }
  });
  assert.equal(reg.status, 201);
  assert.ok(reg.data.token);
  assert.equal(reg.data.cards.length, 8);
  for (const card of reg.data.cards) {
    assert.equal(card.release_date, undefined, 'release_date must NOT leak before submission');
    assert.equal(card.release_year, undefined, 'release_year must NOT leak before submission');
  }

  // 2. Duplicate registration blocked
  const dup = await jsonReq('/api/participants/register', {
    method: 'POST',
    body: { full_name: 'Fake Stark', participant_code: 'e2e-stark-01' }
  });
  assert.equal(dup.status, 409);

  const tokenHeader = { 'x-participant-token': reg.data.token };

  // 3. Shuffle allowed before start
  const shuf = await jsonReq('/api/game/shuffle', { method: 'POST', headers: tokenHeader });
  assert.equal(shuf.status, 200);
  assert.equal(shuf.data.attempt.shuffle_count, 1);

  // 4. Start challenge
  const start = await jsonReq('/api/game/start', { method: 'POST', headers: tokenHeader });
  assert.equal(start.status, 200);
  assert.equal(start.data.attempt.status, 'in_progress');

  // 5. Shuffle rejected after start
  const shufAfter = await jsonReq('/api/game/shuffle', { method: 'POST', headers: tokenHeader });
  assert.equal(shufAfter.status, 400);

  // 6. Save draft & restore via /api/session
  const order = [...shuf.data.cards].reverse().map((c) => c.id);
  const draftRes = await jsonReq('/api/game/draft', {
    method: 'PATCH',
    headers: tokenHeader,
    body: { order }
  });
  assert.equal(draftRes.status, 200);

  const sessionRes = await jsonReq('/api/session', { headers: tokenHeader });
  assert.equal(sessionRes.status, 200);
  assert.deepEqual(sessionRes.data.cards.map((c) => c.id), order);

  // 7. Submit timeline & prevent second submission
  const sub = await jsonReq('/api/game/submit', {
    method: 'POST',
    headers: tokenHeader,
    body: { order }
  });
  assert.equal(sub.status, 200);
  assert.equal(sub.data.results.attempt.status, 'submitted');
  assert.equal(sub.data.results.placements.length, 8);

  const sub2 = await jsonReq('/api/game/submit', {
    method: 'POST',
    headers: tokenHeader,
    body: { order }
  });
  assert.equal(sub2.status, 409);

  // 8. Verify /api/leaderboard is blocked for participants (403)
  const publicLb = await jsonReq('/api/leaderboard');
  assert.equal(publicLb.status, 403);

  // 9. Admin Auth & Controls
  const badAdmin = await jsonReq('/api/admin/login', {
    method: 'POST',
    body: { password: 'wrong' }
  });
  assert.equal(badAdmin.status, 401);

  const adminLogin = await jsonReq('/api/admin/login', {
    method: 'POST',
    body: { password: process.env.ADMIN_PASSWORD || 'tva-multiverse-admin' }
  });
  assert.equal(adminLogin.status, 200);
  const adminHeader = { Authorization: `Bearer ${adminLogin.data.token}` };

  // Connect admin WebSocket & verify it receives init + leaderboard
  const adminWsEvents = [];
  const adminWs = new WebSocket(`ws://127.0.0.1:${TEST_PORT}?adminToken=${encodeURIComponent(adminLogin.data.token)}`);
  await new Promise((resolve, reject) => {
    adminWs.on('open', resolve);
    adminWs.on('error', reject);
  });
  adminWs.on('message', (buf) => {
    adminWsEvents.push(JSON.parse(buf.toString()));
  });

  // Admin can read /api/leaderboard
  const lb = await jsonReq('/api/leaderboard', { headers: adminHeader });
  assert.equal(lb.status, 200);
  assert.equal(lb.data.entries.length, 1);
  assert.equal(lb.data.entries[0].full_name, 'Tony Stark');

  const overview = await jsonReq('/api/admin/overview', { headers: adminHeader });
  assert.equal(overview.status, 200);
  assert.equal(overview.data.titles.length, 49);

  const csvRes = await fetch(`${BASE_URL}/api/admin/export-csv`, { headers: adminHeader });
  assert.equal(csvRes.status, 200);
  const csvText = await csvRes.text();
  assert.ok(csvText.includes('Tony Stark'));

  // Reset leaderboard cleanly
  const resetLb = await jsonReq('/api/admin/leaderboard/reset', {
    method: 'POST',
    headers: adminHeader
  });
  assert.equal(resetLb.status, 200);

  // Participant socket must NOT receive leaderboard_updated; admin socket MUST
  await new Promise((r) => setTimeout(r, 150));
  assert.ok(wsEvents.some((e) => e.type === 'init'));
  assert.equal(wsEvents.some((e) => e.type === 'leaderboard_updated'), false);
  assert.ok(adminWsEvents.some((e) => e.type === 'init' && e.payload.leaderboard));
  assert.ok(adminWsEvents.some((e) => e.type === 'leaderboard_updated'));
  ws.close();
  adminWs.close();

  console.log('Full E2E API + WebSocket + Admin + Scoring verification passed!');
} catch (err) {
  exitError = err;
} finally {
  serverProc.kill();
  await new Promise((r) => setTimeout(r, 300));
  // Clean up only the isolated E2E test DB
  try {
    rmSync(TEST_DB_PATH, { force: true });
    rmSync(`${TEST_DB_PATH}-shm`, { force: true });
    rmSync(`${TEST_DB_PATH}-wal`, { force: true });
  } catch {
    // ignore
  }
}

if (exitError) {
  console.error(exitError);
  process.exit(1);
}
