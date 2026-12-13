(function (global) {
  'use strict';

  var StoryApp = (global.StoryApp = global.StoryApp || {});
  var Helpers = StoryApp.Helpers;
  var Stickers = StoryApp.Stickers;
  var Audio = StoryApp.Audio;
  var DB = StoryApp.DB;
  var Progress = StoryApp.Progress;
  var Extras = StoryApp.Extras;
  var BubbleLayer = StoryApp.BubbleLayer;
  var GardenWidget = StoryApp.GardenWidget;
  var LibraryView = StoryApp.LibraryView;
  var ReaderView = StoryApp.ReaderView;
  var ListeningView = StoryApp.ListeningView;
  var PublishView = StoryApp.PublishView;
  var ArenaView = StoryApp.ArenaView;

  function getDefaultStories() {
    if (Array.isArray(StoryApp.DefaultStories) && StoryApp.DefaultStories.length) {
      return StoryApp.DefaultStories.slice();
    }
    return StoryApp.DefaultStory ? [StoryApp.DefaultStory] : [];
  }

  var state = {
    view: 'library', // 'library' | 'reader' | 'listening' | 'arena'
    searchQuery: '',
    stories: getDefaultStories(),
    currentStoryId: null,
    arenaStoryId: null,
    preselectedPublishCategory: 'original',
    editRawData: null
  };

  var lightboxState = {
    context: null,
    currentIndex: 0,
    scale: 1,
    bubbleCtrl: null,
    touchStartX: null
  };

  function getStoryById(id) {
    for (var i = 0; i < state.stories.length; i += 1) {
      if (state.stories[i].id === id) return state.stories[i];
    }
    return null;
  }

  function updateGlobalStarHeader() {
    var total = Progress.getGlobalStarCount(state.stories);
    var settingsStarEl = document.getElementById('settings-star-count');
    if (settingsStarEl) settingsStarEl.textContent = String(total);
  }

  function syncHeaderSearchInput() {
    var inp = document.getElementById('header-search-input');
    var clearBtn = document.getElementById('header-search-clear');
    if (inp && inp.value !== state.searchQuery) {
      inp.value = state.searchQuery;
    }
    if (clearBtn) {
      clearBtn.hidden = !(state.searchQuery && state.searchQuery.length > 0);
    }
  }

  function syncSettingsDialogUi() {
    var theme = Extras.getTheme();
    var dayBtn = document.getElementById('settings-theme-day');
    var nightBtn = document.getElementById('settings-theme-night');
    if (dayBtn) dayBtn.classList.toggle('is-active', theme === 'day');
    if (nightBtn) nightBtn.classList.toggle('is-active', theme === 'night');

    var fontScale = Extras.getFontScale();
    var fontLabel = document.getElementById('settings-font-label');
    if (fontLabel) fontLabel.textContent = Math.round(fontScale * 100) + '%';

    var decBtn = document.getElementById('settings-font-dec');
    var incBtn = document.getElementById('settings-font-inc');
    var scales = Extras.FONT_SCALES || [0.85, 0.95, 1, 1.1, 1.2];
    if (decBtn) decBtn.disabled = fontScale <= scales[0];
    if (incBtn) incBtn.disabled = fontScale >= scales[scales.length - 1];

    var sfxOn = Audio.isSfxEnabled();
    var sfxBtn = document.getElementById('settings-sfx-toggle');
    if (sfxBtn) {
      sfxBtn.textContent = sfxOn ? '🔊 Đang bật' : '🔇 Đang tắt';
      sfxBtn.classList.toggle('btn-mint', sfxOn);
      sfxBtn.classList.toggle('btn-secondary', !sfxOn);
    }

    var bgmOn = Audio.isBgmPlaying();
    var bgmBtn = document.getElementById('settings-bgm-toggle');
    if (bgmBtn) {
      bgmBtn.textContent = bgmOn ? '🔊 Đang bật' : '🎵 Đang tắt';
      bgmBtn.classList.toggle('btn-mint', bgmOn);
      bgmBtn.classList.toggle('btn-secondary', !bgmOn);
    }

    var volPct = Math.round(Audio.getBgmVolume() * 100);
    var volRange = document.getElementById('settings-bgm-volume');
    var volLabel = document.getElementById('settings-bgm-vol-label');
    if (volRange) volRange.value = String(volPct);
    if (volLabel) volLabel.textContent = volPct + '%';

    updateGlobalStarHeader();
  }

  async function reloadStories() {
    try {
      var customStories = await DB.getAllCustomStories();
      state.stories = getDefaultStories().concat(customStories);
    } catch (err) {
      state.stories = getDefaultStories();
      Helpers.showToast('Không thể đọc truyện tự đăng từ IndexedDB.', 'error');
    }
    updateGlobalStarHeader();
  }

  /* ==================== LIGHTBOX (ZOOM + CHUYỂN TRANG TRỰC TIẾP) ==================== */
  function destroyLightboxBubbles() {
    if (lightboxState.bubbleCtrl) {
      try {
        lightboxState.bubbleCtrl.destroy();
      } catch (e) {}
      lightboxState.bubbleCtrl = null;
    }
    var stageInner = document.getElementById('lightbox-stage-inner');
    if (stageInner) {
      var oldLayer = stageInner.querySelector('.bubble-layer');
      if (oldLayer && oldLayer.parentNode) oldLayer.parentNode.removeChild(oldLayer);
    }
  }

  function applyLightboxScale() {
    var wrap = document.getElementById('lightbox-media-wrap');
    var label = document.getElementById('lightbox-zoom-label');
    if (wrap) wrap.style.transform = 'scale(' + lightboxState.scale.toFixed(2) + ')';
    if (label) label.textContent = Math.round(lightboxState.scale * 100) + '%';
  }

  function renderLightboxSlide(idx, withFlipSound) {
    var img = document.getElementById('lightbox-img');
    var titleEl = document.getElementById('lightbox-title');
    var counterEl = document.getElementById('lightbox-page-counter');
    var stageInner = document.getElementById('lightbox-stage-inner');
    var prevSide = document.getElementById('lightbox-nav-prev');
    var nextSide = document.getElementById('lightbox-nav-next');
    var prevTop = document.getElementById('lightbox-prev-top');
    var nextTop = document.getElementById('lightbox-next-top');
    var toggleBubblesBtn = document.getElementById('lightbox-toggle-bubbles');
    var viewport = document.getElementById('lightbox-viewport');
    if (!img) return;

    destroyLightboxBubbles();
    lightboxState.scale = 1;
    applyLightboxScale();
    if (viewport) {
      viewport.scrollTop = 0;
      viewport.scrollLeft = 0;
    }

    var ctx = lightboxState.context;
    if (ctx && Array.isArray(ctx.pages) && ctx.pages.length > 0) {
      var clampedIdx = Math.min(Math.max(0, idx), ctx.pages.length - 1);
      lightboxState.currentIndex = clampedIdx;
      ctx.currentIndex = clampedIdx;
      var page = ctx.pages[clampedIdx];

      img.src = page.url || '';
      img.alt = page.title || '';
      if (titleEl) titleEl.textContent = page.title || 'Xem chi tiết trang truyện';

      var totalContent = Math.max(0, ctx.pages.length - 1);
      var counterText = clampedIdx === 0 ? 'Ảnh bìa' : ('Trang ' + clampedIdx + ' / ' + totalContent);
      if (counterEl) {
        counterEl.hidden = false;
        counterEl.textContent = counterText;
      }

      var hasMulti = ctx.pages.length > 1;
      var atStart = clampedIdx <= 0;
      var atEnd = clampedIdx >= ctx.pages.length - 1;
      if (prevSide) { prevSide.hidden = !hasMulti; prevSide.disabled = atStart; }
      if (nextSide) { nextSide.hidden = !hasMulti; nextSide.disabled = atEnd; }
      if (prevTop) { prevTop.hidden = !hasMulti; prevTop.disabled = atStart; }
      if (nextTop) { nextTop.hidden = !hasMulti; nextTop.disabled = atEnd; }

      var hasPageBubbles = Boolean(
        ctx.isDynamicBubbles &&
        BubbleLayer &&
        stageInner &&
        Array.isArray(page.bubbles) &&
        page.bubbles.length > 0
      );

      if (hasPageBubbles) {
        lightboxState.bubbleCtrl = BubbleLayer.mount(stageInner, page.bubbles, {
          storyId: ctx.storyId || '',
          initialRevealAll: true,
          initialHidden: Boolean(ctx.bubblesHidden)
        });
        if (toggleBubblesBtn) {
          toggleBubblesBtn.hidden = false;
          toggleBubblesBtn.textContent = ctx.bubblesHidden ? '👁️ Hiện bong bóng' : '👁️ Ẩn bong bóng';
        }
      } else if (toggleBubblesBtn) {
        toggleBubblesBtn.hidden = true;
      }

      if (withFlipSound) {
        Audio.playPageFlip();
        if (typeof ctx.onPageChange === 'function') {
          ctx.onPageChange(clampedIdx);
        }
      }
      return;
    }

    // Chế độ xem ảnh đơn lẻ (ảnh minh họa câu hỏi...)
    if (counterEl) counterEl.hidden = true;
    if (prevSide) prevSide.hidden = true;
    if (nextSide) nextSide.hidden = true;
    if (prevTop) prevTop.hidden = true;
    if (nextTop) nextTop.hidden = true;
    if (toggleBubblesBtn) toggleBubblesBtn.hidden = true;
  }

  function stepLightboxPage(delta) {
    var ctx = lightboxState.context;
    if (!ctx || !Array.isArray(ctx.pages) || !ctx.pages.length) return;
    var nextIdx = lightboxState.currentIndex + delta;
    if (nextIdx < 0 || nextIdx >= ctx.pages.length) return;
    renderLightboxSlide(nextIdx, true);
  }

  function openLightbox(src, title, navContext) {
    var dialog = document.getElementById('lightbox-dialog');
    var img = document.getElementById('lightbox-img');
    var titleEl = document.getElementById('lightbox-title');
    if (!dialog || !img) return;

    lightboxState.context = navContext && Array.isArray(navContext.pages) && navContext.pages.length
      ? navContext
      : null;

    if (typeof dialog.showModal === 'function' && !dialog.open) {
      dialog.showModal();
    }

    if (lightboxState.context) {
      var startIdx = typeof lightboxState.context.currentIndex === 'number'
        ? lightboxState.context.currentIndex
        : 0;
      renderLightboxSlide(startIdx, false);
    } else {
      destroyLightboxBubbles();
      lightboxState.scale = 1;
      applyLightboxScale();
      img.src = src || '';
      img.alt = title || '';
      if (titleEl) titleEl.textContent = title || 'Xem chi tiết trang truyện';
      renderLightboxSlide(0, false);
    }
  }

  function openAchievementsModal() {
    var dialog = document.getElementById('achievements-dialog');
    var mount = document.getElementById('achievements-list-mount');
    var gardenMount = document.getElementById('garden-dialog-mount');
    if (!dialog || !mount) return;

    if (gardenMount && GardenWidget) {
      gardenMount.innerHTML = GardenWidget.renderFullShowcase(state.stories);
    }

    var esc = Helpers.escapeHtml;
    var list = Extras.getAchievements(state.stories);
    mount.innerHTML = list.map(function (a) {
      return (
        '<div class="achievement-tile' + (a.unlocked ? ' is-unlocked' : '') + '">' +
          '<div class="achievement-icon">' + esc(a.icon) + '</div>' +
          '<h3 style="font-size:1rem;">' + esc(a.title) + '</h3>' +
          '<p style="font-size:0.84rem;color:var(--ink-muted);">' + esc(a.desc) + '</p>' +
          '<span class="badge ' + (a.unlocked ? 'badge--mint' : 'badge--sky') + '" style="margin-top:auto;width:fit-content;">' +
            (a.unlocked ? '✅ ' : '🔒 ') + esc(a.progressText) +
          '</span>' +
        '</div>'
      );
    }).join('');

    if (typeof dialog.showModal === 'function') dialog.showModal();
  }

  function renderCurrentView() {
    var root = document.getElementById('app-root');
    if (!root) return;

    ReaderView.cleanup();
    ArenaView.cleanup();
    if (state.view !== 'publish') {
      PublishView.cleanup();
    }

    updateGlobalStarHeader();
    syncHeaderSearchInput();

    if (state.view === 'reader') {
      var story = getStoryById(state.currentStoryId);
      if (!story) {
        state.view = 'library';
        renderCurrentView();
        return;
      }
      ReaderView.render(root, story, {
        onBack: function () {
          state.view = 'library';
          renderCurrentView();
          global.scrollTo({ top: 0, behavior: 'smooth' });
        },
        onStatsChanged: updateGlobalStarHeader,
        onOpenLightbox: openLightbox,
        onOpenArena: function (storyId) {
          state.arenaStoryId = storyId;
          state.view = 'arena';
          renderCurrentView();
          global.scrollTo({ top: 0, behavior: 'smooth' });
        }
      });
      return;
    }

    if (state.view === 'arena') {
      ArenaView.render(root, state.stories, state.arenaStoryId, {
        onBack: function () {
          state.view = 'library';
          renderCurrentView();
          global.scrollTo({ top: 0, behavior: 'smooth' });
        },
        onOpenLightbox: openLightbox
      });
      return;
    }

    if (state.view === 'listening' && ListeningView) {
      ListeningView.render(root, {
        onBack: function () {
          state.view = 'library';
          renderCurrentView();
          global.scrollTo({ top: 0, behavior: 'smooth' });
        },
        onActivity: function () {
          Extras.markListeningUsed();
          updateGlobalStarHeader();
        }
      });
      return;
    }

    if (state.view === 'publish') {
      PublishView.render(root, state.preselectedPublishCategory, {
        onCancel: function () {
          state.editRawData = null;
          state.view = 'library';
          renderCurrentView();
          global.scrollTo({ top: 0, behavior: 'smooth' });
        },
        onPublished: async function () {
          state.editRawData = null;
          await reloadStories();
          state.view = 'library';
          renderCurrentView();
          global.scrollTo({ top: 0, behavior: 'smooth' });
        }
      }, state.editRawData);
      return;
    }

    LibraryView.render(root, state, {
      onSearchChange: function (q) {
        state.searchQuery = q;
        renderCurrentView();
      },
      onOpenStory: function (storyId) {
        state.currentStoryId = storyId;
        state.view = 'reader';
        renderCurrentView();
        global.scrollTo({ top: 0, behavior: 'smooth' });
      },
      onOpenArena: function (storyId) {
        state.arenaStoryId = storyId || null;
        state.view = 'arena';
        renderCurrentView();
        global.scrollTo({ top: 0, behavior: 'smooth' });
      },
      onGoListening: function () {
        state.view = 'listening';
        renderCurrentView();
        global.scrollTo({ top: 0, behavior: 'smooth' });
      },
      onOpenAchievements: openAchievementsModal,
      onGoPublish: function (catId) {
        state.editRawData = null;
        state.preselectedPublishCategory = catId || 'original';
        state.view = 'publish';
        renderCurrentView();
        global.scrollTo({ top: 0, behavior: 'smooth' });
      },
      onEditStory: async function (storyId) {
        try {
          var raw = await DB.getRawCustomStoryForEdit(storyId);
          if (!raw) {
            Helpers.showToast('Không tìm thấy dữ liệu truyện để sửa.', 'error');
            return;
          }
          state.editRawData = raw;
          state.view = 'publish';
          renderCurrentView();
          global.scrollTo({ top: 0, behavior: 'smooth' });
        } catch (err) {
          Helpers.showToast('Không thể tải dữ liệu truyện để chỉnh sửa.', 'error');
        }
      },
      onDeleteStory: async function (storyId) {
        var target = getStoryById(storyId);
        if (!target || !target.isCustom) return;
        var ok = await Helpers.confirmDialog({
          title: 'Xóa truyện tự đăng',
          message: 'Bạn có chắc muốn xóa truyện "' + target.title + '" khỏi trình duyệt không? Hành động này không thể hoàn tác.',
          confirmText: 'Xóa truyện',
          danger: true
        });
        if (!ok) return;
        try {
          await DB.deleteCustomStory(storyId);
          Progress.resetStoryProgress(storyId);
          await reloadStories();
          renderCurrentView();
          Helpers.showToast('Đã xóa truyện "' + target.title + '".', 'info');
        } catch (err) {
          Helpers.showToast('Không thể xóa truyện.', 'error');
        }
      }
    });
  }

  function enableBackdropClose(dialog) {
    if (!dialog) return;
    dialog.addEventListener('click', function (e) {
      if (e.target === dialog && dialog.open) {
        dialog.close();
      }
    });
  }

  function setupNavigationAndModals() {
    var brandBtn = document.getElementById('nav-brand-btn');
    var headerSearchInput = document.getElementById('header-search-input');
    var headerSearchClear = document.getElementById('header-search-clear');
    var settingsBtn = document.getElementById('nav-settings-btn');

    var settingsDialog = document.getElementById('settings-dialog');
    var settingsClose = document.getElementById('settings-dialog-close');
    var settingsDone = document.getElementById('settings-dialog-done');
    var themeDayBtn = document.getElementById('settings-theme-day');
    var themeNightBtn = document.getElementById('settings-theme-night');
    var fontDecBtn = document.getElementById('settings-font-dec');
    var fontIncBtn = document.getElementById('settings-font-inc');
    var fontResetBtn = document.getElementById('settings-font-reset');
    var sfxToggleBtn = document.getElementById('settings-sfx-toggle');
    var bgmToggleBtn = document.getElementById('settings-bgm-toggle');
    var bgmVolInput = document.getElementById('settings-bgm-volume');
    var openAchBtn = document.getElementById('settings-open-achievements');
    var openSafetyBtn = document.getElementById('settings-open-safety');

    var backupDialog = document.getElementById('backup-dialog');
    var backupClose = document.getElementById('backup-dialog-close');
    var backupDone = document.getElementById('backup-dialog-done');
    var exportBtn = document.getElementById('btn-export-json');
    var importInput = document.getElementById('input-import-json');

    var achDialog = document.getElementById('achievements-dialog');
    var achClose = document.getElementById('achievements-dialog-close');
    var achDone = document.getElementById('achievements-dialog-done');
    var resetAllDemoBtn = document.getElementById('btn-reset-all-demo');

    var safetyDialog = document.getElementById('safety-dialog');
    var safetyClose = document.getElementById('safety-dialog-close');
    var safetyDone = document.getElementById('safety-dialog-done');

    var lbDialog = document.getElementById('lightbox-dialog');
    var lbIn = document.getElementById('lightbox-zoom-in');
    var lbOut = document.getElementById('lightbox-zoom-out');
    var lbReset = document.getElementById('lightbox-zoom-reset');
    var lbClose = document.getElementById('lightbox-close');
    var lbPrevSide = document.getElementById('lightbox-nav-prev');
    var lbNextSide = document.getElementById('lightbox-nav-next');
    var lbPrevTop = document.getElementById('lightbox-prev-top');
    var lbNextTop = document.getElementById('lightbox-next-top');
    var lbToggleBubbles = document.getElementById('lightbox-toggle-bubbles');
    var lbStage = document.getElementById('lightbox-stage');
    var lbImg = document.getElementById('lightbox-img');

    if (lbImg) {
      lbImg.addEventListener('load', function () {
        if (lightboxState.bubbleCtrl && typeof lightboxState.bubbleCtrl.relayout === 'function') {
          lightboxState.bubbleCtrl.relayout();
        }
      });
    }

    function goLibrary() {
      state.editRawData = null;
      state.view = 'library';
      renderCurrentView();
      global.scrollTo({ top: 0, behavior: 'smooth' });
    }

    if (brandBtn) brandBtn.addEventListener('click', goLibrary);

    if (headerSearchInput) {
      headerSearchInput.addEventListener('input', function () {
        state.searchQuery = headerSearchInput.value || '';
        if (headerSearchClear) {
          headerSearchClear.hidden = state.searchQuery.length === 0;
        }
        if (state.view !== 'library') {
          state.editRawData = null;
          state.view = 'library';
        }
        renderCurrentView();
      });
    }

    if (headerSearchClear) {
      headerSearchClear.addEventListener('click', function () {
        state.searchQuery = '';
        if (headerSearchInput) headerSearchInput.value = '';
        headerSearchClear.hidden = true;
        if (state.view !== 'library') {
          state.view = 'library';
        }
        renderCurrentView();
        if (headerSearchInput) headerSearchInput.focus();
      });
    }

    // Settings Modal
    if (settingsBtn && settingsDialog) {
      settingsBtn.addEventListener('click', function () {
        syncSettingsDialogUi();
        if (typeof settingsDialog.showModal === 'function') settingsDialog.showModal();
      });
    }
    if (settingsClose && settingsDialog) settingsClose.addEventListener('click', function () { settingsDialog.close(); });
    if (settingsDone && settingsDialog) settingsDone.addEventListener('click', function () { settingsDialog.close(); });
    enableBackdropClose(settingsDialog);

    if (themeDayBtn) {
      themeDayBtn.addEventListener('click', function () {
        Extras.applyTheme('day');
        syncSettingsDialogUi();
        Helpers.showToast('☀️ Đã chọn chế độ Sáng tươi vui', 'info');
      });
    }
    if (themeNightBtn) {
      themeNightBtn.addEventListener('click', function () {
        Extras.applyTheme('night');
        syncSettingsDialogUi();
        Helpers.showToast('🌙 Đã bật chế độ Tối dịu mắt', 'info');
      });
    }

    if (fontDecBtn) {
      fontDecBtn.addEventListener('click', function () {
        Extras.stepFontScale(-1);
        syncSettingsDialogUi();
      });
    }
    if (fontIncBtn) {
      fontIncBtn.addEventListener('click', function () {
        Extras.stepFontScale(1);
        syncSettingsDialogUi();
      });
    }
    if (fontResetBtn) {
      fontResetBtn.addEventListener('click', function () {
        Extras.resetFontScale();
        syncSettingsDialogUi();
        Helpers.showToast('🔠 Đã đặt lại cỡ chữ mặc định (100%)', 'info');
      });
    }

    if (sfxToggleBtn) {
      sfxToggleBtn.addEventListener('click', function () {
        var on = Audio.toggleSfx();
        if (on) Audio.playPageFlip();
        syncSettingsDialogUi();
      });
    }

    if (bgmToggleBtn) {
      bgmToggleBtn.addEventListener('click', function () {
        var on = Audio.toggleBgm();
        syncSettingsDialogUi();
        Helpers.showToast(on ? '🎵 Đã bật nhạc nền đọc truyện' : '🔇 Đã tắt nhạc nền', 'info');
      });
    }

    if (bgmVolInput) {
      bgmVolInput.addEventListener('input', function () {
        Audio.setBgmVolume(Number(bgmVolInput.value) / 100);
        syncSettingsDialogUi();
      });
    }

    Audio.onChange(function () {
      if (settingsDialog && settingsDialog.open) {
        syncSettingsDialogUi();
      }
    });

    if (openAchBtn) {
      openAchBtn.addEventListener('click', function () {
        if (settingsDialog && settingsDialog.open) settingsDialog.close();
        openAchievementsModal();
      });
    }

    if (openSafetyBtn && safetyDialog) {
      openSafetyBtn.addEventListener('click', function () {
        if (settingsDialog && settingsDialog.open) settingsDialog.close();
        safetyDialog.showModal();
      });
    }

    if (achClose && achDialog) achClose.addEventListener('click', function () { achDialog.close(); });
    if (achDone && achDialog) achDone.addEventListener('click', function () { achDialog.close(); });
    enableBackdropClose(achDialog);

    if (resetAllDemoBtn) {
      resetAllDemoBtn.addEventListener('click', async function () {
        if (achDialog && achDialog.open) achDialog.close();
        var ok = await Helpers.confirmDialog({
          title: 'Reset toàn bộ điểm & đáp án',
          message: 'Thao tác này sẽ đưa toàn bộ đáp án câu hỏi, điểm sao, huy hiệu và đánh dấu trang về 0 để Ban Giám Khảo chấm điểm từ đầu (các truyện tự đăng vẫn được giữ nguyên). Bạn đồng ý chứ?',
          confirmText: '🔄 Reset về 0',
          danger: true
        });
        if (!ok) return;
        Progress.resetAllProgress();
        Extras.resetAllActivity();
        updateGlobalStarHeader();
        renderCurrentView();
        Helpers.showToast('🔄 Đã đưa toàn bộ điểm sao, đáp án & huy hiệu về 0!', 'success');
      });
    }

    if (safetyClose && safetyDialog) safetyClose.addEventListener('click', function () { safetyDialog.close(); });
    if (safetyDone && safetyDialog) safetyDone.addEventListener('click', function () { safetyDialog.close(); });
    enableBackdropClose(safetyDialog);

    // Lightbox events
    if (lbIn) lbIn.addEventListener('click', function () { lightboxState.scale = Math.min(2.6, lightboxState.scale + 0.25); applyLightboxScale(); });
    if (lbOut) lbOut.addEventListener('click', function () { lightboxState.scale = Math.max(0.6, lightboxState.scale - 0.25); applyLightboxScale(); });
    if (lbReset) lbReset.addEventListener('click', function () { lightboxState.scale = 1; applyLightboxScale(); });
    if (lbClose && lbDialog) lbClose.addEventListener('click', function () { lbDialog.close(); });
    if (lbDialog) {
      lbDialog.addEventListener('close', function () {
        destroyLightboxBubbles();
        lightboxState.context = null;
      });
      enableBackdropClose(lbDialog);
    }

    if (lbPrevSide) lbPrevSide.addEventListener('click', function () { stepLightboxPage(-1); });
    if (lbNextSide) lbNextSide.addEventListener('click', function () { stepLightboxPage(1); });
    if (lbPrevTop) lbPrevTop.addEventListener('click', function () { stepLightboxPage(-1); });
    if (lbNextTop) lbNextTop.addEventListener('click', function () { stepLightboxPage(1); });

    if (lbToggleBubbles) {
      lbToggleBubbles.addEventListener('click', function () {
        var ctx = lightboxState.context;
        if (!ctx || !lightboxState.bubbleCtrl) return;
        var nextHidden = !ctx.bubblesHidden;
        ctx.bubblesHidden = nextHidden;
        lightboxState.bubbleCtrl.setHidden(nextHidden);
        lbToggleBubbles.textContent = nextHidden ? '👁️ Hiện bong bóng' : '👁️ Ẩn bong bóng';
        if (typeof ctx.onToggleBubbles === 'function') {
          ctx.onToggleBubbles(nextHidden);
        }
      });
    }

    if (lbStage) {
      lbStage.addEventListener('touchstart', function (e) {
        if (e.touches && e.touches[0]) lightboxState.touchStartX = e.touches[0].clientX;
      }, { passive: true });
      lbStage.addEventListener('touchend', function (e) {
        if (lightboxState.touchStartX === null || !e.changedTouches || !e.changedTouches[0]) return;
        var dx = e.changedTouches[0].clientX - lightboxState.touchStartX;
        lightboxState.touchStartX = null;
        if (lightboxState.scale <= 1.05 && Math.abs(dx) > 55) {
          stepLightboxPage(dx < 0 ? 1 : -1);
        }
      }, { passive: true });
    }

    global.addEventListener('keydown', function (e) {
      if (!lbDialog || !lbDialog.open || !lightboxState.context) return;
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        stepLightboxPage(1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        stepLightboxPage(-1);
      }
    });

    if (backupClose && backupDialog) backupClose.addEventListener('click', function () { backupDialog.close(); });
    if (backupDone && backupDialog) backupDone.addEventListener('click', function () { backupDialog.close(); });
    enableBackdropClose(backupDialog);

    if (exportBtn) {
      exportBtn.addEventListener('click', async function () {
        try {
          var res = await DB.exportAllCustomStoriesAsJson();
          if (res.empty) {
            Helpers.showToast('Bạn chưa có truyện tự đăng nào để xuất sao lưu!', 'info');
          } else {
            Helpers.showToast('Đã xuất thành công ' + res.count + ' truyện tự đăng!', 'success');
          }
        } catch (err) {
          Helpers.showToast('Lỗi khi xuất file sao lưu JSON.', 'error');
        }
      });
    }

    if (importInput) {
      importInput.addEventListener('change', async function (e) {
        var file = e.target.files && e.target.files[0];
        if (!file) return;
        try {
          var count = await DB.importCustomStoriesFromJson(file);
          await reloadStories();
          if (backupDialog && backupDialog.open) backupDialog.close();
          state.view = 'library';
          renderCurrentView();
          Helpers.showToast('Đã nhập thành công ' + count + ' truyện từ file sao lưu!', 'success');
        } catch (err) {
          Helpers.showToast('Lỗi nhập file JSON: ' + (err && err.message ? err.message : 'File không hợp lệ'), 'error');
        } finally {
          importInput.value = '';
        }
      });
    }
  }

  async function bootstrap() {
    Extras.applyTheme(Extras.getTheme());
    Extras.applyFontScale(Extras.getFontScale());
    Stickers.renderBackgroundStickers(document.getElementById('bg-sticker-layer'));
    setupNavigationAndModals();
    await DB.init();
    await reloadStories();
    renderCurrentView();
  }

  StoryApp.App = {
    openLightbox: openLightbox
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootstrap);
  } else {
    bootstrap();
  }
})(window);
