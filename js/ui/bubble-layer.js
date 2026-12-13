(function (global) {
  'use strict';

  var StoryApp = (global.StoryApp = global.StoryApp || {});
  var Helpers = StoryApp.Helpers;
  var Audio = StoryApp.Audio;

  var OVERRIDES_KEY = 'storyapp_bubble_overrides_v1';

  var ALLOWED_TYPES = { speech: true, thought: true, narration: true };
  var ALLOWED_TAILS = {
    'bottom-left': true,
    'bottom-right': true,
    'top-left': true,
    'top-right': true,
    left: true,
    right: true,
    none: true
  };

  function clamp(num, min, max) {
    var n = Number(num);
    if (!isFinite(n)) return min;
    return Math.min(max, Math.max(min, n));
  }

  function round1(num) {
    return Math.round(num * 10) / 10;
  }

  function readAllOverrides() {
    try {
      var raw = global.localStorage.getItem(OVERRIDES_KEY);
      if (!raw) return {};
      var parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch (e) {
      return {};
    }
  }

  function writeAllOverrides(map) {
    try {
      global.localStorage.setItem(OVERRIDES_KEY, JSON.stringify(map || {}));
    } catch (e) {}
  }

  function getSavedPositions(storyId) {
    if (!storyId) return {};
    var all = readAllOverrides();
    var entry = all[storyId];
    return entry && typeof entry === 'object' ? entry : {};
  }

  function saveBubblePosition(storyId, bubbleId, x, y) {
    if (!storyId || !bubbleId) return;
    var all = readAllOverrides();
    if (!all[storyId] || typeof all[storyId] !== 'object') {
      all[storyId] = {};
    }
    all[storyId][bubbleId] = {
      x: round1(clamp(x, 6, 94)),
      y: round1(clamp(y, 6, 94))
    };
    writeAllOverrides(all);
  }

  function clearSavedPositions(storyId) {
    if (!storyId) return;
    var all = readAllOverrides();
    if (all[storyId]) {
      delete all[storyId];
      writeAllOverrides(all);
    }
  }

  function normalizeBubble(bubble, idx) {
    var b = bubble || {};
    var type = ALLOWED_TYPES[b.type] ? b.type : 'speech';
    var tail = type === 'narration' ? 'none' : (ALLOWED_TAILS[b.tail] ? b.tail : 'bottom-left');
    return {
      id: b.id || ('b-' + (idx + 1)),
      order: typeof b.order === 'number' ? b.order : (idx + 1),
      type: type,
      speaker: String(b.speaker || '').trim(),
      text: String(b.text || ''),
      x: clamp(b.x != null ? b.x : 50, 6, 94),
      y: clamp(b.y != null ? b.y : 25, 6, 94),
      tail: tail,
      maxWidth: clamp(b.maxWidth != null ? b.maxWidth : 34, 18, 60)
    };
  }

  function createBubbleElement(bubble, options) {
    var opts = options || {};
    var esc = Helpers.escapeHtml;
    var norm = normalizeBubble(bubble, opts.index || 0);

    var el = document.createElement('div');
    el.className = 'comic-bubble comic-bubble--' + norm.type + ' tail-' + norm.tail;
    el.setAttribute('data-bubble-id', norm.id);
    if (opts.editable) {
      el.classList.add('comic-bubble--editable');
    }
    if (opts.selected) {
      el.classList.add('is-selected');
    }

    el.style.setProperty('--bx', norm.x + '%');
    el.style.setProperty('--by', norm.y + '%');
    el.style.setProperty('--bw', norm.maxWidth + '%');

    var html = '';
    if (opts.editable) {
      html += '<span class="comic-bubble-order">' + esc(opts.displayOrder != null ? opts.displayOrder : norm.order) + '</span>';
    }
    if (norm.speaker && norm.type !== 'narration') {
      html += '<span class="comic-bubble-speaker">' + esc(norm.speaker) + '</span>';
    }
    var safeText = esc(norm.text || '').replace(/\r?\n/g, '<br>');
    html += '<span class="comic-bubble-text">' + (safeText || '...') + '</span>';

    el.innerHTML = html;
    return el;
  }

  /**
   * Gắn lớp bong bóng động lên .comic-stage-inner cho truyện Loại 1.
   */
  function mount(stageInnerEl, bubbles, options) {
    if (!stageInnerEl) return null;
    var opts = options || {};
    var storyId = opts.storyId || '';
    var savedPosMap = getSavedPositions(storyId);

    var existing = stageInnerEl.querySelector('.bubble-layer');
    if (existing && existing.parentNode) {
      existing.parentNode.removeChild(existing);
    }

    var sorted = (bubbles || [])
      .map(function (b, idx) {
        var norm = normalizeBubble(b, idx);
        var override = savedPosMap[norm.id];
        if (override && typeof override.x === 'number' && typeof override.y === 'number') {
          norm.x = clamp(override.x, 6, 94);
          norm.y = clamp(override.y, 6, 94);
        }
        return norm;
      })
      .sort(function (a, b) {
        return a.order - b.order;
      });

    var layer = document.createElement('div');
    layer.className = 'bubble-layer';
    if (opts.initialHidden) {
      layer.classList.add('is-all-hidden');
    }

    var total = sorted.length;
    var revealedCount = opts.initialRevealAll ? total : (total > 0 ? 1 : 0);
    var isHidden = Boolean(opts.initialHidden);
    var isAdjusting = false;
    var bubbleEls = [];
    var baseCoords = sorted.map(function (b) { return { x: b.x, y: b.y }; });
    var stageImg = stageInnerEl.querySelector('img');
    var relayoutRaf = null;

    function attachAdjustDrag(bEl, normObj) {
      var dragging = false;
      var moved = false;
      var startX = 0;
      var startY = 0;
      var origBX = normObj.x;
      var origBY = normObj.y;

      bEl.addEventListener('pointerdown', function (e) {
        if (!isAdjusting) return;
        e.stopPropagation();
        e.preventDefault();
        dragging = true;
        moved = false;
        startX = e.clientX;
        startY = e.clientY;
        origBX = normObj.x;
        origBY = normObj.y;
        if (typeof bEl.setPointerCapture === 'function') {
          try { bEl.setPointerCapture(e.pointerId); } catch (err) {}
        }
        bEl.classList.add('is-dragging');
      });

      bEl.addEventListener('pointermove', function (e) {
        if (!dragging || !isAdjusting) return;
        var dx = e.clientX - startX;
        var dy = e.clientY - startY;
        if (!moved && Math.abs(dx) + Math.abs(dy) < 3) return;
        moved = true;

        var rect = stageInnerEl.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        var nextX = round1(clamp(origBX + (dx / rect.width) * 100, 6, 94));
        var nextY = round1(clamp(origBY + (dy / rect.height) * 100, 6, 94));
        normObj.x = nextX;
        normObj.y = nextY;
        bEl.style.setProperty('--bx', nextX + '%');
        bEl.style.setProperty('--by', nextY + '%');
      });

      function endDrag(e) {
        if (!dragging) return;
        dragging = false;
        bEl.classList.remove('is-dragging');
        if (typeof bEl.releasePointerCapture === 'function') {
          try { bEl.releasePointerCapture(e.pointerId); } catch (err) {}
        }
        if (moved && storyId) {
          saveBubblePosition(storyId, normObj.id, normObj.x, normObj.y);
          if (typeof opts.onPositionSaved === 'function') {
            opts.onPositionSaved(normObj);
          }
        }
      }

      bEl.addEventListener('pointerup', endDrag);
      bEl.addEventListener('pointercancel', endDrag);
      bEl.addEventListener('click', function (e) {
        if (isAdjusting) e.stopPropagation();
      });
    }

    for (var i = 0; i < sorted.length; i += 1) {
      var bEl = createBubbleElement(sorted[i], { index: i });
      attachAdjustDrag(bEl, sorted[i]);
      layer.appendChild(bEl);
      bubbleEls.push(bEl);
    }

    stageInnerEl.appendChild(layer);

    function syncVisibility() {
      layer.classList.toggle('is-all-hidden', isHidden);
      layer.classList.toggle('is-adjusting', isAdjusting);
      for (var j = 0; j < bubbleEls.length; j += 1) {
        var visible = j < revealedCount;
        bubbleEls[j].classList.toggle('is-visible', visible);
        bubbleEls[j].classList.toggle('is-hidden', !visible);
      }
      if (typeof opts.onStateChange === 'function') {
        opts.onStateChange(getState());
      }
    }

    function getState() {
      return {
        total: total,
        revealedCount: revealedCount,
        isHidden: isHidden,
        isAllRevealed: revealedCount >= total,
        isAdjusting: isAdjusting
      };
    }

    function next() {
      if (isAdjusting) return false;
      if (isHidden) {
        isHidden = false;
        syncVisibility();
        return true;
      }
      if (revealedCount >= total) {
        return false;
      }
      revealedCount += 1;
      if (Audio && typeof Audio.playBubblePop === 'function') {
        Audio.playBubblePop();
      }
      syncVisibility();
      return true;
    }

    function revealAll() {
      isHidden = false;
      revealedCount = total;
      if (Audio && typeof Audio.playBubblePop === 'function') {
        Audio.playBubblePop();
      }
      syncVisibility();
    }

    function reset() {
      isHidden = false;
      revealedCount = total > 0 ? 1 : 0;
      if (Audio && typeof Audio.playBubblePop === 'function') {
        Audio.playBubblePop();
      }
      syncVisibility();
    }

    function toggleHidden() {
      isHidden = !isHidden;
      syncVisibility();
      return isHidden;
    }

    function setHidden(val) {
      isHidden = Boolean(val);
      syncVisibility();
    }

    function setAdjustMode(enabled) {
      isAdjusting = Boolean(enabled);
      if (isAdjusting) {
        isHidden = false;
        revealedCount = total;
      }
      syncVisibility();
      return isAdjusting;
    }

    function relayout() {
      if (isAdjusting || !bubbleEls.length) return;
      var stageRect = stageInnerEl.getBoundingClientRect();
      if (stageRect.width < 40 || stageRect.height < 40) return;

      var pad = 6;
      var gap = 10;

      // Đặt lại về tọa độ gốc trước khi tính toán tránh chồng lấp
      for (var r = 0; r < bubbleEls.length; r += 1) {
        sorted[r].x = baseCoords[r].x;
        sorted[r].y = baseCoords[r].y;
        bubbleEls[r].style.setProperty('--bx', baseCoords[r].x + '%');
        bubbleEls[r].style.setProperty('--by', baseCoords[r].y + '%');
      }

      // Kẹp từng bong bóng nằm gọn trong khung ảnh
      for (var k = 0; k < bubbleEls.length; k += 1) {
        var el = bubbleEls[k];
        var box = el.getBoundingClientRect();
        if (!box.width || !box.height) continue;

        var cx = (sorted[k].x / 100) * stageRect.width;
        var cy = (sorted[k].y / 100) * stageRect.height;
        var halfW = box.width / 2;
        var halfH = box.height / 2;

        var minCx = halfW + pad;
        var maxCx = Math.max(minCx, stageRect.width - halfW - pad);
        var minCy = halfH + pad;
        var maxCy = Math.max(minCy, stageRect.height - halfH - pad);

        cx = Math.min(maxCx, Math.max(minCx, cx));
        cy = Math.min(maxCy, Math.max(minCy, cy));

        sorted[k].x = round1((cx / stageRect.width) * 100);
        sorted[k].y = round1((cy / stageRect.height) * 100);
        el.style.setProperty('--bx', sorted[k].x + '%');
        el.style.setProperty('--by', sorted[k].y + '%');
      }

      // Chống chồng lấp giữa các cặp bong bóng
      for (var i = 0; i < bubbleEls.length; i += 1) {
        for (var j = i + 1; j < bubbleEls.length; j += 1) {
          var elA = bubbleEls[i];
          var elB = bubbleEls[j];
          if (elA.classList.contains('is-hidden') || elB.classList.contains('is-hidden')) continue;
          var rA = elA.getBoundingClientRect();
          var rB = elB.getBoundingClientRect();
          if (!rA.width || !rB.width) continue;

          var overlapX = Math.min(rA.right, rB.right) - Math.max(rA.left, rB.left);
          var overlapY = Math.min(rA.bottom, rB.bottom) - Math.max(rA.top, rB.top);

          if (overlapX > -4 && overlapY > -gap) {
            var pushPx = overlapY + gap;
            var curByPx = (sorted[j].y / 100) * stageRect.height;
            var maxByPx = Math.max(rB.height / 2 + pad, stageRect.height - rB.height / 2 - pad);
            var nextByPx = Math.min(maxByPx, curByPx + pushPx);
            var applied = nextByPx - curByPx;

            if (applied > 0.5) {
              sorted[j].y = round1((nextByPx / stageRect.height) * 100);
              elB.style.setProperty('--by', sorted[j].y + '%');
            }

            var remaining = pushPx - applied;
            if (remaining > 0.5) {
              var curAyPx = (sorted[i].y / 100) * stageRect.height;
              var minAyPx = rA.height / 2 + pad;
              var nextAyPx = Math.max(minAyPx, curAyPx - remaining);
              sorted[i].y = round1((nextAyPx / stageRect.height) * 100);
              elA.style.setProperty('--by', sorted[i].y + '%');
            }
          }
        }
      }
    }

    function scheduleRelayout() {
      if (relayoutRaf) {
        cancelAnimationFrame(relayoutRaf);
      }
      relayoutRaf = requestAnimationFrame(function () {
        relayoutRaf = null;
        relayout();
      });
    }

    function onStageImgLoad() {
      scheduleRelayout();
    }

    function onWindowResize() {
      scheduleRelayout();
    }

    if (stageImg && !stageImg.complete) {
      stageImg.addEventListener('load', onStageImgLoad);
    }
    global.addEventListener('resize', onWindowResize);

    function destroy() {
      if (relayoutRaf) {
        cancelAnimationFrame(relayoutRaf);
        relayoutRaf = null;
      }
      if (stageImg) {
        stageImg.removeEventListener('load', onStageImgLoad);
      }
      global.removeEventListener('resize', onWindowResize);
      if (layer.parentNode) {
        layer.parentNode.removeChild(layer);
      }
    }

    syncVisibility();
    scheduleRelayout();

    return {
      next: next,
      revealAll: revealAll,
      reset: reset,
      toggleHidden: toggleHidden,
      setHidden: setHidden,
      setAdjustMode: setAdjustMode,
      relayout: scheduleRelayout,
      getState: getState,
      destroy: destroy
    };
  }

  StoryApp.BubbleLayer = {
    createBubbleElement: createBubbleElement,
    mount: mount,
    normalizeBubble: normalizeBubble,
    getSavedPositions: getSavedPositions,
    saveBubblePosition: saveBubblePosition,
    clearSavedPositions: clearSavedPositions
  };
})(window);
