(() => {
  const root = document.documentElement;
  const toggle = document.querySelector('.motion-toggle');
  const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
  const presentation = window.matchMedia('(min-width: 960px) and (min-height: 640px)');
  const links = [...document.querySelectorAll('.slide-progress a')];
  const chapters = links.map(link => document.getElementById(link.hash.slice(1)));
  const locationLabel = document.querySelector('.slide-location');
  const previous = document.querySelector('.step-previous');
  const next = document.querySelector('.step-next');
  const animations = new Set();
  let requested = true;
  let queued = false;
  let active = 0;
  let lastWheel = -Infinity;
  let wheelDistance = 0;
  let advanced = false;

  function stopMotion() {
    animations.forEach(animation => animation.cancel());
  }

  function syncMotion() {
    const active = requested && !preference.matches;
    root.dataset.motion = active ? 'on' : 'off';
    toggle.textContent = active ? 'Motion on' : 'Motion off';
    toggle.setAttribute('aria-pressed', String(active));
    toggle.disabled = preference.matches;
    if (!active) stopMotion();
  }

  function animate(element, frames, options) {
    if (root.dataset.motion === 'off' || !element.animate) return;
    const animation = element.animate(frames, {
      easing: 'cubic-bezier(.16, 1, .3, 1)',
      ...options,
    });
    animations.add(animation);
    animation.onfinish = animation.oncancel = () => animations.delete(animation);
  }

  function setStep(link, target) {
    if (target) {
      link.href = '#' + target.id;
      link.removeAttribute('aria-disabled');
    } else {
      link.removeAttribute('href');
      link.setAttribute('aria-disabled', 'true');
    }
  }

  function updateCurrentChapter() {
    queued = false;
    const readingLine = Math.max(100, window.innerHeight / 3);
    active = 0;
    chapters.forEach((chapter, position) => {
      if (chapter.getBoundingClientRect().top <= readingLine) active = position;
    });
    if (window.scrollY + window.innerHeight >= root.scrollHeight - 3) active = chapters.length - 1;
    links.forEach((link, position) => {
      if (position === active) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
    locationLabel.querySelector('strong').textContent = links[active].getAttribute('aria-label');
    locationLabel.querySelector('span').textContent = (active + 1) + ' / ' + chapters.length;
    setStep(previous, chapters[active - 1]);
    setStep(next, chapters[active + 1]);
  }

  function scheduleUpdate() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(updateCurrentChapter);
  }

  toggle.hidden = false;
  syncMotion();
  [locationLabel, previous, next].forEach(control => { control.hidden = false; });
  updateCurrentChapter();
  toggle.addEventListener('click', () => {
    requested = !requested;
    syncMotion();
  });
  preference.addEventListener('change', syncMotion);
  window.addEventListener('scroll', scheduleUpdate, { passive: true });
  window.addEventListener('resize', scheduleUpdate);
  window.addEventListener('load', scheduleUpdate);

  [...links, previous, next].forEach(link => {
    link.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      document.getElementById(link.hash.slice(1))?.focus({ preventScroll: true });
    });
  });

  document.querySelectorAll('[data-results]').forEach(link => {
    const dialog = document.getElementById(link.dataset.results);
    if (typeof dialog?.showModal !== 'function') return;
    link.setAttribute('aria-haspopup', 'dialog');
    link.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      dialog.showModal();
      animate(dialog, [
        { opacity: .55, transform: 'translateY(10px)' },
        { opacity: 1, transform: 'translateY(0)' },
      ], { duration: 240 });
      dialog.querySelectorAll('.results-after-bar').forEach((bar, position) => {
        animate(bar, [{ scale: '0 1' }, { scale: '1 1' }], {
          duration: 630,
          delay: 110 + position * 95,
          fill: 'backwards',
        });
      });
    });
  });

  window.addEventListener('wheel', event => {
    if (document.querySelector('.results-dialog[open]')) return;
    if (!presentation.matches || event.ctrlKey || event.shiftKey || Math.abs(event.deltaX) >= Math.abs(event.deltaY)) return;
    const direction = Math.sign(event.deltaY);
    const frame = event.target instanceof Element ? event.target.closest('.slide-frame') : null;
    if (frame && frame.scrollHeight > frame.clientHeight + 2) {
      const canScroll = direction > 0
        ? frame.scrollTop + frame.clientHeight < frame.scrollHeight - 2
        : frame.scrollTop > 2;
      if (canScroll) return;
    }

    if (event.timeStamp - lastWheel > 150) {
      wheelDistance = 0;
      advanced = false;
    }
    lastWheel = event.timeStamp;
    if (!event.cancelable) return;
    event.preventDefault();
    if (advanced) return;
    const scale = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? window.innerHeight : 1;
    wheelDistance += event.deltaY * scale;
    if (Math.abs(wheelDistance) < 34) return;

    advanced = true;
    const target = chapters[active + Math.sign(wheelDistance)];
    target?.scrollIntoView({ block: 'start', behavior: root.dataset.motion === 'off' ? 'instant' : 'smooth' });
  }, { passive: false });

  if (!location.hash || location.hash === '#overview') {
    animate(document.querySelector('.opening-copy h1'), [
      { clipPath: 'inset(0 100% 0 0)', transform: 'translateX(-14px)' },
      { clipPath: 'inset(0 0 0 0)', transform: 'translateX(0)' },
    ], { duration: 680 });
  }

  if ('IntersectionObserver' in window) {
    const slideMotion = new IntersectionObserver(entries => {
      entries.forEach(({target, isIntersecting}) => {
        if (!isIntersecting) return;
        if (target.matches('.case-map')) {
          target.querySelectorAll('.wire-pulse path').forEach((wire, position) => {
            animate(wire, [
              { strokeDashoffset: 12 },
              { strokeDashoffset: -100 },
            ], { duration: 1300, delay: position * 135, iterations: 2, easing: 'linear' });
          });
          return;
        }
        [...target.children].forEach((item, position) => {
          const art = item.querySelector('.brief-art');
          const route = item.querySelector('.step-trace');
          if (art) {
            [...art.children].forEach((piece, layer) => {
              animate(piece, [
                { opacity: 0, translate: '0 8px' },
                { opacity: 1, translate: '0 0' },
              ], { duration: 440, delay: position * 82 + layer * 78 });
            });
            return;
          }
          if (route) {
            const start = getComputedStyle(route).getPropertyValue('--trace-start').trim();
            animate(route, [
              { clipPath: start, opacity: 1 },
              { clipPath: 'inset(0)', opacity: 1, offset: .68 },
              { clipPath: 'inset(0)', opacity: 0 },
            ], { duration: 680, delay: position * 205 });
            return;
          }
          animate(item, [
            { opacity: 0.35, transform: 'translateY(9px)' },
            { opacity: 1, transform: 'translateY(0)' },
          ], { duration: 490, delay: position * 65 });
        });
      });
    }, { threshold: 0.38 });
    document.querySelectorAll('.case-map, [data-stagger]').forEach(item => slideMotion.observe(item));
  }

  window.addEventListener('beforeprint', stopMotion);
})();
