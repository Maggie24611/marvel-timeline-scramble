export function sortTitlesChronologically(titles) {
  return [...titles].sort((a, b) => {
    const dateCmp = String(a.release_date).localeCompare(String(b.release_date));
    if (dateCmp !== 0) return dateCmp;
    return String(a.id).localeCompare(String(b.id));
  });
}

export function shuffleIds(ids, seedOffset = 0) {
  const arr = [...ids];
  if (arr.length <= 1) return arr;

  // Fisher-Yates shuffle with Math.random + optional seed perturbation
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor((Math.random() * (i + 1) + seedOffset * 0) % (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }

  // Guarantee shuffled order is not already identical to input order
  const isSame = arr.every((id, idx) => id === ids[idx]);
  if (isSame && arr.length >= 2) {
    [arr[0], arr[arr.length - 1]] = [arr[arr.length - 1], arr[0]];
  }
  return arr;
}

const FEATURED_INFINITY_IDS = [
  'iron-man-2008',
  'incredible-hulk-2008',
  'iron-man-2-2010',
  'thor-2011',
  'captain-america-first-avenger-2011',
  'avengers-2012',
  'captain-america-winter-soldier-2014',
  'guardians-of-the-galaxy-2014',
  'captain-america-civil-war-2016',
  'thor-ragnarok-2017',
  'black-panther-2018',
  'avengers-infinity-war-2018',
  'avengers-endgame-2019',
  'spider-man-far-from-home-2019'
];

const FEATURED_MULTIVERSE_IDS = [
  'wandavision-2021',
  'falcon-winter-soldier-2021',
  'loki-s1-2021',
  'black-widow-2021',
  'shang-chi-2021',
  'spider-man-no-way-home-2021',
  'moon-knight-2022',
  'doctor-strange-multiverse-madness-2022',
  'thor-love-and-thunder-2022',
  'black-panther-wakanda-forever-2022',
  'ant-man-quantumania-2023',
  'guardians-vol-3-2023',
  'loki-s2-2023',
  'deadpool-and-wolverine-2024'
];

function pickBalancedSubset(pool, targetCount, difficulty, featuredIds = []) {
  if (targetCount >= pool.length) return pool;

  const tierPriority =
    difficulty === 'easy'
      ? { easy: 0, medium: 1, hard: 2 }
      : difficulty === 'hard'
        ? { hard: 0, medium: 1, easy: 2 }
        : { medium: 0, easy: 1, hard: 2 };

  const featuredSet = new Set(featuredIds);
  const scored = [...pool].sort((a, b) => {
    const aFeat = featuredSet.has(a.id) ? 0 : 1;
    const bFeat = featuredSet.has(b.id) ? 0 : 1;
    if (difficulty === 'easy' && aFeat !== bFeat) return aFeat - bFeat;

    const tierDiff = (tierPriority[a.difficulty_tier] ?? 1) - (tierPriority[b.difficulty_tier] ?? 1);
    if (tierDiff !== 0) return tierDiff;
    if (aFeat !== bFeat) return aFeat - bFeat;
    return String(a.release_date).localeCompare(String(b.release_date));
  });

  return sortTitlesChronologically(scored.slice(0, targetCount));
}

export function selectRoundTitles(allTitles, config) {
  const active = allTitles.filter((t) => t.is_active !== false);
  const selectedIds = Array.isArray(config.selected_title_ids) ? config.selected_title_ids : [];

  if (selectedIds.length > 0 && config.game_mode === 'custom') {
    const map = new Map(active.map((t) => [t.id, t]));
    const custom = selectedIds.map((id) => map.get(id)).filter(Boolean);
    if (custom.length >= 2) return sortTitlesChronologically(custom);
  }

  const desiredCount = Math.max(3, Math.min(Number(config.card_count) || 8, active.length));
  const difficulty = config.difficulty || 'medium';

  if (config.game_mode === 'infinity_saga') {
    const pool = active.filter((t) => t.saga === 'Infinity Saga');
    return pickBalancedSubset(pool, Math.min(desiredCount, pool.length), difficulty, FEATURED_INFINITY_IDS);
  }

  if (config.game_mode === 'multiverse_saga') {
    const pool = active.filter((t) => t.saga === 'Multiverse Saga');
    return pickBalancedSubset(pool, Math.min(desiredCount, pool.length), difficulty, FEATURED_MULTIVERSE_IDS);
  }

  if (config.game_mode === 'mystery_challenge') {
    const movies = active.filter((t) => t.category === 'Movie');
    const series = active.filter((t) => t.category === 'Series');
    const tierFilter =
      difficulty === 'easy'
        ? (t) => t.difficulty_tier !== 'hard'
        : difficulty === 'hard'
          ? () => true
          : () => true;

    const mPool = shuffleIds(movies.filter(tierFilter).map((t) => t.id));
    const sPool = shuffleIds(series.filter(tierFilter).map((t) => t.id));
    const byId = new Map(active.map((t) => [t.id, t]));

    const targetSeries = Math.min(sPool.length, Math.max(1, Math.floor(desiredCount * 0.35)));
    const pickedIds = [
      ...sPool.slice(0, targetSeries),
      ...mPool.slice(0, desiredCount - targetSeries)
    ];

    if (pickedIds.length < desiredCount) {
      const used = new Set(pickedIds);
      const rest = shuffleIds(active.filter((t) => !used.has(t.id)).map((t) => t.id));
      pickedIds.push(...rest.slice(0, desiredCount - pickedIds.length));
    }

    return sortTitlesChronologically(pickedIds.map((id) => byId.get(id)).filter(Boolean));
  }

  // complete_mcu or fallback: mix both sagas & Movies + Series
  if (selectedIds.length > 0) {
    const map = new Map(active.map((t) => [t.id, t]));
    const picked = selectedIds.map((id) => map.get(id)).filter(Boolean);
    if (picked.length >= 2) return sortTitlesChronologically(picked);
  }

  return pickBalancedSubset(active, desiredCount, difficulty, [
    ...FEATURED_INFINITY_IDS.slice(0, 5),
    ...FEATURED_MULTIVERSE_IDS.slice(0, 5)
  ]);
}

export function sanitizeCardForClient(title) {
  return {
    id: title.id,
    title: title.title,
    category: title.category,
    saga: title.saga,
    poster_url: title.poster_url || '',
    accent_color: title.accent_color || '#a855f7',
    code_tag: title.code_tag || 'MCU',
    is_tiebreaker: Boolean(title.is_tiebreaker)
    // Intentionally OMIT release_date, release_year, phase, and chronological index!
  };
}

export function calculateAttemptScore({
  selectedTitles,
  submittedOrderIds,
  completionSeconds,
  speedBonusEnabled = true,
  speedBonusThresholdSeconds = 180
}) {
  const sortedCorrect = sortTitlesChronologically(selectedTitles);
  const correctOrderIds = sortedCorrect.map((t) => t.id);
  const titleById = new Map(sortedCorrect.map((t) => [t.id, t]));

  const cleanSubmitted = Array.isArray(submittedOrderIds) ? submittedOrderIds : [];
  const totalCount = correctOrderIds.length;

  let correctCount = 0;
  let basePoints = 0;
  let tiebreakerPoints = 0;

  const placements = correctOrderIds.map((expectedId, index) => {
    const submittedId = cleanSubmitted[index] || null;
    const isCorrect = submittedId === expectedId;
    const submittedTitle = titleById.get(submittedId) || null;
    const expectedTitle = titleById.get(expectedId);

    let pointsEarned = 0;
    if (isCorrect) {
      correctCount += 1;
      basePoints += 10;
      pointsEarned += 10;
      if (expectedTitle?.is_tiebreaker) {
        tiebreakerPoints += 10;
        pointsEarned += 10;
      }
    }

    return {
      position: index + 1,
      isCorrect,
      pointsEarned,
      submittedTitle,
      expectedTitle
    };
  });

  const allCorrect = totalCount > 0 && correctCount === totalCount;
  const fullBonus = allCorrect ? 30 : 0;
  const speedBonus =
    allCorrect &&
    speedBonusEnabled &&
    typeof completionSeconds === 'number' &&
    completionSeconds <= speedBonusThresholdSeconds
      ? 15
      : 0;

  const score = basePoints + tiebreakerPoints + fullBonus + speedBonus;
  const accuracy = totalCount > 0 ? Math.round((correctCount / totalCount) * 10000) / 100 : 0;

  return {
    correctOrderIds,
    submittedOrderIds: cleanSubmitted,
    correctCount,
    totalCount,
    basePoints,
    tiebreakerPoints,
    fullBonus,
    speedBonus,
    score,
    accuracy,
    placements
  };
}

export function sortLeaderboardRows(rows) {
  return [...rows].sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if (b.correct_count !== a.correct_count) return b.correct_count - a.correct_count;
    const aTime = a.completion_seconds ?? Number.MAX_SAFE_INTEGER;
    const bTime = b.completion_seconds ?? Number.MAX_SAFE_INTEGER;
    if (aTime !== bTime) return aTime - bTime;
    return String(a.submitted_at || '').localeCompare(String(b.submitted_at || ''));
  });
}
