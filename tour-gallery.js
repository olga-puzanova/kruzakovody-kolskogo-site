{
  const controlsTemplate = document.querySelector('#day-gallery-controls');
  const canObserve = "IntersectionObserver" in window;
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');

  for (const gallery of document.querySelectorAll('.day-gallery')) {
    const track = gallery.querySelector('.day-track');
    const count = track.children.length;
    gallery.append(controlsTemplate.content.cloneNode(true));
    let visible = false;
    let timer;

    function schedule() {
      clearTimeout(timer);
      if (visible && !document.hidden && !motion.matches) {
        timer = setTimeout(() => {
          if (!gallery.matches(':focus-within') && !gallery.matches(':hover')) move(1);
          schedule();
        }, 6800);
      }
    }

    function move(step) {
      const current = Math.round(track.scrollLeft / track.clientWidth);
      const next = (current + step + count) % count;
      const wrap = Math.abs(next - current) > 1;
      track.scrollTo({ left: next * track.clientWidth, behavior: motion.matches || wrap ? 'auto' : 'smooth' });
    }

    for (const [selector, step] of [['[data-day-prev]', -1], ['[data-day-next]', 1]]) {
      gallery.querySelector(selector).addEventListener('click', () => {
        move(step);
        schedule();
      });
    }
    track.addEventListener('pointerup', schedule);
    track.addEventListener('pointercancel', schedule);
    gallery.addEventListener('focusout', schedule);
    gallery.addEventListener('pointerleave', schedule);
    document.addEventListener('visibilitychange', schedule);
    motion.addEventListener('change', schedule);
    if (canObserve) new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      schedule();
    }, { threshold: .55 }).observe(gallery);
    gallery.classList.add('is-ready');
  }

  const program = document.querySelector('#program');
  const timeline = program.querySelector('.program-days');
  if (canObserve) {
    const sections = program.querySelectorAll('.program-head, .day-copy, .day-gallery');
    const markers = [...timeline.querySelectorAll('.day-label')];
    let frame = 0;
    const reveal = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add('is-revealed');
        reveal.unobserve(entry.target);
      }
    }, { rootMargin: '0px 0px -8% 0px', threshold: .12 });

    function drawTimeline() {
      frame = 0;
      if (motion.matches) return;
      const position = timeline.getBoundingClientRect();
      const readingLine = window.innerHeight * .67;
      const progress = Math.max(0, Math.min(1, (readingLine - position.top) / position.height));
      const reached = markers.map(marker => {
        const bounds = marker.getBoundingClientRect();
        return bounds.top + bounds.height / 2 <= readingLine;
      });
      timeline.style.setProperty('--timeline-progress', progress);
      markers.forEach((marker, index) => {
        marker.closest('.program-day').classList.toggle('has-passed-marker', reached[index]);
      });
    }

    function requestTimeline() {
      if (!frame) frame = requestAnimationFrame(drawTimeline);
    }

    function updateMotion() {
      program.classList.toggle('program-animated', !motion.matches);
      if (motion.matches) {
        reveal.disconnect();
        timeline.style.removeProperty('--timeline-progress');
      } else {
        sections.forEach(section => {
          if (!section.classList.contains('is-revealed')) reveal.observe(section);
        });
        requestTimeline();
      }
    }

    program.addEventListener('focusin', event => {
      const gallery = event.target.closest('.day-gallery');
      if (!gallery) return;
      gallery.classList.add('is-revealed');
      reveal.unobserve(gallery);
    });

    window.addEventListener('scroll', requestTimeline, { passive: true });
    window.addEventListener('resize', requestTimeline);
    motion.addEventListener('change', updateMotion);
    updateMotion();
  }
}
