(function (global) {
  'use strict';

  var StoryApp = (global.StoryApp = global.StoryApp || {});
  var Helpers = StoryApp.Helpers;
  var Stickers = StoryApp.Stickers;
  var Audio = StoryApp.Audio;
  var Progress = StoryApp.Progress;
  var Extras = StoryApp.Extras;
  var QuizWidget = StoryApp.QuizWidget;
  var BubbleLayer = StoryApp.BubbleLayer;

  var activeCleanup = null;

  function cleanup() {
    if (typeof activeCleanup === 'function') {
      activeCleanup();
      activeCleanup = null;
    }
  }

  function render(container, story, handlers) {
    cleanup();
    if (!story) return;

    Extras.markStoryVisited(story.id);
    if (typeof handlers.onStatsChanged === 'function') handlers.onStatsChanged();

    var esc = Helpers.escapeHtml;
    var dialogueMode = Helpers.normalizeDialogueMode(story);
    var isDynamicBubbles = dialogueMode === 'dynamic-bubbles';
    var modeInfo = Helpers.getDialogueModeInfo(dialogueMode);

    var savedProgress = Progress.getStoryProgress(story.id);
    var currentPageIdx = Math.min(Math.max(0, savedProgress.lastPageIndex || 0), Math.max(0, story.pages.length - 1));
    var readingMode = 'page'; // 'page' | 'scroll'
    var splitMode = false;    // mặc định đặt câu hỏi ngay dưới khung tranh để lướt xuống đọc Góc Giải Mã
    var showBookmarksBar = false;
    var showNoteBox = false;
    var bubblesHidden = false;
    var activeBubbleCtrl = null;
    var scrollBubbleCtrls = [];
    var prevAllDone = Progress.getStoryStats(story).isAllDone;
    var touchStartX = null;

    function getCheckpointsForPage(pageIndex) {
      return (story.checkpoints || []).filter(function (cp) {
        return cp.pageIndex === pageIndex;
      });
    }

    function getGlobalCheckpointNumber(cpId) {
      var list = story.checkpoints || [];
      for (var i = 0; i < list.length; i += 1) {
        if (list[i].id === cpId) return i;
      }
      return 0;
    }

    function preloadAdjacent(idx) {
      var next = story.pages[idx + 1];
      if (next && next.url) {
        var img = new Image();
        img.src = next.url;
      }
    }

    function goToPage(nextIdx, withSound) {
      if (nextIdx < 0 || nextIdx >= story.pages.length) return;
      currentPageIdx = nextIdx;
      showNoteBox = false;
      Progress.saveLastPage(story.id, currentPageIdx);
      if (withSound) Audio.playPageFlip();
      renderView();
      global.scrollTo({ top: 0, behavior: 'smooth' });
    }

    function buildLightboxContext(startIdx) {
      return {
        storyId: story.id,
        pages: story.pages,
        currentIndex: startIdx,
        isDynamicBubbles: isDynamicBubbles,
        bubblesHidden: bubblesHidden,
        onToggleBubbles: function (nextHidden) {
          bubblesHidden = Boolean(nextHidden);
          if (activeBubbleCtrl) {
            activeBubbleCtrl.setHidden(bubblesHidden);
          }
          for (var s = 0; s < scrollBubbleCtrls.length; s += 1) {
            if (scrollBubbleCtrls[s]) scrollBubbleCtrls[s].setHidden(bubblesHidden);
          }
          var toggleBtn = container.querySelector('#btn-bubble-toggle');
          if (toggleBtn) {
            toggleBtn.textContent = bubblesHidden ? '👁️ Hiện bong bóng' : '👁️ Ẩn bong bóng';
          }
          var scrollBtn = container.querySelector('#reader-scroll-bubbles-btn');
          if (scrollBtn) {
            scrollBtn.textContent = bubblesHidden ? '👁️ Hiện bong bóng' : '👁️ Ẩn bong bóng';
          }
        },
        onPageChange: function (newIdx) {
          if (newIdx < 0 || newIdx >= story.pages.length) return;
          currentPageIdx = newIdx;
          showNoteBox = false;
          Progress.saveLastPage(story.id, currentPageIdx);
          renderView();
        }
      };
    }

    function syncMusicButton() {
      var musicBtn = container.querySelector('#reader-music-btn');
      if (!musicBtn) return;
      var playing = Audio.isBgmPlaying();
      musicBtn.textContent = playing ? '🔊 Nhạc nền: Bật' : '🎵 Nhạc nền: Tắt';
      musicBtn.classList.toggle('btn-mint', playing);
      musicBtn.classList.toggle('btn-secondary', !playing);
      musicBtn.setAttribute('aria-pressed', playing ? 'true' : 'false');
    }

    function buildCelebrationElement() {
      var stats = Progress.getStoryStats(story);
      if (!stats.isAllDone) return null;

      var badge = story.completionBadge || {
        title: 'Nhà Thám Hiểm Truyện Tranh',
        icon: '🌟🏆',
        message: 'Chúc mừng bạn đã hoàn thành toàn bộ thử thách tương tác trong truyện!'
      };

      var el = document.createElement('section');
      el.className = 'celebration-card';
      el.innerHTML =
        '<div class="celebration-badge-icon" aria-hidden="true">' + esc(badge.icon) + '</div>' +
        '<span class="badge badge--mint" style="margin-bottom:8px;">🏅 Huy hiệu đạt được</span>' +
        '<h2 class="celebration-title">' + esc(badge.title) + '</h2>' +
        '<p class="celebration-desc">' + esc(badge.message) + ' Tổng thành tích: <strong>' + stats.earnedStars + '/' + stats.maxStars + ' ⭐</strong></p>' +
        '<div class="certificate-box">' +
          '<input type="text" id="cert-student-name" placeholder="Nhập họ tên của bạn để in lên Giấy Chứng Nhận...">' +
          '<button type="button" class="btn btn-mint btn-sm" id="btn-download-cert">📜 Tải Giấy Chứng Nhận (.png)</button>' +
        '</div>' +
        '<div class="celebration-actions">' +
          '<button type="button" class="btn btn-secondary btn-sm" data-action="reset-story-progress">🔄 Làm lại các thử thách</button>' +
          '<button type="button" class="btn btn-primary btn-sm" data-action="back-library">📚 Quay về Thư viện</button>' +
        '</div>';

      el.querySelector('#btn-download-cert').addEventListener('click', function () {
        var nameInput = el.querySelector('#cert-student-name');
        Extras.downloadCertificate({
          studentName: nameInput ? nameInput.value : '',
          storyTitle: story.title,
          badgeTitle: badge.title,
          stars: stats.earnedStars,
          maxStars: stats.maxStars
        });
        Helpers.showToast('📜 Đã tải xuống Giấy Chứng Nhận của bạn!', 'success');
      });

      el.querySelector('[data-action="reset-story-progress"]').addEventListener('click', function () {
        Progress.resetStoryProgress(story.id);
        prevAllDone = false;
        if (typeof handlers.onStatsChanged === 'function') handlers.onStatsChanged();
        renderView();
        Helpers.showToast('Đã đặt lại tiến độ thử thách của truyện này.', 'info');
      });

      el.querySelector('[data-action="back-library"]').addEventListener('click', handlers.onBack);
      return el;
    }

    function handleQuizProgressUpdate(justPassed) {
      if (typeof handlers.onStatsChanged === 'function') {
        handlers.onStatsChanged();
      }
      var stats = Progress.getStoryStats(story);
      var starEl = container.querySelector('#reader-star-status');
      if (starEl) {
        starEl.innerHTML = '⭐ ' + stats.completedCount + '/' + stats.totalCheckpoints + ' (' + stats.earnedStars + ' sao)';
      }

      container.querySelectorAll('.page-dot.has-quiz').forEach(function (dot) {
        var pIdx = parseInt(dot.getAttribute('data-dot-idx'), 10);
        var cps = getCheckpointsForPage(pIdx);
        var prog = Progress.getStoryProgress(story.id);
        var allDoneForDot = cps.every(function (c) {
          return prog.completedCheckpoints[c.id] && prog.completedCheckpoints[c.id].passed;
        });
        if (allDoneForDot) dot.classList.add('is-quiz-done');
        else dot.classList.remove('is-quiz-done');
      });

      if (justPassed && stats.isAllDone && !prevAllDone) {
        prevAllDone = true;
        Audio.playFanfare();
        Extras.launchConfetti();
        Helpers.showToast('🏆 Tuyệt vời! Bạn đã mở khóa Huy hiệu & Giấy Chứng Nhận!', 'success');
      }

      var celebMount = container.querySelector('#reader-celebration-mount');
      if (celebMount) {
        celebMount.innerHTML = '';
        var celebEl = buildCelebrationElement();
        if (celebEl) celebMount.appendChild(celebEl);
      }
    }

    function buildPageToolsHtml(page) {
      var bookmarked = Extras.isBookmarked(story.id, page.index);
      var noteText = Extras.getNote(story.id, page.index);
      var reactions = Extras.getReactions(story.id, page.index);

      var emojisHtml = Extras.EMOJIS.map(function (em) {
        var active = Boolean(reactions[em]);
        return (
          '<button type="button" class="emoji-btn' + (active ? ' is-active' : '') + '" data-emoji-react="' + esc(em) + '" title="Thả cảm xúc ' + esc(em) + '">' +
            '<span>' + esc(em) + '</span>' +
            (active ? '<span>1</span>' : '') +
          '</button>'
        );
      }).join('');

      var noteBoxHtml = showNoteBox
        ? '<div class="page-note-box">' +
            '<label for="page-note-input" style="font-size:0.84rem;font-weight:700;">📝 Ghi chú bài học riêng ở trang này:</label>' +
            '<textarea id="page-note-input" rows="2" class="form-textarea" placeholder="Viết điều bạn tâm đắc hoặc cần nhớ ở trang này...">' + esc(noteText) + '</textarea>' +
            '<div style="display:flex;justify-content:flex-end;gap:8px;">' +
              '<button type="button" class="btn btn-mint btn-sm" id="btn-save-page-note">💾 Lưu ghi chú</button>' +
            '</div>' +
          '</div>'
        : '';

      return (
        '<div class="page-tools-bar">' +
          '<div class="page-tools-left">' +
            '<button type="button" class="tool-chip" id="btn-zoom-current-page" title="Phóng to trang truyện và lật trang trực tiếp">🔍 Phóng to</button>' +
            '<button type="button" class="tool-chip' + (bookmarked ? ' is-active' : '') + '" id="btn-bookmark-page">' +
              (bookmarked ? '🔖 Đã đánh dấu' : '🔖 Đánh dấu') +
            '</button>' +
            '<button type="button" class="tool-chip' + (noteText ? ' is-active' : '') + '" id="btn-toggle-note">' +
              (noteText ? '📝 Có ghi chú' : '📝 Ghi chú') +
            '</button>' +
          '</div>' +
          '<div class="emoji-reaction-bar" aria-label="Cảm xúc trang truyện">' +
            emojisHtml +
          '</div>' +
        '</div>' +
        noteBoxHtml
      );
    }

    function renderView() {
      activeBubbleCtrl = null;
      scrollBubbleCtrls = [];

      var stats = Progress.getStoryStats(story);
      var prog = Progress.getStoryProgress(story.id);
      var bookmarks = Extras.getBookmarks(story.id);
      var hasAnyCheckpoints = (story.checkpoints || []).length > 0;
      var bgmOn = Audio.isBgmPlaying();

      var pageOptionsHtml = story.pages.map(function (p, idx) {
        var cps = getCheckpointsForPage(p.index);
        var suffix = cps.length ? ' ★' : '';
        return '<option value="' + idx + '"' + (idx === currentPageIdx ? ' selected' : '') + '>' + esc(p.title + suffix) + '</option>';
      }).join('');

      var bookmarksBarHtml = '';
      if (showBookmarksBar) {
        bookmarksBarHtml =
          '<div class="bookmarks-popover">' +
            '<strong>🔖 Trang đã đánh dấu:</strong>' +
            (bookmarks.length
              ? bookmarks.map(function (bIdx) {
                  var label = bIdx === 0 ? 'Bìa' : ('Trang ' + bIdx);
                  return '<button type="button" class="btn btn-secondary btn-sm" data-jump-bookmark="' + bIdx + '">' + esc(label) + '</button>';
                }).join('')
              : '<span style="color:var(--ink-subtle);font-size:0.88rem;">Chưa đánh dấu trang nào. Bấm "🔖 Đánh dấu" ở dưới khung tranh để lưu nhanh nhé!</span>') +
          '</div>';
      }

      container.innerHTML =
        '<div class="container">' +
          '<div class="reader-toolbar">' +
            '<div class="reader-toolbar-left">' +
              '<button type="button" class="btn btn-secondary btn-sm" id="reader-back-btn">← Thư viện</button>' +
              '<h1 class="reader-story-title" title="' + esc(story.title) + '">' + esc(story.title) + '</h1>' +
              '<span class="badge ' + esc(modeInfo.badgeClass) + ' hide-sm">' + esc(modeInfo.icon + ' ' + modeInfo.shortLabel) + '</span>' +
            '</div>' +
            '<div class="reader-toolbar-controls">' +
              '<div class="segmented-control" role="group" aria-label="Chế độ đọc">' +
                '<button type="button" class="seg-btn' + (readingMode === 'page' ? ' is-active' : '') + '" data-mode="page">📖 Lật trang</button>' +
                '<button type="button" class="seg-btn' + (readingMode === 'scroll' ? ' is-active' : '') + '" data-mode="scroll">📜 Cuộn dọc</button>' +
              '</div>' +
              (readingMode === 'page' && hasAnyCheckpoints
                ? '<button type="button" class="btn btn-secondary btn-sm hide-md" id="reader-split-btn" title="Chia đôi màn hình: Tranh bên trái, Câu hỏi bên phải">' +
                    (splitMode ? '◫ Chia đôi: Bật' : '▯ Chia đôi: Tắt') +
                  '</button>'
                : '') +
              (readingMode === 'scroll' && isDynamicBubbles
                ? '<button type="button" class="btn btn-secondary btn-sm" id="reader-scroll-bubbles-btn">' +
                    (bubblesHidden ? '👁️ Hiện bong bóng' : '👁️ Ẩn bong bóng') +
                  '</button>'
                : '') +
              '<button type="button" class="btn btn-secondary btn-sm" id="reader-bookmarks-btn">🔖 (' + bookmarks.length + ')</button>' +
              (hasAnyCheckpoints
                ? '<button type="button" class="btn btn-coral btn-sm" id="reader-arena-btn" title="Thi đấu trả lời nhanh toàn bộ câu hỏi của truyện">🎮 Đấu trường</button>'
                : '') +
              '<button type="button" class="btn btn-sm ' + (bgmOn ? 'btn-mint' : 'btn-secondary') + '" id="reader-music-btn" aria-pressed="' + (bgmOn ? 'true' : 'false') + '" title="Bật hoặc tắt nhạc nền nhẹ nhàng khi đọc truyện">' +
                (bgmOn ? '🔊 Nhạc nền: Bật' : '🎵 Nhạc nền: Tắt') +
              '</button>' +
              '<button type="button" class="btn btn-secondary btn-sm" id="reader-reset-btn" title="Xóa đáp án truyện này &amp; quay về trang bìa để chơi lại từ đầu">🔄 Làm mới</button>' +
              '<select class="page-jump-select" id="reader-page-jump" aria-label="Chọn nhanh trang truyện">' +
                pageOptionsHtml +
              '</select>' +
              '<span class="badge badge--sun" id="reader-star-status">⭐ ' + stats.completedCount + '/' + stats.totalCheckpoints + ' (' + stats.earnedStars + ' sao)</span>' +
            '</div>' +
          '</div>' +
          bookmarksBarHtml +
          '<div id="reader-content-mount"></div>' +
        '</div>';

      var mount = container.querySelector('#reader-content-mount');

      if (readingMode === 'page') {
        var page = story.pages[currentPageIdx];
        var cps = getCheckpointsForPage(page.index);
        var useSplit = splitMode && cps.length > 0;
        var hasPageBubbles = isDynamicBubbles && BubbleLayer && Array.isArray(page.bubbles) && page.bubbles.length > 0;
        preloadAdjacent(currentPageIdx);

        var dotsHtml = story.pages.map(function (p, idx) {
          var pageCps = getCheckpointsForPage(p.index);
          var hasQuiz = pageCps.length > 0;
          var isQuizDone = hasQuiz && pageCps.every(function (c) {
            return prog.completedCheckpoints[c.id] && prog.completedCheckpoints[c.id].passed;
          });
          var cls = 'page-dot';
          if (idx === currentPageIdx) cls += ' is-current';
          if (hasQuiz) cls += ' has-quiz';
          if (isQuizDone) cls += ' is-quiz-done';
          var label = idx === 0 ? 'Bìa' : String(idx);
          return '<button type="button" class="' + cls + '" data-dot-idx="' + idx + '" title="' + esc(p.title) + '">' + label + '</button>';
        }).join('');

        // Tinh gọn khu vực điều khiển bong bóng chat (Loại 1): chỉ giữ duy nhất nút Ẩn/Hiện bong bóng
        var bubbleBarHtml = hasPageBubbles
          ? '<div class="bubble-controls-bar" id="bubble-controls-bar">' +
              '<button type="button" class="btn btn-secondary btn-sm" id="btn-bubble-toggle">' +
                (bubblesHidden ? '👁️ Hiện bong bóng' : '👁️ Ẩn bong bóng') +
              '</button>' +
            '</div>'
          : '';

        var frameHtml =
          '<article class="comic-frame-card">' +
            Stickers.stickerMarkup('sparkle', 'corner-sticker corner-sticker--tl anim-twinkle', 32) +
            Stickers.stickerMarkup('sunflower', 'corner-sticker corner-sticker--tr anim-sway', 38) +
            '<div class="comic-page-header">' +
              '<h2 class="comic-page-title">' + esc(page.title) + '</h2>' +
              '<span class="badge badge--sky">' + (currentPageIdx === 0 ? 'Ảnh bìa' : ('Trang ' + currentPageIdx + ' / ' + (story.pages.length - 1))) + '</span>' +
            '</div>' +
            '<div class="comic-image-box comic-image-box--fit is-flipping" id="comic-swipe-box">' +
              '<button type="button" class="stage-nav-arrow stage-nav-arrow--prev" id="stage-prev-arrow" aria-label="Trang trước"' + (currentPageIdx === 0 ? ' disabled' : '') + '>‹</button>' +
              '<div class="comic-stage-inner" id="comic-stage-inner">' +
                '<img src="' + esc(page.url) + '" alt="' + esc(page.title) + '" fetchpriority="high">' +
              '</div>' +
              '<button type="button" class="stage-nav-arrow stage-nav-arrow--next" id="stage-next-arrow" aria-label="Trang sau"' + (currentPageIdx >= story.pages.length - 1 ? ' disabled' : '') + '>›</button>' +
            '</div>' +
            bubbleBarHtml +
            buildPageToolsHtml(page) +
            '<div class="reader-nav-bar">' +
              '<button type="button" class="btn btn-secondary btn-sm" id="reader-prev-btn"' + (currentPageIdx === 0 ? ' disabled' : '') + '>← Trước</button>' +
              '<div class="reader-dots-track" aria-label="Tiến độ các trang">' + dotsHtml + '</div>' +
              '<button type="button" class="btn btn-primary btn-sm" id="reader-next-btn"' + (currentPageIdx >= story.pages.length - 1 ? ' disabled' : '') + '>Sau →</button>' +
            '</div>' +
          '</article>';

        if (useSplit) {
          mount.innerHTML =
            '<div class="reader-split-layout">' +
              '<div class="reader-comic-col">' + frameHtml + '</div>' +
              '<div class="reader-quiz-col" id="reader-quiz-col"></div>' +
            '</div>' +
            '<div class="reader-main"><div id="reader-celebration-mount"></div></div>' +
            '<button type="button" class="btn btn-sun mobile-quiz-fab" id="mobile-jump-quiz-btn">⚡ Tới thử thách</button>';

          var quizCol = mount.querySelector('#reader-quiz-col');
          for (var c = 0; c < cps.length; c += 1) {
            var cp = cps[c];
            var quizEl = QuizWidget.createQuizElement(
              story,
              cp,
              getGlobalCheckpointNumber(cp.id),
              story.checkpoints.length,
              handleQuizProgressUpdate,
              {
                hasNextPage: currentPageIdx < story.pages.length - 1,
                onNextPage: function () { goToPage(currentPageIdx + 1, true); },
                onOpenLightbox: handlers.onOpenLightbox
              }
            );
            quizCol.appendChild(quizEl);
          }

          var mobileFab = mount.querySelector('#mobile-jump-quiz-btn');
          if (mobileFab) {
            mobileFab.addEventListener('click', function () {
              quizCol.scrollIntoView({ behavior: 'smooth', block: 'start' });
            });
          }
        } else {
          mount.innerHTML =
            '<div class="reader-main">' +
              '<div class="reader-stage-wrap" id="reader-stage-wrap">' +
                Stickers.stickerMarkup('daisy', 'reader-rail-sticker reader-rail-sticker--left-top anim-sway', 44) +
                Stickers.stickerMarkup('clover', 'reader-rail-sticker reader-rail-sticker--left-bot anim-float delay-1', 42) +
                Stickers.stickerMarkup('sakura', 'reader-rail-sticker reader-rail-sticker--right-top anim-float delay-2', 42) +
                Stickers.stickerMarkup('star', 'reader-rail-sticker reader-rail-sticker--right-bot anim-twinkle delay-3', 38) +
                frameHtml +
              '</div>' +
              '<div id="reader-celebration-mount"></div>' +
            '</div>';

          var stageWrap = mount.querySelector('#reader-stage-wrap');
          for (var c2 = 0; c2 < cps.length; c2 += 1) {
            var cp2 = cps[c2];
            var quizEl2 = QuizWidget.createQuizElement(
              story,
              cp2,
              getGlobalCheckpointNumber(cp2.id),
              story.checkpoints.length,
              handleQuizProgressUpdate,
              {
                hasNextPage: currentPageIdx < story.pages.length - 1,
                onNextPage: function () { goToPage(currentPageIdx + 1, true); },
                onOpenLightbox: handlers.onOpenLightbox
              }
            );
            stageWrap.appendChild(quizEl2);
          }
        }

        // Mount BubbleLayer chỉ cho truyện Loại 1 (dynamic-bubbles), mặc định hiện toàn bộ thoại của trang
        if (hasPageBubbles) {
          var stageInner = mount.querySelector('#comic-stage-inner');
          var btnBubbleToggle = mount.querySelector('#btn-bubble-toggle');

          activeBubbleCtrl = BubbleLayer.mount(stageInner, page.bubbles, {
            storyId: story.id,
            initialRevealAll: true,
            initialHidden: bubblesHidden,
            onStateChange: function (bState) {
              if (!bState) return;
              bubblesHidden = bState.isHidden;
              if (btnBubbleToggle) {
                btnBubbleToggle.textContent = bState.isHidden ? '👁️ Hiện bong bóng' : '👁️ Ẩn bong bóng';
              }
            }
          });

          if (btnBubbleToggle) {
            btnBubbleToggle.addEventListener('click', function () {
              if (!activeBubbleCtrl) return;
              activeBubbleCtrl.toggleHidden();
            });
          }
        }

        // Bind flip & page tools
        var prevBtn = mount.querySelector('#reader-prev-btn');
        var nextBtn = mount.querySelector('#reader-next-btn');
        var arrowPrev = mount.querySelector('#stage-prev-arrow');
        var arrowNext = mount.querySelector('#stage-next-arrow');

        if (prevBtn) prevBtn.addEventListener('click', function () { goToPage(currentPageIdx - 1, true); });
        if (nextBtn) nextBtn.addEventListener('click', function () { goToPage(currentPageIdx + 1, true); });
        if (arrowPrev) arrowPrev.addEventListener('click', function () { goToPage(currentPageIdx - 1, true); });
        if (arrowNext) arrowNext.addEventListener('click', function () { goToPage(currentPageIdx + 1, true); });

        mount.querySelectorAll('[data-dot-idx]').forEach(function (dot) {
          dot.addEventListener('click', function () {
            goToPage(parseInt(dot.getAttribute('data-dot-idx'), 10), true);
          });
        });

        var zoomBtn = mount.querySelector('#btn-zoom-current-page');
        if (zoomBtn && typeof handlers.onOpenLightbox === 'function') {
          zoomBtn.addEventListener('click', function () {
            handlers.onOpenLightbox(page.url, page.title, buildLightboxContext(currentPageIdx));
          });
        }

        var bookmarkBtn = mount.querySelector('#btn-bookmark-page');
        if (bookmarkBtn) {
          bookmarkBtn.addEventListener('click', function () {
            var res = Extras.toggleBookmark(story.id, page.index);
            Helpers.showToast(res.added ? '🔖 Đã đánh dấu trang này!' : 'Đã bỏ đánh dấu trang này.', 'info');
            renderView();
          });
        }

        var toggleNoteBtn = mount.querySelector('#btn-toggle-note');
        if (toggleNoteBtn) {
          toggleNoteBtn.addEventListener('click', function () {
            showNoteBox = !showNoteBox;
            renderView();
          });
        }

        var saveNoteBtn = mount.querySelector('#btn-save-page-note');
        if (saveNoteBtn) {
          saveNoteBtn.addEventListener('click', function () {
            var inp = mount.querySelector('#page-note-input');
            Extras.saveNote(story.id, page.index, inp ? inp.value : '');
            Helpers.showToast('📝 Đã lưu ghi chú bài học của bạn!', 'success');
            showNoteBox = false;
            renderView();
          });
        }

        mount.querySelectorAll('[data-emoji-react]').forEach(function (btn) {
          btn.addEventListener('click', function () {
            Extras.toggleReaction(story.id, page.index, btn.getAttribute('data-emoji-react'));
            renderView();
          });
        });

        var swipeBox = mount.querySelector('#comic-swipe-box');
        if (swipeBox) {
          swipeBox.addEventListener('touchstart', function (e) {
            if (e.touches && e.touches[0]) touchStartX = e.touches[0].clientX;
          }, { passive: true });
          swipeBox.addEventListener('touchend', function (e) {
            if (touchStartX === null || !e.changedTouches || !e.changedTouches[0]) return;
            var dx = e.changedTouches[0].clientX - touchStartX;
            touchStartX = null;
            if (Math.abs(dx) > 55) {
              if (dx < 0 && currentPageIdx < story.pages.length - 1) goToPage(currentPageIdx + 1, true);
              else if (dx > 0 && currentPageIdx > 0) goToPage(currentPageIdx - 1, true);
            }
          }, { passive: true });
        }
      } else {
        // Scroll mode
        mount.innerHTML =
          '<div class="reader-main">' +
            '<div class="scroll-pages-stack" id="scroll-pages-stack"></div>' +
            '<div id="reader-celebration-mount"></div>' +
          '</div>';
        var stack = mount.querySelector('#scroll-pages-stack');

        for (var i = 0; i < story.pages.length; i += 1) {
          (function (p, idx) {
            var hasScrollBubbles = isDynamicBubbles && BubbleLayer && Array.isArray(p.bubbles) && p.bubbles.length > 0;
            var card = document.createElement('article');
            card.className = 'comic-frame-card';
            card.id = 'scroll-page-' + idx;
            card.innerHTML =
              '<div class="comic-page-header">' +
                '<h2 class="comic-page-title">' + esc(p.title) + '</h2>' +
                '<div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">' +
                  '<button type="button" class="tool-chip" data-scroll-zoom>🔍 Phóng to</button>' +
                  '<span class="badge badge--sky">' + (idx === 0 ? 'Ảnh bìa' : ('Trang ' + idx + ' / ' + (story.pages.length - 1))) + '</span>' +
                '</div>' +
              '</div>' +
              '<div class="comic-image-box">' +
                (hasScrollBubbles
                  ? '<div class="comic-stage-inner" data-scroll-stage="' + idx + '"><img src="' + esc(p.url) + '" alt="' + esc(p.title) + '"' + (idx > 1 ? ' loading="lazy"' : ' fetchpriority="high"') + '></div>'
                  : '<img src="' + esc(p.url) + '" alt="' + esc(p.title) + '"' + (idx > 1 ? ' loading="lazy"' : ' fetchpriority="high"') + '>') +
              '</div>';

            if (hasScrollBubbles) {
              var scrollStage = card.querySelector('[data-scroll-stage]');
              var ctrl = BubbleLayer.mount(scrollStage, p.bubbles, {
                storyId: story.id,
                initialRevealAll: true,
                initialHidden: bubblesHidden
              });
              scrollBubbleCtrls.push(ctrl);
            }

            var zBtn = card.querySelector('[data-scroll-zoom]');
            if (zBtn && typeof handlers.onOpenLightbox === 'function') {
              zBtn.addEventListener('click', function () {
                handlers.onOpenLightbox(p.url, p.title, buildLightboxContext(idx));
              });
            }
            stack.appendChild(card);

            var pageCps = getCheckpointsForPage(p.index);
            for (var j = 0; j < pageCps.length; j += 1) {
              var qEl = QuizWidget.createQuizElement(
                story,
                pageCps[j],
                getGlobalCheckpointNumber(pageCps[j].id),
                story.checkpoints.length,
                handleQuizProgressUpdate,
                { onOpenLightbox: handlers.onOpenLightbox }
              );
              stack.appendChild(qEl);
            }
          })(story.pages[i], i);
        }

        var scrollBubblesBtn = container.querySelector('#reader-scroll-bubbles-btn');
        if (scrollBubblesBtn) {
          scrollBubblesBtn.addEventListener('click', function () {
            bubblesHidden = !bubblesHidden;
            for (var s = 0; s < scrollBubbleCtrls.length; s += 1) {
              if (scrollBubbleCtrls[s]) scrollBubbleCtrls[s].setHidden(bubblesHidden);
            }
            scrollBubblesBtn.textContent = bubblesHidden ? '👁️ Hiện bong bóng' : '👁️ Ẩn bong bóng';
          });
        }
      }

      var celebMount = container.querySelector('#reader-celebration-mount');
      if (celebMount) {
        var celebEl = buildCelebrationElement();
        if (celebEl) celebMount.appendChild(celebEl);
      }

      // Bind toolbar
      container.querySelector('#reader-back-btn').addEventListener('click', handlers.onBack);

      container.querySelectorAll('[data-mode]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var nextMode = btn.getAttribute('data-mode');
          if (nextMode !== readingMode) {
            readingMode = nextMode;
            renderView();
          }
        });
      });

      var splitBtn = container.querySelector('#reader-split-btn');
      if (splitBtn) {
        splitBtn.addEventListener('click', function () {
          splitMode = !splitMode;
          renderView();
        });
      }

      var bmBtn = container.querySelector('#reader-bookmarks-btn');
      if (bmBtn) {
        bmBtn.addEventListener('click', function () {
          showBookmarksBar = !showBookmarksBar;
          renderView();
        });
      }

      container.querySelectorAll('[data-jump-bookmark]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var pageIndexVal = parseInt(btn.getAttribute('data-jump-bookmark'), 10);
          var targetArrIdx = 0;
          for (var p = 0; p < story.pages.length; p += 1) {
            if (story.pages[p].index === pageIndexVal) {
              targetArrIdx = p;
              break;
            }
          }
          showBookmarksBar = false;
          if (readingMode === 'page') goToPage(targetArrIdx, true);
          else {
            var t = container.querySelector('#scroll-page-' + targetArrIdx);
            if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }
        });
      });

      var arenaBtn = container.querySelector('#reader-arena-btn');
      if (arenaBtn && typeof handlers.onOpenArena === 'function') {
        arenaBtn.addEventListener('click', function () {
          handlers.onOpenArena(story.id);
        });
      }

      var musicBtn = container.querySelector('#reader-music-btn');
      if (musicBtn) {
        musicBtn.addEventListener('click', function () {
          var nowPlaying = Audio.toggleBgm();
          Helpers.showToast(nowPlaying ? '🎵 Đã bật nhạc nền đọc truyện nhẹ nhàng' : '🔇 Đã tắt nhạc nền', 'info');
          syncMusicButton();
        });
      }

      var readerResetBtn = container.querySelector('#reader-reset-btn');
      if (readerResetBtn) {
        readerResetBtn.addEventListener('click', async function () {
          var ok = await Helpers.confirmDialog({
            title: 'Làm mới toàn bộ thử thách của truyện',
            message: 'Bạn muốn xóa hết đáp án đã chọn trong truyện "' + story.title + '" và quay về Trang bìa để chơi lại từ đầu (dành cho Ban Giám Khảo trải nghiệm)?',
            confirmText: '🔄 Làm mới ngay',
            danger: true
          });
          if (!ok) return;
          Progress.resetStoryProgress(story.id);
          currentPageIdx = 0;
          prevAllDone = false;
          showNoteBox = false;
          if (typeof handlers.onStatsChanged === 'function') handlers.onStatsChanged();
          renderView();
          global.scrollTo({ top: 0, behavior: 'smooth' });
          Helpers.showToast('🔄 Đã reset toàn bộ đáp án về trạng thái ban đầu!', 'success');
        });
      }

      container.querySelector('#reader-page-jump').addEventListener('change', function (e) {
        var idx = parseInt(e.target.value, 10);
        if (readingMode === 'page') {
          goToPage(idx, true);
        } else {
          currentPageIdx = idx;
          var targetCard = container.querySelector('#scroll-page-' + idx);
          if (targetCard) targetCard.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      });
    }

    function onKeyDown(e) {
      if (readingMode !== 'page') return;
      var tag = (e.target && e.target.tagName) || '';
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (document.getElementById('lightbox-dialog') && document.getElementById('lightbox-dialog').open) return;

      if (e.key === 'ArrowRight' && currentPageIdx < story.pages.length - 1) {
        e.preventDefault();
        goToPage(currentPageIdx + 1, true);
      } else if (e.key === 'ArrowLeft' && currentPageIdx > 0) {
        e.preventDefault();
        goToPage(currentPageIdx - 1, true);
      }
    }

    function onAudioStateChange() {
      syncMusicButton();
    }

    Audio.onChange(onAudioStateChange);
    global.addEventListener('keydown', onKeyDown);
    activeCleanup = function () {
      Audio.offChange(onAudioStateChange);
      global.removeEventListener('keydown', onKeyDown);
    };

    renderView();
  }

  StoryApp.ReaderView = {
    render: render,
    cleanup: cleanup
  };
})(window);
