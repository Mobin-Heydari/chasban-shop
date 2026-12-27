/* ═══════════════════════════════════════════════════════════
   forms.js — اعتبارسنجی و ارسال فرم استعلام قیمت

   ⚠️ نقطه اتصال بک‌اند:
   مقدار زیر را با آدرس واقعی API عوض کنید تا فرم ارسال شود.
   ساختار Payload همان چیزی است که در sendInquiry تعریف شده.
   تا زمانی که FORM_ENDPOINT مقدار null دارد، فرم «نمایشی» است
   و هرگز پیام موفقیت جعلی نمایش داده نمی‌شود.
   ═══════════════════════════════════════════════════════════ */

window.Chasban.register('inquiryForm', function () {
  'use strict';

  var utils = window.Chasban.utils;

  var FORM_ENDPOINT = null; // ← آدرس API سامانه فروش / CRM را اینجا وارد کنید
  // نمونه: var FORM_ENDPOINT = '/api/inquiry';

  var form = utils.qs('#inquiry-form');
  if (!form) return;

  var statusBox = utils.qs('#form-status');
  var submitBtn = utils.qs('#form-submit');
  var honeypot = utils.qs('#f-website', form);

  /* ── ابزارهای اعتبارسنجی ── */

  var setError = function (field, message) {
    var errorBox = document.getElementById('err-' + field.id.replace('f-', ''));
    field.setAttribute('aria-invalid', 'true');
    if (errorBox) errorBox.textContent = message;
  };

  var clearError = function (field) {
    var errorBox = document.getElementById('err-' + field.id.replace('f-', ''));
    field.removeAttribute('aria-invalid');
    if (errorBox) errorBox.textContent = '';
  };

  /** تبدیل شماره ایرانی به قالب 09xxxxxxxxx */
  var normalizePhone = function (raw) {
    var digits = String(raw).replace(/[^\d+]/g, '');
    if (digits.indexOf('+98') === 0) return '0' + digits.slice(3);
    if (digits.indexOf('0098') === 0) return '0' + digits.slice(4);
    if (digits.indexOf('98') === 0 && digits.length === 12) return '0' + digits.slice(2);
    return digits;
  };

  var validate = function () {
    var errors = [];

    var name = form.elements.name;
    var phone = form.elements.phone;
    var activity = form.elements.activity;
    var category = form.elements.category;

    if (!name.value.trim() || name.value.trim().length < 3) {
      setError(name, 'لطفاً نام و نام خانوادگی خود را وارد کنید.');
      errors.push(name);
    }

    var normalized = normalizePhone(phone.value);
    if (!normalized) {
      setError(phone, 'شماره تماس الزامی است.');
      errors.push(phone);
    } else if (!/^09\d{9}$/.test(normalized)) {
      setError(phone, 'شماره تماس معتبر نیست؛ الگوی صحیح مانند 09121234567 است.');
      errors.push(phone);
    }

    if (!activity.value) {
      setError(activity, 'لطفاً نوع فعالیت خود را انتخاب کنید.');
      errors.push(activity);
    }

    if (!category.value) {
      setError(category, 'لطفاً دسته محصول موردنیاز را انتخاب کنید.');
      errors.push(category);
    }

    return errors;
  };

  // پاک‌سازی خطا هنگام تایپ/تغییر
  ['name', 'phone', 'activity', 'category'].forEach(function (fieldName) {
    var field = form.elements[fieldName];
    if (!field) return;
    utils.on(field, field.tagName === 'SELECT' ? 'change' : 'input', function () {
      if (field.hasAttribute('aria-invalid')) clearError(field);
    });
  });

  /* ── نمایش وضعیت ── */
  var setStatus = function (kind, message) {
    if (!statusBox) return;
    statusBox.className = 'inquiry-form__status' + (kind ? ' is-' + kind : '');
    statusBox.textContent = message;
  };

  var setLoading = function (loading) {
    if (!submitBtn) return;
    submitBtn.classList.toggle('is-loading', loading);
    submitBtn.disabled = loading;
    submitBtn.setAttribute('aria-busy', String(loading));
  };

  /* ── ارسال ── */
  var sendInquiry = function (payload) {
    return fetch(FORM_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    }).then(function (response) {
      if (!response.ok) throw new Error('HTTP ' + response.status);
      return response;
    });
  };

  utils.on(form, 'submit', function (event) {
    event.preventDefault();
    setStatus('', '');

    // محافظت ضداسپم: فیلد پنهان باید خالی بماند
    if (honeypot && honeypot.value) {
      setStatus('error', 'ثبت درخواست انجام نشد؛ لطفاً دوباره تلاش کنید.');
      return;
    }

    var errors = validate();
    if (errors.length) {
      setStatus('error', 'لطفاً خطاهای مشخص‌شده را برطرف کنید.');
      errors[0].focus();
      return;
    }

    var payload = {
      name: form.elements.name.value.trim(),
      phone: normalizePhone(form.elements.phone.value),
      company: form.elements.company.value.trim(),
      activity: form.elements.activity.value,
      category: form.elements.category.value,
      volume: form.elements.volume.value,
      city: form.elements.city.value.trim(),
      message: form.elements.message.value.trim(),
      source: 'chasban-website'
    };

    setLoading(true);

    if (FORM_ENDPOINT) {
      // ── حالت واقعی: ارسال به بک‌اند ──
      sendInquiry(payload)
        .then(function () {
          form.reset();
          setStatus('success', 'درخواست شما ثبت شد؛ به‌زودی با شما تماس گرفته می‌شود.');
        })
        .catch(function () {
          setStatus('error', 'ارسال درخواست با خطا مواجه شد؛ لطفاً کمی بعد دوباره تلاش کنید یا از مسیر تماس اقدام کنید.');
        })
        .then(function () {
          setLoading(false);
        });
    } else {
      // ── حالت نمایشی (بدون بک‌اند): صادقانه و بدون پیام جعلی ──
      window.setTimeout(function () {
        setLoading(false);
        setStatus(
          'info',
          'اطلاعات فرم به‌درستی تکمیل و بررسی شد، اما ارسال واقعی هنوز فعال نیست؛ ' +
          'پس از اتصال فرم به سامانه فروش، درخواست شما ثبت خواهد شد.'
        );
      }, 600);
    }
  });
});
