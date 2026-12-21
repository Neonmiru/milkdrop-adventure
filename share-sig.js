/* ============================================================================
   Milkdrop Adventure — Shared Share Card Checksum Helper (share-sig.js)
   Used identically by game.js (buildShareCardUrl) & share.html (URL verification)
   Lightweight client-side integrity check to deter casual URL parameter editing.
   ============================================================================ */
(function (global) {
  'use strict';

  var SHARE_SIG_SALT = 'sifang-milkdrop-2026';

  function fnv1a32(str, seed) {
    var h = seed >>> 0;
    for (var i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 0x01000193) >>> 0;
    }
    return h >>> 0;
  }

  /**
   * Compute a deterministic 10-char base36 checksum for share card query params.
   * Fixed field order: nick (encoded), score, dist, rank, items, cnt, skin, q.
   */
  function makeShareSig(params) {
    var p = params || {};
    var str = function (v) {
      return v === undefined || v === null ? '' : String(v);
    };

    var ordered = [
      encodeURIComponent(str(p.nick)),
      str(p.score),
      str(p.dist),
      str(p.rank),
      str(p.items),
      str(p.cnt),
      str(p.skin),
      str(p.q),
      SHARE_SIG_SALT,
    ].join('|');

    // Encode entire string before hashing so UTF-8 / CJK bytes match 100% everywhere
    var encoded = encodeURIComponent(ordered);
    var h1 = fnv1a32(encoded, 0x811c9dc5);
    var h2 = fnv1a32(SHARE_SIG_SALT + '#' + encoded, 0x9e3779b1);

    var part1 = h1.toString(36).padStart(5, '0').slice(-5);
    var part2 = h2.toString(36).padStart(5, '0').slice(-5);
    return (part1 + part2).toLowerCase();
  }

  global.makeShareSig = makeShareSig;
})(typeof window !== 'undefined' ? window : globalThis);
