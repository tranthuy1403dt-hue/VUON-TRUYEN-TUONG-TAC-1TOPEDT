(function (global) {
  'use strict';

  var StoryApp = (global.StoryApp = global.StoryApp || {});
  var Helpers = StoryApp.Helpers;
  var Extras = StoryApp.Extras;

  function renderStageSvg(stage, size) {
    var s = size || 86;
    var plantMarkup = '';

    if (stage <= 1) {
      // Giai đoạn 1: Hạt mầm mới nhú
      plantMarkup =
        '<path d="M50 64 Q50 50 45 45" stroke="#10B981" stroke-width="4" stroke-linecap="round" fill="none"/>' +
        '<ellipse cx="42" cy="43" rx="7" ry="4" transform="rotate(-24 42 43)" fill="#34D399" stroke="#059669" stroke-width="1.5"/>' +
        '<circle cx="54" cy="58" r="4" fill="#A16207"/>';
    } else if (stage === 2) {
      // Giai đoạn 2: Chồi non 2 lá
      plantMarkup =
        '<path d="M50 64 L50 38" stroke="#059669" stroke-width="4" stroke-linecap="round"/>' +
        '<path d="M50 48 Q35 42 32 33 Q42 33 50 44" fill="#34D399" stroke="#059669" stroke-width="1.6"/>' +
        '<path d="M50 44 Q65 37 68 28 Q57 29 50 40" fill="#6EE7B7" stroke="#059669" stroke-width="1.6"/>';
    } else if (stage === 3) {
      // Giai đoạn 3: Thân cao có nụ hoa
      plantMarkup =
        '<path d="M50 64 L50 28" stroke="#059669" stroke-width="4.2" stroke-linecap="round"/>' +
        '<path d="M50 50 Q33 44 30 35 Q41 35 50 46" fill="#34D399" stroke="#059669" stroke-width="1.6"/>' +
        '<path d="M50 46 Q67 40 70 31 Q59 31 50 42" fill="#34D399" stroke="#059669" stroke-width="1.6"/>' +
        '<path d="M43 28 Q50 14 57 28 Z" fill="#FB7185" stroke="#E11D48" stroke-width="1.6"/>' +
        '<path d="M45 28 Q50 20 55 28" fill="#FDE047" opacity="0.85"/>';
    } else if (stage === 4) {
      // Giai đoạn 4: Hoa hướng dương rực rỡ
      plantMarkup =
        '<circle cx="20" cy="20" r="6" fill="#FDE047" opacity="0.8"/>' +
        '<path d="M50 64 L50 30" stroke="#059669" stroke-width="4.5" stroke-linecap="round"/>' +
        '<path d="M50 52 Q33 46 30 37 Q41 37 50 48" fill="#34D399" stroke="#059669" stroke-width="1.6"/>' +
        '<path d="M50 48 Q67 42 70 33 Q59 33 50 44" fill="#34D399" stroke="#059669" stroke-width="1.6"/>' +
        '<g class="anim-sway" style="transform-origin:50px 26px">' +
          '<circle cx="50" cy="14" r="5.5" fill="#FBBF24"/>' +
          '<circle cx="60" cy="18" r="5.5" fill="#FBBF24"/>' +
          '<circle cx="62" cy="28" r="5.5" fill="#FBBF24"/>' +
          '<circle cx="56" cy="36" r="5.5" fill="#FBBF24"/>' +
          '<circle cx="44" cy="36" r="5.5" fill="#FBBF24"/>' +
          '<circle cx="38" cy="28" r="5.5" fill="#FBBF24"/>' +
          '<circle cx="40" cy="18" r="5.5" fill="#FBBF24"/>' +
          '<circle cx="50" cy="26" r="8.5" fill="#78350F" stroke="#B45309" stroke-width="1.5"/>' +
        '</g>';
    } else {
      // Giai đoạn 5: Khu vườn rực rỡ hoa hướng dương + hoa cúc + nắng & sao
      plantMarkup =
        '<circle cx="18" cy="18" r="7" fill="#FBBF24"/>' +
        '<path d="M80 14 L82 19 L87 21 L82 23 L80 28 L78 23 L73 21 L78 19 Z" fill="#FBBF24"/>' +
        '<path d="M50 64 L50 28" stroke="#059669" stroke-width="4.5" stroke-linecap="round"/>' +
        '<path d="M38 64 Q36 48 29 42" stroke="#10B981" stroke-width="3" stroke-linecap="round" fill="none"/>' +
        '<path d="M62 64 Q64 49 71 42" stroke="#10B981" stroke-width="3" stroke-linecap="round" fill="none"/>' +
        '<circle cx="28" cy="40" r="6" fill="#F9A8D4" stroke="#EC4899" stroke-width="1.4"/>' +
        '<circle cx="28" cy="40" r="2.4" fill="#FDE047"/>' +
        '<circle cx="72" cy="40" r="6" fill="#FFFFFF" stroke="#38BDF8" stroke-width="1.4"/>' +
        '<circle cx="72" cy="40" r="2.4" fill="#FBBF24"/>' +
        '<g class="anim-sway" style="transform-origin:50px 25px">' +
          '<circle cx="50" cy="13" r="5.5" fill="#FBBF24"/>' +
          '<circle cx="60" cy="17" r="5.5" fill="#FBBF24"/>' +
          '<circle cx="62" cy="27" r="5.5" fill="#FBBF24"/>' +
          '<circle cx="56" cy="35" r="5.5" fill="#FBBF24"/>' +
          '<circle cx="44" cy="35" r="5.5" fill="#FBBF24"/>' +
          '<circle cx="38" cy="27" r="5.5" fill="#FBBF24"/>' +
          '<circle cx="40" cy="17" r="5.5" fill="#FBBF24"/>' +
          '<circle cx="50" cy="25" r="8.5" fill="#78350F" stroke="#B45309" stroke-width="1.5"/>' +
        '</g>';
    }

    return (
      '<svg viewBox="0 0 100 100" width="' + s + '" height="' + s + '" aria-hidden="true">' +
        '<circle cx="50" cy="52" r="44" fill="#ECFDF5" opacity="0.72"/>' +
        plantMarkup +
        // Chậu đất nung dễ thương
        '<path d="M31 64 L69 64 L64 89 Q63 92 60 92 L40 92 Q37 92 36 89 Z" fill="#F97316" stroke="#C2410C" stroke-width="2"/>' +
        '<rect x="27" y="59" width="46" height="8" rx="4" fill="#FB923C" stroke="#C2410C" stroke-width="2"/>' +
        '<circle cx="44" cy="76" r="1.8" fill="#431407"/>' +
        '<circle cx="56" cy="76" r="1.8" fill="#431407"/>' +
        '<path d="M46 81 Q50 85 54 81" stroke="#431407" stroke-width="1.8" stroke-linecap="round" fill="none"/>' +
      '</svg>'
    );
  }

  function renderCompactBanner(stories) {
    var esc = Helpers.escapeHtml;
    var g = Extras.getGardenState(stories || []);

    var flowersHtml = g.unlockedFlowers.length
      ? g.unlockedFlowers.map(function (fl) {
          return '<span class="badge badge--mint">' + esc(fl.icon + ' ' + fl.label) + '</span>';
        }).join('')
      : '<span class="badge badge--sky">🌱 Làm thử thách hoặc ghé Góc lắng nghe để tưới cây!</span>';

    var nextNote = g.isMax
      ? '🎉 Đã đạt cấp độ tối đa!'
      : ('Còn <strong>' + g.remainingPoints + ' điểm nắng</strong> nữa lên mốc tiếp theo');

    return (
      '<section class="garden-banner-card" aria-label="Vườn Hạt Giống Tích Cực">' +
        '<div class="garden-pot-wrap">' +
          renderStageSvg(g.stage, 84) +
        '</div>' +
        '<div class="garden-banner-info">' +
          '<div class="garden-banner-head">' +
            '<span class="badge badge--sun">☀️ ' + g.points + ' điểm nắng</span>' +
            '<h2 class="garden-banner-title">' + esc(g.icon + ' Vườn Hạt Giống: ' + g.title) + '</h2>' +
          '</div>' +
          '<p class="garden-banner-sub">' + esc(g.subtitle) + ' (' + nextNote + ')</p>' +
          '<div class="garden-progress-track">' +
            '<div class="garden-progress-fill" style="width:' + g.percent + '%"></div>' +
          '</div>' +
          '<div class="garden-flower-pills">' + flowersHtml + '</div>' +
        '</div>' +
        '<div class="garden-banner-action">' +
          '<button type="button" class="btn btn-mint btn-sm" data-open-garden-modal>🏆 Xem Vườn &amp; Huy hiệu</button>' +
        '</div>' +
      '</section>'
    );
  }

  function renderFullShowcase(stories) {
    var esc = Helpers.escapeHtml;
    var g = Extras.getGardenState(stories || []);

    var stagesRailHtml = g.stages.map(function (st) {
      var reached = g.points >= st.minPoints;
      var current = g.stage === st.stage;
      return (
        '<div class="garden-stage-step' + (reached ? ' is-reached' : '') + (current ? ' is-current' : '') + '">' +
          '<span class="garden-stage-emoji">' + esc(st.icon) + '</span>' +
          '<span class="garden-stage-name">' + esc(st.title) + '</span>' +
          '<span class="garden-stage-pts">' + st.minPoints + '☀️</span>' +
        '</div>'
      );
    }).join('');

    return (
      '<div class="garden-showcase-box">' +
        '<div class="garden-showcase-top">' +
          '<div class="garden-pot-wrap">' + renderStageSvg(g.stage, 94) + '</div>' +
          '<div class="garden-showcase-meta">' +
            '<div class="garden-banner-head">' +
              '<span class="badge badge--sun">☀️ ' + g.points + ' điểm nắng tích cực</span>' +
              '<span class="badge badge--mint">Cấp ' + g.stage + '/5</span>' +
            '</div>' +
            '<h3>' + esc(g.icon + ' ' + g.title) + '</h3>' +
            '<p>' + esc(g.subtitle) + '</p>' +
            '<div class="garden-metrics-row">' +
              '<span>📖 Đã đọc: <strong>' + g.visitedStories + '</strong> truyện (+1☀️)</span>' +
              '<span>🎯 Thử thách đúng: <strong>' + g.completedCheckpoints + '</strong> (+2☀️)</span>' +
              '<span>💌 Góc lắng nghe: <strong>' + g.listeningCount + '</strong> (+2☀️)</span>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="garden-stages-rail">' + stagesRailHtml + '</div>' +
      '</div>'
    );
  }

  StoryApp.GardenWidget = {
    renderStageSvg: renderStageSvg,
    renderCompactBanner: renderCompactBanner,
    renderFullShowcase: renderFullShowcase
  };
})(window);
