(function (global) {
  'use strict';

  var StoryApp = (global.StoryApp = global.StoryApp || {});
  var Helpers = StoryApp.Helpers;
  var BubbleLayer = StoryApp.BubbleLayer;

  var TAIL_OPTIONS = [
    { value: 'bottom-left', label: 'Dưới - Trái ↙' },
    { value: 'bottom-right', label: 'Dưới - Phải ↘' },
    { value: 'top-left', label: 'Trên - Trái ↖' },
    { value: 'top-right', label: 'Trên - Phải ↗' },
    { value: 'left', label: 'Bên Trái ←' },
    { value: 'right', label: 'Bên Phải →' },
    { value: 'none', label: 'Không đuôi' }
  ];

  var TYPE_OPTIONS = [
    { value: 'speech', label: '💬 Nói thường' },
    { value: 'thought', label: '💭 Suy nghĩ' },
    { value: 'narration', label: '📜 Dẫn chuyện' }
  ];

  function clamp(num, min, max) {
    return Math.min(max, Math.max(min, num));
  }

  function round1(num) {
    return Math.round(num * 10) / 10;
  }

  /**
   * Trình biên tập bong bóng chat trực quan cho truyện Loại 1 (click để thêm, kéo-thả để đặt vị trí).
   */
  function render(mountEl, pageItems, callbacks) {
    if (!mountEl) return;
    var esc = Helpers.escapeHtml;
    var cb = callbacks || {};

    if (!Array.isArray(pageItems) || pageItems.length === 0) {
      mountEl.innerHTML =
        '<div class="empty-state-compact">' +
          '<span>💬 Hãy tải lên các ảnh trang truyện ở Bước 2 trước, sau đó bạn có thể click trực tiếp lên từng trang để gắn bong bóng chat!</span>' +
        '</div>';
      return;
    }

    var activePageIdx = 0;
    var selectedBubbleId = null;
    var previewTimer = null;

    function stopPreview() {
      if (previewTimer) {
        clearInterval(previewTimer);
        previewTimer = null;
      }
    }

    function getActivePage() {
      if (activePageIdx < 0 || activePageIdx >= pageItems.length) {
        activePageIdx = 0;
      }
      var page = pageItems[activePageIdx];
      if (!Array.isArray(page.bubbles)) {
        page.bubbles = [];
      }
      return page;
    }

    function normalizeOrders(bubbles) {
      bubbles.sort(function (a, b) {
        return (a.order || 0) - (b.order || 0);
      });
      for (var i = 0; i < bubbles.length; i += 1) {
        bubbles[i].order = i + 1;
      }
    }

    function findSelectedBubble(bubbles) {
      for (var i = 0; i < bubbles.length; i += 1) {
        if (bubbles[i].id === selectedBubbleId) return bubbles[i];
      }
      return null;
    }

    function notifyChanged() {
      if (typeof cb.onChange === 'function') {
        cb.onChange();
      }
    }

    function renderEditor(focusTextField) {
      stopPreview();
      var page = getActivePage();
      normalizeOrders(page.bubbles);

      if (page.bubbles.length > 0 && !findSelectedBubble(page.bubbles)) {
        selectedBubbleId = page.bubbles[0].id;
      } else if (page.bubbles.length === 0) {
        selectedBubbleId = null;
      }
      var selected = findSelectedBubble(page.bubbles);

      var pageTabsHtml = pageItems.map(function (pi, idx) {
        var bCount = Array.isArray(pi.bubbles) ? pi.bubbles.length : 0;
        var activeCls = idx === activePageIdx ? ' is-active' : '';
        return (
          '<button type="button" class="bubble-editor-page-tab' + activeCls + '" data-be-page="' + idx + '">' +
            '<img class="bubble-editor-page-thumb" src="' + esc(pi.previewUrl) + '" alt="">' +
            '<div style="text-align:left;">' +
              '<div style="font-size:0.82rem;font-weight:700;">' + esc(pi.title || ('Trang ' + (idx + 1))) + '</div>' +
              '<div style="font-size:0.74rem;color:var(--ink-muted);">💬 ' + bCount + ' thoại</div>' +
            '</div>' +
          '</button>'
        );
      }).join('');

      var inspectorHtml = '';
      if (selected) {
        var selIdx = page.bubbles.indexOf(selected);
        inspectorHtml =
          '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">' +
            '<strong style="font-size:0.95rem;">💬 Chỉnh bong bóng #' + (selIdx + 1) + '</strong>' +
            '<div style="display:flex;gap:6px;">' +
              '<button type="button" class="btn btn-secondary btn-sm" id="be-order-up" title="Hiện sớm hơn"' + (selIdx === 0 ? ' disabled' : '') + '>↑</button>' +
              '<button type="button" class="btn btn-secondary btn-sm" id="be-order-down" title="Hiện muộn hơn"' + (selIdx === page.bubbles.length - 1 ? ' disabled' : '') + '>↓</button>' +
              '<button type="button" class="btn btn-coral btn-sm" id="be-delete-bubble" title="Xóa bong bóng này">🗑️</button>' +
            '</div>' +
          '</div>' +
          '<div class="form-field">' +
            '<label for="be-type">Kiểu bong bóng</label>' +
            '<select id="be-type" class="form-select">' +
              TYPE_OPTIONS.map(function (opt) {
                return '<option value="' + opt.value + '"' + (selected.type === opt.value ? ' selected' : '') + '>' + esc(opt.label) + '</option>';
              }).join('') +
            '</select>' +
          '</div>' +
          (selected.type !== 'narration'
            ? '<div class="form-field">' +
                '<label for="be-speaker">Tên nhân vật (tùy chọn)</label>' +
                '<input type="text" id="be-speaker" class="form-input" value="' + esc(selected.speaker || '') + '" placeholder="Ví dụ: Vy, Cô Lan, Minh...">' +
              '</div>'
            : '') +
          '<div class="form-field">' +
            '<label for="be-text">Nội dung lời thoại</label>' +
            '<textarea id="be-text" rows="3" class="form-textarea" placeholder="Nhập lời thoại hoặc lời dẫn...">' + esc(selected.text || '') + '</textarea>' +
          '</div>' +
          (selected.type !== 'narration'
            ? '<div class="form-field">' +
                '<label for="be-tail">Hướng đuôi bong bóng</label>' +
                '<select id="be-tail" class="form-select">' +
                  TAIL_OPTIONS.map(function (opt) {
                    return '<option value="' + opt.value + '"' + (selected.tail === opt.value ? ' selected' : '') + '>' + esc(opt.label) + '</option>';
                  }).join('') +
                '</select>' +
              '</div>'
            : '') +
          '<div class="form-field">' +
            '<label for="be-width">Độ rộng tối đa: <span id="be-width-val">' + Math.round(selected.maxWidth || 34) + '%</span></label>' +
            '<input type="range" id="be-width" min="20" max="55" step="1" value="' + Math.round(selected.maxWidth || 34) + '">' +
          '</div>' +
          '<div style="font-size:0.78rem;color:var(--ink-muted);" id="be-coords-label">' +
            '📍 Vị trí: X = ' + selected.x + '% • Y = ' + selected.y + '% (kéo bong bóng trên ảnh để chỉnh)' +
          '</div>';
      } else {
        inspectorHtml =
          '<div style="padding:12px;border-radius:var(--radius-sm);background:var(--surface);border:1.5px dashed var(--border-soft);font-size:0.86rem;color:var(--ink-muted);">' +
            '👆 <strong>Click vào vị trí bất kỳ trên ảnh trang truyện bên trái</strong> để gắn bong bóng chat mới tại đúng vị trí đó!' +
          '</div>';
      }

      var listHtml = page.bubbles.length
        ? '<div class="bubble-list-chips">' +
            page.bubbles.map(function (b, idx) {
              var activeCls = b.id === selectedBubbleId ? ' is-selected' : '';
              var label = (b.speaker && b.type !== 'narration' ? b.speaker + ': ' : '') + (b.text || '(Chưa có chữ)');
              return (
                '<button type="button" class="bubble-list-item' + activeCls + '" data-be-select="' + esc(b.id) + '">' +
                  '<span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;"><strong>#' + (idx + 1) + '</strong> ' + esc(label) + '</span>' +
                  '<span style="font-size:0.75rem;color:var(--ink-subtle);flex-shrink:0;">' + esc(b.type) + '</span>' +
                '</button>'
              );
            }).join('') +
          '</div>'
        : '';

      mountEl.innerHTML =
        '<div class="bubble-editor-pages" aria-label="Chọn trang để gắn bong bóng">' + pageTabsHtml + '</div>' +
        '<div class="bubble-editor-layout">' +
          '<div class="bubble-editor-stage-wrap">' +
            '<div class="bubble-editor-stage-bar">' +
              '<span>🎯 Click lên ảnh để thêm bóng • Kéo bong bóng để chỉnh vị trí</span>' +
              '<div style="display:flex;gap:6px;flex-wrap:wrap;">' +
                '<button type="button" class="btn btn-secondary btn-sm" id="be-add-center">+ Thêm nhanh ở giữa</button>' +
                '<button type="button" class="btn btn-mint btn-sm" id="be-preview-rhythm"' + (page.bubbles.length === 0 ? ' disabled' : '') + '>▶ Xem thử nhịp thoại</button>' +
              '</div>' +
            '</div>' +
            '<div class="bubble-editor-canvas">' +
              '<div class="comic-stage-inner" id="be-stage-inner">' +
                '<img src="' + esc(page.previewUrl) + '" alt="' + esc(page.title) + '" draggable="false">' +
                '<div class="bubble-layer" id="be-bubble-layer"></div>' +
              '</div>' +
            '</div>' +
          '</div>' +
          '<div class="bubble-inspector">' +
            inspectorHtml +
            (listHtml ? '<div><div style="font-size:0.8rem;font-weight:700;margin-bottom:6px;color:var(--ink-muted);">Danh sách thoại trang này:</div>' + listHtml + '</div>' : '') +
          '</div>' +
        '</div>';

      var layerEl = mountEl.querySelector('#be-bubble-layer');
      var stageEl = mountEl.querySelector('#be-stage-inner');

      function renderEditableBubblesOnly() {
        layerEl.innerHTML = '';
        for (var i = 0; i < page.bubbles.length; i += 1) {
          var b = page.bubbles[i];
          var bEl = BubbleLayer.createBubbleElement(b, {
            editable: true,
            selected: b.id === selectedBubbleId,
            displayOrder: i + 1,
            index: i
          });
          bindBubbleDrag(bEl, b);
          layerEl.appendChild(bEl);
        }
      }

      function bindBubbleDrag(bEl, bubbleObj) {
        var dragging = false;
        var moved = false;
        var startX = 0;
        var startY = 0;
        var origBX = bubbleObj.x;
        var origBY = bubbleObj.y;

        bEl.addEventListener('pointerdown', function (e) {
          e.stopPropagation();
          dragging = true;
          moved = false;
          startX = e.clientX;
          startY = e.clientY;
          origBX = bubbleObj.x;
          origBY = bubbleObj.y;
          if (typeof bEl.setPointerCapture === 'function') {
            try { bEl.setPointerCapture(e.pointerId); } catch (err) {}
          }
          bEl.classList.add('is-dragging');
        });

        bEl.addEventListener('pointermove', function (e) {
          if (!dragging) return;
          var dx = e.clientX - startX;
          var dy = e.clientY - startY;
          if (!moved && Math.abs(dx) + Math.abs(dy) < 4) return;
          moved = true;

          var rect = stageEl.getBoundingClientRect();
          if (!rect.width || !rect.height) return;
          var nextX = round1(clamp(origBX + (dx / rect.width) * 100, 6, 94));
          var nextY = round1(clamp(origBY + (dy / rect.height) * 100, 6, 94));
          bubbleObj.x = nextX;
          bubbleObj.y = nextY;
          bEl.style.setProperty('--bx', nextX + '%');
          bEl.style.setProperty('--by', nextY + '%');

          var coordsEl = mountEl.querySelector('#be-coords-label');
          if (coordsEl && selectedBubbleId === bubbleObj.id) {
            coordsEl.textContent = '📍 Vị trí: X = ' + nextX + '% • Y = ' + nextY + '% (kéo bong bóng trên ảnh để chỉnh)';
          }
        });

        function endDrag(e) {
          if (!dragging) return;
          dragging = false;
          bEl.classList.remove('is-dragging');
          if (typeof bEl.releasePointerCapture === 'function') {
            try { bEl.releasePointerCapture(e.pointerId); } catch (err) {}
          }
          if (selectedBubbleId !== bubbleObj.id) {
            selectedBubbleId = bubbleObj.id;
            renderEditor(false);
          } else if (moved) {
            notifyChanged();
          }
        }

        bEl.addEventListener('pointerup', endDrag);
        bEl.addEventListener('pointercancel', endDrag);
      }

      renderEditableBubblesOnly();

      // Click vào vùng trống trên ảnh để thêm bong bóng mới tại đúng tọa độ
      stageEl.addEventListener('click', function (e) {
        if (e.target.closest('.comic-bubble')) return;
        var rect = stageEl.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        var x = round1(clamp(((e.clientX - rect.left) / rect.width) * 100, 8, 92));
        var y = round1(clamp(((e.clientY - rect.top) / rect.height) * 100, 8, 92));
        var newBubble = {
          id: 'b-' + Date.now() + '-' + Math.random().toString(36).slice(2, 5),
          order: page.bubbles.length + 1,
          type: 'speech',
          speaker: '',
          text: 'Lời thoại mới...',
          x: x,
          y: y,
          tail: y > 55 ? 'top-left' : 'bottom-left',
          maxWidth: 34
        };
        page.bubbles.push(newBubble);
        selectedBubbleId = newBubble.id;
        notifyChanged();
        renderEditor(true);
      });

      var addCenterBtn = mountEl.querySelector('#be-add-center');
      if (addCenterBtn) {
        addCenterBtn.addEventListener('click', function () {
          var newBubble = {
            id: 'b-' + Date.now() + '-' + Math.random().toString(36).slice(2, 5),
            order: page.bubbles.length + 1,
            type: 'speech',
            speaker: '',
            text: 'Lời thoại mới...',
            x: 50,
            y: 30,
            tail: 'bottom-left',
            maxWidth: 34
          };
          page.bubbles.push(newBubble);
          selectedBubbleId = newBubble.id;
          notifyChanged();
          renderEditor(true);
        });
      }

      var previewBtn = mountEl.querySelector('#be-preview-rhythm');
      if (previewBtn) {
        previewBtn.addEventListener('click', function () {
          stopPreview();
          var els = Array.prototype.slice.call(layerEl.querySelectorAll('.comic-bubble'));
          if (!els.length) return;
          els.forEach(function (el) {
            el.classList.remove('is-visible');
            el.classList.add('is-hidden');
          });
          var step = 0;
          function revealNext() {
            if (step >= els.length) {
              stopPreview();
              return;
            }
            els[step].classList.remove('is-hidden');
            els[step].classList.add('is-visible');
            step += 1;
          }
          revealNext();
          previewTimer = setInterval(revealNext, 850);
        });
      }

      mountEl.querySelectorAll('[data-be-page]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          activePageIdx = parseInt(btn.getAttribute('data-be-page'), 10) || 0;
          selectedBubbleId = null;
          renderEditor(false);
        });
      });

      mountEl.querySelectorAll('[data-be-select]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          selectedBubbleId = btn.getAttribute('data-be-select');
          renderEditor(false);
        });
      });

      // Inspector bindings
      if (selected) {
        var typeEl = mountEl.querySelector('#be-type');
        var speakerEl = mountEl.querySelector('#be-speaker');
        var textEl = mountEl.querySelector('#be-text');
        var tailEl = mountEl.querySelector('#be-tail');
        var widthEl = mountEl.querySelector('#be-width');
        var widthValEl = mountEl.querySelector('#be-width-val');
        var upBtn = mountEl.querySelector('#be-order-up');
        var downBtn = mountEl.querySelector('#be-order-down');
        var delBtn = mountEl.querySelector('#be-delete-bubble');

        if (typeEl) {
          typeEl.addEventListener('change', function () {
            selected.type = typeEl.value;
            if (selected.type === 'narration') selected.tail = 'none';
            else if (selected.tail === 'none') selected.tail = 'bottom-left';
            notifyChanged();
            renderEditor(false);
          });
        }
        if (speakerEl) {
          speakerEl.addEventListener('input', function () {
            selected.speaker = speakerEl.value;
            renderEditableBubblesOnly();
            notifyChanged();
          });
        }
        if (textEl) {
          textEl.addEventListener('input', function () {
            selected.text = textEl.value;
            renderEditableBubblesOnly();
            notifyChanged();
          });
          if (focusTextField) {
            textEl.focus();
            textEl.select();
          }
        }
        if (tailEl) {
          tailEl.addEventListener('change', function () {
            selected.tail = tailEl.value;
            renderEditableBubblesOnly();
            notifyChanged();
          });
        }
        if (widthEl) {
          widthEl.addEventListener('input', function () {
            selected.maxWidth = parseInt(widthEl.value, 10) || 34;
            if (widthValEl) widthValEl.textContent = selected.maxWidth + '%';
            renderEditableBubblesOnly();
            notifyChanged();
          });
        }
        if (upBtn) {
          upBtn.addEventListener('click', function () {
            var idx = page.bubbles.indexOf(selected);
            if (idx > 0) {
              var tmp = page.bubbles[idx];
              page.bubbles[idx] = page.bubbles[idx - 1];
              page.bubbles[idx - 1] = tmp;
              for (var k = 0; k < page.bubbles.length; k += 1) page.bubbles[k].order = k + 1;
              notifyChanged();
              renderEditor(false);
            }
          });
        }
        if (downBtn) {
          downBtn.addEventListener('click', function () {
            var idx = page.bubbles.indexOf(selected);
            if (idx >= 0 && idx < page.bubbles.length - 1) {
              var tmp = page.bubbles[idx];
              page.bubbles[idx] = page.bubbles[idx + 1];
              page.bubbles[idx + 1] = tmp;
              for (var k = 0; k < page.bubbles.length; k += 1) page.bubbles[k].order = k + 1;
              notifyChanged();
              renderEditor(false);
            }
          });
        }
        if (delBtn) {
          delBtn.addEventListener('click', function () {
            var idx = page.bubbles.indexOf(selected);
            if (idx >= 0) {
              page.bubbles.splice(idx, 1);
              selectedBubbleId = null;
              notifyChanged();
              renderEditor(false);
            }
          });
        }
      }
    }

    renderEditor(false);
  }

  StoryApp.BubbleEditor = {
    render: render
  };
})(window);
