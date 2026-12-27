/* ═══════════════════════════════════════════════════════════
   main.js — نقطه ورود: اجرای ایمن ماژول‌ها پس از آماده شدن DOM
   ═══════════════════════════════════════════════════════════ */

window.Chasban.utils.ready(function () {
  'use strict';

  window.Chasban.modules.forEach(function (module) {
    try {
      module.init();
    } catch (error) {
      console.error('[CHASBAN] خطا در اجرای ماژول «' + module.name + '»:', error);
    }
  });
});
