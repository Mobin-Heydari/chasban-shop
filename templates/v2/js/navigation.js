/* ═══════════════════════════════════════════════════════════
   navigation.js — منوی موبایل، وضعیت هدر، ناوبری فعال (اسکرول‌اسپای)
   ═══════════════════════════════════════════════════════════ */

window.Chasban.register('navigation', function () {
  'use strict';

  var utils = window.Chasban.utils;
  var header = utils.qs('.site-header');
  var menuButton = utils.qs('.menu-toggle');
  var nav = utils.qs('.main-nav');
  var desktopQuery = window.matchMedia('(min-width: 1024px)');

  /* ── منوی موبایل ── */
  if (menuButton && nav) {
    var setMenu = function (open) {
      menuButton.setAttribute('aria-expanded', String(open));
      menuButton.setAttribute('aria-label', open ? 'بستن منوی اصلی' : 'باز کردن منوی اصلی');
      nav.classList.toggle('is-open', open);
    };

    var isOpen = function () {
      return menuButton.getAttribute('aria-expanded') === 'true';
    };

    utils.on(menuButton, 'click', function () {
      setMenu(!isOpen());
    });

    // بستن با کلیک روی هر لینک منو
    utils.qsa('a', nav).forEach(function (link) {
      utils.on(link, 'click', function () {
        setMenu(false);
      });
    });

    // بستن با کلیک بیرون از منو
    utils.on(document, 'click', function (event) {
      if (isOpen() && header && !header.contains(event.target)) {
        setMenu(false);
      }
    });

    // بستن با کلید Escape و بازگشت فوکوس به دکمه
    utils.on(document, 'keydown', function (event) {
      if (event.key === 'Escape' && isOpen()) {
        setMenu(false);
        menuButton.focus();
      }
    });

    // در دسکتاپ همیشه بسته
    var closeOnDesktop = function (event) {
      if (event.matches) setMenu(false);
    };
    if (desktopQuery.addEventListener) {
      desktopQuery.addEventListener('change', closeOnDesktop);
    } else if (desktopQuery.addListener) {
      desktopQuery.addListener(closeOnDesktop);
    }
  }

  /* ── وضعیت اسکرول هدر ── */
  if (header) {
    var ticking = false;
    var updateHeader = function () {
      header.classList.toggle('is-scrolled', window.scrollY > 8);
      ticking = false;
    };
    utils.on(window, 'scroll', function () {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(updateHeader);
      }
    }, { passive: true });
    updateHeader();
  }

  /* ── ناوبری فعال بر اساس بخش در حال مشاهده ── */
  var navLinks = utils.qsa('.main-nav a[href^="#"]');
  if (navLinks.length && 'IntersectionObserver' in window) {
    var linksById = {};
    navLinks.forEach(function (link) {
      var id = link.getAttribute('href').slice(1);
      if (id) linksById[id] = link;
    });

    var setActive = function (id) {
      navLinks.forEach(function (link) {
        var active = link === linksById[id];
        link.classList.toggle('is-active', active);
        if (active) {
          link.setAttribute('aria-current', 'true');
        } else {
          link.removeAttribute('aria-current');
        }
      });
    };

    var sections = Object.keys(linksById)
      .map(function (id) { return document.getElementById(id); })
      .filter(Boolean);

    if (sections.length) {
      var spyObserver = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) setActive(entry.target.id);
        });
      }, { rootMargin: '-40% 0px -55% 0px', threshold: 0 });

      sections.forEach(function (section) {
        spyObserver.observe(section);
      });
    }
  }
});
