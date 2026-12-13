(function (global) {
  'use strict';

  var StoryApp = (global.StoryApp = global.StoryApp || {});

  var CATEGORIES = [
    { id: 'all', label: 'Tất cả truyện', icon: '📚', color: 'sky' },
    { id: 'life-skills', label: 'Kỹ năng sống & Bảo vệ bản thân', icon: '🛡️', color: 'mint' },
    { id: 'stem', label: 'Khoa học & Khám phá (STEM)', icon: '🔬', color: 'sky' },
    { id: 'teen-life', label: 'Tâm lý tuổi teen & Tình bạn', icon: '💛', color: 'sun' },
    { id: 'original', label: 'Truyện sáng tác mới', icon: '✨', color: 'coral' }
  ];

  var DIALOGUE_MODES = {
    'dynamic-bubbles': {
      id: 'dynamic-bubbles',
      label: 'Bong bóng chat tương tác',
      shortLabel: 'Bong bóng chat',
      icon: '💬',
      badgeClass: 'badge--lavender'
    },
    'baked-image': {
      id: 'baked-image',
      label: 'Ảnh có sẵn thoại',
      shortLabel: 'Ảnh có sẵn thoại',
      icon: '🖼️',
      badgeClass: 'badge--sun'
    }
  };

  function normalizeDialogueMode(storyOrMode) {
    var mode = typeof storyOrMode === 'string'
      ? storyOrMode
      : (storyOrMode && storyOrMode.dialogueMode);
    return mode === 'dynamic-bubbles' ? 'dynamic-bubbles' : 'baked-image';
  }

  function getDialogueModeInfo(storyOrMode) {
    var mode = normalizeDialogueMode(storyOrMode);
    return DIALOGUE_MODES[mode];
  }

  function getCategoryInfo(categoryId) {
    for (var i = 0; i < CATEGORIES.length; i += 1) {
      if (CATEGORIES[i].id === categoryId) return CATEGORIES[i];
    }
    return { id: categoryId || 'original', label: 'Truyện sáng tác mới', icon: '✨', color: 'coral' };
  }

  function encodeImagePath(pathStr) {
    var clean = String(pathStr || '').replace(/\\/g, '/').replace(/^\/+/, '');
    if (typeof clean.normalize === 'function') {
      clean = clean.normalize('NFC');
    }
    var encoded = clean.split('/').map(function (seg) {
      return encodeURIComponent(seg);
    }).join('/');
    return 'images/' + encoded;
  }

  function stripVietnameseTones(str) {
    return String(str || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .replace(/Đ/g, 'D')
      .toLowerCase();
  }

  function isCoverFilename(name) {
    var base = stripVietnameseTones(name);
    return /^bia\b/.test(base) || base.indexOf('bia -') === 0 || base.indexOf('bia-') === 0;
  }

  /**
   * Sắp xếp tự nhiên tên file ảnh tiếng Việt (ưu tiên bìa -00, sau đó trang -1, trang-01, trang-2...)
   */
  function naturalSortFiles(items) {
    var arr = Array.prototype.slice.call(items || []);
    return arr.sort(function (a, b) {
      var nameA = typeof a === 'string' ? a : (a && a.name) || '';
      var nameB = typeof b === 'string' ? b : (b && b.name) || '';
      var coverA = isCoverFilename(nameA);
      var coverB = isCoverFilename(nameB);
      if (coverA && !coverB) return -1;
      if (!coverA && coverB) return 1;
      return nameA.localeCompare(nameB, 'vi', { numeric: true, sensitivity: 'base' });
    });
  }

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  /**
   * Xáo trộn mảng bằng Fisher-Yates, đảm bảo khác thứ tự ban đầu nếu mảng có >= 2 phần tử.
   */
  function shuffleNotEqual(arr) {
    var copy = Array.prototype.slice.call(arr || []);
    if (copy.length <= 1) return copy;

    var sameAsOriginal = true;
    var guard = 0;
    while (sameAsOriginal && guard < 12) {
      guard += 1;
      for (var i = copy.length - 1; i > 0; i -= 1) {
        var j = Math.floor(Math.random() * (i + 1));
        var tmp = copy[i];
        copy[i] = copy[j];
        copy[j] = tmp;
      }
      sameAsOriginal = copy.every(function (item, idx) {
        return item === arr[idx];
      });
    }

    if (sameAsOriginal && copy.length >= 2) {
      var first = copy[0];
      copy[0] = copy[1];
      copy[1] = first;
    }
    return copy;
  }

  function showToast(message, type) {
    var container = document.getElementById('toast-container');
    if (!container) return;

    var toast = document.createElement('div');
    toast.className = 'toast toast--' + (type || 'info');
    toast.textContent = message;
    container.appendChild(toast);

    setTimeout(function () {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(8px)';
      toast.style.transition = 'opacity 0.25s ease, transform 0.25s ease';
      setTimeout(function () {
        if (toast.parentNode) toast.parentNode.removeChild(toast);
      }, 260);
    }, 3200);
  }

  function confirmDialog(options) {
    var opts = options || {};
    var dialog = document.getElementById('confirm-dialog');
    var titleEl = document.getElementById('confirm-dialog-title');
    var msgEl = document.getElementById('confirm-dialog-message');
    var okBtn = document.getElementById('confirm-dialog-ok');
    var cancelBtn = document.getElementById('confirm-dialog-cancel');
    var closeBtn = document.getElementById('confirm-dialog-close');

    if (!dialog || typeof dialog.showModal !== 'function') {
      return Promise.resolve(global.confirm(opts.message || 'Bạn có chắc chắn muốn thực hiện?'));
    }

    titleEl.textContent = opts.title || 'Xác nhận';
    msgEl.textContent = opts.message || '';
    okBtn.textContent = opts.confirmText || 'Xác nhận';
    okBtn.className = 'btn ' + (opts.danger ? 'btn-coral' : 'btn-primary');

    return new Promise(function (resolve) {
      var settled = false;

      function finish(result) {
        if (settled) return;
        settled = true;
        okBtn.removeEventListener('click', onOk);
        cancelBtn.removeEventListener('click', onCancel);
        closeBtn.removeEventListener('click', onCancel);
        dialog.removeEventListener('cancel', onCancel);
        if (dialog.open) dialog.close();
        resolve(result);
      }

      function onOk() { finish(true); }
      function onCancel() { finish(false); }

      okBtn.addEventListener('click', onOk);
      cancelBtn.addEventListener('click', onCancel);
      closeBtn.addEventListener('click', onCancel);
      dialog.addEventListener('cancel', onCancel);
      dialog.showModal();
    });
  }

  StoryApp.Helpers = {
    CATEGORIES: CATEGORIES,
    DIALOGUE_MODES: DIALOGUE_MODES,
    normalizeDialogueMode: normalizeDialogueMode,
    getDialogueModeInfo: getDialogueModeInfo,
    getCategoryInfo: getCategoryInfo,
    encodeImagePath: encodeImagePath,
    naturalSortFiles: naturalSortFiles,
    escapeHtml: escapeHtml,
    shuffleNotEqual: shuffleNotEqual,
    showToast: showToast,
    confirmDialog: confirmDialog
  };
})(window);
