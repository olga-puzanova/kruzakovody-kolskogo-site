for (const gallery of document.querySelectorAll('[data-hero-gallery]')) {
  const photos = [...gallery.querySelectorAll('img')];
  if (photos.length < 2 || typeof photos[0].animate !== 'function') continue;

  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const toggle = gallery.closest('.hero')?.querySelector('[data-hero-toggle]');
  const interval = 6500;
  const fade = 1200;
  const unavailable = new Set();
  let current = 0;
  let timer;
  let revision = 0;
  let transition;
  let paused = false;

  async function preload(index) {
    if (unavailable.has(index)) return false;
    const photo = photos[index];
    if (photo.dataset.src) {
      photo.src = photo.dataset.src;
      delete photo.dataset.src;
    }
    try {
      await photo.decode();
      return true;
    } catch {
      unavailable.add(index);
      return false;
    }
  }

  function schedule() {
    clearTimeout(timer);
    const active = ++revision;
    if (toggle) {
      toggle.hidden = motion.matches;
      toggle.textContent = paused ? 'Продолжить показ' : 'Приостановить фото';
    }
    gallery.classList.toggle('is-paused', paused || motion.matches);
    if (paused || motion.matches || document.hidden) {
      transition?.cancel();
      return;
    }
    if (unavailable.size < photos.length - 1) {
      preload((current + 1) % photos.length);
      timer = setTimeout(() => showNext(active), interval);
    }
  }

  async function showNext(active) {
    for (let step = 1; step < photos.length; step += 1) {
      const index = (current + step) % photos.length;
      const ready = await preload(index);
      if (active !== revision) return;
      if (!ready) continue;
      const outgoing = photos[current];
      const incoming = photos[index];
      incoming.classList.add('is-entering');

      // Keep the old photo fully opaque beneath the new one: no flash of the background.
      const animation = incoming.animate([{ opacity: 0 }, { opacity: 1 }], {
        duration: fade, easing: 'cubic-bezier(.4, 0, .2, 1)', fill: 'both',
      });
      transition = animation;
      try {
        await animation.finished;
        if (active !== revision) return;
        incoming.classList.add('is-current');
        incoming.removeAttribute('aria-hidden');
        outgoing.classList.remove('is-current');
        outgoing.setAttribute('aria-hidden', 'true');
        current = index;
      } catch {
        // Pausing (reduced motion or hidden tab) keeps the last settled image.
      } finally {
        incoming.classList.remove('is-entering');
        animation.cancel();
        if (transition === animation) transition = undefined;
      }
      break;
    }
    if (active === revision) schedule();
  }

  motion.addEventListener('change', schedule);
  document.addEventListener('visibilitychange', schedule);
  toggle?.addEventListener('click', () => {
    paused = !paused;
    schedule();
  });
  schedule();
}
