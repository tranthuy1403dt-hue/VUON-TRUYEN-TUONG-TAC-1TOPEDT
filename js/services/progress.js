(function (global) {
  'use strict';

  var StoryApp = (global.StoryApp = global.StoryApp || {});
  var STORAGE_KEY = 'storyapp_progress_v1';

  function loadAll() {
    try {
      var raw = global.localStorage.getItem(STORAGE_KEY);
      if (!raw) return {};
      var parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch (e) {
      return {};
    }
  }

  function saveAll(data) {
    try {
      global.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (e) {}
  }

  function getStoryProgress(storyId) {
    var all = loadAll();
    var entry = all[storyId];
    if (!entry || typeof entry !== 'object') {
      return { lastPageIndex: 0, completedCheckpoints: {} };
    }
    return {
      lastPageIndex: typeof entry.lastPageIndex === 'number' ? entry.lastPageIndex : 0,
      completedCheckpoints: entry.completedCheckpoints && typeof entry.completedCheckpoints === 'object'
        ? entry.completedCheckpoints
        : {}
    };
  }

  function saveLastPage(storyId, pageIndex) {
    var all = loadAll();
    var entry = getStoryProgress(storyId);
    entry.lastPageIndex = pageIndex;
    all[storyId] = entry;
    saveAll(all);
  }

  function recordCheckpointResult(storyId, checkpointId, isCorrect) {
    var all = loadAll();
    var entry = getStoryProgress(storyId);
    var prev = entry.completedCheckpoints[checkpointId] || {
      passed: false,
      stars: 0,
      attempts: 0,
      unlocked: false
    };

    var attempts = (prev.attempts || 0) + 1;
    var stars = prev.stars || 0;
    if (isCorrect) {
      var earned = attempts === 1 ? 3 : 2;
      if (earned > stars) stars = earned;
    }

    entry.completedCheckpoints[checkpointId] = {
      passed: Boolean(prev.passed || isCorrect),
      stars: stars,
      attempts: attempts,
      unlocked: true
    };

    all[storyId] = entry;
    saveAll(all);
    return entry.completedCheckpoints[checkpointId];
  }

  function getStoryStats(story) {
    var checkpoints = (story && story.checkpoints) || [];
    var progress = getStoryProgress(story.id);
    var completedCount = 0;
    var earnedStars = 0;
    var maxStars = checkpoints.length * 3;

    for (var i = 0; i < checkpoints.length; i += 1) {
      var cp = checkpoints[i];
      var rec = progress.completedCheckpoints[cp.id];
      if (rec && rec.passed) {
        completedCount += 1;
        earnedStars += rec.stars || 0;
      }
    }

    return {
      totalCheckpoints: checkpoints.length,
      completedCount: completedCount,
      earnedStars: earnedStars,
      maxStars: maxStars,
      isAllDone: checkpoints.length > 0 && completedCount === checkpoints.length,
      percent: checkpoints.length > 0 ? Math.round((completedCount / checkpoints.length) * 100) : 0
    };
  }

  function getGlobalStarCount(stories) {
    var total = 0;
    for (var i = 0; i < stories.length; i += 1) {
      total += getStoryStats(stories[i]).earnedStars;
    }
    return total;
  }

  function resetStoryProgress(storyId) {
    var all = loadAll();
    delete all[storyId];
    saveAll(all);
  }

  function resetAllProgress() {
    try {
      global.localStorage.removeItem(STORAGE_KEY);
    } catch (e) {}
  }

  StoryApp.Progress = {
    getStoryProgress: getStoryProgress,
    saveLastPage: saveLastPage,
    recordCheckpointResult: recordCheckpointResult,
    getStoryStats: getStoryStats,
    getGlobalStarCount: getGlobalStarCount,
    resetStoryProgress: resetStoryProgress,
    resetAllProgress: resetAllProgress
  };
})(window);
