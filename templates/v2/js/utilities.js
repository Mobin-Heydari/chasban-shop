/* ═══════════════════════════════════════════════════════════
   utilities.js — فضای نام مشترک و ابزارهای عمومی
   تنها سراسری عمداً تعریف‌شده: window.Chasban
   ═══════════════════════════════════════════════════════════ */

window.Chasban = window.Chasban || {};

(function (ns) {
  'use strict';

  ns.modules = [];

  /** ثبت یک ماژول برای اجرا توسط main.js */
  ns.register = function (name, init) {
    ns.modules.push({ name: name, init: init });
  };

  ns.utils = {
    /** انتخاب امن یک عنصر */
    qs: function (selector, context) {
      return (context || document).querySelector(selector);
    },

    /** انتخاب امن چند عنصر (آرایه) */
    qsa: function (selector, context) {
      var ctx = context || document;
      return Array.prototype.slice.call(ctx.querySelectorAll(selector));
    },

    /** رویداد با پشتیبانی از پاک‌سازی */
    on: function (target, type, handler, options) {
      if (!target) return function () {};
      target.addEventListener(type, handler, options);
      return function () {
        target.removeEventListener(type, handler, options);
      };
    },

    /** ترجیح کاهش حرکت کاربر */
    prefersReducedMotion: function () {
      return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    },

    /** اجرای کد پس از آماده شدن DOM */
    ready: function (callback) {
      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', callback, { once: true });
      } else {
        callback();
      }
    }
  };
})(window.Chasban);
