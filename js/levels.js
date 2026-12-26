/**
 * Level definitions and progressive unlock helpers for Compass Abacus.
 */
(() => {
  "use strict";

  const LEVELS = Object.freeze([
    Object.freeze({
      id: 1,
      numeral: "I",
      title: "Calm Harbor",
      region: "Meridian Bay",
      difficulty: "Novice",
      difficultyRank: 1,
      targetBearing: "045° NE",
      abacusTarget: 15,
    }),
    Object.freeze({
      id: 2,
      numeral: "II",
      title: "Trade Winds",
      region: "Amber Strait",
      difficulty: "Deckhand",
      difficultyRank: 2,
      targetBearing: "110° ESE",
      abacusTarget: 34,
    }),
    Object.freeze({
      id: 3,
      numeral: "III",
      title: "Siren Reef",
      region: "Coral Atoll",
      difficulty: "Navigator",
      difficultyRank: 3,
      targetBearing: "205° SSW",
      abacusTarget: 58,
    }),
    Object.freeze({
      id: 4,
      numeral: "IV",
      title: "Stormfront",
      region: "Gale Reach",
      difficulty: "Quartermaster",
      difficultyRank: 4,
      targetBearing: "295° WNW",
      abacusTarget: 82,
    }),
    Object.freeze({
      id: 5,
      numeral: "V",
      title: "Polar Crown",
      region: "Astral Sea",
      difficulty: "Admiral",
      difficultyRank: 5,
      targetBearing: "000° N",
      abacusTarget: 120,
    }),
  ]);

  function getDefaultProgress() {
    const progress = {};
    LEVELS.forEach((level) => {
      progress[level.id] = {
        unlocked: level.id === 1,
        completed: false,
        stars: 0,
      };
    });
    return progress;
  }

  function normalizeProgress(raw) {
    const base = getDefaultProgress();
    if (!raw || typeof raw !== "object") return base;

    LEVELS.forEach((level) => {
      const entry = raw[level.id];
      if (entry && typeof entry === "object") {
        base[level.id] = {
          unlocked: level.id === 1 ? true : Boolean(entry.unlocked),
          completed: Boolean(entry.completed),
          stars: Math.max(0, Math.min(3, Number(entry.stars) || 0)),
        };
      }
    });

    // Enforce progressive unlocking: completing level N unlocks level N+1.
    for (let i = 0; i < LEVELS.length - 1; i += 1) {
      const cur = base[LEVELS[i].id];
      const next = base[LEVELS[i + 1].id];
      if (cur.completed) {
        next.unlocked = true;
      }
    }

    return base;
  }

  function getLevelById(id) {
    return LEVELS.find((lvl) => lvl.id === Number(id)) || LEVELS[0];
  }

  function getTotalStars(progress) {
    return LEVELS.reduce(
      (sum, lvl) => sum + ((progress[lvl.id] && progress[lvl.id].stars) || 0),
      0
    );
  }

  function getCompletedCount(progress) {
    return LEVELS.reduce(
      (sum, lvl) =>
        sum + (progress[lvl.id] && progress[lvl.id].completed ? 1 : 0),
      0
    );
  }

  function getHighestUnlocked(progress) {
    let highest = 1;
    LEVELS.forEach((lvl) => {
      if (progress[lvl.id] && progress[lvl.id].unlocked) {
        highest = lvl.id;
      }
    });
    return highest;
  }

  function completeLevel(progress, levelId, earnedStars = 3) {
    const next = normalizeProgress(progress);
    const id = Number(levelId);
    if (!next[id]) return next;

    const clampedStars = Math.max(1, Math.min(3, Math.round(earnedStars)));
    next[id] = {
      unlocked: true,
      completed: true,
      stars: Math.max(next[id].stars, clampedStars),
    };

    if (next[id + 1]) {
      next[id + 1] = {
        ...next[id + 1],
        unlocked: true,
      };
    }

    return next;
  }

  window.CompassLevels = Object.freeze({
    LEVELS,
    MAX_STARS: LEVELS.length * 3,
    getDefaultProgress,
    normalizeProgress,
    getLevelById,
    getTotalStars,
    getCompletedCount,
    getHighestUnlocked,
    completeLevel,
  });
})();
