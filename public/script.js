
// ── Mobile navigation drawer ──────────────────────────────────────────────────
(function () {
  var navToggle = document.querySelector('[data-nav-toggle]');
  var nav = document.querySelector('[data-nav]');
  if (!navToggle || !nav) return;

  if (!nav.id) nav.id = 'main-nav';
  navToggle.setAttribute('aria-controls', nav.id);
  navToggle.setAttribute('aria-expanded', 'false');

  var backdrop = document.createElement('button');
  backdrop.type = 'button';
  backdrop.className = 'nav-backdrop';
  backdrop.setAttribute('aria-label', 'Close menu');
  backdrop.setAttribute('aria-hidden', 'true');
  document.body.appendChild(backdrop);

  function openMenu() {
    nav.classList.add('is-open');
    backdrop.classList.add('is-open');
    document.body.classList.add('mobile-menu-open');
    navToggle.setAttribute('aria-expanded', 'true');
    backdrop.setAttribute('aria-hidden', 'false');
    document.addEventListener('keydown', handleEscape);
  }

  function closeMenu() {
    nav.classList.remove('is-open');
    backdrop.classList.remove('is-open');
    document.body.classList.remove('mobile-menu-open');
    navToggle.setAttribute('aria-expanded', 'false');
    backdrop.setAttribute('aria-hidden', 'true');
    document.removeEventListener('keydown', handleEscape);
  }

  function handleEscape(e) {
    if (e.key === 'Escape') { closeMenu(); navToggle.focus(); }
  }

  navToggle.addEventListener('click', function () {
    nav.classList.contains('is-open') ? closeMenu() : openMenu();
  });

  backdrop.addEventListener('click', closeMenu);

  nav.querySelectorAll('a').forEach(function (link) {
    link.addEventListener('click', closeMenu);
  });

  window.addEventListener('pagehide', function () {
    document.body.classList.remove('mobile-menu-open');
  });
})();

// ── Active nav state ──────────────────────────────────────────────────────────
(function () {
  var path = window.location.pathname.replace(/\/$/, '') || '/';
  document.querySelectorAll('.main-nav a').forEach(function (link) {
    var href = (link.getAttribute('href') || '').replace(/\/$/, '') || '/';
    if (href === path || (href !== '' && href !== '/' && path.startsWith(href))) {
      link.setAttribute('aria-current', 'page');
    }
  });
})();

// ── Scroll reveal ─────────────────────────────────────────────────────────────
(function () {
  var revealEls = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });
    revealEls.forEach(function (el) { observer.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add('is-visible'); });
  }
})();
