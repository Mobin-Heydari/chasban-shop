(() => {
  const menuButton = document.querySelector('.menu-toggle');
  const nav = document.querySelector('.main-nav');

  if (menuButton && nav) {
    menuButton.addEventListener('click', () => {
      const isOpen = menuButton.getAttribute('aria-expanded') === 'true';
      menuButton.setAttribute('aria-expanded', String(!isOpen));
      nav.classList.toggle('is-open', !isOpen);
    });

    nav.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => {
        menuButton.setAttribute('aria-expanded', 'false');
        nav.classList.remove('is-open');
      });
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') {
        menuButton.setAttribute('aria-expanded', 'false');
        nav.classList.remove('is-open');
      }
    });
  }

  const revealItems = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver((entries, currentObserver) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          currentObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -35px 0px' });
    revealItems.forEach((item) => observer.observe(item));
  } else {
    revealItems.forEach((item) => item.classList.add('is-visible'));
  }

  // Category cards preselect the requested category in the inquiry form.
  const categorySelect = document.querySelector('select[name="category"]');
  document.querySelectorAll('[data-category]').forEach((card) => {
    card.addEventListener('click', () => {
      if (categorySelect) {
        const requestedCategory = card.dataset.category;
        const matchingOption = Array.from(categorySelect.options).find((option) => option.text === requestedCategory);
        if (matchingOption) categorySelect.value = matchingOption.value;
      }
    });
  });

  const form = document.getElementById('inquiry-form');
  const feedback = document.getElementById('form-feedback');
  if (form && feedback) {
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      const name = form.elements.name.value.trim();
      const phone = form.elements.phone.value.trim();
      const phoneDigits = phone.replace(/\D/g, '');

      if (!name || !phone) {
        feedback.textContent = 'لطفاً نام و شماره تماس را وارد کنید.';
        return;
      }
      if (phoneDigits.length < 10 || phoneDigits.length > 13) {
        feedback.textContent = 'شماره تماس واردشده معتبر به نظر نمی‌رسد.';
        return;
      }

      feedback.textContent = 'اطلاعات فرم بررسی شد؛ برای ارسال واقعی، اتصال فرم به سامانه فروش یا CRM باید پیاده‌سازی شود.';
      // Do not simulate a successful submission. Connect this handler to a real endpoint before launch.
    });
  }

  const year = document.getElementById('current-year');
  if (year) year.textContent = String(new Date().getFullYear());
})();
