(function (global) {
  'use strict';

  var StoryApp = (global.StoryApp = global.StoryApp || {});
  var Helpers = StoryApp.Helpers;
  var Audio = StoryApp.Audio;
  var Extras = StoryApp.Extras;
  var QuizWidget = StoryApp.QuizWidget;

  var activeTimer = null;
  var LETTERS = ['A', 'B', 'C', 'D'];

  function cleanup() {
    if (activeTimer) {
      clearInterval(activeTimer);
      activeTimer = null;
    }
  }

  function formatSeconds(sec) {
    var m = Math.floor(sec / 60);
    var s = sec % 60;
    return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s;
  }

  function render(container, storiesList, targetStoryId, handlers) {
    cleanup();
    var esc = Helpers.escapeHtml;

    var pool = [];
    var arenaTitle = 'Đấu Trường Kỹ Năng Tổng Hợp';
    (storiesList || []).forEach(function (story) {
      if (targetStoryId && story.id !== targetStoryId) return;
      if (targetStoryId && story.id === targetStoryId) arenaTitle = 'Đấu Trường: ' + story.title;
      (story.checkpoints || []).forEach(function (cp) {
        pool.push({ story: story, cp: cp });
      });
    });

    if (!pool.length) {
      container.innerHTML =
        '<div class="container arena-shell">' +
          '<div class="empty-state-card">' +
            '<h2>🎮 Đấu Trường Kỹ Năng</h2>' +
            '<p style="color:var(--ink-muted);">Hiện chưa có câu hỏi nào trong mục này để thi đấu.</p>' +
            '<button type="button" class="btn btn-primary" id="arena-empty-back">← Quay lại Thư viện</button>' +
          '</div>' +
        '</div>';
      container.querySelector('#arena-empty-back').addEventListener('click', handlers.onBack);
      return;
    }

    var currentIdx = 0;
    var score = 0;
    var correctCount = 0;
    var streak = 0;
    var maxStreak = 0;
    var elapsedSec = 0;
    var answered = false;
    var lastResultCorrect = false;
    var selectedMcq = null;
    var seqOrder = [];
    var seqChecked = null;
    var dragSrcIdx = null;
    var finished = false;

    function prepareQuestion() {
      answered = false;
      lastResultCorrect = false;
      selectedMcq = null;
      seqChecked = null;
      var entry = pool[currentIdx];
      if (entry && entry.cp.type === 'sequence') {
        seqOrder = Helpers.shuffleNotEqual(entry.cp.items || []);
      } else {
        seqOrder = [];
      }
    }

    function moveSeqItem(fromIdx, toIdx) {
      if (answered || fromIdx === toIdx || fromIdx < 0 || toIdx < 0 || fromIdx >= seqOrder.length || toIdx >= seqOrder.length) return;
      var it = seqOrder.splice(fromIdx, 1)[0];
      seqOrder.splice(toIdx, 0, it);
      renderView();
    }

    function updateTimerUi() {
      var timerEl = container.querySelector('#arena-timer-val');
      if (timerEl) timerEl.textContent = formatSeconds(elapsedSec);
    }

    activeTimer = setInterval(function () {
      if (!finished) {
        elapsedSec += 1;
        updateTimerUi();
      }
    }, 1000);

    function renderResultScreen() {
      cleanup();
      var accuracy = Math.round((correctCount / pool.length) * 100);
      var rankTitle = accuracy >= 85
        ? 'Siêu Anh Hùng Kỹ Năng'
        : (accuracy >= 50 ? 'Chiến Binh Dũng Cảm' : 'Tân Binh Triển Vọng');

      if (accuracy >= 50) {
        Audio.playFanfare();
        Extras.launchConfetti();
      }

      container.innerHTML =
        '<div class="container arena-shell">' +
          '<div class="celebration-card">' +
            '<div class="celebration-badge-icon">🏆🎮</div>' +
            '<span class="badge badge--mint" style="margin-bottom:8px;">Kết quả Đấu Trường Kỹ Năng</span>' +
            '<h1 class="celebration-title">' + esc(rankTitle) + '</h1>' +
            '<p class="celebration-desc">' +
              'Bạn trả lời đúng <strong>' + correctCount + '/' + pool.length + ' câu (' + accuracy + '%)</strong> • ' +
              'Tổng điểm: <strong>' + score + ' điểm</strong> • ' +
              'Combo cao nhất: <strong>🔥 x' + maxStreak + '</strong> • ' +
              'Thời gian: <strong>' + formatSeconds(elapsedSec) + '</strong>' +
            '</p>' +
            '<div class="certificate-box">' +
              '<input type="text" id="arena-cert-name" placeholder="Nhập họ tên bạn để tải Giấy Chứng Nhận...">' +
              '<button type="button" class="btn btn-mint btn-sm" id="arena-cert-btn">📜 Tải Giấy Chứng Nhận (.png)</button>' +
            '</div>' +
            '<div class="celebration-actions">' +
              '<button type="button" class="btn btn-sun" id="arena-replay-btn">🔄 Đấu lại từ đầu</button>' +
              '<button type="button" class="btn btn-primary" id="arena-back-btn">📚 Quay về Thư viện</button>' +
            '</div>' +
          '</div>' +
        '</div>';

      container.querySelector('#arena-cert-btn').addEventListener('click', function () {
        var inp = container.querySelector('#arena-cert-name');
        Extras.downloadCertificate({
          studentName: inp ? inp.value : '',
          storyTitle: arenaTitle,
          badgeTitle: rankTitle,
          stars: correctCount * 3,
          maxStars: pool.length * 3
        });
        Helpers.showToast('📜 Đã tải xuống Giấy Chứng Nhận Đấu Trường!', 'success');
      });

      container.querySelector('#arena-replay-btn').addEventListener('click', function () {
        render(container, storiesList, targetStoryId, handlers);
      });

      container.querySelector('#arena-back-btn').addEventListener('click', handlers.onBack);
    }

    function renderView() {
      if (finished) {
        renderResultScreen();
        return;
      }

      var entry = pool[currentIdx];
      var story = entry.story;
      var cp = entry.cp;

      var hudHtml =
        '<div class="arena-hud">' +
          '<div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">' +
            '<button type="button" class="btn btn-secondary btn-sm" id="arena-exit-btn">← Thoát đấu trường</button>' +
            '<strong style="font-family:var(--font-display);">🎮 ' + esc(arenaTitle) + '</strong>' +
          '</div>' +
          '<div class="arena-stats-pills">' +
            '<span class="badge badge--sky">Câu ' + (currentIdx + 1) + '/' + pool.length + '</span>' +
            '<span class="badge badge--sun">⏱️ <span id="arena-timer-val">' + formatSeconds(elapsedSec) + '</span></span>' +
            '<span class="badge badge--mint">🏆 ' + score + ' điểm</span>' +
            '<span class="badge badge--coral">🔥 Combo x' + streak + '</span>' +
          '</div>' +
        '</div>';

      var promptImgHtml = cp.imageUrl
        ? '<div class="quiz-prompt-image-wrap" data-zoom-src="' + esc(cp.imageUrl) + '" data-zoom-title="Hình minh họa"><img src="' + esc(cp.imageUrl) + '" alt="Minh họa câu hỏi"></div>'
        : '';

      var bodyHtml = '';
      if (cp.type === 'mcq') {
        bodyHtml =
          '<div class="mcq-grid" style="grid-template-columns:repeat(auto-fit,minmax(260px,1fr));">' +
            (cp.options || []).map(function (opt, idx) {
              var cls = 'mcq-option';
              if (answered) {
                if (idx === cp.correctIndex) cls += ' is-correct';
                else if (idx === selectedMcq) cls += ' is-wrong';
              }
              return (
                '<button type="button" class="' + cls + '" data-arena-mcq="' + idx + '"' + (answered ? ' disabled' : '') + '>' +
                  '<span class="mcq-letter">' + LETTERS[idx] + '</span>' +
                  '<span class="mcq-text">' + esc(opt) + '</span>' +
                '</button>'
              );
            }).join('') +
          '</div>';
      } else {
        bodyHtml =
          '<div class="sequence-grid">' +
            seqOrder.map(function (it, idx) {
              var thumb = QuizWidget.resolveSequenceThumbUrl(story, it);
              var cls = 'seq-item';
              var mark = '';
              if (seqChecked) {
                if (seqChecked[idx]) { cls += ' is-slot-correct'; mark = ' ✓'; }
                else { cls += ' is-slot-wrong'; mark = ' ✕'; }
              }
              return (
                '<div class="' + cls + '" draggable="' + (!answered ? 'true' : 'false') + '" data-arena-seq="' + idx + '">' +
                  '<div class="seq-item-top">' +
                    '<span class="seq-order-badge">Bước ' + (idx + 1) + mark + '</span>' +
                    '<div class="seq-controls">' +
                      '<button type="button" class="seq-move-btn" data-arena-up="' + idx + '"' + (answered || idx === 0 ? ' disabled' : '') + '>↑</button>' +
                      '<button type="button" class="seq-move-btn" data-arena-down="' + idx + '"' + (answered || idx === seqOrder.length - 1 ? ' disabled' : '') + '>↓</button>' +
                    '</div>' +
                  '</div>' +
                  '<div class="seq-thumb-wrap"><img src="' + esc(thumb) + '" alt="' + esc(it.caption || '') + '"></div>' +
                  '<div class="seq-caption">' + esc(it.caption || ('Hình ' + (idx + 1))) + '</div>' +
                '</div>'
              );
            }).join('') +
          '</div>' +
          (!answered
            ? '<div style="margin-top:14px;"><button type="button" class="btn btn-primary" id="arena-check-seq-btn">✅ Chốt đáp án thứ tự</button></div>'
            : '');
      }

      var feedbackHtml = '';
      if (answered) {
        var exp = cp.explanation || {};
        var correctLetter = cp.type === 'mcq' ? (LETTERS[cp.correctIndex] || '') : '';
        var correctOptionText = cp.type === 'mcq' && cp.options ? (cp.options[cp.correctIndex] || '') : '';
        var wrongReasonText = '';
        if (!lastResultCorrect && cp.type === 'mcq' && selectedMcq !== null) {
          var wReasons = Array.isArray(cp.wrongReasons) ? cp.wrongReasons : null;
          wrongReasonText = (wReasons && wReasons[selectedMcq])
            ? wReasons[selectedMcq]
            : 'Phương án này chưa phù hợp với nội dung và kỹ năng an toàn trong truyện.';
        }

        var decodeBlocksHtml = '';
        if (!lastResultCorrect && cp.type === 'mcq' && selectedMcq !== null) {
          decodeBlocksHtml +=
            '<div class="decode-block decode-block--wrong">' +
              '<strong>❌ Vì sao đáp án ' + esc(LETTERS[selectedMcq]) + ' chưa đúng?</strong>' +
              '<p>' + esc(wrongReasonText) + '</p>' +
            '</div>';
        }
        if (cp.type === 'mcq' && correctOptionText) {
          decodeBlocksHtml +=
            '<div class="decode-block decode-block--correct">' +
              '<strong>✅ Đáp án đúng: ' + esc(correctLetter) + '</strong>' +
              '<p>' + esc(correctOptionText) + '</p>' +
            '</div>';
        } else if (cp.type === 'sequence' && Array.isArray(cp.items) && cp.items.length) {
          var seqList = cp.items.map(function (it, idx) {
            return '<li><strong>Bước ' + (idx + 1) + ':</strong> ' + esc(it.caption || ('Hình ' + (idx + 1))) + '</li>';
          }).join('');
          decodeBlocksHtml +=
            '<div class="decode-block decode-block--correct">' +
              '<strong>✅ Thứ tự đúng:</strong>' +
              '<ol class="decode-seq-list">' + seqList + '</ol>' +
            '</div>';
        }
        decodeBlocksHtml +=
          '<div class="decode-block">' +
            '<strong>' + (cp.type === 'mcq' && correctLetter ? ('💡 Vì sao đáp án ' + esc(correctLetter) + ' là đúng?') : '💡 Giải thích') + '</strong>' +
            '<p>' + esc(exp.whyCorrect || exp.text || '') + '</p>' +
          '</div>';

        feedbackHtml =
          '<div class="quiz-feedback ' + (lastResultCorrect ? 'quiz-feedback--success' : 'quiz-feedback--error') + '">' +
            (lastResultCorrect
              ? ('<span>🎉 Chính xác! +100 điểm (+Combo)</span>')
              : ('<div class="quiz-feedback-reason">💡 <strong>Chưa đúng rồi!</strong> ' + esc(wrongReasonText || 'Hãy xem đáp án đúng và giải thích bên dưới nhé.') + '</div>')) +
            '<div class="quiz-feedback-actions">' +
              '<button type="button" class="btn btn-primary btn-sm" id="arena-next-btn">' +
                (currentIdx < pool.length - 1 ? 'Câu tiếp theo →' : 'Xem kết quả chung cuộc 🏆') +
              '</button>' +
            '</div>' +
          '</div>' +
          '<div class="decode-panel" style="margin-top:12px;">' +
            '<div class="decode-title"><span>🔓</span><span>' + esc(exp.decodeTitle || 'Giải thích nhanh') + '</span></div>' +
            '<div class="decode-blocks">' + decodeBlocksHtml + '</div>' +
          '</div>';
      }

      container.innerHTML =
        '<div class="container arena-shell">' +
          hudHtml +
          '<section class="quiz-card" style="margin-top:0;">' +
            '<div class="quiz-header">' +
              '<div class="quiz-title-group">' +
                '<span class="badge badge--lavender">📖 ' + esc(story.title) + '</span>' +
                '<span class="badge badge--sky">' + (cp.type === 'sequence' ? '🧩 Sắp xếp hình ảnh' : '🅰️ Trắc nghiệm ABCD') + '</span>' +
              '</div>' +
            '</div>' +
            '<p class="quiz-question">' + esc(cp.question) + '</p>' +
            promptImgHtml +
            bodyHtml +
            feedbackHtml +
          '</section>' +
        '</div>';

      // Bind
      container.querySelector('#arena-exit-btn').addEventListener('click', function () {
        cleanup();
        handlers.onBack();
      });

      container.querySelectorAll('[data-zoom-src]').forEach(function (el) {
        el.addEventListener('click', function () {
          if (typeof handlers.onOpenLightbox === 'function') {
            handlers.onOpenLightbox(el.getAttribute('data-zoom-src'), el.getAttribute('data-zoom-title'));
          }
        });
      });

      container.querySelectorAll('[data-arena-mcq]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          if (answered) return;
          selectedMcq = parseInt(btn.getAttribute('data-arena-mcq'), 10);
          answered = true;
          lastResultCorrect = selectedMcq === cp.correctIndex;
          if (lastResultCorrect) {
            correctCount += 1;
            streak += 1;
            if (streak > maxStreak) maxStreak = streak;
            score += 100 + (streak - 1) * 20;
            Audio.playCorrect();
          } else {
            streak = 0;
            Audio.playWrong();
          }
          renderView();
        });
      });

      container.querySelectorAll('[data-arena-up]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var i = parseInt(btn.getAttribute('data-arena-up'), 10);
          moveSeqItem(i, i - 1);
        });
      });

      container.querySelectorAll('[data-arena-down]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var i = parseInt(btn.getAttribute('data-arena-down'), 10);
          moveSeqItem(i, i + 1);
        });
      });

      container.querySelectorAll('.seq-item[draggable="true"]').forEach(function (el) {
        el.addEventListener('dragstart', function () {
          dragSrcIdx = parseInt(el.getAttribute('data-arena-seq'), 10);
          el.classList.add('is-dragging');
        });
        el.addEventListener('dragend', function () {
          el.classList.remove('is-dragging');
          dragSrcIdx = null;
        });
        el.addEventListener('dragover', function (e) { e.preventDefault(); el.classList.add('is-drop-target'); });
        el.addEventListener('dragleave', function () { el.classList.remove('is-drop-target'); });
        el.addEventListener('drop', function (e) {
          e.preventDefault();
          el.classList.remove('is-drop-target');
          var t = parseInt(el.getAttribute('data-arena-seq'), 10);
          if (dragSrcIdx !== null && dragSrcIdx !== t) moveSeqItem(dragSrcIdx, t);
        });
      });

      var checkSeqBtn = container.querySelector('#arena-check-seq-btn');
      if (checkSeqBtn) {
        checkSeqBtn.addEventListener('click', function () {
          var correctItems = cp.items || [];
          seqChecked = seqOrder.map(function (it, idx) {
            return correctItems[idx] && it.id === correctItems[idx].id;
          });
          answered = true;
          lastResultCorrect = seqChecked.every(Boolean);
          if (lastResultCorrect) {
            correctCount += 1;
            streak += 1;
            if (streak > maxStreak) maxStreak = streak;
            score += 120 + (streak - 1) * 20;
            Audio.playCorrect();
          } else {
            streak = 0;
            Audio.playWrong();
          }
          renderView();
        });
      }

      var nextBtn = container.querySelector('#arena-next-btn');
      if (nextBtn) {
        nextBtn.addEventListener('click', function () {
          if (currentIdx < pool.length - 1) {
            currentIdx += 1;
            prepareQuestion();
            renderView();
          } else {
            finished = true;
            renderResultScreen();
          }
        });
      }
    }

    prepareQuestion();
    renderView();
  }

  StoryApp.ArenaView = {
    render: render,
    cleanup: cleanup
  };
})(window);
