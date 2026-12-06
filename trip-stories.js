document.addEventListener('DOMContentLoaded', () => {
  const section = document.querySelector('#stories');
  const gallery = section.querySelector('.gallery');
  const mode = new URLSearchParams(location.search).get('view') === 'slides' ? 'slides' : 'mosaic';
  const switcher = document.createElement('nav');
  switcher.className = 'stories-variants';
  switcher.setAttribute('aria-label', 'Варианты фотогалереи');
  switcher.innerHTML = '<a href="?view=mosaic#stories">Фотосетка</a><a href="?view=slides#stories">Листаемая галерея</a>';
  switcher.children[mode === 'slides' ? 1 : 0].setAttribute('aria-current', 'page');
  gallery.before(switcher);

  const figures = [...gallery.querySelectorAll('figure')];
  const photos = figures.map(figure => {
    const img = figure.querySelector('img');
    return { src: img.getAttribute('src'), alt: img.alt, caption: figure.querySelector('figcaption').textContent };
  });

  if (mode === 'mosaic') {
    gallery.classList.add('stories-mosaic');
    const viewer = document.createElement('dialog');
    viewer.className = 'stories-viewer';
    viewer.setAttribute('aria-labelledby', 'stories-viewer-caption');
    viewer.innerHTML = '<img alt=""><div class="viewer-caption"><p id="stories-viewer-caption"></p><form method="dialog"><button class="story-control" aria-label="Закрыть фотографию">×</button></form></div>';
    gallery.after(viewer);
    figures.forEach((figure, index) => {
      const photo = photos[index];
      const button = document.createElement('button');
      button.type = 'button';
      button.setAttribute('aria-label', 'Открыть фото — ' + photo.caption);
      const caption = document.createElement('span');
      caption.className = 'tile-caption';
      caption.textContent = photo.caption;
      caption.setAttribute('aria-hidden', 'true');
      button.append(figure.querySelector('img'), caption);
      figure.prepend(button);
      figure.querySelector('figcaption').hidden = true;
      button.addEventListener('click', () => {
        const image = viewer.querySelector('img');
        image.src = photo.src;
        image.alt = photo.alt;
        viewer.querySelector('p').textContent = photo.caption;
        viewer.showModal();
      });
    });
    return;
  }

  const carousel = document.createElement('div');
  carousel.innerHTML = '<figure class="story-feature"><div class="story-stage"></div><figcaption><p class="story-caption" aria-live="polite"></p><div class="story-arrows"><button type="button" class="story-control" aria-label="Предыдущее фото">←</button><button type="button" class="story-control" aria-label="Следующее фото">→</button></div></figcaption></figure><div class="story-strip" aria-label="Выбрать фотографию"></div>';
  gallery.replaceWith(carousel);
  const stage = carousel.querySelector('.story-stage');
  const caption = carousel.querySelector('.story-caption');
  const strip = carousel.querySelector('.story-strip');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let current = 0;
  let revision = 0;
  let touchStart;
  const thumbs = photos.map((photo, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'story-thumb';
    button.setAttribute('aria-label', photo.caption);
    button.setAttribute('aria-pressed', 'false');
    const thumbnail = new Image();
    thumbnail.alt = '';
    thumbnail.loading = 'lazy';
    thumbnail.src = photo.src;
    button.append(thumbnail);
    button.addEventListener('click', () => show(index));
    strip.append(button);
    return button;
  });
  async function show(index) {
    const ticket = ++revision;
    current = (index + photos.length) % photos.length;
    const photo = photos[current];
    const image = new Image();
    image.alt = photo.alt;
    image.src = photo.src;
    try { await image.decode(); } catch { return; }
    if (ticket !== revision) return;
    if (stage.lastElementChild) stage.replaceChildren(stage.lastElementChild);
    image.className = 'is-incoming';
    stage.append(image);
    caption.textContent = photo.caption;
    thumbs.forEach((button, pos) => button.setAttribute('aria-pressed', String(pos === current)));
    const thumb = thumbs[current];
    const viewport = strip.getBoundingClientRect();
    const card = thumb.getBoundingClientRect();
    if (card.left < viewport.left || card.right > viewport.right) {
      strip.scrollBy({ left: card.left - viewport.left, behavior: motion.matches ? 'instant' : 'smooth' });
    }
    if (!motion.matches && stage.children.length > 1 && image.animate) {
      await image.animate([{ opacity: 0, transform: 'scale(1.025)' }, { opacity: 1, transform: 'scale(1)' }], { duration: 420, easing: 'ease-out' }).finished;
    }
    if (ticket === revision) stage.replaceChildren(image);
  }
  const [prev, next] = carousel.querySelectorAll('.story-control');
  prev.addEventListener('click', () => show(current - 1));
  next.addEventListener('click', () => show(current + 1));
  carousel.addEventListener('keydown', event => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    show(current + (event.key === 'ArrowRight' ? 1 : -1));
  });
  stage.addEventListener('touchstart', event => {
    const point = event.changedTouches[0];
    touchStart = [point.clientX, point.clientY];
  }, { passive: true });
  stage.addEventListener('touchend', event => {
    if (!touchStart) return;
    const point = event.changedTouches[0];
    const dx = point.clientX - touchStart[0];
    const dy = point.clientY - touchStart[1];
    touchStart = undefined;
    if (Math.abs(dx) > 46 && Math.abs(dx) > Math.abs(dy)) show(current + (dx < 0 ? 1 : -1));
  }, { passive: true });
  show(0);
});
