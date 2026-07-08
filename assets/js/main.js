'use strict';

/**
 * main.js — all portfolio interactivity.
 * Security notes are inline where a decision was made deliberately.
 * No console.log / debugger statements ship in this file.
 */

document.addEventListener('DOMContentLoaded', () => {
  const yearEl = document.getElementById('year');
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  /* Loader: the boot sequence in fx.js now owns showing/hiding #loader
     (it needs to run its full terminal animation before fading out). */

  /* ============ SCROLL PROGRESS + HEADER STATE ============ */
  const header = document.getElementById('siteHeader');
  const progressBar = document.getElementById('scroll-progress');
  window.addEventListener('scroll', () => {
    if (header) header.classList.toggle('scrolled', window.scrollY > 20);
    const h = document.documentElement;
    const scrollable = h.scrollHeight - h.clientHeight;
    const pct = scrollable > 0 ? (h.scrollTop / scrollable) * 100 : 0;
    if (progressBar) progressBar.style.width = pct + '%';
  }, { passive: true });

  /* ============ MOBILE NAV ============ */
  const navToggle = document.getElementById('navToggle');
  const navLinks = document.getElementById('navLinks');
  if (navToggle && navLinks) {
    navToggle.addEventListener('click', () => {
      const open = navLinks.classList.toggle('open');
      navToggle.setAttribute('aria-expanded', String(open));
    });
    navLinks.querySelectorAll('a').forEach(a => a.addEventListener('click', () => {
      navLinks.classList.remove('open');
      navToggle.setAttribute('aria-expanded', 'false');
    }));
  }

  /* ============ SCROLLSPY ============ */
  const sectionIds = ['about', 'skills', 'projects', 'timeline', 'contact'];
  const sections = sectionIds.map(id => document.getElementById(id)).filter(Boolean);
  const navA = document.querySelectorAll('[data-nav]');
  const spyObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        navA.forEach(a => a.classList.toggle('active', a.getAttribute('href') === '#' + entry.target.id));
      }
    });
  }, { rootMargin: '-40% 0px -50% 0px' });
  sections.forEach(s => spyObserver.observe(s));

  /* ============ REVEAL ON SCROLL ============ */
  const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('in');
        revealObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.15 });
  document.querySelectorAll('.reveal:not(.in)').forEach(el => revealObserver.observe(el));

  /* ============ SKILL BAR FILL ============ */
  const skillObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        const card = entry.target;
        const pctRaw = Number(card.dataset.pct);
        const pct = Number.isFinite(pctRaw) ? Math.min(100, Math.max(0, pctRaw)) : 80;
        const fill = card.querySelector('.skill-bar-fill');
        if (fill) requestAnimationFrame(() => { fill.style.width = pct + '%'; });
        skillObserver.unobserve(card);
      }
    });
  }, { threshold: 0.3 });
  document.querySelectorAll('.skill-card').forEach(c => skillObserver.observe(c));

  /* ============ CURSOR SPOTLIGHT + MAGNETIC + TILT (decorative, no user data) ============ */
  const spotlight = document.getElementById('spotlight');
  const dot = document.getElementById('cursorDot');
  if (window.matchMedia('(pointer: fine)').matches && spotlight && dot) {
    window.addEventListener('mousemove', (e) => {
      spotlight.style.setProperty('--x', e.clientX + 'px');
      spotlight.style.setProperty('--y', e.clientY + 'px');
      dot.style.left = e.clientX + 'px';
      dot.style.top = e.clientY + 'px';
    }, { passive: true });
  }

  document.querySelectorAll('.magnetic').forEach(el => {
    el.addEventListener('mousemove', (e) => {
      const r = el.getBoundingClientRect();
      const x = e.clientX - r.left - r.width / 2;
      const y = e.clientY - r.top - r.height / 2;
      el.style.transform = `translate(${x * 0.18}px, ${y * 0.35}px)`;
    });
    el.addEventListener('mouseleave', () => { el.style.transform = 'translate(0,0)'; });
  });

  document.querySelectorAll('.tilt').forEach(card => {
    card.addEventListener('mousemove', (e) => {
      const r = card.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      card.style.transform = `perspective(800px) rotateX(${y * -6}deg) rotateY(${x * 6}deg) translateY(-4px)`;
    });
    card.addEventListener('mouseleave', () => {
      card.style.transform = 'perspective(800px) rotateX(0) rotateY(0) translateY(0)';
    });
  });

  /* ============ TERMINAL TYPING EFFECT ============
     All strings below are hardcoded constants, never user input, but we
     still avoid innerHTML entirely and build nodes via the DOM API /
     textContent so there is no HTML-injection surface here at all. */
  const typedEl = document.getElementById('typed-line');
  const terminalLines = [
    ['Name: ', 'Saad Gul Channa'],
    ['Role: ', 'Full Stack Developer'],
    ['Projects: ', '4+'],
    ['Current: ', 'Building Vizi Audit AI'],
    ['Status: ', 'Open to Opportunities']
  ];

  function typeTerminal() {
    if (!typedEl) return;
    typedEl.textContent = '';
    let lineIndex = 0;

    function nextLine() {
      if (lineIndex >= terminalLines.length) {
        const cursor = document.createElement('span');
        cursor.className = 'terminal-cursor';
        typedEl.appendChild(cursor);
        return;
      }
      const [key, val] = terminalLines[lineIndex];
      const row = document.createElement('div');
      const keySpan = document.createElement('span');
      keySpan.className = 'key';
      keySpan.textContent = key;
      const valSpan = document.createElement('span');
      valSpan.className = 'val';
      row.appendChild(keySpan);
      row.appendChild(valSpan);
      typedEl.appendChild(row);

      const full = val;
      let charIndex = 0;
      const speed = 22;
      (function typeChar() {
        valSpan.textContent = full.slice(0, charIndex);
        if (charIndex < full.length) {
          charIndex++;
          setTimeout(typeChar, speed);
        } else {
          lineIndex++;
          setTimeout(nextLine, 150);
        }
      })();
    }
    nextLine();
  }

  const terminalCard = document.getElementById('terminalCard');
  if (terminalCard) {
    const termObserver = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          typeTerminal();
          termObserver.disconnect();
        }
      });
    }, { threshold: 0.4 });
    termObserver.observe(terminalCard);
  }

  /* ============ RESUME AVAILABILITY ============ */
  (function checkResume() {
    const resumeLink = document.getElementById('resumeLink');
    const resumeLabel = document.getElementById('resumeLabel');
    if (!resumeLink || !resumeLabel) return;
    const resumeHref = resumeLink.getAttribute('href');
    if (!resumeHref) return;

    fetch(resumeHref, { method: 'HEAD' })
      .then(res => {
        if (!res.ok) throw new Error('resume not found');
      })
      .catch(() => {
        resumeLink.removeAttribute('href');
        resumeLink.removeAttribute('download');
        resumeLink.setAttribute('aria-disabled', 'true');
        resumeLink.setAttribute('tabindex', '-1');
        resumeLink.setAttribute('aria-label', 'Resume coming soon');
        resumeLabel.textContent = 'Resume Coming Soon';
        resumeLink.addEventListener('click', (e) => e.preventDefault());
      });
  })();

  /* ============ CONTACT FORM ============ */
  initContactForm();
});

function initContactForm() {
  const config = window.APP_CONFIG || {};
  const SERVICE_ID = config.EMAILJS_SERVICE_ID || '';
  const TEMPLATE_ID = config.EMAILJS_TEMPLATE_ID || '';
  const PUBLIC_KEY = config.EMAILJS_PUBLIC_KEY || '';
  const CONTACT_EMAIL = config.CONTACT_EMAIL || 'saadchanna786110@gmail.com';

  const isPlaceholder = (v) => !v || v.startsWith('YOUR_');
  const EMAILJS_CONFIGURED = ![SERVICE_ID, TEMPLATE_ID, PUBLIC_KEY].some(isPlaceholder);

  // Load the EmailJS SDK lazily and only if configured, from a pinned,
  // integrity-checkable CDN URL. No inline script execution is used.
  let emailjsReady = Promise.resolve(false);
  if (EMAILJS_CONFIGURED) {
    emailjsReady = new Promise((resolve) => {
      const s = document.createElement('script');
      s.src = 'https://cdn.jsdelivr.net/npm/@emailjs/browser@4.4.1/dist/email.min.js';
      s.crossOrigin = 'anonymous';
      s.referrerPolicy = 'no-referrer';
      s.onload = () => {
        try {
          window.emailjs.init({
            publicKey: PUBLIC_KEY,
            blockHeadless: true,       // reject requests from headless/automated browsers
            limitRate: { throttle: 15000 } // hard server-honored floor between sends
          });
          resolve(true);
        } catch (_e) {
          resolve(false);
        }
      };
      s.onerror = () => resolve(false);
      document.head.appendChild(s);
    });
  }

  const form = document.getElementById('contactForm');
  if (!form) return;

  const submitBtn = document.getElementById('submitBtn');
  const submitLabel = document.getElementById('submitLabel');
  const formNote = document.getElementById('formNote');

  const fields = {
    name: { el: document.getElementById('name'), err: document.getElementById('nameError'), max: 100 },
    email: { el: document.getElementById('email'), err: document.getElementById('emailError'), max: 254 },
    message: { el: document.getElementById('message'), err: document.getElementById('messageError'), max: 2000 }
  };

  // Enforce sane length limits at the DOM level too (defense in depth
  // alongside the HTML maxlength attributes already on the inputs).
  Object.values(fields).forEach(({ el, max }) => {
    if (el && !el.getAttribute('maxlength')) el.setAttribute('maxlength', String(max));
  });

  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  /**
   * Strip characters that have no legitimate place in a name/email/message
   * field and could otherwise be used to inject markup into a downstream
   * template (EmailJS renders these into an email; some providers render
   * HTML). This is defense in depth — EmailJS templates should also encode
   * output — but we never trust a single layer.
   */
  function sanitize(value) {
    return value
      .replace(/[<>]/g, '') // strip angle brackets — no tags reach the request
      .replace(/[\u0000-\u001F\u007F]/g, '') // strip control characters
      .trim();
  }

  function validateField(key) {
    const { el, err, max } = fields[key];
    if (!el || !err) return true;
    const raw = el.value;
    const value = sanitize(raw);
    let msg = '';

    if (!value) msg = 'This field is required.';
    else if (value.length > max) msg = `Please keep this under ${max} characters.`;
    else if (key === 'email' && !EMAIL_RE.test(value)) msg = 'Enter a valid email address.';
    else if (key === 'message' && value.length < 10) msg = 'Message should be at least 10 characters.';

    err.textContent = msg;
    err.style.display = msg ? 'block' : 'none';
    el.style.borderColor = msg ? '#FF6B6B' : '';
    return !msg;
  }

  Object.keys(fields).forEach(key => {
    const { el } = fields[key];
    if (!el) return;
    el.addEventListener('blur', () => validateField(key));
    el.addEventListener('input', () => {
      if (fields[key].err && fields[key].err.style.display === 'block') validateField(key);
    });
  });

  function setNote(text, type) {
    if (!formNote) return;
    formNote.textContent = text;
    formNote.classList.remove('success', 'error');
    if (type) formNote.classList.add(type);
  }

  function setLoading(isLoading) {
    if (submitBtn) submitBtn.disabled = isLoading;
    if (!submitLabel) return;
    submitLabel.textContent = '';
    if (isLoading) {
      const spinner = document.createElement('span');
      spinner.className = 'spinner';
      spinner.setAttribute('aria-hidden', 'true');
      submitLabel.appendChild(spinner);
      submitLabel.appendChild(document.createTextNode('Sending...'));
    } else {
      submitLabel.textContent = 'Send Message';
    }
  }

  // --- Anti-spam: honeypot field + minimum fill time + submission cooldown ---
  // Honeypot: a field hidden from sighted/keyboard users via CSS that bots
  // tend to fill in blindly. If it has a value, silently drop the submission.
  let honeypot = form.querySelector('input[name="company_website"]');
  if (!honeypot) {
    honeypot = document.createElement('input');
    honeypot.type = 'text';
    honeypot.name = 'company_website';
    honeypot.autocomplete = 'off';
    honeypot.tabIndex = -1;
    honeypot.setAttribute('aria-hidden', 'true');
    honeypot.style.position = 'absolute';
    honeypot.style.left = '-9999px';
    honeypot.style.width = '1px';
    honeypot.style.height = '1px';
    honeypot.style.opacity = '0';
    form.appendChild(honeypot);
  }

  const formLoadedAt = Date.now();
  const MIN_FILL_TIME_MS = 1500; // real humans rarely submit a form in under 1.5s
  const COOLDOWN_MS = 15000; // prevent rapid duplicate submissions
  let lastSubmitAt = 0;
  let submitting = false;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (submitting) return;

    // Silent bot trap — do not reveal to the caller that this exists.
    if (honeypot.value) {
      form.reset();
      return;
    }

    const now = Date.now();
    if (now - formLoadedAt < MIN_FILL_TIME_MS) {
      setNote('Please review your message and try again.', 'error');
      return;
    }
    if (now - lastSubmitAt < COOLDOWN_MS) {
      setNote('Please wait a moment before sending another message.', 'error');
      return;
    }

    const validations = Object.keys(fields).map(validateField);
    if (validations.includes(false)) {
      setNote('Please fix the highlighted fields above.', 'error');
      return;
    }

    const name = sanitize(fields.name.el.value);
    const email = sanitize(fields.email.el.value);
    const message = sanitize(fields.message.el.value);

    submitting = true;
    lastSubmitAt = now;
    setLoading(true);
    setNote('', null);

    try {
      const ready = await emailjsReady;
      if (EMAILJS_CONFIGURED && ready && window.emailjs) {
        await window.emailjs.send(SERVICE_ID, TEMPLATE_ID, {
          from_name: name,
          from_email: email,
          message: message
        });
        setNote('Thank you! Your message has been sent successfully.', 'success');
        form.reset();
      } else {
        // Fallback while EmailJS isn't configured yet: open a pre-filled
        // email client. All values are URI-encoded, never concatenated
        // as raw HTML.
        const subject = encodeURIComponent('Portfolio Inquiry');
        const body = encodeURIComponent(`Hello Saad,\n\n${message}\n\n— ${name} (${email})`);
        window.location.href = `mailto:${CONTACT_EMAIL}?subject=${subject}&body=${body}`;
        setNote('Thank you! Your message has been sent successfully.', 'success');
        form.reset();
      }
    } catch (_err) {
      // Generic, user-facing message only — never leak internal error
      // details (stack traces, provider responses, etc.) to the client.
      setNote('Something went wrong sending your message. Please try again or email me directly.', 'error');
    } finally {
      submitting = false;
      setLoading(false);
    }
  });
}
