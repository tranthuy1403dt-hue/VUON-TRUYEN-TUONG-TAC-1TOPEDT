(function (global) {
  'use strict';

  var StoryApp = (global.StoryApp = global.StoryApp || {});
  var STORAGE_KEY = 'storyapp_listening_v1';
  var GROUP_PIN = '1112026';

  var URGENT_KEYWORDS = [
    'xâm hại',
    'đụng chạm',
    'đe dọa',
    'ép buộc',
    'bị đánh',
    'tự làm đau',
    'không muốn sống',
    'tuyệt vọng',
    'cầu cứu',
    'bạo lực',
    'quấy rối',
    'tống tiền',
    'sợ hãi'
  ];

  var TOPICS = [
    'Áp lực học tập & thi cử',
    'Tình bạn & bắt nạt học đường',
    'Thay đổi tuổi dậy thì & tự tin',
    'Gia đình & chia sẻ cảm xúc',
    'An toàn trên mạng & ranh giới cá nhân',
    'Tâm sự khác'
  ];

  var RANDOM_NICKNAMES = [
    'Mây Nhỏ Dịu Êm',
    'Cỏ Bốn Lá',
    'Hướng Dương Nắng Mai',
    'Hoa Cúc Trắng',
    'Ngôi Sao Lấp Lánh',
    'Cá Heo Xanh',
    'Gấu Bông Ấm Áp',
    'Cánh Diều Mùa Thu'
  ];

  function createSeedState() {
    var now = Date.now();
    return {
      stories: [
        {
          id: 'ls-seed-1',
          mode: 'public',
          nickname: 'Hướng Dương Nắng Mai',
          topic: 'Thay đổi tuổi dậy thì & tự tin',
          content: 'Dạo này mặt mình hay nổi mụn nên mình rất ngại đứng trước lớp phát biểu. Mình sợ các bạn để ý rồi trêu chọc lắm...',
          createdAt: now - 1000 * 60 * 60 * 18,
          flaggedUrgent: false,
          status: 'published',
          reactions: { hug: 6, heart: 9, star: 4 },
          comments: [
            {
              id: 'cmt-seed-1',
              author: 'Nhóm Lắng Nghe THCS',
              text: 'Tuổi dậy thì ai cũng có thể gặp tình trạng này hết bạn ơi! Bạn đã đọc bộ "Cái Mụn Nhỏ Của Vy" chưa? Cứ giữ mặt sạch, ngủ sớm và tự tin mỉm cười nhé!',
              createdAt: now - 1000 * 60 * 60 * 16
            },
            {
              id: 'cmt-seed-2',
              author: 'Mây Nhỏ Dịu Êm',
              text: 'Mình cũng từng tự ti giống bạn, nhưng khi mình cởi mở nói chuyện thì các bạn chẳng để ý đâu. Cố lên nha!',
              createdAt: now - 1000 * 60 * 60 * 12
            }
          ]
        },
        {
          id: 'ls-seed-2',
          mode: 'public',
          nickname: 'Cỏ Bốn Lá',
          topic: 'Áp lực học tập & thi cử',
          content: 'Sắp thi giữa kỳ rồi mà điểm Toán kiểm tra 15 phút vừa rồi của mình thấp hơn kỳ vọng. Mình buồn và sợ làm bố mẹ thất vọng.',
          createdAt: now - 1000 * 60 * 60 * 9,
          flaggedUrgent: false,
          status: 'published',
          reactions: { hug: 8, heart: 5, star: 7 },
          comments: [
            {
              id: 'cmt-seed-3',
              author: 'Ngôi Sao Lấp Lánh',
              text: 'Một bài 15 phút không quyết định tất cả đâu bạn! Hãy xem lại các lỗi sai rồi chia nhỏ bài ôn mỗi ngày 30 phút nhé, tụi mình tin bạn làm được!',
              createdAt: now - 1000 * 60 * 60 * 7
            },
            {
              id: 'cmt-seed-4',
              author: 'Nhóm Lắng Nghe THCS',
              text: 'Gửi bạn một cái ôm thật ấm! Nếu thấy quá áp lực, hãy nói thật với bố mẹ hoặc thầy cô để được đồng hành nhẹ nhàng hơn nha.',
              createdAt: now - 1000 * 60 * 60 * 5
            }
          ]
        },
        {
          id: 'ls-seed-3',
          mode: 'public',
          nickname: 'Cá Heo Xanh',
          topic: 'An toàn trên mạng & ranh giới cá nhân',
          content: 'Có một tài khoản lạ nhắn tin khen mình rất thân thiện rồi hỏi địa chỉ trường và xin ảnh cá nhân. Nhờ đọc truyện bảo vệ bản thân nên mình đã bấm Chặn ngay!',
          createdAt: now - 1000 * 60 * 60 * 3,
          flaggedUrgent: false,
          status: 'published',
          reactions: { hug: 4, heart: 11, star: 12 },
          comments: [
            {
              id: 'cmt-seed-5',
              author: 'Hoa Cúc Trắng',
              text: 'Bạn xử lý quá tỉnh táo và dũng cảm luôn! Nhớ kể thêm cho bố mẹ biết để cùng cảnh giác nhé.',
              createdAt: now - 1000 * 60 * 60 * 2
            },
            {
              id: 'cmt-seed-6',
              author: 'Nhóm Lắng Nghe THCS',
              text: 'Hoan nghênh bạn đã áp dụng đúng quy tắc Chặn & Báo cáo! Bạn là tấm gương an toàn mạng rất tuyệt vời!',
              createdAt: now - 1000 * 60 * 45
            }
          ]
        },
        {
          id: 'ls-seed-private-1',
          mode: 'private',
          nickname: 'Cánh Diều Mùa Thu',
          topic: 'An toàn trên mạng & ranh giới cá nhân',
          content: 'Em thấy hơi sợ hãi vì dạo gần đây một người quen hay đứng đợi gần cổng trường và nhắn tin yêu cầu em không được kể với bố mẹ. Em không dám bấm Khẩn cấp nhưng em rất lo lắng...',
          createdAt: now - 1000 * 60 * 90,
          flaggedUrgent: true,
          status: 'escalated',
          reactions: { hug: 0, heart: 0, star: 0 },
          comments: []
        }
      ],
      myReactions: {}
    };
  }

  function loadState() {
    try {
      var raw = global.localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        var seed = createSeedState();
        saveState(seed);
        return seed;
      }
      var parsed = JSON.parse(raw);
      if (!parsed || !Array.isArray(parsed.stories)) {
        var fresh = createSeedState();
        saveState(fresh);
        return fresh;
      }
      if (!parsed.myReactions || typeof parsed.myReactions !== 'object') {
        parsed.myReactions = {};
      }
      return parsed;
    } catch (e) {
      return createSeedState();
    }
  }

  function saveState(data) {
    try {
      global.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (e) {}
  }

  function detectUrgentKeywords(text) {
    var normalized = String(text || '').toLowerCase();
    for (var i = 0; i < URGENT_KEYWORDS.length; i += 1) {
      if (normalized.indexOf(URGENT_KEYWORDS[i]) !== -1) {
        return true;
      }
    }
    return false;
  }

  function getPublicStories() {
    var state = loadState();
    return state.stories
      .filter(function (s) { return s.mode === 'public'; })
      .sort(function (a, b) { return (b.createdAt || 0) - (a.createdAt || 0); });
  }

  function getPrivateStories() {
    var state = loadState();
    return state.stories
      .filter(function (s) { return s.mode === 'private'; })
      .sort(function (a, b) { return (b.createdAt || 0) - (a.createdAt || 0); });
  }

  function getStats() {
    var state = loadState();
    var publicCount = 0;
    var privateCount = 0;
    var urgentPrivateCount = 0;
    for (var i = 0; i < state.stories.length; i += 1) {
      var st = state.stories[i];
      if (st.mode === 'public') publicCount += 1;
      else if (st.mode === 'private') {
        privateCount += 1;
        if (st.flaggedUrgent) urgentPrivateCount += 1;
      }
    }
    return {
      publicCount: publicCount,
      privateCount: privateCount,
      urgentPrivateCount: urgentPrivateCount
    };
  }

  function getMyReactions(storyId) {
    var state = loadState();
    return (state.myReactions && state.myReactions[storyId]) || {};
  }

  function addStory(payload) {
    var p = payload || {};
    var content = String(p.content || '').trim();
    if (!content) return null;

    var mode = p.mode === 'public' ? 'public' : 'private';
    var nickname = String(p.nickname || '').trim() || 'Bạn nhỏ ẩn danh';
    var topic = String(p.topic || '').trim() || TOPICS[0];
    var flaggedUrgent = detectUrgentKeywords(content);

    var state = loadState();
    var entry = {
      id: 'ls-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6),
      mode: mode,
      nickname: nickname,
      topic: topic,
      content: content,
      createdAt: Date.now(),
      flaggedUrgent: flaggedUrgent,
      status: mode === 'public' ? 'published' : (flaggedUrgent ? 'escalated' : 'received'),
      reactions: { hug: 0, heart: 0, star: 0 },
      comments: []
    };

    state.stories.unshift(entry);
    saveState(state);
    return entry;
  }

  function addComment(storyId, payload) {
    var p = payload || {};
    var text = String(p.text || '').trim();
    if (!text) return null;
    var author = String(p.author || '').trim() || 'Người bạn lắng nghe';

    var state = loadState();
    for (var i = 0; i < state.stories.length; i += 1) {
      if (state.stories[i].id === storyId) {
        if (!Array.isArray(state.stories[i].comments)) {
          state.stories[i].comments = [];
        }
        var cmt = {
          id: 'cmt-' + Date.now() + '-' + Math.random().toString(36).slice(2, 5),
          author: author,
          text: text,
          createdAt: Date.now()
        };
        state.stories[i].comments.push(cmt);
        saveState(state);
        return cmt;
      }
    }
    return null;
  }

  function toggleReaction(storyId, reactionKey) {
    if (reactionKey !== 'hug' && reactionKey !== 'heart' && reactionKey !== 'star') return null;
    var state = loadState();
    if (!state.myReactions[storyId]) state.myReactions[storyId] = {};
    var wasActive = Boolean(state.myReactions[storyId][reactionKey]);

    for (var i = 0; i < state.stories.length; i += 1) {
      if (state.stories[i].id === storyId) {
        if (!state.stories[i].reactions) {
          state.stories[i].reactions = { hug: 0, heart: 0, star: 0 };
        }
        var cur = Number(state.stories[i].reactions[reactionKey] || 0);
        state.stories[i].reactions[reactionKey] = wasActive ? Math.max(0, cur - 1) : (cur + 1);
        state.myReactions[storyId][reactionKey] = !wasActive;
        saveState(state);
        return {
          active: !wasActive,
          count: state.stories[i].reactions[reactionKey]
        };
      }
    }
    return null;
  }

  function updatePrivateStatus(storyId, status) {
    if (status !== 'received' && status !== 'escalated' && status !== 'supported') return false;
    var state = loadState();
    for (var i = 0; i < state.stories.length; i += 1) {
      if (state.stories[i].id === storyId && state.stories[i].mode === 'private') {
        state.stories[i].status = status;
        saveState(state);
        return true;
      }
    }
    return false;
  }

  function deleteStory(storyId) {
    var state = loadState();
    var before = state.stories.length;
    state.stories = state.stories.filter(function (s) { return s.id !== storyId; });
    if (state.myReactions && state.myReactions[storyId]) {
      delete state.myReactions[storyId];
    }
    saveState(state);
    return state.stories.length < before;
  }

  function verifyGroupPin(pin) {
    return String(pin || '').trim() === GROUP_PIN;
  }

  function getDemoPinHint() {
    return GROUP_PIN;
  }

  function pickRandomNickname() {
    return RANDOM_NICKNAMES[Math.floor(Math.random() * RANDOM_NICKNAMES.length)];
  }

  function formatTimeAgo(ts) {
    var diffMin = Math.max(1, Math.floor((Date.now() - Number(ts || Date.now())) / 60000));
    if (diffMin < 60) return diffMin + ' phút trước';
    var diffHr = Math.floor(diffMin / 60);
    if (diffHr < 24) return diffHr + ' giờ trước';
    var diffDay = Math.floor(diffHr / 24);
    return diffDay + ' ngày trước';
  }

  StoryApp.Listening = {
    TOPICS: TOPICS,
    detectUrgentKeywords: detectUrgentKeywords,
    getPublicStories: getPublicStories,
    getPrivateStories: getPrivateStories,
    getStats: getStats,
    getMyReactions: getMyReactions,
    addStory: addStory,
    addComment: addComment,
    toggleReaction: toggleReaction,
    updatePrivateStatus: updatePrivateStatus,
    deleteStory: deleteStory,
    verifyGroupPin: verifyGroupPin,
    getDemoPinHint: getDemoPinHint,
    pickRandomNickname: pickRandomNickname,
    formatTimeAgo: formatTimeAgo
  };
})(window);
