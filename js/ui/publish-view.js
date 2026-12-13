(function (global) {
  'use strict';

  var StoryApp = (global.StoryApp = global.StoryApp || {});
  var Helpers = StoryApp.Helpers;
  var Stickers = StoryApp.Stickers;
  var DB = StoryApp.DB;
  var BubbleEditor = StoryApp.BubbleEditor;

  var previewUrls = [];

  function revokePreviews() {
    for (var i = 0; i < previewUrls.length; i += 1) {
      try {
        URL.revokeObjectURL(previewUrls[i]);
      } catch (e) {}
    }
    previewUrls = [];
  }

  function makeUrl(blob) {
    var u = URL.createObjectURL(blob);
    previewUrls.push(u);
    return u;
  }

  function render(container, preselectedCategory, handlers, editRawData) {
    revokePreviews();
    var esc = Helpers.escapeHtml;
    var isEditMode = Boolean(editRawData && editRawData.storyMeta);
    var editMeta = isEditMode ? editRawData.storyMeta : null;

    var formState = {
      editingId: isEditMode ? editMeta.id : null,
      createdAt: isEditMode ? editMeta.createdAt : null,
      dialogueMode: isEditMode ? Helpers.normalizeDialogueMode(editMeta) : 'dynamic-bubbles',
      title: isEditMode ? (editMeta.title || '') : '',
      author: isEditMode ? (editMeta.author || '') : 'Học sinh / Giáo viên sáng tác',
      category: isEditMode
        ? (editMeta.category || 'original')
        : ((preselectedCategory && preselectedCategory !== 'all') ? preselectedCategory : 'original'),
      description: isEditMode ? (editMeta.description || '') : '',
      coverFile: isEditMode ? editRawData.coverBlob : null,
      coverFilename: isEditMode ? (editMeta.coverFilename || 'bìa.jpg') : '',
      coverPreviewUrl: (isEditMode && editRawData.coverBlob) ? makeUrl(editRawData.coverBlob) : '',
      pageItems: [],
      questions: []
    };

    if (isEditMode && Array.isArray(editRawData.pageItems)) {
      formState.pageItems = editRawData.pageItems.map(function (pi, idx) {
        return {
          uid: 'p-edit-' + idx + '-' + Math.random().toString(36).slice(2, 5),
          file: pi.blob,
          filename: pi.filename || ('trang-' + (idx + 1) + '.jpg'),
          title: pi.title || ('Trang ' + (idx + 1)),
          previewUrl: makeUrl(pi.blob),
          bubbles: Array.isArray(pi.bubbles) ? JSON.parse(JSON.stringify(pi.bubbles)) : []
        };
      });
    }

    if (isEditMode && Array.isArray(editMeta.checkpoints)) {
      var quizBlobs = editRawData.quizBlobs || new Map();
      formState.questions = editMeta.checkpoints.map(function (cp, idx) {
        if (cp.type === 'mcq') {
          var qMedia = cp.imageMediaKey ? quizBlobs.get(cp.imageMediaKey) : null;
          return {
            id: cp.id || ('q-edit-' + idx),
            type: 'mcq',
            pageIndex: cp.pageIndex || 1,
            question: cp.question || '',
            options: Array.isArray(cp.options) ? cp.options.slice(0, 4) : ['', '', '', ''],
            correctIndex: typeof cp.correctIndex === 'number' ? cp.correctIndex : 0,
            imageBlob: qMedia ? qMedia.blob : null,
            imageFilename: qMedia ? qMedia.filename : '',
            imageMediaKey: cp.imageMediaKey || '',
            imagePreviewUrl: qMedia ? makeUrl(qMedia.blob) : '',
            explanationText: (cp.explanation && (cp.explanation.whyCorrect || cp.explanation.text)) || ''
          };
        }

        var seqItems = (cp.items || []).map(function (it, sIdx) {
          var customMedia = it.customMediaKey ? quizBlobs.get(it.customMediaKey) : null;
          if (customMedia) {
            return {
              uid: 'si-' + Date.now() + '-' + sIdx + '-' + Math.random().toString(36).slice(2, 5),
              source: 'custom',
              customMediaKey: it.customMediaKey,
              blob: customMedia.blob,
              filename: customMedia.filename,
              previewUrl: makeUrl(customMedia.blob),
              caption: it.caption || ('Hình ' + (sIdx + 1))
            };
          }
          var pIdx = it.pageIndex || 1;
          var pageMatch = formState.pageItems[pIdx - 1];
          return {
            uid: 'si-' + Date.now() + '-' + sIdx + '-' + Math.random().toString(36).slice(2, 5),
            source: 'page',
            pageIndex: pIdx,
            previewUrl: pageMatch ? pageMatch.previewUrl : formState.coverPreviewUrl,
            caption: it.caption || ('Trang ' + pIdx)
          };
        });

        return {
          id: cp.id || ('q-edit-' + idx),
          type: 'sequence',
          pageIndex: cp.pageIndex || 1,
          question: cp.question || 'Hãy sắp xếp các hình ảnh sau theo đúng trình tự!',
          seqItems: seqItems,
          explanationText: (cp.explanation && (cp.explanation.whyCorrect || cp.explanation.text)) || ''
        };
      });
    }

    var realCategories = Helpers.CATEGORIES.filter(function (c) { return c.id !== 'all'; });

    function addMcqQuestion() {
      formState.questions.push({
        id: 'q-' + Date.now() + '-' + Math.random().toString(36).slice(2, 5),
        type: 'mcq',
        pageIndex: formState.pageItems.length > 0 ? formState.pageItems.length : 1,
        question: '',
        options: ['', '', '', ''],
        correctIndex: 0,
        imageBlob: null,
        imageFilename: '',
        imageMediaKey: '',
        imagePreviewUrl: '',
        explanationText: ''
      });
      renderQuestionsList();
    }

    function addSequenceQuestion() {
      formState.questions.push({
        id: 'q-' + Date.now() + '-' + Math.random().toString(36).slice(2, 5),
        type: 'sequence',
        pageIndex: formState.pageItems.length > 0 ? formState.pageItems.length : 1,
        question: 'Hãy sắp xếp các hình ảnh sau theo đúng trình tự diễn biến câu chuyện!',
        seqItems: [],
        explanationText: ''
      });
      renderQuestionsList();
    }

    function appendPageFiles(fileList) {
      var sorted = Helpers.naturalSortFiles(fileList);
      for (var i = 0; i < sorted.length; i += 1) {
        var f = sorted[i];
        if (!f || !f.type || f.type.indexOf('image/') !== 0) continue;
        formState.pageItems.push({
          uid: 'p-' + Date.now() + '-' + i + '-' + Math.random().toString(36).slice(2, 5),
          file: f,
          filename: f.name,
          title: 'Trang ' + (formState.pageItems.length + 1),
          previewUrl: makeUrl(f),
          bubbles: []
        });
      }
      renderPagesPreview();
      renderBubbleEditorSection();
      renderQuestionsList();
    }

    function appendCustomSeqFiles(qIdx, fileList) {
      var q = formState.questions[qIdx];
      if (!q) return;
      var sorted = Helpers.naturalSortFiles(fileList);
      for (var i = 0; i < sorted.length; i += 1) {
        if (q.seqItems.length >= 6) {
          Helpers.showToast('Mỗi câu sắp xếp tối đa 6 hình ảnh nhé!', 'info');
          break;
        }
        var f = sorted[i];
        if (!f || !f.type || f.type.indexOf('image/') !== 0) continue;
        var mediaKey = q.id + '-img-' + Date.now() + '-' + i + '-' + Math.random().toString(36).slice(2, 5);
        var cleanBase = f.name.replace(/\.[^.]+$/, '');
        q.seqItems.push({
          uid: 'si-' + Date.now() + '-' + i + '-' + Math.random().toString(36).slice(2, 5),
          source: 'custom',
          customMediaKey: mediaKey,
          blob: f,
          filename: f.name,
          previewUrl: makeUrl(f),
          caption: cleanBase || ('Bước ' + (q.seqItems.length + 1))
        });
      }
      renderQuestionsList();
    }

    function renderPagesPreview() {
      var mount = container.querySelector('#pages-preview-mount');
      if (!mount) return;

      if (!formState.pageItems.length) {
        mount.innerHTML = '<p style="color:var(--ink-subtle);margin-top:10px;font-size:0.9rem;">Chưa có trang nội dung nào được tải lên.</p>';
        return;
      }

      mount.innerHTML =
        '<div class="pages-preview-grid">' +
          formState.pageItems.map(function (item, idx) {
            var num = idx + 1;
            return (
              '<div class="page-thumb-card">' +
                '<img src="' + esc(item.previewUrl) + '" alt="Trang ' + num + '">' +
                '<strong style="font-size:0.84rem;">Trang ' + num + ' (' + esc(item.filename) + ')</strong>' +
                '<input type="text" class="form-input" style="padding:6px 8px;font-size:0.82rem;" data-page-title="' + idx + '" value="' + esc(item.title) + '" placeholder="Tiêu đề trang ' + num + '">' +
                '<div class="page-thumb-actions">' +
                  '<button type="button" class="seq-move-btn" data-page-up="' + idx + '"' + (idx === 0 ? ' disabled' : '') + ' title="Lên">↑</button>' +
                  '<button type="button" class="seq-move-btn" data-page-down="' + idx + '"' + (idx === formState.pageItems.length - 1 ? ' disabled' : '') + ' title="Xuống">↓</button>' +
                  '<button type="button" class="btn btn-ghost btn-sm" style="color:var(--coral-dark);padding:3px 8px;" data-page-remove="' + idx + '">Xóa</button>' +
                '</div>' +
              '</div>'
            );
          }).join('') +
        '</div>';

      mount.querySelectorAll('[data-page-title]').forEach(function (inp) {
        inp.addEventListener('input', function () {
          var idx = parseInt(inp.getAttribute('data-page-title'), 10);
          if (formState.pageItems[idx]) formState.pageItems[idx].title = inp.value;
        });
      });

      mount.querySelectorAll('[data-page-up]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var idx = parseInt(btn.getAttribute('data-page-up'), 10);
          if (idx > 0) {
            var tmp = formState.pageItems[idx];
            formState.pageItems[idx] = formState.pageItems[idx - 1];
            formState.pageItems[idx - 1] = tmp;
            renderPagesPreview();
            renderBubbleEditorSection();
            renderQuestionsList();
          }
        });
      });

      mount.querySelectorAll('[data-page-down]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var idx = parseInt(btn.getAttribute('data-page-down'), 10);
          if (idx < formState.pageItems.length - 1) {
            var tmp = formState.pageItems[idx];
            formState.pageItems[idx] = formState.pageItems[idx + 1];
            formState.pageItems[idx + 1] = tmp;
            renderPagesPreview();
            renderBubbleEditorSection();
            renderQuestionsList();
          }
        });
      });

      mount.querySelectorAll('[data-page-remove]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var idx = parseInt(btn.getAttribute('data-page-remove'), 10);
          formState.pageItems.splice(idx, 1);
          renderPagesPreview();
          renderBubbleEditorSection();
          renderQuestionsList();
        });
      });
    }

    function renderBubbleEditorSection() {
      var section = container.querySelector('#bubble-editor-section');
      var editorMount = container.querySelector('#bubble-editor-mount');
      var qStepNum = container.querySelector('#step-questions-number');
      var isDynamic = formState.dialogueMode === 'dynamic-bubbles';

      if (section) {
        section.hidden = !isDynamic;
      }
      if (qStepNum) {
        qStepNum.textContent = isDynamic ? '4' : '3';
      }
      if (isDynamic && editorMount && BubbleEditor) {
        BubbleEditor.render(editorMount, formState.pageItems, {});
      }
    }

    function renderQuestionsList() {
      var mount = container.querySelector('#questions-list-mount');
      if (!mount) return;

      if (!formState.questions.length) {
        mount.innerHTML =
          '<p style="color:var(--ink-subtle);font-size:0.92rem;">Chưa có câu hỏi tương tác nào. Hãy bấm nút ở trên để thêm câu Trắc nghiệm ABCD hoặc Sắp xếp hình ảnh!</p>';
        return;
      }

      var maxPages = Math.max(1, formState.pageItems.length);

      mount.innerHTML = formState.questions.map(function (q, qIdx) {
        var pageOptions = '';
        for (var p = 1; p <= maxPages; p += 1) {
          pageOptions += '<option value="' + p + '"' + (q.pageIndex === p ? ' selected' : '') + '>Gắn sau Trang ' + p + '</option>';
        }

        var specificHtml = '';
        if (q.type === 'mcq') {
          var letters = ['A', 'B', 'C', 'D'];
          var mcqImgHtml =
            '<div class="form-field form-field--full" style="margin-top:6px;">' +
              '<label>Ảnh minh họa tình huống (tùy chọn)</label>' +
              '<div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">' +
                '<label class="btn btn-secondary btn-sm file-trigger-btn">' +
                  '<span>🖼️ Chọn ảnh cho câu hỏi</span>' +
                  '<input type="file" accept="image/*" hidden data-q-mcq-img="' + qIdx + '">' +
                '</label>' +
                (q.imagePreviewUrl
                  ? '<img src="' + esc(q.imagePreviewUrl) + '" alt="Ảnh minh họa câu hỏi" style="height:54px;border-radius:8px;border:1px solid var(--border-soft);">' +
                    '<button type="button" class="btn btn-ghost btn-sm" style="color:var(--coral-dark);" data-q-mcq-img-del="' + qIdx + '">✕ Bỏ ảnh</button>'
                  : '<span style="font-size:0.82rem;color:var(--ink-subtle);">Không bắt buộc</span>') +
              '</div>' +
            '</div>';

          specificHtml =
            '<div class="form-grid" style="margin-top:10px;">' +
              letters.map(function (letChar, optIdx) {
                return (
                  '<div class="form-field">' +
                    '<label>Đáp án ' + letChar + '</label>' +
                    '<input type="text" class="form-input" data-q-opt="' + qIdx + ':' + optIdx + '" value="' + esc(q.options[optIdx]) + '" placeholder="Nhập nội dung đáp án ' + letChar + '">' +
                  '</div>'
                );
              }).join('') +
              '<div class="form-field">' +
                '<label>Đáp án đúng</label>' +
                '<select class="form-select" data-q-correct="' + qIdx + '">' +
                  letters.map(function (letChar, optIdx) {
                    return '<option value="' + optIdx + '"' + (q.correctIndex === optIdx ? ' selected' : '') + '>Đáp án ' + letChar + '</option>';
                  }).join('') +
                '</select>' +
              '</div>' +
              mcqImgHtml +
            '</div>';
        } else {
          // Sequence builder: CẢ 2 CÁCH — Tải ảnh riêng từ máy tính HOẶC chọn từ trang truyện đã tải!
          var pagePickerHtml = formState.pageItems.length > 0
            ? '<details style="margin-top:8px;">' +
                '<summary style="cursor:pointer;font-size:0.86rem;font-weight:700;color:var(--sky-dark);">📖 Hoặc bấm để chọn thêm từ các trang truyện đã tải (' + formState.pageItems.length + ' trang)</summary>' +
                '<div class="seq-picker-grid">' +
                  formState.pageItems.map(function (item, idx) {
                    var pNum = idx + 1;
                    return (
                      '<button type="button" class="seq-picker-tile" data-q-seq-add-page="' + qIdx + ':' + pNum + '">' +
                        '<img src="' + esc(item.previewUrl) + '" alt="Trang ' + pNum + '">' +
                        '<span style="font-size:0.78rem;font-weight:700;">+ Trang ' + pNum + '</span>' +
                      '</button>'
                    );
                  }).join('') +
                '</div>' +
              '</details>'
            : '';

          var orderedListHtml = '';
          if (q.seqItems.length) {
            orderedListHtml =
              '<div style="margin-top:10px;">' +
                '<strong style="font-size:0.88rem;">✅ Thứ tự đáp án chuẩn (Bước 1 → Bước ' + q.seqItems.length + '):</strong>' +
                '<div class="seq-ordered-list">' +
                  q.seqItems.map(function (it, sIdx) {
                    return (
                      '<div class="seq-ordered-row">' +
                        '<span class="badge badge--mint">Bước ' + (sIdx + 1) + '</span>' +
                        '<img class="seq-ordered-thumb" src="' + esc(it.previewUrl) + '" alt="Bước ' + (sIdx + 1) + '">' +
                        '<span class="badge ' + (it.source === 'custom' ? 'badge--coral' : 'badge--sky') + '">' +
                          (it.source === 'custom' ? 'Ảnh tải riêng' : ('Trang ' + it.pageIndex)) +
                        '</span>' +
                        '<input type="text" class="form-input" style="flex:1 1 180px;padding:6px 10px;font-size:0.85rem;" data-q-seq-cap="' + qIdx + ':' + sIdx + '" value="' + esc(it.caption) + '" placeholder="Chú thích ngắn cho ảnh này">' +
                        '<div style="display:flex;gap:4px;">' +
                          '<button type="button" class="seq-move-btn" data-q-seq-up="' + qIdx + ':' + sIdx + '"' + (sIdx === 0 ? ' disabled' : '') + ' title="Lên">↑</button>' +
                          '<button type="button" class="seq-move-btn" data-q-seq-down="' + qIdx + ':' + sIdx + '"' + (sIdx === q.seqItems.length - 1 ? ' disabled' : '') + ' title="Xuống">↓</button>' +
                          '<button type="button" class="btn btn-ghost btn-sm" style="color:var(--coral-dark);padding:3px 8px;" data-q-seq-del="' + qIdx + ':' + sIdx + '">✕</button>' +
                        '</div>' +
                      '</div>'
                    );
                  }).join('') +
                '</div>' +
              '</div>';
          } else {
            orderedListHtml =
              '<p style="color:var(--coral-dark);font-size:0.86rem;margin-top:6px;">⚠️ Hãy tải lên từ 2 đến 6 hình ảnh riêng (hoặc chọn từ các trang truyện) để tạo thử thách sắp xếp!</p>';
          }

          specificHtml =
            '<div style="margin-top:10px;">' +
              '<div class="seq-upload-bar" data-q-seq-drop="' + qIdx + '">' +
                '<div>' +
                  '<strong style="font-size:0.9rem;">🖼️ Tải hình ảnh riêng cho câu hỏi sắp xếp</strong>' +
                  '<div style="font-size:0.82rem;color:var(--ink-muted);">Chọn 2–6 ảnh từ máy tính (hoặc kéo thả vào khung này), sắp xếp đúng thứ tự từ trên xuống dưới.</div>' +
                '</div>' +
                '<label class="btn btn-primary btn-sm file-trigger-btn">' +
                  '<span>📁 Chọn ảnh từ máy tính</span>' +
                  '<input type="file" accept="image/*" multiple hidden data-q-seq-upload="' + qIdx + '">' +
                '</label>' +
              '</div>' +
              pagePickerHtml +
              orderedListHtml +
            '</div>';
        }

        return (
          '<div class="q-editor-card">' +
            '<div class="q-editor-head">' +
              '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">' +
                '<span class="badge ' + (q.type === 'mcq' ? 'badge--sky' : 'badge--sun') + '">' +
                  (q.type === 'mcq' ? '🅰️ Trắc nghiệm ABCD #' + (qIdx + 1) : '🧩 Sắp xếp hình ảnh #' + (qIdx + 1)) +
                '</span>' +
                '<select class="form-select" style="width:auto;padding:5px 10px;" data-q-page="' + qIdx + '">' + pageOptions + '</select>' +
              '</div>' +
              '<button type="button" class="btn btn-ghost btn-sm" style="color:var(--coral-dark);" data-q-remove="' + qIdx + '">🗑️ Xóa câu này</button>' +
            '</div>' +
            '<div class="form-field">' +
              '<label>Nội dung câu hỏi / yêu cầu thử thách</label>' +
              '<input type="text" class="form-input" data-q-prompt="' + qIdx + '" value="' + esc(q.question) + '" placeholder="Ví dụ: Em hãy sắp xếp các bước tự bảo vệ sau theo đúng trình tự">' +
            '</div>' +
            specificHtml +
            '<div class="form-field" style="margin-top:10px;">' +
              '<label>Nội dung Góc Giải Mã &amp; Bài Học (hiển thị bên dưới sau khi trả lời)</label>' +
              '<textarea rows="2" class="form-textarea" data-q-exp="' + qIdx + '" placeholder="Giải thích vì sao đáp án/thứ tự đó đúng và thông điệp rút ra...">' + esc(q.explanationText) + '</textarea>' +
            '</div>' +
          '</div>'
        );
      }).join('');

      // Bind question editor events
      mount.querySelectorAll('[data-q-remove]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var idx = parseInt(btn.getAttribute('data-q-remove'), 10);
          formState.questions.splice(idx, 1);
          renderQuestionsList();
        });
      });

      mount.querySelectorAll('[data-q-page]').forEach(function (sel) {
        sel.addEventListener('change', function () {
          var idx = parseInt(sel.getAttribute('data-q-page'), 10);
          formState.questions[idx].pageIndex = parseInt(sel.value, 10);
        });
      });

      mount.querySelectorAll('[data-q-prompt]').forEach(function (inp) {
        inp.addEventListener('input', function () {
          var idx = parseInt(inp.getAttribute('data-q-prompt'), 10);
          formState.questions[idx].question = inp.value;
        });
      });

      mount.querySelectorAll('[data-q-exp]').forEach(function (ta) {
        ta.addEventListener('input', function () {
          var idx = parseInt(ta.getAttribute('data-q-exp'), 10);
          formState.questions[idx].explanationText = ta.value;
        });
      });

      mount.querySelectorAll('[data-q-opt]').forEach(function (inp) {
        inp.addEventListener('input', function () {
          var parts = inp.getAttribute('data-q-opt').split(':');
          formState.questions[parseInt(parts[0], 10)].options[parseInt(parts[1], 10)] = inp.value;
        });
      });

      mount.querySelectorAll('[data-q-correct]').forEach(function (sel) {
        sel.addEventListener('change', function () {
          var idx = parseInt(sel.getAttribute('data-q-correct'), 10);
          formState.questions[idx].correctIndex = parseInt(sel.value, 10);
        });
      });

      mount.querySelectorAll('[data-q-mcq-img]').forEach(function (inp) {
        inp.addEventListener('change', function (e) {
          var f = e.target.files && e.target.files[0];
          if (!f) return;
          var qIdx = parseInt(inp.getAttribute('data-q-mcq-img'), 10);
          var q = formState.questions[qIdx];
          q.imageBlob = f;
          q.imageFilename = f.name;
          q.imageMediaKey = q.id + '-mcq-' + Date.now();
          q.imagePreviewUrl = makeUrl(f);
          renderQuestionsList();
        });
      });

      mount.querySelectorAll('[data-q-mcq-img-del]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var qIdx = parseInt(btn.getAttribute('data-q-mcq-img-del'), 10);
          var q = formState.questions[qIdx];
          q.imageBlob = null;
          q.imageFilename = '';
          q.imageMediaKey = '';
          q.imagePreviewUrl = '';
          renderQuestionsList();
        });
      });

      mount.querySelectorAll('[data-q-seq-upload]').forEach(function (inp) {
        inp.addEventListener('change', function (e) {
          var qIdx = parseInt(inp.getAttribute('data-q-seq-upload'), 10);
          if (e.target.files && e.target.files.length) {
            appendCustomSeqFiles(qIdx, e.target.files);
          }
        });
      });

      mount.querySelectorAll('[data-q-seq-drop]').forEach(function (zone) {
        zone.addEventListener('dragover', function (e) { e.preventDefault(); });
        zone.addEventListener('drop', function (e) {
          e.preventDefault();
          var qIdx = parseInt(zone.getAttribute('data-q-seq-drop'), 10);
          if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length) {
            appendCustomSeqFiles(qIdx, e.dataTransfer.files);
          }
        });
      });

      mount.querySelectorAll('[data-q-seq-add-page]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var parts = btn.getAttribute('data-q-seq-add-page').split(':');
          var qIdx = parseInt(parts[0], 10);
          var pNum = parseInt(parts[1], 10);
          var q = formState.questions[qIdx];
          if (q.seqItems.length >= 6) {
            Helpers.showToast('Mỗi câu sắp xếp tối đa 6 hình ảnh nhé!', 'info');
            return;
          }
          var pObj = formState.pageItems[pNum - 1];
          q.seqItems.push({
            uid: 'si-' + Date.now() + '-' + Math.random().toString(36).slice(2, 5),
            source: 'page',
            pageIndex: pNum,
            previewUrl: pObj ? pObj.previewUrl : formState.coverPreviewUrl,
            caption: (pObj && pObj.title) ? pObj.title : ('Trang ' + pNum)
          });
          renderQuestionsList();
        });
      });

      mount.querySelectorAll('[data-q-seq-cap]').forEach(function (inp) {
        inp.addEventListener('input', function () {
          var parts = inp.getAttribute('data-q-seq-cap').split(':');
          var qIdx = parseInt(parts[0], 10);
          var sIdx = parseInt(parts[1], 10);
          if (formState.questions[qIdx] && formState.questions[qIdx].seqItems[sIdx]) {
            formState.questions[qIdx].seqItems[sIdx].caption = inp.value;
          }
        });
      });

      mount.querySelectorAll('[data-q-seq-up]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var parts = btn.getAttribute('data-q-seq-up').split(':');
          var qIdx = parseInt(parts[0], 10);
          var sIdx = parseInt(parts[1], 10);
          var list = formState.questions[qIdx].seqItems;
          if (sIdx > 0) {
            var tmp = list[sIdx];
            list[sIdx] = list[sIdx - 1];
            list[sIdx - 1] = tmp;
            renderQuestionsList();
          }
        });
      });

      mount.querySelectorAll('[data-q-seq-down]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var parts = btn.getAttribute('data-q-seq-down').split(':');
          var qIdx = parseInt(parts[0], 10);
          var sIdx = parseInt(parts[1], 10);
          var list = formState.questions[qIdx].seqItems;
          if (sIdx < list.length - 1) {
            var tmp = list[sIdx];
            list[sIdx] = list[sIdx + 1];
            list[sIdx + 1] = tmp;
            renderQuestionsList();
          }
        });
      });

      mount.querySelectorAll('[data-q-seq-del]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var parts = btn.getAttribute('data-q-seq-del').split(':');
          var qIdx = parseInt(parts[0], 10);
          var sIdx = parseInt(parts[1], 10);
          formState.questions[qIdx].seqItems.splice(sIdx, 1);
          renderQuestionsList();
        });
      });
    }

    container.innerHTML =
      '<div class="container publish-shell">' +
        '<div class="publish-header">' +
          '<button type="button" class="btn btn-secondary btn-sm" id="publish-back-btn" style="margin-bottom:10px;">← Quay lại Thư viện</button>' +
          '<h1>' + (isEditMode ? '✏️ Chỉnh sửa truyện tranh tương tác' : '✨ Đăng truyện tranh tương tác mới') + '</h1>' +
          '<p style="color:var(--ink-muted);">Dành cho học sinh &amp; giáo viên tự tạo truyện. Toàn bộ ảnh truyện, ảnh câu hỏi riêng và thử thách đều lưu an toàn trong <strong>IndexedDB</strong>.</p>' +
        '</div>' +

        '<form id="publish-story-form">' +
          '<section class="publish-step-card">' +
            '<h2 class="step-heading"><span class="step-number">1</span> Thông tin bộ truyện</h2>' +
            '<div class="form-grid">' +
              '<div class="form-field">' +
                '<label for="pub-title">Tên truyện <span style="color:var(--coral);">*</span></label>' +
                '<input type="text" id="pub-title" class="form-input" required value="' + esc(formState.title) + '" placeholder="Ví dụ: Bí mật khu vườn khoa học">' +
              '</div>' +
              '<div class="form-field">' +
                '<label for="pub-author">Tên tác giả / Nhóm lớp</label>' +
                '<input type="text" id="pub-author" class="form-input" value="' + esc(formState.author) + '" placeholder="Ví dụ: Nhóm lớp 7A2">' +
              '</div>' +
              '<div class="form-field">' +
                '<label for="pub-category">Danh mục thể loại</label>' +
                '<select id="pub-category" class="form-select">' +
                  realCategories.map(function (c) {
                    return '<option value="' + esc(c.id) + '"' + (formState.category === c.id ? ' selected' : '') + '>' + esc(c.icon + ' ' + c.label) + '</option>';
                  }).join('') +
                '</select>' +
              '</div>' +
              '<div class="form-field form-field--full">' +
                '<label for="pub-desc">Mô tả ngắn nội dung truyện</label>' +
                '<textarea id="pub-desc" rows="2" class="form-textarea" placeholder="Giới thiệu ngắn gọn về nhân vật và bài học trong truyện...">' + esc(formState.description) + '</textarea>' +
              '</div>' +
              '<div class="form-field form-field--full">' +
                '<label>Chế độ hiển thị lời thoại của truyện <span style="color:var(--coral);">*</span></label>' +
                '<div class="dialogue-mode-grid" role="radiogroup" aria-label="Chọn loại truyện">' +
                  '<button type="button" class="dialogue-mode-card' + (formState.dialogueMode === 'dynamic-bubbles' ? ' is-selected' : '') + '" data-dialogue-mode="dynamic-bubbles">' +
                    '<div class="dialogue-mode-card-top">' +
                      '<span class="dialogue-mode-title">💬 Tạo bong bóng chat trực tiếp trên web (Loại 1)</span>' +
                      '<span class="badge badge--lavender">' + (formState.dialogueMode === 'dynamic-bubbles' ? '✓ Đang chọn' : 'Chọn') + '</span>' +
                    '</div>' +
                    '<p class="dialogue-mode-desc">Dành cho tranh không có lời thoại sẵn. Click vào vị trí trên ảnh để gắn bong bóng chat, chọn kiểu bóng, hướng đuôi và kéo chỉnh vị trí.</p>' +
                  '</button>' +
                  '<button type="button" class="dialogue-mode-card' + (formState.dialogueMode === 'baked-image' ? ' is-selected' : '') + '" data-dialogue-mode="baked-image">' +
                    '<div class="dialogue-mode-card-top">' +
                      '<span class="dialogue-mode-title">🖼️ Ảnh đã có sẵn lời thoại / bong bóng (Loại 2)</span>' +
                      '<span class="badge badge--sun">' + (formState.dialogueMode === 'baked-image' ? '✓ Đang chọn' : 'Chọn') + '</span>' +
                    '</div>' +
                    '<p class="dialogue-mode-desc">Dành cho truyện đã vẽ sẵn chữ trên ảnh. Chỉ cần tải ảnh trang lên, web hiển thị trọn vẹn ảnh gốc mà không đè thêm bong bóng.</p>' +
                  '</button>' +
                '</div>' +
              '</div>' +
            '</div>' +
          '</section>' +

          '<section class="publish-step-card">' +
            '<h2 class="step-heading"><span class="step-number">2</span> Tải ảnh bìa &amp; các trang truyện</h2>' +
            '<div class="form-grid">' +
              '<div class="form-field">' +
                '<label>Ảnh bìa truyện <span style="color:var(--coral);">*</span></label>' +
                '<label class="btn btn-secondary file-trigger-btn" style="width:fit-content;">' +
                  '<span>🖼️ Chọn ảnh bìa (JPG / PNG)</span>' +
                  '<input type="file" id="pub-cover-input" accept="image/*" hidden>' +
                '</label>' +
                '<div id="cover-preview-mount">' +
                  (formState.coverPreviewUrl
                    ? '<div class="cover-preview-box"><img src="' + esc(formState.coverPreviewUrl) + '" alt="Xem trước ảnh bìa"></div>'
                    : '') +
                '</div>' +
              '</div>' +
              '<div class="form-field form-field--full">' +
                '<label>Các trang nội dung truyện <span style="color:var(--coral);">*</span></label>' +
                '<div class="upload-dropzone" id="pages-dropzone">' +
                  Stickers.stickerMarkup('paperplane', 'anim-float', 40) +
                  '<strong>Kéo thả nhiều file ảnh vào đây hoặc bấm nút bên dưới</strong>' +
                  '<span style="font-size:0.84rem;color:var(--ink-muted);">Tự động sắp xếp theo tên file (trang -1, trang -2... hoặc trang-01, trang-02...).</span>' +
                  '<label class="btn btn-primary file-trigger-btn">' +
                    '<span>📂 Chọn nhiều ảnh trang truyện</span>' +
                    '<input type="file" id="pub-pages-input" accept="image/*" multiple hidden>' +
                  '</label>' +
                '</div>' +
                '<div id="pages-preview-mount"></div>' +
              '</div>' +
            '</div>' +
          '</section>' +

          '<section class="publish-step-card" id="bubble-editor-section"' + (formState.dialogueMode === 'dynamic-bubbles' ? '' : ' hidden') + '>' +
            '<h2 class="step-heading"><span class="step-number">3</span> Gắn &amp; chỉnh vị trí bong bóng chat trên tranh</h2>' +
            '<div id="bubble-editor-mount"></div>' +
          '</section>' +

          '<section class="publish-step-card">' +
            '<h2 class="step-heading"><span class="step-number" id="step-questions-number">' + (formState.dialogueMode === 'dynamic-bubbles' ? '4' : '3') + '</span> Thêm thử thách tương tác (Hỗ trợ tải ảnh riêng cho câu hỏi!)</h2>' +
            '<div class="question-builder-toolbar">' +
              '<button type="button" class="btn btn-primary btn-sm" id="btn-add-mcq">+ Thêm câu trắc nghiệm ABCD</button>' +
              '<button type="button" class="btn btn-sun btn-sm" id="btn-add-seq">+ Thêm câu sắp xếp hình ảnh</button>' +
            '</div>' +
            '<div id="questions-list-mount"></div>' +
          '</section>' +

          '<div style="display:flex;justify-content:flex-end;gap:12px;flex-wrap:wrap;">' +
            '<button type="button" class="btn btn-ghost" id="publish-cancel-btn">Hủy bỏ</button>' +
            '<button type="submit" class="btn btn-coral btn-lg" id="publish-submit-btn">' +
              (isEditMode ? '💾 Lưu thay đổi truyện' : '🚀 Lưu &amp; Xuất bản lên Thư viện') +
            '</button>' +
          '</div>' +
        '</form>' +
      '</div>';

    renderPagesPreview();
    renderBubbleEditorSection();
    renderQuestionsList();

    container.querySelectorAll('[data-dialogue-mode]').forEach(function (cardBtn) {
      cardBtn.addEventListener('click', function () {
        var nextMode = cardBtn.getAttribute('data-dialogue-mode');
        formState.dialogueMode = nextMode === 'baked-image' ? 'baked-image' : 'dynamic-bubbles';
        container.querySelectorAll('[data-dialogue-mode]').forEach(function (btn) {
          var m = btn.getAttribute('data-dialogue-mode');
          var active = m === formState.dialogueMode;
          btn.classList.toggle('is-selected', active);
          var badge = btn.querySelector('.badge');
          if (badge) badge.textContent = active ? '✓ Đang chọn' : 'Chọn';
        });
        renderBubbleEditorSection();
      });
    });

    container.querySelector('#publish-back-btn').addEventListener('click', handlers.onCancel);
    container.querySelector('#publish-cancel-btn').addEventListener('click', handlers.onCancel);
    container.querySelector('#btn-add-mcq').addEventListener('click', addMcqQuestion);
    container.querySelector('#btn-add-seq').addEventListener('click', addSequenceQuestion);

    container.querySelector('#pub-cover-input').addEventListener('change', function (e) {
      var file = e.target.files && e.target.files[0];
      if (!file) return;
      formState.coverFile = file;
      formState.coverFilename = file.name;
      formState.coverPreviewUrl = makeUrl(file);
      container.querySelector('#cover-preview-mount').innerHTML =
        '<div class="cover-preview-box"><img src="' + esc(formState.coverPreviewUrl) + '" alt="Xem trước ảnh bìa"></div>';
    });

    container.querySelector('#pub-pages-input').addEventListener('change', function (e) {
      if (e.target.files && e.target.files.length) {
        appendPageFiles(e.target.files);
      }
    });

    var dropzone = container.querySelector('#pages-dropzone');
    dropzone.addEventListener('dragover', function (e) { e.preventDefault(); dropzone.classList.add('is-dragover'); });
    dropzone.addEventListener('dragleave', function () { dropzone.classList.remove('is-dragover'); });
    dropzone.addEventListener('drop', function (e) {
      e.preventDefault();
      dropzone.classList.remove('is-dragover');
      if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length) {
        appendPageFiles(e.dataTransfer.files);
      }
    });

    container.querySelector('#publish-story-form').addEventListener('submit', async function (e) {
      e.preventDefault();
      var title = container.querySelector('#pub-title').value.trim();
      var author = container.querySelector('#pub-author').value.trim() || 'Học sinh / Giáo viên';
      var category = container.querySelector('#pub-category').value;
      var description = container.querySelector('#pub-desc').value.trim() || 'Truyện tranh tương tác do thành viên tự sáng tác.';

      if (!title) {
        Helpers.showToast('Vui lòng nhập Tên truyện!', 'error');
        return;
      }
      if (!formState.pageItems.length) {
        Helpers.showToast('Vui lòng tải lên ít nhất 1 trang ảnh nội dung truyện!', 'error');
        return;
      }
      if (!formState.coverFile) {
        formState.coverFile = formState.pageItems[0].file;
        formState.coverFilename = formState.pageItems[0].filename;
      }

      var quizMediaMap = new Map();
      var checkpoints = [];

      for (var i = 0; i < formState.questions.length; i += 1) {
        var q = formState.questions[i];
        var targetPage = Math.min(Math.max(1, q.pageIndex || 1), formState.pageItems.length);
        var expText = q.explanationText.trim() || 'Hãy ghi nhớ thông điệp ý nghĩa từ trang truyện này nhé!';

        if (q.type === 'mcq') {
          if (!q.question.trim()) {
            Helpers.showToast('Câu trắc nghiệm #' + (i + 1) + ' chưa có nội dung câu hỏi!', 'error');
            return;
          }
          var opts = q.options.map(function (o, idx) {
            return o.trim() || ('Lựa chọn ' + ['A', 'B', 'C', 'D'][idx]);
          });
          var mcqCp = {
            id: q.id,
            pageIndex: targetPage,
            type: 'mcq',
            badge: 'Thử thách Trang ' + targetPage + ' • Trắc nghiệm ABCD',
            question: q.question.trim(),
            options: opts,
            correctIndex: q.correctIndex || 0,
            explanation: {
              decodeTitle: 'Góc Giải Mã & Bài Học Kỹ Năng — Trang ' + targetPage,
              whyCorrect: expText
            }
          };
          if (q.imageBlob && q.imageMediaKey) {
            mcqCp.imageMediaKey = q.imageMediaKey;
            quizMediaMap.set(q.imageMediaKey, {
              blob: q.imageBlob,
              filename: q.imageFilename || (q.imageMediaKey + '.jpg')
            });
          }
          checkpoints.push(mcqCp);
        } else {
          if (q.seqItems.length < 2) {
            Helpers.showToast('Câu sắp xếp #' + (i + 1) + ' cần ít nhất 2 hình ảnh!', 'error');
            return;
          }
          var seqBuiltItems = q.seqItems.map(function (it, sIdx) {
            if (it.source === 'custom' && it.blob && it.customMediaKey) {
              quizMediaMap.set(it.customMediaKey, {
                blob: it.blob,
                filename: it.filename || (it.customMediaKey + '.jpg')
              });
              return {
                id: q.id + '-item-' + sIdx,
                customMediaKey: it.customMediaKey,
                caption: (it.caption && it.caption.trim()) || ('Hình ' + (sIdx + 1))
              };
            }
            return {
              id: q.id + '-item-' + sIdx,
              pageIndex: it.pageIndex || 1,
              caption: (it.caption && it.caption.trim()) || ('Trang ' + (it.pageIndex || 1))
            };
          });

          checkpoints.push({
            id: q.id,
            pageIndex: targetPage,
            type: 'sequence',
            badge: 'Thử thách Trang ' + targetPage + ' • Sắp xếp hình ảnh',
            question: q.question.trim() || 'Sắp xếp các hình ảnh theo đúng trình tự!',
            items: seqBuiltItems,
            explanation: {
              decodeTitle: 'Góc Giải Mã & Bài Học Kỹ Năng — Trang ' + targetPage,
              whyCorrect: expText
            }
          });
        }
      }

      var submitBtn = container.querySelector('#publish-submit-btn');
      submitBtn.disabled = true;
      submitBtn.textContent = '⏳ Đang lưu vào IndexedDB...';

      try {
        var pageBlobs = formState.pageItems.map(function (it) {
          return {
            filename: it.filename,
            title: it.title,
            blob: it.file,
            bubbles: formState.dialogueMode === 'dynamic-bubbles' ? (it.bubbles || []) : []
          };
        });

        var savedStory = await DB.saveCustomStory(
          {
            id: formState.editingId || undefined,
            createdAt: formState.createdAt || Date.now(),
            dialogueMode: formState.dialogueMode,
            title: title,
            author: author,
            category: category,
            description: description,
            coverFilename: formState.coverFilename || (formState.coverFile && formState.coverFile.name) || 'bìa.jpg',
            checkpoints: checkpoints
          },
          formState.coverFile,
          pageBlobs,
          quizMediaMap
        );

        revokePreviews();
        Helpers.showToast(
          isEditMode
            ? ('💾 Đã cập nhật truyện "' + savedStory.title + '"!')
            : ('🎉 Đã xuất bản truyện "' + savedStory.title + '" thành công!'),
          'success'
        );
        handlers.onPublished(savedStory);
      } catch (err) {
        submitBtn.disabled = false;
        submitBtn.textContent = isEditMode ? '💾 Lưu thay đổi truyện' : '🚀 Lưu & Xuất bản lên Thư viện';
        Helpers.showToast('Lỗi khi lưu truyện: ' + (err && err.message ? err.message : 'Không xác định'), 'error');
      }
    });
  }

  StoryApp.PublishView = {
    render: render,
    cleanup: revokePreviews
  };
})(window);
