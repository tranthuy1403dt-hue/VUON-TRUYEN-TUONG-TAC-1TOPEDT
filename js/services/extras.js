(function (global) {
  'use strict';

  var StoryApp = (global.StoryApp = global.StoryApp || {});
  var Progress = StoryApp.Progress;
  var STORAGE_KEY = 'storyapp_extras_v1';
  var EMOJIS = ['❤️', '😮', '👏', '💡'];

  function loadState() {
    try {
      var raw = global.localStorage.getItem(STORAGE_KEY);
      if (!raw) return {};
      var parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch (e) {
      return {};
    }
  }

  function saveState(data) {
    try {
      global.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (e) {}
  }

  function ensureBucket(data, key) {
    if (!data[key] || typeof data[key] !== 'object') {
      data[key] = {};
    }
    return data[key];
  }

  /* ==================== THEME ==================== */
  function getTheme() {
    var data = loadState();
    return data.theme === 'night' ? 'night' : 'day';
  }

  function applyTheme(theme) {
    var mode = theme === 'night' ? 'night' : 'day';
    document.documentElement.setAttribute('data-theme', mode);
    var data = loadState();
    data.theme = mode;
    saveState(data);
    return mode;
  }

  function toggleTheme() {
    return applyTheme(getTheme() === 'night' ? 'day' : 'night');
  }

  /* ==================== FONT SCALE ==================== */
  var FONT_SCALES = [0.85, 0.95, 1, 1.1, 1.2];

  function clampFontScale(val) {
    var num = Number(val);
    if (!isFinite(num)) return 1;
    var best = FONT_SCALES[0];
    var bestDiff = Math.abs(num - best);
    for (var i = 1; i < FONT_SCALES.length; i += 1) {
      var diff = Math.abs(num - FONT_SCALES[i]);
      if (diff < bestDiff) {
        best = FONT_SCALES[i];
        bestDiff = diff;
      }
    }
    return best;
  }

  function getFontScale() {
    var data = loadState();
    return clampFontScale(data.fontScale != null ? data.fontScale : 1);
  }

  function applyFontScale(scale) {
    var clamped = clampFontScale(scale);
    document.documentElement.style.fontSize = Math.round(clamped * 16) + 'px';
    document.documentElement.setAttribute('data-font-scale', String(clamped));
    var data = loadState();
    data.fontScale = clamped;
    saveState(data);
    return clamped;
  }

  function stepFontScale(delta) {
    var current = getFontScale();
    var idx = FONT_SCALES.indexOf(current);
    if (idx === -1) idx = 2;
    var nextIdx = Math.min(FONT_SCALES.length - 1, Math.max(0, idx + (delta >= 0 ? 1 : -1)));
    return applyFontScale(FONT_SCALES[nextIdx]);
  }

  function resetFontScale() {
    return applyFontScale(1);
  }

  /* ==================== VISITED STORIES & LISTENING ==================== */
  function markStoryVisited(storyId) {
    var data = loadState();
    var visited = ensureBucket(data, 'visitedStories');
    visited[storyId] = Date.now();
    saveState(data);
  }

  function markListeningUsed() {
    var data = loadState();
    data.listeningActivity = Number(data.listeningActivity || 0) + 1;
    saveState(data);
    return data.listeningActivity;
  }

  /* ==================== BOOKMARKS ==================== */
  function getBookmarks(storyId) {
    var data = loadState();
    var all = ensureBucket(data, 'bookmarks');
    return Array.isArray(all[storyId]) ? all[storyId].slice() : [];
  }

  function isBookmarked(storyId, pageIndex) {
    return getBookmarks(storyId).indexOf(pageIndex) !== -1;
  }

  function toggleBookmark(storyId, pageIndex) {
    var data = loadState();
    var all = ensureBucket(data, 'bookmarks');
    var list = Array.isArray(all[storyId]) ? all[storyId].slice() : [];
    var idx = list.indexOf(pageIndex);
    var added = false;
    if (idx === -1) {
      list.push(pageIndex);
      list.sort(function (a, b) { return a - b; });
      added = true;
    } else {
      list.splice(idx, 1);
    }
    all[storyId] = list;
    saveState(data);
    return { added: added, bookmarks: list };
  }

  /* ==================== NOTES ==================== */
  function getNote(storyId, pageIndex) {
    var data = loadState();
    var all = ensureBucket(data, 'notes');
    var storyNotes = all[storyId] || {};
    return storyNotes[String(pageIndex)] || '';
  }

  function saveNote(storyId, pageIndex, text) {
    var data = loadState();
    var all = ensureBucket(data, 'notes');
    if (!all[storyId] || typeof all[storyId] !== 'object') all[storyId] = {};
    var trimmed = String(text || '').trim();
    if (trimmed) {
      all[storyId][String(pageIndex)] = trimmed;
    } else {
      delete all[storyId][String(pageIndex)];
    }
    saveState(data);
  }

  /* ==================== EMOJI REACTIONS ==================== */
  function getReactions(storyId, pageIndex) {
    var data = loadState();
    var all = ensureBucket(data, 'reactions');
    var storyRx = all[storyId] || {};
    return storyRx[String(pageIndex)] || {};
  }

  function toggleReaction(storyId, pageIndex, emoji) {
    var data = loadState();
    var all = ensureBucket(data, 'reactions');
    if (!all[storyId] || typeof all[storyId] !== 'object') all[storyId] = {};
    var key = String(pageIndex);
    if (!all[storyId][key] || typeof all[storyId][key] !== 'object') all[storyId][key] = {};
    var current = Boolean(all[storyId][key][emoji]);
    all[storyId][key][emoji] = !current;
    saveState(data);
    return all[storyId][key];
  }

  /* ==================== ACHIEVEMENTS ==================== */
  function getAchievements(stories) {
    var data = loadState();
    var visitedCount = Object.keys(data.visitedStories || {}).length;
    var globalStars = Progress.getGlobalStarCount(stories || []);

    var passedMcq = 0;
    var passedSeq = 0;
    var defaultDone = false;
    var listeningCount = Number(data.listeningActivity || 0);

    (stories || []).forEach(function (s) {
      var prog = Progress.getStoryProgress(s.id);
      var cps = s.checkpoints || [];
      cps.forEach(function (cp) {
        var rec = prog.completedCheckpoints[cp.id];
        if (rec && rec.passed) {
          if (cp.type === 'mcq') passedMcq += 1;
          if (cp.type === 'sequence') passedSeq += 1;
        }
      });
      if (s.isDefault && Progress.getStoryStats(s).isAllDone) {
        defaultDone = true;
      }
    });

    return [
      {
        id: 'first-step',
        icon: '📖',
        title: 'Độc Giả Khởi Hành',
        desc: 'Mở đọc bộ truyện đầu tiên trong thư viện.',
        unlocked: visitedCount >= 1,
        progressText: visitedCount >= 1 ? 'Đã mở khóa' : 'Chưa mở đọc truyện nào'
      },
      {
        id: 'sharp-mind',
        icon: '💡',
        title: 'Thám Tử Nhạy Bén',
        desc: 'Trả lời đúng ít nhất 1 thử thách trắc nghiệm ABCD.',
        unlocked: passedMcq >= 1,
        progressText: 'Đã vượt qua ' + passedMcq + ' câu ABCD'
      },
      {
        id: 'master-order',
        icon: '🧩',
        title: 'Bậc Thầy Xếp Hình',
        desc: 'Hoàn thành ít nhất 1 thử thách sắp xếp hình ảnh theo trình tự.',
        unlocked: passedSeq >= 1,
        progressText: 'Đã vượt qua ' + passedSeq + ' câu xếp hình'
      },
      {
        id: 'safety-knight',
        icon: '🛡️',
        title: 'Hiệp Sĩ Bảo Vệ Bản Thân',
        desc: 'Hoàn thành 100% thử thách của truyện "Hành Trình Lớn Khôn".',
        unlocked: defaultDone,
        progressText: defaultDone ? 'Hoàn thành xuất sắc!' : 'Đang chinh phục'
      },
      {
        id: 'kind-listener',
        icon: '💌',
        title: 'Người Lắng Nghe Ấm Áp',
        desc: 'Gửi tâm sự hoặc viết lời động viên tại Góc lắng nghe.',
        unlocked: listeningCount >= 1,
        progressText: listeningCount >= 1 ? ('Đã chia sẻ ' + listeningCount + ' lần') : 'Chưa tham gia Góc lắng nghe'
      },
      {
        id: 'star-collector',
        icon: '🌟',
        title: 'Nhà Sưu Tầm 15 Sao',
        desc: 'Thu thập tổng cộng từ 15 ngôi sao thử thách trở lên.',
        unlocked: globalStars >= 15,
        progressText: globalStars + '/15 sao'
      }
    ];
  }

  /* ==================== GARDEN OF POSITIVITY ==================== */
  var GARDEN_STAGES = [
    {
      stage: 1,
      minPoints: 0,
      nextPoints: 2,
      icon: '🌱',
      title: 'Hạt Mầm Nhỏ',
      subtitle: 'Vừa gieo những hạt giống kỹ năng đầu tiên!'
    },
    {
      stage: 2,
      minPoints: 2,
      nextPoints: 6,
      icon: '🌿',
      title: 'Chồi Non Vươn Nắng',
      subtitle: 'Cây đã mọc cặp lá xanh non đầu tiên rồi!'
    },
    {
      stage: 3,
      minPoints: 6,
      nextPoints: 12,
      icon: '🌷',
      title: 'Nụ Hoa Chờ Nở',
      subtitle: 'Những nụ hoa xinh xắn đang chuẩn bị hé nở!'
    },
    {
      stage: 4,
      minPoints: 12,
      nextPoints: 20,
      icon: '🌻',
      title: 'Hướng Dương Rực Rỡ',
      subtitle: 'Bông hoa hướng dương tích cực đã tỏa sáng!'
    },
    {
      stage: 5,
      minPoints: 20,
      nextPoints: 20,
      icon: '🏡',
      title: 'Khu Vườn Tích Cực Toàn Năng',
      subtitle: 'Vườn hoa tràn ngập ánh nắng và năng lượng tốt lành!'
    }
  ];

  function getGardenState(stories) {
    var data = loadState();
    var visitedStories = Object.keys(data.visitedStories || {}).length;
    var listeningCount = Number(data.listeningActivity || 0);
    var completedCheckpoints = 0;

    (stories || []).forEach(function (s) {
      var prog = Progress.getStoryProgress(s.id);
      var cps = s.checkpoints || [];
      cps.forEach(function (cp) {
        var rec = prog.completedCheckpoints[cp.id];
        if (rec && rec.passed) completedCheckpoints += 1;
      });
    });

    var points = completedCheckpoints * 2 + visitedStories * 1 + listeningCount * 2;

    var current = GARDEN_STAGES[0];
    for (var i = 0; i < GARDEN_STAGES.length; i += 1) {
      if (points >= GARDEN_STAGES[i].minPoints) {
        current = GARDEN_STAGES[i];
      }
    }

    var isMax = current.stage === GARDEN_STAGES[GARDEN_STAGES.length - 1].stage;
    var span = Math.max(1, current.nextPoints - current.minPoints);
    var percent = isMax ? 100 : Math.min(100, Math.round(((points - current.minPoints) / span) * 100));
    var remainingPoints = isMax ? 0 : Math.max(0, current.nextPoints - points);

    var unlockedFlowers = [];
    if (visitedStories >= 1) unlockedFlowers.push({ icon: '🌼', label: 'Hoa Khởi Hành' });
    if (completedCheckpoints >= 1) unlockedFlowers.push({ icon: '🌷', label: 'Hoa Hiểu Biết' });
    if (completedCheckpoints >= 5) unlockedFlowers.push({ icon: '🌻', label: 'Hoa Kiên Cường' });
    if (listeningCount >= 1) unlockedFlowers.push({ icon: '🌸', label: 'Hoa Lắng Nghe' });
    if (points >= 20) unlockedFlowers.push({ icon: '🍀', label: 'Cỏ Bốn Lá May Mắn' });

    return {
      stage: current.stage,
      icon: current.icon,
      title: current.title,
      subtitle: current.subtitle,
      points: points,
      minPoints: current.minPoints,
      nextPoints: current.nextPoints,
      remainingPoints: remainingPoints,
      percent: percent,
      isMax: isMax,
      visitedStories: visitedStories,
      completedCheckpoints: completedCheckpoints,
      listeningCount: listeningCount,
      unlockedFlowers: unlockedFlowers,
      stages: GARDEN_STAGES
    };
  }

  /* ==================== CONFETTI ==================== */
  function launchConfetti() {
    if (global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }
    var layer = document.getElementById('confetti-layer');
    if (!layer) return;

    var colors = ['#0EA5E9', '#10B981', '#FBBF24', '#F43F5E', '#8B5CF6', '#FF7A59'];
    for (var i = 0; i < 42; i += 1) {
      var piece = document.createElement('span');
      piece.className = 'confetti-piece';
      piece.style.left = Math.round(Math.random() * 100) + '%';
      piece.style.background = colors[i % colors.length];
      piece.style.animationDelay = (Math.random() * 0.45).toFixed(2) + 's';
      piece.style.animationDuration = (1.8 + Math.random() * 1.1).toFixed(2) + 's';
      layer.appendChild(piece);
    }

    setTimeout(function () {
      layer.innerHTML = '';
    }, 3200);
  }

  /* ==================== CERTIFICATE PNG GENERATOR ==================== */
  function downloadCertificate(opts) {
    var info = opts || {};
    var studentName = (info.studentName || '').trim() || 'Học sinh THCS xuất sắc';
    var storyTitle = info.storyTitle || 'Hành Trình Lớn Khôn & Bảo Vệ Bản Thân';
    var badgeTitle = info.badgeTitle || 'Hiệp Sĩ Bảo Vệ Bản Thân';
    var stars = info.stars != null ? info.stars : 0;
    var maxStars = info.maxStars != null ? info.maxStars : 0;

    var canvas = document.createElement('canvas');
    canvas.width = 1200;
    canvas.height = 850;
    var ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Nền pastel ấm áp
    var grad = ctx.createLinearGradient(0, 0, 1200, 850);
    grad.addColorStop(0, '#E0F2FE');
    grad.addColorStop(0.5, '#FFFDF7');
    grad.addColorStop(1, '#FEF3C7');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1200, 850);

    // Khung viền kép
    ctx.strokeStyle = '#0EA5E9';
    ctx.lineWidth = 10;
    ctx.strokeRect(32, 32, 1136, 786);

    ctx.strokeStyle = '#F59E0B';
    ctx.lineWidth = 4;
    ctx.strokeRect(50, 50, 1100, 750);

    // Huy hiệu đầu trang
    ctx.textAlign = 'center';
    ctx.fillStyle = '#0284C7';
    ctx.font = '700 28px Quicksand, sans-serif';
    ctx.fillText('VƯỜN TRUYỆN TƯƠNG TÁC THCS • CHỨNG NHẬN HỌC TẬP', 600, 130);

    ctx.fillStyle = '#E11D48';
    ctx.font = '700 54px Quicksand, sans-serif';
    ctx.fillText('GIẤY CHỨNG NHẬN HOÀN THÀNH', 600, 212);

    ctx.fillStyle = '#475569';
    ctx.font = '500 26px "Be Vietnam Pro", sans-serif';
    ctx.fillText('Trân trọng trao tặng bạn:', 600, 286);

    // Tên học sinh
    ctx.fillStyle = '#0F172A';
    ctx.font = '700 52px Quicksand, sans-serif';
    ctx.fillText(studentName, 600, 362);

    ctx.strokeStyle = '#FBBF24';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(310, 384);
    ctx.lineTo(890, 384);
    ctx.stroke();

    ctx.fillStyle = '#334155';
    ctx.font = '500 25px "Be Vietnam Pro", sans-serif';
    ctx.fillText('Đã xuất sắc hoàn thành bộ truyện tương tác:', 600, 444);

    ctx.fillStyle = '#0284C7';
    ctx.font = '700 34px Quicksand, sans-serif';
    ctx.fillText('“' + storyTitle + '”', 600, 498);

    // Khung huy hiệu & sao
    ctx.fillStyle = '#ECFDF5';
    ctx.strokeStyle = '#10B981';
    ctx.lineWidth = 3;
    ctx.fillRect(260, 540, 680, 118);
    ctx.strokeRect(260, 540, 680, 118);

    ctx.fillStyle = '#059669';
    ctx.font = '700 30px Quicksand, sans-serif';
    ctx.fillText('🏅 Danh hiệu: ' + badgeTitle, 600, 592);

    ctx.fillStyle = '#B45309';
    ctx.font = '700 26px "Be Vietnam Pro", sans-serif';
    ctx.fillText('⭐ Thành tích: ' + stars + (maxStars ? (' / ' + maxStars) : '') + ' ngôi sao thử thách', 600, 636);

    var now = new Date();
    var dateStr = 'Ngày ' + now.getDate() + ' tháng ' + (now.getMonth() + 1) + ' năm ' + now.getFullYear();
    ctx.fillStyle = '#64748B';
    ctx.font = '500 22px "Be Vietnam Pro", sans-serif';
    ctx.fillText(dateStr + '  •  Ghi nhớ Tổng đài Bảo vệ Trẻ em 111', 600, 745);

    var link = document.createElement('a');
    link.download = 'giay-chung-nhan-truyen-tuong-tac.png';
    link.href = canvas.toDataURL('image/png');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  function resetAllActivity() {
    var currentTheme = getTheme();
    var currentScale = getFontScale();
    saveState({ theme: currentTheme, fontScale: currentScale });
  }

  StoryApp.Extras = {
    EMOJIS: EMOJIS,
    FONT_SCALES: FONT_SCALES,
    getTheme: getTheme,
    applyTheme: applyTheme,
    toggleTheme: toggleTheme,
    getFontScale: getFontScale,
    applyFontScale: applyFontScale,
    stepFontScale: stepFontScale,
    resetFontScale: resetFontScale,
    markStoryVisited: markStoryVisited,
    markListeningUsed: markListeningUsed,
    getBookmarks: getBookmarks,
    isBookmarked: isBookmarked,
    toggleBookmark: toggleBookmark,
    getNote: getNote,
    saveNote: saveNote,
    getReactions: getReactions,
    toggleReaction: toggleReaction,
    getAchievements: getAchievements,
    getGardenState: getGardenState,
    launchConfetti: launchConfetti,
    downloadCertificate: downloadCertificate,
    resetAllActivity: resetAllActivity
  };
})(window);
