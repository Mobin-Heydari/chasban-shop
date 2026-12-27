/* ═══════════════════════════════════════════════════════════
   interactions.js — تعاملات بخش‌های مختلف
   پیش‌پرکردن فرم از کارت‌ها، آکاردئون سؤالات، CTA ثابت موبایل
   ═══════════════════════════════════════════════════════════ */

window.Chasban.register('interactions', function () {
  'use strict';

  var utils = window.Chasban.utils;
  var reducedMotion = utils.prefersReducedMotion();

  /* ── ۱) کارت‌های دسته‌بندی/محصول → پیش‌پرکردن فرم استعلام ── */
  var categorySelect = utils.qs('#f-category');
  var messageField = utils.qs('#f-message');

  utils.qsa('[data-category]').forEach(function (card) {
    utils.on(card, 'click', function () {
      var wanted = card.getAttribute('data-category');
      if (categorySelect && wanted) {
        var match = Array.prototype.find.call(categorySelect.options, function (option) {
          return option.text === wanted;
        });
        if (match) categorySelect.value = match.value || match.text;
      }

      var product = card.getAttribute('data-product');
      if (product && messageField && !messageField.value.trim()) {
        messageField.value = 'محصول موردنظر: ' + product;
      }
    });
  });

  /* ── ۲) آکاردئون سؤالات متداول (details/summary با انیمیشن) ── */
  var faqItems = utils.qsa('.faq-item');

  faqItems.forEach(function (item) {
    var summary = utils.qs('summary', item);
    var panel = utils.qs('.faq-item__a-inner', item);
    if (!summary || !panel) return;

    var animating = false;

    utils.on(summary, 'click', function (event) {
      if (reducedMotion || animating) return; // رفتار پیش‌فرض مرورگر

      event.preventDefault();
      animating = true;

      var isOpen = item.open;

      // بستن سایر موارد (آکاردئون تک‌باز)
      if (!isOpen) {
        faqItems.forEach(function (other) {
          if (other !== item && other.open) other.open = false;
        });
      }

      var styles = window.getComputedStyle(panel);
      var padBottom = parseFloat(styles.paddingBottom) || 0;
      var contentHeight = Math.max(panel.scrollHeight - padBottom, 0);

      panel.style.overflow = 'hidden';

      var animation = panel.animate(
        isOpen
          ? [{ height: contentHeight + 'px', paddingBottom: padBottom + 'px', opacity: 1 },
             { height: '0px', paddingBottom: '0px', opacity: 0 }]
          : [{ height: '0px', paddingBottom: '0px', opacity: 0 },
             { height: contentHeight + 'px', paddingBottom: padBottom + 'px', opacity: 1 }],
        { duration: 350, easing: 'cubic-bezier(0.2, 0.7, 0.2, 1)' }
      );

      if (!isOpen) item.open = true;

      animation.onfinish = function () {
        if (isOpen) item.open = false;
        panel.style.overflow = '';
        animating = false;
      };
    });
  });

  /* ── ۳) CTA ثابت موبایل (پس از Hero و تا قبل از فرم) ── */
  var mobileCta = utils.qs('#mobile-cta');
  var hero = utils.qs('.hero');
  var inquiry = utils.qs('#inquiry');
  var mobileQuery = window.matchMedia('(max-width: 767px)');

  if (mobileCta && hero && inquiry && 'IntersectionObserver' in window) {
    var heroVisible = true;
    var inquiryVisible = false;

    var syncCta = function () {
      var show = mobileQuery.matches && !heroVisible && !inquiryVisible;
      mobileCta.classList.toggle('is-visible', show);
      mobileCta.setAttribute('aria-hidden', String(!show));
    };

    var ctaObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.target === hero) heroVisible = entry.isIntersecting;
        if (entry.target === inquiry) inquiryVisible = entry.isIntersecting;
      });
      syncCta();
    }, { threshold: 0.15 });

    ctaObserver.observe(hero);
    ctaObserver.observe(inquiry);

    if (mobileQuery.addEventListener) {
      mobileQuery.addEventListener('change', syncCta);
    }
  }

  /* ── ۴) سال جاری در کپی‌رایت ── */
  var year = utils.qs('#current-year');
  if (year) year.textContent = String(new Date().getFullYear());
});
