(function (global) {
  'use strict';

  var StoryApp = (global.StoryApp = global.StoryApp || {});
  var Helpers = StoryApp.Helpers;
  var Stickers = StoryApp.Stickers;
  var Progress = StoryApp.Progress;
  var GardenWidget = StoryApp.GardenWidget;

  var CARD_STICKERS = ['daisy', 'sunflower', 'sakura', 'clover', 'star'];

  function renderStoryCard(story, idx) {
    var esc = Helpers.escapeHtml;
    var modeInfo = Helpers.getDialogueModeInfo(story);
    var stats = Progress.getStoryStats(story);
    var pageLabel = story.totalContentPages + ' trang + bìa';
    var stickerType = CARD_STICKERS[idx % CARD_STICKERS.length];

    var arenaBtnHtml = (story.checkpoints && story.checkpoints.length)
      ? '<button type="button" class="btn btn-sun btn-sm" data-arena-story="' + esc(story.id) + '" title="Thi đấu trả lời nhanh thử thách của truyện này">🎮 Thi đấu</button>'
      : '';

    var statusPill = stats.isAllDone
      ? '<span class="badge badge--mint">🏆 Đã hoàn thành</span>'
      : '<span class="badge badge--sun">⭐ Truyện tương tác</span>';

    return (
      '<article class="story-card">' +
        Stickers.stickerMarkup(stickerType, 'story-card-sticker anim-sway', 34) +
        '<div class="story-card-cover-wrap">' +
          '<img class="story-card-cover" src="' + esc(story.coverUrl) + '" alt="Ảnh bìa ' + esc(story.title) + '" loading="lazy">' +
          '<div class="story-card-top-badges">' +
            statusPill +
            '<span class="badge badge--sky">📖 ' + esc(pageLabel) + '</span>' +
          '</div>' +
        '</div>' +
        '<div class="story-card-body">' +
          '<div class="story-card-meta-row">' +
            '<span class="badge ' + esc(modeInfo.badgeClass) + '">' + esc(modeInfo.icon + ' ' + modeInfo.label) + '</span>' +
          '</div>' +
          '<h3 class="story-card-title">' + esc(story.title) + '</h3>' +
          '<p class="story-card-author">✍️ ' + esc(story.author) + '</p>' +
          '<p class="story-card-desc">' + esc(story.description) + '</p>' +
          '<div class="story-card-progress">' +
            '<div class="progress-row">' +
              '<span>🎯 Thử thách: ' + stats.completedCount + '/' + stats.totalCheckpoints + '</span>' +
              '<span>⭐ ' + stats.earnedStars + '/' + stats.maxStars + ' sao</span>' +
            '</div>' +
            '<div class="progress-bar-track">' +
              '<div class="progress-bar-fill" style="width:' + stats.percent + '%"></div>' +
            '</div>' +
          '</div>' +
          '<div class="story-card-actions">' +
            '<button type="button" class="btn btn-primary btn-sm" data-read-story="' + esc(story.id) + '">📖 Đọc &amp; Tương tác ngay</button>' +
            arenaBtnHtml +
          '</div>' +
        '</div>' +
      '</article>'
    );
  }

  function render(container, state, handlers) {
    var esc = Helpers.escapeHtml;
    var stories = state.stories || [];
    var searchQuery = (state.searchQuery || '').trim();
    var normalizedQuery = searchQuery.toLowerCase();

    var filteredStories = stories.filter(function (s) {
      if (!normalizedQuery) return true;
      var haystack = (s.title + ' ' + s.author + ' ' + s.description).toLowerCase();
      return haystack.indexOf(normalizedQuery) !== -1;
    });

    var searchNoticeHtml = normalizedQuery
      ? '<div class="library-search-banner">' +
          '<span>🔍 Đang tìm kiếm: <strong>"' + esc(searchQuery) + '"</strong> — tìm thấy <strong>' + filteredStories.length + '</strong> truyện phù hợp</span>' +
          '<button type="button" class="btn btn-secondary btn-sm" data-clear-search>✕ Xóa từ khóa</button>' +
        '</div>'
      : '';

    var libraryBodyHtml = '';
    if (filteredStories.length > 0) {
      libraryBodyHtml =
        '<div class="stories-grid">' +
          filteredStories.map(renderStoryCard).join('') +
        '</div>';
    } else {
      libraryBodyHtml =
        '<div class="empty-state-card">' +
          Stickers.stickerMarkup('clover', 'anim-sway', 52) +
          '<h3>Chưa tìm thấy truyện phù hợp</h3>' +
          '<p style="color:var(--ink-muted);max-width:48ch;">' +
            (normalizedQuery
              ? 'Không có truyện nào khớp với từ khóa "' + esc(searchQuery) + '". Thử xóa bộ lọc tìm kiếm hoặc ghé Góc lắng nghe nhé!'
              : 'Thư viện hiện chưa có truyện nào. Bạn có thể ghé Góc lắng nghe để chia sẻ tâm sự hoặc đọc lời động viên!') +
          '</p>' +
          '<div style="display:flex;gap:10px;flex-wrap:wrap;justify-content:center;">' +
            (normalizedQuery ? '<button type="button" class="btn btn-secondary" data-clear-search>Xóa từ khóa tìm kiếm</button>' : '') +
            '<button type="button" class="btn btn-coral" data-go-listening>💌 Góc lắng nghe</button>' +
          '</div>' +
        '</div>';
    }

    var gardenHtml = GardenWidget ? GardenWidget.renderCompactBanner(stories) : '';

    container.innerHTML =
      '<div class="container">' +
        '<section class="library-compact-bar" aria-label="Thư viện truyện">' +
          Stickers.stickerMarkup('sunflower', 'corner-sticker corner-sticker--tl anim-sway', 34) +
          Stickers.stickerMarkup('sakura', 'corner-sticker corner-sticker--tr anim-float delay-1', 30) +
          '<div class="library-compact-left">' +
            '<span class="cat-pill is-active" aria-current="page">' +
              '<span>📚</span>' +
              '<span>Tất cả truyện</span>' +
              '<span class="cat-count">' + stories.length + '</span>' +
            '</span>' +
          '</div>' +
          '<div class="library-compact-actions">' +
            '<button type="button" class="btn btn-coral btn-sm" data-go-listening>💌 Góc lắng nghe</button>' +
          '</div>' +
        '</section>' +
        searchNoticeHtml +
        libraryBodyHtml +
        gardenHtml +
      '</div>';

    var gardenModalBtn = container.querySelector('[data-open-garden-modal]');
    if (gardenModalBtn && typeof handlers.onOpenAchievements === 'function') {
      gardenModalBtn.addEventListener('click', function () {
        handlers.onOpenAchievements();
      });
    }

    var clearSearchBtn = container.querySelector('[data-clear-search]');
    if (clearSearchBtn) {
      clearSearchBtn.addEventListener('click', function () {
        handlers.onSearchChange('');
      });
    }

    container.querySelectorAll('[data-read-story]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id = btn.getAttribute('data-read-story');
        if (id) handlers.onOpenStory(id);
      });
    });

    container.querySelectorAll('[data-arena-story]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        handlers.onOpenArena(btn.getAttribute('data-arena-story'));
      });
    });

    container.querySelectorAll('[data-go-listening]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (typeof handlers.onGoListening === 'function') {
          handlers.onGoListening();
        }
      });
    });
  }

  StoryApp.LibraryView = {
    render: render
  };
})(window);
