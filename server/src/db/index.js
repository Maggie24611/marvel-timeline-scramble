import { mkdirSync } from 'node:fs';
import os from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import { createClient } from '@supabase/supabase-js';
import { MCU_SEED_TITLES } from '../data/mcuCatalog.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const DATA_DIR = join(__dirname, '../../data');

const DEFAULT_CONFIG = {
  id: 1,
  event_title: 'MARVEL TIMELINE SCRAMBLE',
  event_status: 'active',
  countdown_target: null,
  game_mode: 'infinity_saga',
  difficulty: 'medium',
  card_count: 8,
  timer_seconds: 600,
  speed_bonus_enabled: true,
  speed_bonus_threshold_seconds: 180,
  require_access_code: false,
  access_code: '',
  selected_title_ids: [],
  shuffle_seed: 1,
  updated_at: new Date().toISOString()
};

function parseJsonField(value, fallback = []) {
  if (Array.isArray(value)) return value;
  if (typeof value === 'string') {
    try {
      const parsed = JSON.parse(value);
      return Array.isArray(parsed) ? parsed : fallback;
    } catch {
      return fallback;
    }
  }
  return fallback;
}

class SqliteAdapter {
  constructor() {
    const defaultDbPath = process.env.VERCEL
      ? join(os.tmpdir(), 'multiverse.db')
      : join(DATA_DIR, 'multiverse.db');
    const dbPath = process.env.TIMELINE_SQLITE_DB_PATH || process.env.SQLITE_DB_PATH || defaultDbPath;
    mkdirSync(dirname(dbPath), { recursive: true });
    this.db = new DatabaseSync(dbPath);
    this.mode = 'sqlite';
  }

  async init() {
    this.db.exec(`
      PRAGMA journal_mode = WAL;
      PRAGMA foreign_keys = ON;

      CREATE TABLE IF NOT EXISTS titles (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        category TEXT NOT NULL,
        saga TEXT NOT NULL,
        phase TEXT NOT NULL DEFAULT 'Phase 1',
        release_date TEXT NOT NULL,
        release_year INTEGER NOT NULL,
        poster_url TEXT DEFAULT '',
        accent_color TEXT DEFAULT '#a855f7',
        code_tag TEXT DEFAULT 'MCU',
        difficulty_tier TEXT NOT NULL DEFAULT 'medium',
        is_tiebreaker INTEGER NOT NULL DEFAULT 0,
        is_active INTEGER NOT NULL DEFAULT 1,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS game_config (
        id INTEGER PRIMARY KEY CHECK (id = 1),
        event_title TEXT NOT NULL,
        event_status TEXT NOT NULL,
        countdown_target TEXT,
        game_mode TEXT NOT NULL,
        difficulty TEXT NOT NULL,
        card_count INTEGER NOT NULL,
        timer_seconds INTEGER NOT NULL,
        speed_bonus_enabled INTEGER NOT NULL,
        speed_bonus_threshold_seconds INTEGER NOT NULL,
        require_access_code INTEGER NOT NULL,
        access_code TEXT DEFAULT '',
        selected_title_ids TEXT NOT NULL DEFAULT '[]',
        shuffle_seed INTEGER NOT NULL DEFAULT 1,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS participants (
        id TEXT PRIMARY KEY,
        full_name TEXT NOT NULL,
        department TEXT DEFAULT '',
        participant_code TEXT NOT NULL UNIQUE,
        session_token TEXT NOT NULL,
        registered_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS attempts (
        id TEXT PRIMARY KEY,
        participant_id TEXT NOT NULL REFERENCES participants(id) ON DELETE CASCADE,
        game_mode TEXT NOT NULL,
        difficulty TEXT NOT NULL,
        status TEXT NOT NULL,
        title_ids TEXT NOT NULL DEFAULT '[]',
        draft_order TEXT NOT NULL DEFAULT '[]',
        submitted_order TEXT NOT NULL DEFAULT '[]',
        correct_order TEXT NOT NULL DEFAULT '[]',
        shuffle_count INTEGER NOT NULL DEFAULT 0,
        score INTEGER NOT NULL DEFAULT 0,
        base_points INTEGER NOT NULL DEFAULT 0,
        full_bonus INTEGER NOT NULL DEFAULT 0,
        speed_bonus INTEGER NOT NULL DEFAULT 0,
        tiebreaker_points INTEGER NOT NULL DEFAULT 0,
        correct_count INTEGER NOT NULL DEFAULT 0,
        total_count INTEGER NOT NULL DEFAULT 0,
        accuracy REAL NOT NULL DEFAULT 0,
        completion_seconds INTEGER,
        duration_seconds INTEGER NOT NULL DEFAULT 600,
        started_at TEXT,
        submitted_at TEXT,
        created_at TEXT NOT NULL
      );
    `);

    const countRow = this.db.prepare('SELECT COUNT(*) as cnt FROM titles').get();
    if (!countRow || countRow.cnt === 0) {
      const insert = this.db.prepare(`
        INSERT INTO titles (
          id, title, category, saga, phase, release_date, release_year,
          poster_url, accent_color, code_tag, difficulty_tier, is_tiebreaker,
          is_active, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      const now = new Date().toISOString();
      for (const item of MCU_SEED_TITLES) {
        const year = Number(item.release_date.slice(0, 4));
        insert.run(
          item.id,
          item.title,
          item.category,
          item.saga,
          item.phase,
          item.release_date,
          year,
          item.poster_url || '',
          item.accent_color || '#a855f7',
          item.code_tag || 'MCU',
          item.difficulty_tier || 'medium',
          item.is_tiebreaker ? 1 : 0,
          item.is_active ? 1 : 0,
          now,
          now
        );
      }
    }

    const cfgRow = this.db.prepare('SELECT id FROM game_config WHERE id = 1').get();
    if (!cfgRow) {
      this.db.prepare(`
        INSERT INTO game_config (
          id, event_title, event_status, countdown_target, game_mode, difficulty,
          card_count, timer_seconds, speed_bonus_enabled, speed_bonus_threshold_seconds,
          require_access_code, access_code, selected_title_ids, shuffle_seed, updated_at
        ) VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        DEFAULT_CONFIG.event_title,
        DEFAULT_CONFIG.event_status,
        DEFAULT_CONFIG.countdown_target,
        DEFAULT_CONFIG.game_mode,
        DEFAULT_CONFIG.difficulty,
        DEFAULT_CONFIG.card_count,
        DEFAULT_CONFIG.timer_seconds,
        DEFAULT_CONFIG.speed_bonus_enabled ? 1 : 0,
        DEFAULT_CONFIG.speed_bonus_threshold_seconds,
        DEFAULT_CONFIG.require_access_code ? 1 : 0,
        DEFAULT_CONFIG.access_code,
        JSON.stringify(DEFAULT_CONFIG.selected_title_ids),
        DEFAULT_CONFIG.shuffle_seed,
        DEFAULT_CONFIG.updated_at
      );
    }
  }

  _normalizeTitle(row) {
    if (!row) return null;
    return {
      ...row,
      release_year: Number(row.release_year),
      is_tiebreaker: Boolean(row.is_tiebreaker),
      is_active: Boolean(row.is_active)
    };
  }

  _normalizeConfig(row) {
    if (!row) return { ...DEFAULT_CONFIG };
    return {
      ...row,
      card_count: Number(row.card_count),
      timer_seconds: Number(row.timer_seconds),
      speed_bonus_enabled: Boolean(row.speed_bonus_enabled),
      speed_bonus_threshold_seconds: Number(row.speed_bonus_threshold_seconds),
      require_access_code: Boolean(row.require_access_code),
      selected_title_ids: parseJsonField(row.selected_title_ids, []),
      shuffle_seed: Number(row.shuffle_seed)
    };
  }

  _normalizeAttempt(row) {
    if (!row) return null;
    return {
      ...row,
      title_ids: parseJsonField(row.title_ids, []),
      draft_order: parseJsonField(row.draft_order, []),
      submitted_order: parseJsonField(row.submitted_order, []),
      correct_order: parseJsonField(row.correct_order, []),
      shuffle_count: Number(row.shuffle_count),
      score: Number(row.score),
      base_points: Number(row.base_points),
      full_bonus: Number(row.full_bonus),
      speed_bonus: Number(row.speed_bonus),
      tiebreaker_points: Number(row.tiebreaker_points),
      correct_count: Number(row.correct_count),
      total_count: Number(row.total_count),
      accuracy: Number(row.accuracy),
      completion_seconds: row.completion_seconds !== null && row.completion_seconds !== undefined ? Number(row.completion_seconds) : null,
      duration_seconds: Number(row.duration_seconds)
    };
  }

  async getConfig() {
    const row = this.db.prepare('SELECT * FROM game_config WHERE id = 1').get();
    return this._normalizeConfig(row);
  }

  async updateConfig(patch) {
    const current = await this.getConfig();
    const next = {
      ...current,
      ...patch,
      updated_at: new Date().toISOString()
    };
    this.db.prepare(`
      UPDATE game_config SET
        event_title = ?,
        event_status = ?,
        countdown_target = ?,
        game_mode = ?,
        difficulty = ?,
        card_count = ?,
        timer_seconds = ?,
        speed_bonus_enabled = ?,
        speed_bonus_threshold_seconds = ?,
        require_access_code = ?,
        access_code = ?,
        selected_title_ids = ?,
        shuffle_seed = ?,
        updated_at = ?
      WHERE id = 1
    `).run(
      next.event_title,
      next.event_status,
      next.countdown_target || null,
      next.game_mode,
      next.difficulty,
      Number(next.card_count),
      Number(next.timer_seconds),
      next.speed_bonus_enabled ? 1 : 0,
      Number(next.speed_bonus_threshold_seconds || 180),
      next.require_access_code ? 1 : 0,
      next.access_code || '',
      JSON.stringify(next.selected_title_ids || []),
      Number(next.shuffle_seed || 1),
      next.updated_at
    );
    return this.getConfig();
  }

  async listTitles() {
    const rows = this.db.prepare('SELECT * FROM titles ORDER BY release_date ASC, id ASC').all();
    return rows.map((r) => this._normalizeTitle(r));
  }

  async getTitleById(id) {
    const row = this.db.prepare('SELECT * FROM titles WHERE id = ?').get(id);
    return this._normalizeTitle(row);
  }

  async createTitle(data) {
    const now = new Date().toISOString();
    const year = Number(String(data.release_date).slice(0, 4));
    this.db.prepare(`
      INSERT INTO titles (
        id, title, category, saga, phase, release_date, release_year,
        poster_url, accent_color, code_tag, difficulty_tier, is_tiebreaker,
        is_active, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      data.id,
      data.title,
      data.category,
      data.saga,
      data.phase || 'Phase 4',
      data.release_date,
      year,
      data.poster_url || '',
      data.accent_color || '#a855f7',
      data.code_tag || 'MCU',
      data.difficulty_tier || 'medium',
      data.is_tiebreaker ? 1 : 0,
      data.is_active !== false ? 1 : 0,
      now,
      now
    );
    return this.getTitleById(data.id);
  }

  async updateTitle(id, patch) {
    const existing = await this.getTitleById(id);
    if (!existing) return null;
    const next = {
      ...existing,
      ...patch,
      updated_at: new Date().toISOString()
    };
    const year = Number(String(next.release_date).slice(0, 4));
    this.db.prepare(`
      UPDATE titles SET
        title = ?,
        category = ?,
        saga = ?,
        phase = ?,
        release_date = ?,
        release_year = ?,
        poster_url = ?,
        accent_color = ?,
        code_tag = ?,
        difficulty_tier = ?,
        is_tiebreaker = ?,
        is_active = ?,
        updated_at = ?
      WHERE id = ?
    `).run(
      next.title,
      next.category,
      next.saga,
      next.phase,
      next.release_date,
      year,
      next.poster_url || '',
      next.accent_color || '#a855f7',
      next.code_tag || 'MCU',
      next.difficulty_tier || 'medium',
      next.is_tiebreaker ? 1 : 0,
      next.is_active ? 1 : 0,
      next.updated_at,
      id
    );
    return this.getTitleById(id);
  }

  async deleteTitle(id) {
    const res = this.db.prepare('DELETE FROM titles WHERE id = ?').run(id);
    return res.changes > 0;
  }

  async findParticipantByCode(code) {
    const row = this.db
      .prepare('SELECT * FROM participants WHERE LOWER(participant_code) = LOWER(?)')
      .get(code.trim());
    return row || null;
  }

  async findParticipantById(id) {
    return this.db.prepare('SELECT * FROM participants WHERE id = ?').get(id) || null;
  }

  async createParticipant(data) {
    this.db.prepare(`
      INSERT INTO participants (id, full_name, department, participant_code, session_token, registered_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(
      data.id,
      data.full_name,
      data.department || '',
      data.participant_code,
      data.session_token,
      data.registered_at
    );
    return this.findParticipantById(data.id);
  }

  async listParticipants() {
    return this.db.prepare('SELECT * FROM participants ORDER BY registered_at DESC').all();
  }

  async findAttemptById(id) {
    const row = this.db.prepare('SELECT * FROM attempts WHERE id = ?').get(id);
    return this._normalizeAttempt(row);
  }

  async findAttemptByParticipantId(participantId) {
    const row = this.db
      .prepare('SELECT * FROM attempts WHERE participant_id = ? ORDER BY created_at DESC LIMIT 1')
      .get(participantId);
    return this._normalizeAttempt(row);
  }

  async createAttempt(data) {
    this.db.prepare(`
      INSERT INTO attempts (
        id, participant_id, game_mode, difficulty, status,
        title_ids, draft_order, submitted_order, correct_order,
        shuffle_count, score, base_points, full_bonus, speed_bonus, tiebreaker_points,
        correct_count, total_count, accuracy, completion_seconds, duration_seconds,
        started_at, submitted_at, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      data.id,
      data.participant_id,
      data.game_mode,
      data.difficulty,
      data.status,
      JSON.stringify(data.title_ids || []),
      JSON.stringify(data.draft_order || []),
      JSON.stringify(data.submitted_order || []),
      JSON.stringify(data.correct_order || []),
      data.shuffle_count || 0,
      data.score || 0,
      data.base_points || 0,
      data.full_bonus || 0,
      data.speed_bonus || 0,
      data.tiebreaker_points || 0,
      data.correct_count || 0,
      data.total_count || 0,
      data.accuracy || 0,
      data.completion_seconds ?? null,
      data.duration_seconds || 600,
      data.started_at || null,
      data.submitted_at || null,
      data.created_at
    );
    return this.findAttemptById(data.id);
  }

  async updateAttempt(id, patch) {
    const existing = await this.findAttemptById(id);
    if (!existing) return null;
    const next = { ...existing, ...patch };
    this.db.prepare(`
      UPDATE attempts SET
        game_mode = ?,
        difficulty = ?,
        status = ?,
        title_ids = ?,
        draft_order = ?,
        submitted_order = ?,
        correct_order = ?,
        shuffle_count = ?,
        score = ?,
        base_points = ?,
        full_bonus = ?,
        speed_bonus = ?,
        tiebreaker_points = ?,
        correct_count = ?,
        total_count = ?,
        accuracy = ?,
        completion_seconds = ?,
        duration_seconds = ?,
        started_at = ?,
        submitted_at = ?
      WHERE id = ?
    `).run(
      next.game_mode,
      next.difficulty,
      next.status,
      JSON.stringify(next.title_ids || []),
      JSON.stringify(next.draft_order || []),
      JSON.stringify(next.submitted_order || []),
      JSON.stringify(next.correct_order || []),
      next.shuffle_count || 0,
      next.score || 0,
      next.base_points || 0,
      next.full_bonus || 0,
      next.speed_bonus || 0,
      next.tiebreaker_points || 0,
      next.correct_count || 0,
      next.total_count || 0,
      next.accuracy || 0,
      next.completion_seconds ?? null,
      next.duration_seconds || 600,
      next.started_at || null,
      next.submitted_at || null,
      id
    );
    return this.findAttemptById(id);
  }

  async deleteAttemptByParticipantId(participantId) {
    const res = this.db.prepare('DELETE FROM attempts WHERE participant_id = ?').run(participantId);
    return res.changes > 0;
  }

  async listAttempts() {
    const rows = this.db.prepare('SELECT * FROM attempts ORDER BY created_at DESC').all();
    return rows.map((r) => this._normalizeAttempt(r));
  }

  async resetAllAttempts() {
    this.db.prepare('DELETE FROM attempts').run();
  }
}

class SupabaseAdapter {
  constructor(url, serviceKey) {
    this.supabase = createClient(url, serviceKey, {
      auth: { persistSession: false, autoRefreshToken: false }
    });
    this.mode = 'supabase';
  }

  async init() {
    const { count, error } = await this.supabase
      .from('titles')
      .select('id', { count: 'exact', head: true });
    if (error) {
      throw new Error(`Supabase schema check failed: ${error.message}. Run supabase/schema.sql first.`);
    }
    if (!count || count === 0) {
      const { error: seedErr } = await this.supabase.from('titles').upsert(MCU_SEED_TITLES);
      if (seedErr) throw new Error(`Supabase seed failed: ${seedErr.message}`);
    }
    const { data: cfg } = await this.supabase.from('game_config').select('*').eq('id', 1).maybeSingle();
    if (!cfg) {
      await this.supabase.from('game_config').insert({
        id: 1,
        event_title: DEFAULT_CONFIG.event_title,
        event_status: DEFAULT_CONFIG.event_status,
        game_mode: DEFAULT_CONFIG.game_mode,
        difficulty: DEFAULT_CONFIG.difficulty,
        card_count: DEFAULT_CONFIG.card_count,
        timer_seconds: DEFAULT_CONFIG.timer_seconds,
        speed_bonus_enabled: DEFAULT_CONFIG.speed_bonus_enabled,
        speed_bonus_threshold_seconds: DEFAULT_CONFIG.speed_bonus_threshold_seconds,
        require_access_code: DEFAULT_CONFIG.require_access_code,
        access_code: DEFAULT_CONFIG.access_code,
        selected_title_ids: DEFAULT_CONFIG.selected_title_ids,
        shuffle_seed: DEFAULT_CONFIG.shuffle_seed
      });
    }
  }

  async getConfig() {
    const { data, error } = await this.supabase.from('game_config').select('*').eq('id', 1).single();
    if (error) throw error;
    return {
      ...data,
      selected_title_ids: parseJsonField(data.selected_title_ids, [])
    };
  }

  async updateConfig(patch) {
    const { data, error } = await this.supabase
      .from('game_config')
      .update({ ...patch, updated_at: new Date().toISOString() })
      .eq('id', 1)
      .select('*')
      .single();
    if (error) throw error;
    return {
      ...data,
      selected_title_ids: parseJsonField(data.selected_title_ids, [])
    };
  }

  async listTitles() {
    const { data, error } = await this.supabase
      .from('titles')
      .select('*')
      .order('release_date', { ascending: true })
      .order('id', { ascending: true });
    if (error) throw error;
    return data || [];
  }

  async getTitleById(id) {
    const { data, error } = await this.supabase.from('titles').select('*').eq('id', id).maybeSingle();
    if (error) throw error;
    return data;
  }

  async createTitle(payload) {
    const { release_year, ...rest } = payload;
    const { data, error } = await this.supabase.from('titles').insert(rest).select('*').single();
    if (error) throw error;
    return data;
  }

  async updateTitle(id, patch) {
    const { release_year, ...rest } = patch;
    const { data, error } = await this.supabase
      .from('titles')
      .update({ ...rest, updated_at: new Date().toISOString() })
      .eq('id', id)
      .select('*')
      .maybeSingle();
    if (error) throw error;
    return data;
  }

  async deleteTitle(id) {
    const { error } = await this.supabase.from('titles').delete().eq('id', id);
    if (error) throw error;
    return true;
  }

  async findParticipantByCode(code) {
    const { data, error } = await this.supabase
      .from('participants')
      .select('*')
      .ilike('participant_code', code.trim())
      .maybeSingle();
    if (error) throw error;
    return data;
  }

  async findParticipantById(id) {
    const { data, error } = await this.supabase.from('participants').select('*').eq('id', id).maybeSingle();
    if (error) throw error;
    return data;
  }

  async createParticipant(payload) {
    const { data, error } = await this.supabase.from('participants').insert(payload).select('*').single();
    if (error) throw error;
    return data;
  }

  async listParticipants() {
    const { data, error } = await this.supabase
      .from('participants')
      .select('*')
      .order('registered_at', { ascending: false });
    if (error) throw error;
    return data || [];
  }

  async findAttemptById(id) {
    const { data, error } = await this.supabase.from('attempts').select('*').eq('id', id).maybeSingle();
    if (error) throw error;
    return data;
  }

  async findAttemptByParticipantId(participantId) {
    const { data, error } = await this.supabase
      .from('attempts')
      .select('*')
      .eq('participant_id', participantId)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();
    if (error) throw error;
    return data;
  }

  async createAttempt(payload) {
    const { data, error } = await this.supabase.from('attempts').insert(payload).select('*').single();
    if (error) throw error;
    return data;
  }

  async updateAttempt(id, patch) {
    const { data, error } = await this.supabase
      .from('attempts')
      .update(patch)
      .eq('id', id)
      .select('*')
      .maybeSingle();
    if (error) throw error;
    return data;
  }

  async deleteAttemptByParticipantId(participantId) {
    const { error } = await this.supabase.from('attempts').delete().eq('participant_id', participantId);
    if (error) throw error;
    return true;
  }

  async listAttempts() {
    const { data, error } = await this.supabase
      .from('attempts')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) throw error;
    return data || [];
  }

  async resetAllAttempts() {
    const { error } = await this.supabase.from('attempts').delete().neq('id', '00000000-0000-0000-0000-000000000000');
    if (error) throw error;
  }
}

export async function createDatabase() {
  const mode = (process.env.DB_MODE || 'auto').toLowerCase();
  const hasSupabase = Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);

  if (mode === 'supabase' || (mode === 'auto' && hasSupabase)) {
    if (!hasSupabase) {
      throw new Error('DB_MODE=supabase requires SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY');
    }
    const adapter = new SupabaseAdapter(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);
    await adapter.init();
    return adapter;
  }

  const adapter = new SqliteAdapter();
  await adapter.init();
  return adapter;
}
