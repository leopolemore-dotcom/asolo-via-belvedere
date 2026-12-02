// Asolo · Via Belvedere — comportamenti della pagina
(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Copia negli appunti ---------- */
  const toast = $('#toast');
  let toastTimer;
  const flash = (msg) => {
    toast.textContent = msg;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('show'), 1600);
  };
  $$('[data-copy]').forEach((btn) => btn.addEventListener('click', async () => {
    const text = btn.dataset.copy;
    try { await navigator.clipboard.writeText(text); }
    catch {
      const ta = Object.assign(document.createElement('textarea'), { value: text });
      document.body.append(ta); ta.select(); document.execCommand('copy'); ta.remove();
    }
    flash('Copiato: ' + text);
  }));

  /* ---------- Barra in basso: sezione attiva ---------- */
  const dockLinks = $$('.dock a');
  const dockObs = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      dockLinks.forEach((a) => a.classList.toggle('on', a.getAttribute('href') === '#' + e.target.id));
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  dockLinks.forEach((a) => { const s = $(a.getAttribute('href')); if (s) dockObs.observe(s); });

  /* ---------- Il percorso: video che segue i passaggi ---------- */
  const film = $('#film');
  const screen = film.closest('.screen');
  const playBtn = $('#play');
  const bar = $('#bar');
  const clock = $('#clock');
  const steps = $$('.step');
  let loaded = false;
  let freePlay = false;   // true quando l'ospite preme play: il video scorre libero, con audio
  let stopAt = null;      // fine del tratto quando il video segue lo scorrimento

  const load = () => {
    if (loaded) return;
    loaded = true;
    film.src = film.dataset.src;
    film.preload = 'auto';
  };
  // Il video si scarica solo quando la sezione è vicina allo schermo
  new IntersectionObserver((entries, obs) => {
    if (entries.some((e) => e.isIntersecting)) { load(); obs.disconnect(); }
  }, { rootMargin: '0px 0px -25% 0px' }).observe($('#percorso'));

  const fmt = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
  film.addEventListener('timeupdate', () => {
    const d = film.duration || 82;
    bar.style.width = (film.currentTime / d * 100) + '%';
    clock.textContent = fmt(film.currentTime);
    if (stopAt !== null && film.currentTime >= stopAt) { film.pause(); stopAt = null; }
    if (freePlay) markStep(stepAt(film.currentTime));
  });
  film.addEventListener('play', () => screen.classList.add('playing'));
  film.addEventListener('pause', () => { screen.classList.remove('playing'); freePlay = false; });
  film.addEventListener('ended', () => { screen.classList.remove('playing'); freePlay = false; });

  const stepAt = (t) => {
    let cur = steps[0];
    steps.forEach((s) => { if (t >= +s.dataset.t) cur = s; });
    return cur;
  };
  const markStep = (step) => steps.forEach((s) => s.classList.toggle('on', s === step));
  const segmentEnd = (step) => {
    const i = steps.indexOf(step);
    return +(step.dataset.end || (steps[i + 1] && steps[i + 1].dataset.t) || film.duration || 82);
  };

  // Riproduce in silenzio solo il tratto del passaggio
  const playSegment = (step) => {
    load();
    film.muted = true;
    film.currentTime = +step.dataset.t;
    if (calm) return;
    stopAt = segmentEnd(step);
    film.play().catch(() => {});
  };

  // Scorrendo, il passaggio al centro dello schermo diventa attivo
  let active = null;
  const stepObs = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting || freePlay || e.target === active) return;
      active = e.target;
      markStep(active);
      playSegment(active);
    });
  }, { rootMargin: '-50% 0px -45% 0px' });
  steps.forEach((s) => stepObs.observe(s));

  // Tocco su un passaggio: il video va a quel punto
  steps.forEach((s) => s.addEventListener('click', () => {
    active = s; markStep(s); playSegment(s);
  }));

  // Tasto play: video intero, con audio, dal punto attuale
  playBtn.addEventListener('click', () => {
    load();
    freePlay = true; stopAt = null;
    film.muted = false;
    film.controls = false;
    film.play().catch(() => { film.muted = true; film.play(); });
  });
  film.addEventListener('click', () => { if (!film.paused) film.pause(); });

  // Se il video non c'è ancora, nasconde il tasto play
  film.addEventListener('error', () => screen.classList.add('novideo'), true);

  markStep(steps[0]);
})();
