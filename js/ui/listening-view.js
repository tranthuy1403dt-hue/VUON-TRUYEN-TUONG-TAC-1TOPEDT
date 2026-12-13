(function (global) {
  'use strict';

  var StoryApp = (global.StoryApp = global.StoryApp || {});
  var Helpers = StoryApp.Helpers;
  var Stickers = StoryApp.Stickers;
  var Audio = StoryApp.Audio;
  var Listening = StoryApp.Listening;

  var STATUS_META = {
    received: { label: '📩 Đã tiếp nhận bảo mật', badgeClass: 'badge--sky' },
    escalated: { label: '🎓 Nhờ Giảng viên & Chuyên môn hỗ trợ', badgeClass: 'badge--coral' },
    supported: { label: '✅ Đã kết nối hỗ trợ an toàn', badgeClass: 'badge--mint' }
  };

  function render(container, handlers) {
    var esc = Helpers.escapeHtml;
    var activeTab = 'normal'; // 'urgent' | 'normal'
    var privacyMode = 'public'; // 'public' | 'private'
    var feedTab = 'wall'; // 'wall' | 'vault'
    var vaultUnlocked = false;
    var lastSubmittedEntry = null;

    var draftNickname = Listening.pickRandomNickname();
    var draftTopic = Listening.TOPICS[0];
    var draftContent = '';
    var commentDrafts = {};
    var commentAuthorDrafts = {};

    function renderUrgentPanel() {
      return (
        '<section class="urgent-panel" aria-label="Hỗ trợ khẩn cấp">' +
          Stickers.stickerMarkup('sparkle', 'corner-sticker corner-sticker--tr anim-twinkle', 34) +
          '<div class="urgent-reassure-box">' +
            '<div class="urgent-reassure-icon" aria-hidden="true">🫂</div>' +
            '<div>' +
              '<h2>Em không đơn độc, và mọi chuyện không phải lỗi của em!</h2>' +
              '<p>Hãy hít thở thật sâu 3 nhịp. Dù em đang sợ hãi, bối rối hay gặp chuyện gì đi nữa, luôn có những người lớn đáng tin cậy sẵn sàng lắng nghe, giữ bí mật và bảo vệ em ngay lúc này.</p>' +
            '</div>' +
          '</div>' +

          '<div class="hotline-111-card">' +
            '<div class="hotline-111-left">' +
              '<span class="badge badge--coral">📞 TỔNG ĐÀI QUỐC GIA BẢO VỆ TRẺ EM</span>' +
              '<div class="hotline-111-number">111</div>' +
              '<p class="hotline-111-desc">Hoạt động <strong>24/7 — Hoàn toàn miễn phí</strong> trên toàn quốc • Bảo mật thông tin tuyệt đối • Luôn có chuyên gia lắng nghe và hỗ trợ kịp thời.</p>' +
            '</div>' +
            '<div class="hotline-111-actions">' +
              '<a class="btn btn-coral btn-lg" href="tel:111">📞 Gọi ngay 111</a>' +
              '<button type="button" class="btn btn-secondary btn-sm" id="btn-copy-111">📋 Sao chép số 111</button>' +
            '</div>' +
          '</div>' +

          '<div class="urgent-steps-grid">' +
            '<div class="safety-card safety-card--coral">' +
              '<h3>1️⃣ HÉT &amp; TẠO SỰ CHÚ Ý</h3>' +
              '<p>Nếu đang ở gần người khiến em bất an, hãy nói thật to <strong>"KHÔNG! DỪNG LẠI!"</strong> để người xung quanh chú ý.</p>' +
            '</div>' +
            '<div class="safety-card safety-card--sky">' +
              '<h3>2️⃣ CHẠY ĐẾN NƠI AN TOÀN</h3>' +
              '<p>Di chuyển ngay đến nơi đông người, phòng giám thị, bảo vệ, cửa hàng tiện lợi hoặc nhà người thân tin cậy.</p>' +
            '</div>' +
            '<div class="safety-card safety-card--mint">' +
              '<h3>3️⃣ KỂ NGAY &amp; GIỮ BẰNG CHỨNG</h3>' +
              '<p>Kể với bố mẹ, thầy cô hoặc gọi <strong>111</strong>. Nếu bị đe dọa trên mạng, chụp màn hình tin nhắn, bấm Chặn &amp; Báo cáo.</p>' +
            '</div>' +
            '<div class="safety-card safety-card--sun">' +
              '<h3>🆘 SỐ KHẨN CẤP KHÁC</h3>' +
              '<p><strong>113</strong> (Công an hỗ trợ khẩn cấp) • <strong>115</strong> (Cấp cứu y tế). Em luôn có quyền được bảo vệ an toàn!</p>' +
            '</div>' +
          '</div>' +

          '<div class="urgent-fallback-bar">' +
            '<span>Nếu lúc này em chưa tiện gọi điện thoại, em vẫn có thể viết tâm sự bảo mật để nhóm và giảng viên hỗ trợ:</span>' +
            '<button type="button" class="btn btn-primary btn-sm" id="btn-switch-private-support">🔒 Viết tâm sự bảo mật ngay</button>' +
          '</div>' +
        '</section>'
      );
    }

    function renderPublicWall(publicStories) {
      if (!publicStories.length) {
        return (
          '<div class="empty-state-card">' +
            Stickers.stickerMarkup('clover', 'anim-sway', 46) +
            '<h3>Chưa có câu chuyện công khai nào</h3>' +
            '<p style="color:var(--ink-muted);">Hãy là người đầu tiên chia sẻ hoặc gửi lời động viên ấm áp đến các bạn nhé!</p>' +
          '</div>'
        );
      }

      return (
        '<div class="public-stories-list">' +
          publicStories.map(function (st) {
            var myRx = Listening.getMyReactions(st.id);
            var rx = st.reactions || { hug: 0, heart: 0, star: 0 };
            var comments = Array.isArray(st.comments) ? st.comments : [];
            var draftCmt = commentDrafts[st.id] || '';
            var draftAuthor = commentAuthorDrafts[st.id] || '';

            var commentsHtml = comments.length
              ? comments.map(function (c) {
                  return (
                    '<div class="comment-item">' +
                      '<div class="comment-meta">' +
                        '<strong>💬 ' + esc(c.author) + '</strong>' +
                        '<span>' + esc(Listening.formatTimeAgo(c.createdAt)) + '</span>' +
                      '</div>' +
                      '<p class="comment-text">' + esc(c.text) + '</p>' +
                    '</div>'
                  );
                }).join('')
              : '<p class="comment-empty">Chưa có bình luận nào — hãy gửi một lời động viên đầu tiên cho bạn ấy nhé! 💛</p>';

            return (
              '<article class="public-story-card">' +
                '<div class="public-story-head">' +
                  '<div class="public-story-author">' +
                    '<span class="badge badge--lavender">🌸 ' + esc(st.nickname) + '</span>' +
                    '<span class="badge badge--sky">' + esc(st.topic) + '</span>' +
                  '</div>' +
                  '<span class="public-story-time">' + esc(Listening.formatTimeAgo(st.createdAt)) + '</span>' +
                '</div>' +
                '<p class="public-story-content">' + esc(st.content).replace(/\r?\n/g, '<br>') + '</p>' +
                '<div class="support-reactions">' +
                  '<button type="button" class="reaction-chip' + (myRx.hug ? ' is-active' : '') + '" data-react-id="' + esc(st.id) + '" data-react-key="hug">🤗 Gửi cái ôm <span>' + (rx.hug || 0) + '</span></button>' +
                  '<button type="button" class="reaction-chip' + (myRx.heart ? ' is-active' : '') + '" data-react-id="' + esc(st.id) + '" data-react-key="heart">💛 Thương bạn <span>' + (rx.heart || 0) + '</span></button>' +
                  '<button type="button" class="reaction-chip' + (myRx.star ? ' is-active' : '') + '" data-react-id="' + esc(st.id) + '" data-react-key="star">🌟 Cố lên nhé <span>' + (rx.star || 0) + '</span></button>' +
                '</div>' +
                '<div class="comment-section">' +
                  '<div class="comment-section-title">💌 Lời động viên từ cộng đồng (' + comments.length + ')</div>' +
                  '<div class="comment-list">' + commentsHtml + '</div>' +
                  '<form class="comment-form" data-comment-form="' + esc(st.id) + '">' +
                    '<input type="text" class="comment-author-input" data-comment-author="' + esc(st.id) + '" value="' + esc(draftAuthor) + '" placeholder="Tên/biệt danh của bạn (ẩn danh nếu để trống)" maxlength="40">' +
                    '<div class="comment-input-row">' +
                      '<input type="text" class="comment-text-input" data-comment-input="' + esc(st.id) + '" value="' + esc(draftCmt) + '" placeholder="Viết lời động viên, chia sẻ nhẹ nhàng..." required maxlength="400">' +
                      '<button type="submit" class="btn btn-mint btn-sm">Gửi lời động viên</button>' +
                    '</div>' +
                  '</form>' +
                '</div>' +
              '</article>'
            );
          }).join('') +
        '</div>'
      );
    }

    function renderPrivateVault(privateStories) {
      if (!vaultUnlocked) {
        return (
          '<div class="private-vault-gate">' +
            Stickers.stickerMarkup('daisy', 'anim-sway', 44) +
            '<h3>🔐 Hộp thư bảo mật dành riêng cho Nhóm hỗ trợ</h3>' +
            '<p>Các tâm sự chọn chế độ <strong>"Tâm sự bảo mật"</strong> chỉ nhóm phụ trách được xem. Nếu phát hiện nội dung có mức độ nghiêm trọng vượt khả năng của nhóm, nhóm sẽ nhờ giảng viên hoặc người có chuyên môn cùng xem xét để hỗ trợ an toàn nhất.</p>' +
            '<form class="vault-pin-form" id="vault-pin-form">' +
              '<input type="password" id="vault-pin-input" placeholder="Nhập mã PIN của nhóm..." autocomplete="off" required>' +
              '<button type="submit" class="btn btn-primary btn-sm">🔓 Mở hộp thư nhóm</button>' +
            '</form>' +
            '<span class="vault-pin-hint">Gợi ý mã PIN demo để nhóm / giảng viên kiểm tra: <code>' + esc(Listening.getDemoPinHint()) + '</code></span>' +
          '</div>'
        );
      }

      var itemsHtml = privateStories.length
        ? privateStories.map(function (st) {
            var meta = STATUS_META[st.status] || STATUS_META.received;
            return (
              '<article class="private-story-card' + (st.flaggedUrgent ? ' is-urgent-flagged' : '') + '">' +
                '<div class="public-story-head">' +
                  '<div class="public-story-author">' +
                    '<span class="badge badge--lavender">🔒 ' + esc(st.nickname) + '</span>' +
                    '<span class="badge badge--sky">' + esc(st.topic) + '</span>' +
                    (st.flaggedUrgent ? '<span class="badge badge--coral">⚠️ Cần ưu tiên xem xét cùng Giảng viên/Chuyên môn</span>' : '') +
                  '</div>' +
                  '<span class="public-story-time">' + esc(Listening.formatTimeAgo(st.createdAt)) + '</span>' +
                '</div>' +
                '<p class="public-story-content">' + esc(st.content).replace(/\r?\n/g, '<br>') + '</p>' +
                '<div class="private-status-row">' +
                  '<span class="badge ' + esc(meta.badgeClass) + '">' + esc(meta.label) + '</span>' +
                  '<div class="private-status-actions">' +
                    '<button type="button" class="btn btn-secondary btn-sm" data-priv-status="received" data-priv-id="' + esc(st.id) + '">📩 Đã tiếp nhận</button>' +
                    '<button type="button" class="btn btn-coral btn-sm" data-priv-status="escalated" data-priv-id="' + esc(st.id) + '">🎓 Nhờ Giảng viên/Chuyên môn</button>' +
                    '<button type="button" class="btn btn-mint btn-sm" data-priv-status="supported" data-priv-id="' + esc(st.id) + '">✅ Đã hỗ trợ an toàn</button>' +
                  '</div>' +
                '</div>' +
              '</article>'
            );
          }).join('')
        : '<div class="empty-state-card"><p>Hiện chưa có tâm sự bảo mật nào trong hộp thư nhóm.</p></div>';

      return (
        '<div class="vault-unlocked-wrap">' +
          '<div class="vault-unlocked-bar">' +
            '<span>🔓 Đang mở Hộp thư bảo mật Nhóm hỗ trợ (' + privateStories.length + ' tâm sự)</span>' +
            '<button type="button" class="btn btn-secondary btn-sm" id="btn-lock-vault">🔒 Khóa lại</button>' +
          '</div>' +
          '<div class="public-stories-list">' + itemsHtml + '</div>' +
        '</div>'
      );
    }

    function renderNormalPanel() {
      var publicStories = Listening.getPublicStories();
      var privateStories = Listening.getPrivateStories();
      var stats = Listening.getStats();

      var topicOptions = Listening.TOPICS.map(function (t) {
        return '<option value="' + esc(t) + '"' + (t === draftTopic ? ' selected' : '') + '>' + esc(t) + '</option>';
      }).join('');

      var postSubmitBanner = '';
      if (lastSubmittedEntry) {
        if (lastSubmittedEntry.flaggedUrgent) {
          postSubmitBanner =
            '<div class="escalation-alert">' +
              '<div>' +
                '<strong>🫂 Nhóm đã lắng nghe tâm sự của em và nhận thấy có dấu hiệu khiến em bất an/nguy hiểm:</strong>' +
                '<p>Câu chuyện của em được bảo mật. Vì tình huống có mức độ nghiêm trọng, nhóm sẽ <strong>nhờ giảng viên hoặc người có chuyên môn cùng xem xét</strong> để đưa ra hướng hỗ trợ an toàn nhất cho em. Nếu cần bảo vệ ngay lập tức, hãy gọi <strong>Tổng đài 111</strong> (miễn phí 24/7).</p>' +
              '</div>' +
              '<div class="escalation-alert-actions">' +
                '<a class="btn btn-coral btn-sm" href="tel:111">📞 Gọi ngay 111</a>' +
                '<button type="button" class="btn btn-secondary btn-sm" id="btn-open-urgent-from-alert">🆘 Xem hướng dẫn Khẩn cấp</button>' +
              '</div>' +
            '</div>';
        } else if (lastSubmittedEntry.mode === 'private') {
          postSubmitBanner =
            '<div class="quiz-feedback quiz-feedback--success" style="margin-bottom:14px;">' +
              '<span>🔒 Tâm sự bảo mật của bạn đã được gửi an toàn tới Nhóm hỗ trợ (chỉ nhóm biết). Nếu vượt khả năng của nhóm, nhóm sẽ nhờ giảng viên/người có chuyên môn hỗ trợ an toàn nhất.</span>' +
            '</div>';
        } else {
          postSubmitBanner =
            '<div class="quiz-feedback quiz-feedback--success" style="margin-bottom:14px;">' +
              '<span>🌍 Câu chuyện của bạn đã được đăng lên Bức tường Công khai! Mọi người có thể đọc và gửi lời động viên bên dưới.</span>' +
            '</div>';
        }
      }

      var pledgeBoxHtml = privacyMode === 'public'
        ? '<div class="privacy-pledge-box privacy-pledge-box--public">' +
            '<strong>🌍 Hướng Công khai:</strong> Câu chuyện của bạn sẽ hiển thị dưới biệt danh ẩn danh trên <em>Bức tường Lắng nghe</em> để người dùng khác đọc và viết bình luận động viên.' +
          '</div>'
        : '<div class="privacy-pledge-box privacy-pledge-box--private">' +
            '<strong>🔒 Cam kết bảo mật (Chỉ nhóm biết):</strong> Câu chuyện được giữ kín hoàn toàn, không hiển thị công khai. Nếu câu chuyện có mức độ nghiêm trọng nhưng bạn không bấm "Khẩn cấp", vượt quá khả năng của nhóm, <strong>nhóm sẽ nhờ giảng viên hoặc người có chuyên môn cùng xem xét</strong> để đưa ra hướng hỗ trợ an toàn nhất.' +
          '</div>';

      return (
        '<section class="normal-listening-wrap" aria-label="Tâm sự thông thường">' +
          postSubmitBanner +
          '<form class="listening-form-card" id="listening-story-form">' +
            '<h2 class="listening-form-title">✍️ Gửi điều bạn muốn chia sẻ</h2>' +
            '<div class="privacy-choice-grid" role="radiogroup" aria-label="Chọn hướng chia sẻ câu chuyện">' +
              '<button type="button" class="privacy-choice-card' + (privacyMode === 'public' ? ' is-selected' : '') + '" data-privacy-mode="public">' +
                '<div class="privacy-choice-top">' +
                  '<span>🌍 Công khai câu chuyện</span>' +
                  '<span class="badge badge--mint">Đọc &amp; bình luận động viên</span>' +
                '</div>' +
                '<p>Người dùng khác có thể đọc câu chuyện ẩn danh của bạn và gửi lời bình luận động viên.</p>' +
              '</button>' +
              '<button type="button" class="privacy-choice-card' + (privacyMode === 'private' ? ' is-selected' : '') + '" data-privacy-mode="private">' +
                '<div class="privacy-choice-top">' +
                  '<span>🔒 Tâm sự bảo mật (Chỉ nhóm biết)</span>' +
                  '<span class="badge badge--lavender">Bảo mật riêng tư</span>' +
                '</div>' +
                '<p>Chỉ nhóm hỗ trợ xem. Nếu nghiêm trọng vượt khả năng, nhóm sẽ nhờ giảng viên/chuyên môn hỗ trợ an toàn nhất.</p>' +
              '</button>' +
            '</div>' +

            pledgeBoxHtml +

            '<div class="listening-form-grid">' +
              '<div class="form-field">' +
                '<label for="ls-nickname-input">🎭 Biệt danh ẩn danh</label>' +
                '<div class="nickname-input-row">' +
                  '<input type="text" id="ls-nickname-input" class="form-input" value="' + esc(draftNickname) + '" placeholder="Ví dụ: Mây Nhỏ Dịu Êm" maxlength="40">' +
                  '<button type="button" class="btn btn-secondary btn-sm" id="btn-random-nickname" title="Đổi biệt danh ngẫu nhiên">🎲 Đổi tên</button>' +
                '</div>' +
              '</div>' +
              '<div class="form-field">' +
                '<label for="ls-topic-select">🏷️ Chủ đề tâm sự</label>' +
                '<select id="ls-topic-select" class="form-select">' + topicOptions + '</select>' +
              '</div>' +
            '</div>' +

            '<div class="form-field">' +
              '<label for="ls-content-textarea">💌 Câu chuyện hoặc điều em đang băn khoăn</label>' +
              '<textarea id="ls-content-textarea" class="form-textarea" rows="4" placeholder="Hãy viết ra nhẹ nhàng những điều em đang nghĩ hoặc trải qua... Ở đây luôn lắng nghe và không phán xét." required maxlength="2000">' + esc(draftContent) + '</textarea>' +
            '</div>' +

            '<div class="listening-form-actions">' +
              '<span class="listening-form-hint">' +
                (privacyMode === 'public' ? '🌍 Sẽ đăng công khai dưới biệt danh ẩn danh' : '🔒 Sẽ gửi riêng vào Hộp thư bảo mật của nhóm') +
              '</span>' +
              '<button type="submit" class="btn btn-primary">' +
                (privacyMode === 'public' ? '🌍 Chia sẻ công khai' : '🔒 Gửi tâm sự bảo mật') +
              '</button>' +
            '</div>' +
          '</form>' +

          '<div class="listening-feed-section">' +
            '<div class="listening-feed-tabs" role="tablist">' +
              '<button type="button" class="cat-pill' + (feedTab === 'wall' ? ' is-active' : '') + '" data-feed-tab="wall">' +
                '<span>🌍 Bức tường Công khai</span>' +
                '<span class="cat-count">' + stats.publicCount + '</span>' +
              '</button>' +
              '<button type="button" class="cat-pill' + (feedTab === 'vault' ? ' is-active' : '') + '" data-feed-tab="vault">' +
                '<span>🔐 Hộp thư bảo mật (Chỉ nhóm biết)</span>' +
                '<span class="cat-count">' + stats.privateCount + '</span>' +
              '</button>' +
            '</div>' +
            (feedTab === 'wall' ? renderPublicWall(publicStories) : renderPrivateVault(privateStories)) +
          '</div>' +
        '</section>'
      );
    }

    function renderView() {
      container.innerHTML =
        '<div class="container listening-shell">' +
          '<div class="listening-top-bar">' +
            '<div class="listening-top-left">' +
              '<button type="button" class="btn btn-secondary btn-sm" id="listening-back-btn">← Thư viện truyện</button>' +
              '<div>' +
                '<h1 class="listening-page-title">💌 Góc Lắng Nghe &amp; Tâm Sự</h1>' +
                '<p class="listening-page-subtitle">Nơi an toàn để em được lắng nghe, động viên và bảo vệ kịp thời</p>' +
              '</div>' +
            '</div>' +
            '<span class="badge badge--mint">🛡️ An toàn • Bảo mật • Không phán xét</span>' +
          '</div>' +

          '<div class="listening-mode-grid" role="tablist" aria-label="Chọn hình thức lắng nghe">' +
            '<button type="button" class="listening-mode-card listening-mode-card--urgent' + (activeTab === 'urgent' ? ' is-active' : '') + '" data-listening-tab="urgent">' +
              '<div class="listening-mode-card-head">' +
                '<span class="listening-mode-icon">🆘</span>' +
                '<span class="badge badge--coral">Hỗ trợ ngay 24/7</span>' +
              '</div>' +
              '<h2>Khẩn cấp</h2>' +
              '<p>Hiển thị lời động viên trấn an tinh thần cùng số Tổng đài Quốc gia Bảo vệ Trẻ em <strong>111</strong> và hướng dẫn tự bảo vệ nhanh.</p>' +
            '</button>' +

            '<button type="button" class="listening-mode-card listening-mode-card--normal' + (activeTab === 'normal' ? ' is-active' : '') + '" data-listening-tab="normal">' +
              '<div class="listening-mode-card-head">' +
                '<span class="listening-mode-icon">💬</span>' +
                '<span class="badge badge--lavender">Công khai hoặc Bảo mật</span>' +
              '</div>' +
              '<h2>Tâm sự thông thường</h2>' +
              '<p>Chọn <strong>Công khai</strong> để nhận bình luận động viên, hoặc <strong>Tâm sự bảo mật</strong> chỉ nhóm biết (chuyển giảng viên/chuyên môn nếu nghiêm trọng).</p>' +
            '</button>' +
          '</div>' +

          (activeTab === 'urgent' ? renderUrgentPanel() : renderNormalPanel()) +
        '</div>';

      bindEvents();
    }

    function bindEvents() {
      var backBtn = container.querySelector('#listening-back-btn');
      if (backBtn) backBtn.addEventListener('click', handlers.onBack);

      container.querySelectorAll('[data-listening-tab]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var nextTab = btn.getAttribute('data-listening-tab');
          if (nextTab && nextTab !== activeTab) {
            activeTab = nextTab;
            renderView();
          }
        });
      });

      var copy111Btn = container.querySelector('#btn-copy-111');
      if (copy111Btn) {
        copy111Btn.addEventListener('click', function () {
          if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
            navigator.clipboard.writeText('111').then(function () {
              Helpers.showToast('📋 Đã sao chép số Tổng đài 111!', 'success');
            }).catch(function () {
              Helpers.showToast('Tổng đài Quốc gia Bảo vệ Trẻ em: 111 (Miễn phí 24/7)', 'info');
            });
          } else {
            Helpers.showToast('Tổng đài Quốc gia Bảo vệ Trẻ em: 111 (Miễn phí 24/7)', 'info');
          }
        });
      }

      var switchPrivateBtn = container.querySelector('#btn-switch-private-support');
      if (switchPrivateBtn) {
        switchPrivateBtn.addEventListener('click', function () {
          activeTab = 'normal';
          privacyMode = 'private';
          renderView();
        });
      }

      var openUrgentFromAlert = container.querySelector('#btn-open-urgent-from-alert');
      if (openUrgentFromAlert) {
        openUrgentFromAlert.addEventListener('click', function () {
          activeTab = 'urgent';
          renderView();
        });
      }

      container.querySelectorAll('[data-privacy-mode]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var nextMode = btn.getAttribute('data-privacy-mode');
          if (nextMode && nextMode !== privacyMode) {
            privacyMode = nextMode;
            renderView();
          }
        });
      });

      var nickInput = container.querySelector('#ls-nickname-input');
      if (nickInput) {
        nickInput.addEventListener('input', function () { draftNickname = nickInput.value; });
      }
      var topicSelect = container.querySelector('#ls-topic-select');
      if (topicSelect) {
        topicSelect.addEventListener('change', function () { draftTopic = topicSelect.value; });
      }
      var contentTextarea = container.querySelector('#ls-content-textarea');
      if (contentTextarea) {
        contentTextarea.addEventListener('input', function () { draftContent = contentTextarea.value; });
      }

      var randomNickBtn = container.querySelector('#btn-random-nickname');
      if (randomNickBtn && nickInput) {
        randomNickBtn.addEventListener('click', function () {
          draftNickname = Listening.pickRandomNickname();
          nickInput.value = draftNickname;
        });
      }

      var storyForm = container.querySelector('#listening-story-form');
      if (storyForm) {
        storyForm.addEventListener('submit', function (e) {
          e.preventDefault();
          var text = (contentTextarea ? contentTextarea.value : draftContent).trim();
          if (!text) {
            Helpers.showToast('Bạn hãy viết nội dung câu chuyện muốn chia sẻ nhé.', 'error');
            return;
          }
          var saved = Listening.addStory({
            mode: privacyMode,
            nickname: nickInput ? nickInput.value : draftNickname,
            topic: topicSelect ? topicSelect.value : draftTopic,
            content: text
          });
          if (!saved) return;

          lastSubmittedEntry = saved;
          draftContent = '';
          if (privacyMode === 'public') feedTab = 'wall';
          if (Audio) Audio.playUnlock();
          if (typeof handlers.onActivity === 'function') handlers.onActivity();
          renderView();

          if (saved.flaggedUrgent) {
            Helpers.showToast('🫂 Đã tiếp nhận bảo mật — nhóm sẽ kết nối Giảng viên/Chuyên môn hỗ trợ an toàn!', 'info');
          } else if (saved.mode === 'private') {
            Helpers.showToast('🔒 Đã gửi tâm sự bảo mật (chỉ nhóm biết)!', 'success');
          } else {
            Helpers.showToast('🌍 Đã chia sẻ lên Bức tường Lắng nghe!', 'success');
          }
        });
      }

      container.querySelectorAll('[data-feed-tab]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var nextFeed = btn.getAttribute('data-feed-tab');
          if (nextFeed && nextFeed !== feedTab) {
            feedTab = nextFeed;
            renderView();
          }
        });
      });

      container.querySelectorAll('[data-react-id]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var id = btn.getAttribute('data-react-id');
          var key = btn.getAttribute('data-react-key');
          Listening.toggleReaction(id, key);
          if (Audio) Audio.playBubblePop();
          renderView();
        });
      });

      container.querySelectorAll('[data-comment-author]').forEach(function (inp) {
        inp.addEventListener('input', function () {
          commentAuthorDrafts[inp.getAttribute('data-comment-author')] = inp.value;
        });
      });

      container.querySelectorAll('[data-comment-input]').forEach(function (inp) {
        inp.addEventListener('input', function () {
          commentDrafts[inp.getAttribute('data-comment-input')] = inp.value;
        });
      });

      container.querySelectorAll('[data-comment-form]').forEach(function (form) {
        form.addEventListener('submit', function (e) {
          e.preventDefault();
          var id = form.getAttribute('data-comment-form');
          var inp = form.querySelector('[data-comment-input]');
          var authorInp = form.querySelector('[data-comment-author]');
          var txt = inp ? inp.value.trim() : '';
          if (!txt) return;
          Listening.addComment(id, {
            author: authorInp ? authorInp.value : '',
            text: txt
          });
          commentDrafts[id] = '';
          if (Audio) Audio.playCorrect();
          if (typeof handlers.onActivity === 'function') handlers.onActivity();
          Helpers.showToast('💌 Đã gửi lời động viên ấm áp!', 'success');
          renderView();
        });
      });

      var pinForm = container.querySelector('#vault-pin-form');
      if (pinForm) {
        pinForm.addEventListener('submit', function (e) {
          e.preventDefault();
          var pinInp = container.querySelector('#vault-pin-input');
          if (Listening.verifyGroupPin(pinInp ? pinInp.value : '')) {
            vaultUnlocked = true;
            if (Audio) Audio.playUnlock();
            Helpers.showToast('🔓 Đã mở Hộp thư bảo mật Nhóm hỗ trợ!', 'success');
            renderView();
          } else {
            if (Audio) Audio.playWrong();
            Helpers.showToast('Mã PIN chưa đúng! Gợi ý mã demo: ' + Listening.getDemoPinHint(), 'error');
          }
        });
      }

      var lockVaultBtn = container.querySelector('#btn-lock-vault');
      if (lockVaultBtn) {
        lockVaultBtn.addEventListener('click', function () {
          vaultUnlocked = false;
          renderView();
        });
      }

      container.querySelectorAll('[data-priv-status]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var id = btn.getAttribute('data-priv-id');
          var status = btn.getAttribute('data-priv-status');
          Listening.updatePrivateStatus(id, status);
          Helpers.showToast('Đã cập nhật trạng thái hỗ trợ.', 'info');
          renderView();
        });
      });
    }

    renderView();
  }

  StoryApp.ListeningView = {
    render: render
  };
})(window);
