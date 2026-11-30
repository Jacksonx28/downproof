(() => {
  const root = document.documentElement;
  const colorPreference = matchMedia('(prefers-color-scheme: dark)');
  const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
  let savedTheme = null;
  try {
    savedTheme = localStorage.getItem('dp-theme') || localStorage.getItem('downproof-theme');
  } catch (_) { /* System preference still works if storage is unavailable. */ }
  if (!['dark', 'light'].includes(savedTheme)) savedTheme = null;
  root.dataset.theme = savedTheme || (colorPreference.matches ? 'dark' : 'light');

  document.addEventListener('DOMContentLoaded', () => {
    const toggle = document.getElementById('theme-toggle');
    const animations = new Set();
    function animate(element, frames, options) {
      if (motionPreference.matches || !element.animate) return;
      const animation = element.animate(frames, options);
      animations.add(animation);
      animation.finished.catch(() => {}).finally(() => animations.delete(animation));
    }
    function syncTheme() {
      const dark = root.dataset.theme === 'dark';
      if (toggle) {
        toggle.textContent = dark ? '☼' : '◐';
        toggle.setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode');
        toggle.title = toggle.getAttribute('aria-label');
      }
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#0A0908' : '#FAFAF8');
    }
    syncTheme();
    toggle?.addEventListener('click', () => {
      savedTheme = root.dataset.theme === 'dark' ? 'light' : 'dark';
      root.dataset.theme = savedTheme;
      try {
        localStorage.setItem('dp-theme', savedTheme);
        localStorage.setItem('downproof-theme', savedTheme);
      } catch (_) { /* The current page still changes theme. */ }
      syncTheme();
    });
    colorPreference.addEventListener('change', event => {
      if (!savedTheme) {
        root.dataset.theme = event.matches ? 'dark' : 'light';
        syncTheme();
      }
    });
    addEventListener('storage', event => {
      if (['dp-theme', 'downproof-theme'].includes(event.key) && ['dark', 'light'].includes(event.newValue)) {
        savedTheme = event.newValue;
        root.dataset.theme = savedTheme;
        syncTheme();
      }
    });

    const menu = document.getElementById('menu-toggle');
    const nav = document.getElementById('primary-nav');
    function closeMenu() {
      nav?.classList.remove('open');
      menu?.setAttribute('aria-expanded', 'false');
      menu?.setAttribute('aria-label', 'Open menu');
    }
    menu?.addEventListener('click', () => {
      if (!nav) return;
      const open = nav.classList.toggle('open');
      menu.setAttribute('aria-expanded', String(open));
      menu.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
      if (open) nav.querySelector('a')?.focus();
    });
    nav?.querySelectorAll('a').forEach(link => link.addEventListener('click', closeMenu));
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && nav?.classList.contains('open')) {
        closeMenu();
        menu?.focus();
      }
    });
    document.addEventListener('click', event => {
      if (!event.target.closest('.site-header')) closeMenu();
      const control = event.target.closest('button,.button');
      if (control && !control.disabled) {
        animate(control, [{scale: 1}, {scale: .96}, {scale: 1}], {duration: 240, easing: 'cubic-bezier(.22,1,.36,1)'});
      }
    });
    matchMedia('(min-width:851px)').addEventListener('change', event => {
      if (event.matches) closeMenu();
    });

    // The long homepage gets a compact return control only after a meaningful scroll.
    if (document.querySelector('.hero') && document.getElementById('checker')) {
      const compactScreen = matchMedia('(max-width:850px)');
      const topButton = document.createElement('button');
      topButton.type = 'button';
      topButton.className = 'scroll-top';
      topButton.hidden = true;
      topButton.setAttribute('aria-label', 'Scroll to top');
      topButton.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="m6 11 6-6 6 6M12 5v14" stroke-linecap="round" stroke-linejoin="round"/></svg><span>Top</span>';
      document.body.append(topButton);
      let scrollFrame = 0;
      function updateTopButton() {
        scrollFrame = 0;
        const editing = document.activeElement?.matches('input,select,textarea');
        const show = compactScreen.matches && scrollY > Math.max(innerHeight * 1.5, 800) && !editing;
        const wasHidden = topButton.hidden;
        topButton.hidden = !show;
        if (show && wasHidden) animate(topButton, [{opacity: 0, translate: '0 8px'}, {opacity: 1, translate: '0 0'}], {duration: 200, easing: 'ease-out'});
      }
      function scheduleTopUpdate() {
        if (!scrollFrame) scrollFrame = requestAnimationFrame(updateTopButton);
      }
      addEventListener('scroll', scheduleTopUpdate, {passive: true});
      addEventListener('resize', scheduleTopUpdate, {passive: true});
      document.addEventListener('focusin', scheduleTopUpdate);
      document.addEventListener('focusout', scheduleTopUpdate);
      compactScreen.addEventListener('change', updateTopButton);
      topButton.addEventListener('click', () => {
        document.querySelector('.site-header .brand')?.focus({preventScroll: true});
        scrollTo({top: 0, behavior: motionPreference.matches ? 'instant' : 'smooth'});
      });
      updateTopButton();
    }

    // Content is always visible without JS. Motion enhances its first appearance.
    let observer;
    const reveals = document.querySelectorAll('.hero-heading > *, .section-heading, .feature, .trust-copy, .proof-card, .faq-grid > div, .final-cta .wrap, .page-heading > *, .toolbar, .cards > article, .steps > article, .watch-banner, .footer-grid > *');
    if ('IntersectionObserver' in window) {
      observer = new IntersectionObserver(entries => {
        entries.filter(entry => entry.isIntersecting).forEach((entry, index) => {
          animate(entry.target, [{opacity: 0, translate: '0 18px'}, {opacity: 1, translate: '0 0'}], {
            duration: 620, delay: Math.min(index * 55, 165), easing: 'cubic-bezier(.22,1,.36,1)', fill: 'backwards'
          });
          observer.unobserve(entry.target);
        });
      }, {threshold: .08});
      reveals.forEach(element => observer.observe(element));
    }
    document.addEventListener('toggle', event => {
      if (event.target.tagName !== 'DETAILS' || !event.target.open) return;
      Array.from(event.target.children).filter(child => child.tagName !== 'SUMMARY').forEach(child => {
        animate(child, [{opacity: 0, translate: '0 -6px'}, {opacity: 1, translate: '0 0'}], {duration: 260, easing: 'ease-out'});
      });
    }, true);
    motionPreference.addEventListener('change', event => {
      if (event.matches) {
        animations.forEach(animation => animation.cancel());
        observer?.disconnect();
      }
    });
  });
})();
