/* ═══════════════════════════════════════════════════════════
   animations.js — ورود عناصر هنگام اسکرول (IntersectionObserver)
   با تأخیر پلکانی (Stagger) و احترام به prefers-reduced-motion
   ═══════════════════════════════════════════════════════════ */

window.Chasban.register('animations', function () {
  'use strict';

  var utils = window.Chasban.utils;
  var revealItems = utils.qsa('.reveal');

  if (!revealItems.length) return;

  // بدون پشتیبانی از IntersectionObserver یا با کاهش حرکت: همه‌چیز نمایان
  if (!('IntersectionObserver' in window) || utils.prefersReducedMotion()) {
    revealItems.forEach(function (item) {
      item.classList.add('is-visible');
    });
    return;
  }

  // تأخیر پلکانی: عناصر هم‌والد با فاصله ۷۰ms (سقف ۲۸۰ms)
  var groups = new Map();
  revealItems.forEach(function (item) {
    var parent = item.parentElement;
    var index = groups.get(parent) || 0;
    item.style.setProperty('--reveal-delay', Math.min(index * 70, 280) + 'ms');
    groups.set(parent, index + 1);
  });

  var observer = new IntersectionObserver(function (entries, currentObserver) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        currentObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.1, rootMargin: '0px 0px -40px 0px' });

  revealItems.forEach(function (item) {
    observer.observe(item);
  });
});
