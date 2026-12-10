(() => {
  'use strict';
  const menuButton = document.getElementById('menuToggle');
  const navLinks = document.getElementById('navLinks');
  if (menuButton && navLinks) {
    menuButton.addEventListener('click', () => {
      const open = navLinks.classList.toggle('open');
      menuButton.setAttribute('aria-expanded', String(open));
      menuButton.setAttribute('aria-label', open ? 'Fermer le menu' : 'Ouvrir le menu');
    });
    navLinks.querySelectorAll('a').forEach(link => link.addEventListener('click', () => {
      navLinks.classList.remove('open'); menuButton.setAttribute('aria-expanded', 'false');
    }));
  }
  document.getElementById('year').textContent = new Date().getFullYear();
  const revealItems = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => entries.forEach(entry => {
      if (entry.isIntersecting) { entry.target.classList.add('on'); observer.unobserve(entry.target); }
    }), { threshold: 0.12 });
    revealItems.forEach(item => observer.observe(item));
  } else revealItems.forEach(item => item.classList.add('on'));

  const cards = [...document.querySelectorAll('.stage-card')];
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (cards.length) {
    let frame = 0;
    const animate = time => {
      const gap = Math.min(175, Math.max(112, window.innerWidth / 6.8));
      cards.forEach((card, index) => {
        const position = ((index + time / 3000) % cards.length) - (cards.length - 1) / 2;
        card.style.transform = `translateX(${position * gap}px) translateY(${-position * position * 3.3}px) rotateY(${-position * 12}deg)`;
        card.style.opacity = String(Math.max(0.08, Math.min(1, (cards.length / 2 - Math.abs(position)) * 1.8)));
      });
      if (!reduceMotion) frame = requestAnimationFrame(animate);
    };
    if (reduceMotion) animate(0); else frame = requestAnimationFrame(animate);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && frame) cancelAnimationFrame(frame);
      else if (!document.hidden && !reduceMotion) frame = requestAnimationFrame(animate);
    });
  }

  window.showToast = message => {
    const old = document.querySelector('.toast'); if (old) old.remove();
    const toast = document.createElement('div'); toast.className = 'toast'; toast.setAttribute('role', 'status');
    toast.textContent = message; document.body.append(toast); window.setTimeout(() => toast.remove(), 2400);
  };
})();
