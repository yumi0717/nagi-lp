'use strict';

// Mobile navigation: keyboard-friendly disclosure; no focus trap is needed.
const menuButton = document.querySelector('.menu-toggle');
const nav = document.querySelector('#site-nav');
const mobile = window.matchMedia('(max-width: 767px)');

if (menuButton && nav) {
  const label = menuButton.querySelector('.sr-only');
  const setMenu = (open) => {
    if (!open && mobile.matches && nav.contains(document.activeElement)) {
      menuButton.focus({ preventScroll: true });
    }
    nav.classList.toggle('is-open', open);
    nav.inert = mobile.matches && !open;
    menuButton.setAttribute('aria-expanded', String(open));
    label.textContent = open ? 'メニューを閉じる' : 'メニューを開く';
  };
  const syncViewport = () => {
    setMenu(false);
    nav.classList.toggle('is-enhanced', mobile.matches);
    menuButton.hidden = !mobile.matches;
  };
  menuButton.addEventListener('click', () => {
    setMenu(menuButton.getAttribute('aria-expanded') !== 'true');
  });
  nav.addEventListener('click', (event) => {
    if (event.target.closest('a') && mobile.matches) {
      menuButton.focus({ preventScroll: true });
      setMenu(false);
    }
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && nav.classList.contains('is-open')) {
      setMenu(false);
      menuButton.focus();
    }
  });
  document.addEventListener('click', (event) => {
    if (!nav.contains(event.target) && !menuButton.contains(event.target)) setMenu(false);
  });
  mobile.addEventListener('change', syncViewport);
  syncViewport();
}

// Fade-in on scroll. Never hide content if Intersection Observer is unavailable.
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
if ('IntersectionObserver' in window && !reducedMotion.matches) {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.remove('is-pending');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.08 });
  document.querySelectorAll('.reveal').forEach((element) => {
    if (element.getBoundingClientRect().top >= window.innerHeight) {
      element.classList.add('is-pending');
      observer.observe(element);
    }
  });
  // Make content immediately visible if keyboard focus reaches it.
  document.addEventListener('focusin', (event) => {
    const pending = event.target.closest('.is-pending');
    if (pending) {
      pending.classList.remove('is-pending');
      observer.unobserve(pending);
    }
  });
}

// FAQ: animate actual content height in both directions. Native details is
// retained for keyboard operation and as the no-JavaScript fallback.
if (typeof Element.prototype.animate === 'function') {
  document.querySelectorAll('.faq-list details').forEach((details) => {
    const summary = details.querySelector('summary');
    if (!summary) return;
    let animation = null;
    let targetOpen = details.open;

    const settle = (open) => {
      if (animation) { animation.onfinish = null; animation.cancel(); animation = null; }
      details.open = open;
      details.classList.remove('is-closing');
      details.style.removeProperty('height');
      details.style.removeProperty('overflow');
      targetOpen = open;
    };

    summary.addEventListener('click', (event) => {
      if (reducedMotion.matches) return; // Native immediate toggle.
      event.preventDefault();
      const open = animation ? !targetOpen : !details.open;
      const start = details.getBoundingClientRect().height;
      if (animation) { animation.onfinish = null; animation.cancel(); animation = null; }
      targetOpen = open;
      details.style.height = `${start}px`;
      details.style.overflow = 'hidden';
      details.open = true;
      details.classList.toggle('is-closing', !open);
      // Measure the natural expanded height, including wrapped text.
      details.style.height = 'auto';
      const end = open ? details.getBoundingClientRect().height : summary.getBoundingClientRect().height;
      details.style.height = `${start}px`;
      if (Math.abs(end - start) < 1) { settle(open); return; }
      animation = details.animate(
        [{ height: `${start}px` }, { height: `${end}px` }],
        { duration: 300, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'forwards' }
      );
      animation.onfinish = () => settle(open);
    });

    reducedMotion.addEventListener('change', () => {
      if (animation) settle(targetOpen);
    });
    window.addEventListener('resize', () => {
      if (animation) settle(targetOpen);
    });
  });
}

// Hide the mobile fixed CTA while the purchase section is visible.
const purchase = document.querySelector('#purchase');
const fixedCta = document.querySelector('.mobile-cta');
if (purchase && fixedCta && 'IntersectionObserver' in window) {
  const ctaObserver = new IntersectionObserver(([entry]) => {
    // Avoid hiding a keyboard-focused link; it will update on the next scroll.
    if (!fixedCta.contains(document.activeElement)) {
      fixedCta.classList.toggle('is-hidden', entry.isIntersecting);
    }
  }, { threshold: 0.2 });
  ctaObserver.observe(purchase);
  fixedCta.addEventListener('focusout', () => {
    const rect = purchase.getBoundingClientRect();
    fixedCta.classList.toggle('is-hidden', rect.top < window.innerHeight && rect.bottom > 0);
  });
}

// Demonstration only: never collect orders, personal information or payments.
const purchaseButton = document.querySelector('#purchase-button');
const dialog = document.querySelector('#purchase-dialog');
if (purchaseButton && dialog && typeof dialog.showModal === 'function') {
  purchaseButton.hidden = false;
  purchaseButton.addEventListener('click', () => dialog.showModal());
  dialog.addEventListener('close', () => purchaseButton.focus({ preventScroll: true }));
}
