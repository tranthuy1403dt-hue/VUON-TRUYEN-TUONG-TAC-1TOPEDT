(function (global) {
  'use strict';

  var StoryApp = (global.StoryApp = global.StoryApp || {});

  function getStickerSvg(type, size) {
    var s = size || 44;
    switch (type) {
      case 'daisy':
        return (
          '<svg viewBox="0 0 64 64" width="' + s + '" height="' + s + '" fill="none">' +
            '<g transform="translate(32 32)">' +
              '<ellipse cx="0" cy="-17" rx="7" ry="12" fill="#FFFFFF" stroke="#BAE6FD" stroke-width="2"/>' +
              '<ellipse cx="0" cy="-17" rx="7" ry="12" transform="rotate(45)" fill="#FFFFFF" stroke="#BAE6FD" stroke-width="2"/>' +
              '<ellipse cx="0" cy="-17" rx="7" ry="12" transform="rotate(90)" fill="#FFFFFF" stroke="#BAE6FD" stroke-width="2"/>' +
              '<ellipse cx="0" cy="-17" rx="7" ry="12" transform="rotate(135)" fill="#FFFFFF" stroke="#BAE6FD" stroke-width="2"/>' +
              '<ellipse cx="0" cy="-17" rx="7" ry="12" transform="rotate(180)" fill="#FFFFFF" stroke="#BAE6FD" stroke-width="2"/>' +
              '<ellipse cx="0" cy="-17" rx="7" ry="12" transform="rotate(225)" fill="#FFFFFF" stroke="#BAE6FD" stroke-width="2"/>' +
              '<ellipse cx="0" cy="-17" rx="7" ry="12" transform="rotate(270)" fill="#FFFFFF" stroke="#BAE6FD" stroke-width="2"/>' +
              '<ellipse cx="0" cy="-17" rx="7" ry="12" transform="rotate(315)" fill="#FFFFFF" stroke="#BAE6FD" stroke-width="2"/>' +
              '<circle cx="0" cy="0" r="10.5" fill="#FBBF24" stroke="#F59E0B" stroke-width="2"/>' +
              '<circle cx="-3" cy="-2" r="1.5" fill="#78350F"/>' +
              '<circle cx="3" cy="-2" r="1.5" fill="#78350F"/>' +
              '<path d="M-3 2.5c1.5 2 4.5 2 6 0" stroke="#78350F" stroke-width="1.6" stroke-linecap="round"/>' +
            '</g>' +
          '</svg>'
        );

      case 'sunflower':
        return (
          '<svg viewBox="0 0 64 64" width="' + s + '" height="' + s + '" fill="none">' +
            '<g transform="translate(32 32)">' +
              '<ellipse cx="0" cy="-18" rx="6" ry="11" fill="#FCD34D" stroke="#F59E0B" stroke-width="1.6"/>' +
              '<ellipse cx="0" cy="-18" rx="6" ry="11" transform="rotate(36)" fill="#FBBF24" stroke="#F59E0B" stroke-width="1.6"/>' +
              '<ellipse cx="0" cy="-18" rx="6" ry="11" transform="rotate(72)" fill="#FCD34D" stroke="#F59E0B" stroke-width="1.6"/>' +
              '<ellipse cx="0" cy="-18" rx="6" ry="11" transform="rotate(108)" fill="#FBBF24" stroke="#F59E0B" stroke-width="1.6"/>' +
              '<ellipse cx="0" cy="-18" rx="6" ry="11" transform="rotate(144)" fill="#FCD34D" stroke="#F59E0B" stroke-width="1.6"/>' +
              '<ellipse cx="0" cy="-18" rx="6" ry="11" transform="rotate(180)" fill="#FBBF24" stroke="#F59E0B" stroke-width="1.6"/>' +
              '<ellipse cx="0" cy="-18" rx="6" ry="11" transform="rotate(216)" fill="#FCD34D" stroke="#F59E0B" stroke-width="1.6"/>' +
              '<ellipse cx="0" cy="-18" rx="6" ry="11" transform="rotate(252)" fill="#FBBF24" stroke="#F59E0B" stroke-width="1.6"/>' +
              '<ellipse cx="0" cy="-18" rx="6" ry="11" transform="rotate(288)" fill="#FCD34D" stroke="#F59E0B" stroke-width="1.6"/>' +
              '<ellipse cx="0" cy="-18" rx="6" ry="11" transform="rotate(324)" fill="#FBBF24" stroke="#F59E0B" stroke-width="1.6"/>' +
              '<circle cx="0" cy="0" r="11.5" fill="#92400E" stroke="#78350F" stroke-width="2"/>' +
              '<circle cx="-4" cy="-3" r="1.4" fill="#FDE68A"/>' +
              '<circle cx="4" cy="-3" r="1.4" fill="#FDE68A"/>' +
              '<circle cx="0" cy="4" r="1.4" fill="#FDE68A"/>' +
            '</g>' +
          '</svg>'
        );

      case 'sakura':
        return (
          '<svg viewBox="0 0 64 64" width="' + s + '" height="' + s + '" fill="none">' +
            '<g transform="translate(32 32)">' +
              '<path d="M0-5C-6-17-12-23-5-26c3-1 5 2 5 4 0-2 2-5 5-4 7 3 1 9-5 21z" fill="#FDA4AF" stroke="#FB7185" stroke-width="1.6"/>' +
              '<path d="M0-5C-6-17-12-23-5-26c3-1 5 2 5 4 0-2 2-5 5-4 7 3 1 9-5 21z" transform="rotate(72)" fill="#FECDD3" stroke="#FB7185" stroke-width="1.6"/>' +
              '<path d="M0-5C-6-17-12-23-5-26c3-1 5 2 5 4 0-2 2-5 5-4 7 3 1 9-5 21z" transform="rotate(144)" fill="#FDA4AF" stroke="#FB7185" stroke-width="1.6"/>' +
              '<path d="M0-5C-6-17-12-23-5-26c3-1 5 2 5 4 0-2 2-5 5-4 7 3 1 9-5 21z" transform="rotate(216)" fill="#FECDD3" stroke="#FB7185" stroke-width="1.6"/>' +
              '<path d="M0-5C-6-17-12-23-5-26c3-1 5 2 5 4 0-2 2-5 5-4 7 3 1 9-5 21z" transform="rotate(288)" fill="#FDA4AF" stroke="#FB7185" stroke-width="1.6"/>' +
              '<circle cx="0" cy="0" r="6" fill="#FEF08A" stroke="#F59E0B" stroke-width="1.5"/>' +
            '</g>' +
          '</svg>'
        );

      case 'clover':
        return (
          '<svg viewBox="0 0 64 64" width="' + s + '" height="' + s + '" fill="none">' +
            '<g transform="translate(32 32)">' +
              '<circle cx="-9" cy="-9" r="10.5" fill="#34D399" stroke="#059669" stroke-width="1.8"/>' +
              '<circle cx="9" cy="-9" r="10.5" fill="#6EE7B7" stroke="#059669" stroke-width="1.8"/>' +
              '<circle cx="-9" cy="9" r="10.5" fill="#6EE7B7" stroke="#059669" stroke-width="1.8"/>' +
              '<circle cx="9" cy="9" r="10.5" fill="#34D399" stroke="#059669" stroke-width="1.8"/>' +
              '<circle cx="0" cy="0" r="4.5" fill="#ECFDF5" stroke="#059669" stroke-width="1.5"/>' +
            '</g>' +
          '</svg>'
        );

      case 'cloud':
        return (
          '<svg viewBox="0 0 80 52" width="' + s + '" height="' + Math.round(s * 0.65) + '" fill="none">' +
            '<path d="M20 42h42c8.3 0 14-5.4 14-12.5 0-6.5-5-11.8-11.7-12.4C62.2 9.4 55.3 4 46.8 4c-8.8 0-16.2 5.9-18 14-1-.2-2-.3-3-.3C17.5 17.7 11 23.6 11 31c0 6.2 4.1 11 9 11z" fill="#FFFFFF" stroke="#BAE6FD" stroke-width="2.5"/>' +
            '<circle cx="35" cy="27" r="1.8" fill="#64748B"/>' +
            '<circle cx="46" cy="27" r="1.8" fill="#64748B"/>' +
            '<path d="M38 31c1.6 1.8 3.6 1.8 5.2 0" stroke="#FB7185" stroke-width="2" stroke-linecap="round"/>' +
          '</svg>'
        );

      case 'star':
        return (
          '<svg viewBox="0 0 56 56" width="' + s + '" height="' + s + '" fill="none">' +
            '<path d="M28 5l6.6 13.5 14.9 2.2-10.8 10.5 2.6 14.8L28 39l-13.3 7 2.6-14.8L6.5 20.7l14.9-2.2L28 5z" fill="#FDE047" stroke="#F59E0B" stroke-width="2.4" stroke-linejoin="round"/>' +
            '<circle cx="24" cy="24" r="2.2" fill="#FFFFFF" opacity="0.8"/>' +
          '</svg>'
        );

      case 'sparkle':
        return (
          '<svg viewBox="0 0 48 48" width="' + s + '" height="' + s + '" fill="none">' +
            '<path d="M24 4c1.8 11.4 8.6 18.2 20 20-11.4 1.8-18.2 8.6-20 20-1.8-11.4-8.6-18.2-20-20 11.4-1.8 18.2-8.6 20-20z" fill="#FDE047" stroke="#F59E0B" stroke-width="2" stroke-linejoin="round"/>' +
          '</svg>'
        );

      case 'paperplane':
      default:
        return (
          '<svg viewBox="0 0 64 52" width="' + s + '" height="' + Math.round(s * 0.82) + '" fill="none">' +
            '<path d="M58 6L6 24l18 7 8 15 6-11 12 8L58 6z" fill="#E0F2FE" stroke="#0EA5E9" stroke-width="2.2" stroke-linejoin="round"/>' +
            '<path d="M58 6L24 31" stroke="#0EA5E9" stroke-width="2"/>' +
          '</svg>'
        );
    }
  }

  function stickerMarkup(type, extraClass, size) {
    return (
      '<span class="sticker ' + (extraClass || '') + '" aria-hidden="true">' +
        getStickerSvg(type, size) +
      '</span>'
    );
  }

  function renderBackgroundStickers(container) {
    if (!container) return;
    var items = [
      { type: 'cloud', cls: 'bg-sticker-item bg-pos-1 anim-drift', size: 78 },
      { type: 'sunflower', cls: 'bg-sticker-item bg-pos-2 anim-sway delay-1', size: 52 },
      { type: 'sakura', cls: 'bg-sticker-item bg-pos-3 anim-float delay-2', size: 44 },
      { type: 'clover', cls: 'bg-sticker-item bg-pos-4 anim-sway delay-3', size: 46 },
      { type: 'daisy', cls: 'bg-sticker-item bg-pos-5 anim-float', size: 48 },
      { type: 'star', cls: 'bg-sticker-item bg-pos-6 anim-twinkle delay-1', size: 42 },
      { type: 'paperplane', cls: 'bg-sticker-item bg-pos-7 anim-float delay-2', size: 50 },
      { type: 'sparkle', cls: 'bg-sticker-item bg-pos-8 anim-twinkle delay-3', size: 34 }
    ];

    container.innerHTML = items
      .map(function (it) {
        return stickerMarkup(it.type, it.cls, it.size);
      })
      .join('');
  }

  StoryApp.Stickers = {
    getStickerSvg: getStickerSvg,
    stickerMarkup: stickerMarkup,
    renderBackgroundStickers: renderBackgroundStickers
  };
})(window);
