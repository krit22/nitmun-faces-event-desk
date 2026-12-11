// Archived committee information used by the event’s inline directory.
const chapters = {
  unga: {
    code: 'UNGA',
    place: 'Iran',
    title: 'International security and human rights in Iran.',
    agenda:
      'The XIV agenda examines human rights violations, nuclear proliferation and regional security threats in Iran.',
  },
  unhrc: {
    code: 'UNHRC',
    place: 'Bangladesh',
    title: 'Human rights and democratic governance.',
    agenda:
      'The XIV council considers the political crisis in Bangladesh and its impact on democratic governance, the rule of law and fundamental human rights.',
  },
  aippm: {
    code: 'AIPPM',
    place: 'India',
    title: 'The future of electoral reform in India.',
    agenda:
      'The XIV agenda examines One Nation, One Election, transparency in political funding and the integrity of electoral rolls.',
  },
  ip: {
    code: 'IP',
    title: 'International Press',
    agenda:
      'Select International Press at registration, then rank the three committees you would like to cover. Press applicants do not enter portfolios.',
  },
};
const precisePointer = matchMedia('(hover: hover) and (pointer: fine)');
const pressArt = {
  still: 'assets/ip-notes.webp',
  floor: 'assets/ip-camera.webp',
};
const eventEntries = ['nitmunxv', 'nitmunxiv'];
const homeGrid = $('#home');
const briefRows = new Map();
const sectionsFromBottom = $$('[data-scroll-section]').reverse();
const sectionStops = $$('.section-rail [data-jump]');
let currentSection;
let firstEventVisit = true;
let waitingForIntro = false;
let introTimer;

function portraitAsset(key, pose) {
  return key === 'ip' ? pressArt[pose] : 'assets/' + key + '-' + pose + '.webp';
}
function loadPose(portrait, pose) {
  if (!portrait || motionPreference.matches) return;
  const image = $('.speaker-' + pose, portrait);
  if (image.hasAttribute('src')) return;
  image.addEventListener('load', () => portrait.classList.add('has-' + pose), {
    once: true,
  });
  image.src = portraitAsset(portrait.dataset.committee, pose);
}

function setPortrait(portrait, key) {
  portrait.dataset.committee = key;
  $('.speaker-still', portrait).src = portraitAsset(key, 'still');
  return portrait;
}

function onPreview(control, prepare) {
  control.addEventListener('pointerenter', (event) => {
    if (precisePointer.matches && event.pointerType !== 'touch') prepare();
  });
  control.addEventListener('focus', prepare);
}

function buildAssembly() {
  for (const key of ['unhrc', 'unga', 'ip', 'aippm']) {
    const delegate = setPortrait(
      template('hero-delegate').firstElementChild,
      key
    );
    const code = chapters[key].code;
    delegate.href = '#/' + key;
    delegate.setAttribute(
      'aria-label',
      'Explore ' + code + ' · ' + committeeNames[code]
    );
    $('.delegate-badge', delegate).textContent = code;
    if (key === 'unga') {
      const resting = element('img', undefined, 'speaker-rest');
      resting.alt = '';
      resting.decoding = 'async';
      $('.speaker-floor', delegate).before(resting);
    }
    $('.assembly').append(delegate);
  }
}

function buildPressStrip() {
  const strip = template('press-strip').firstElementChild;
  $('.press-first', strip).src = pressArt.still;
  $('.press-second', strip).dataset.src = pressArt.floor;
  return strip;
}

function loadDeferredPhoto(photo) {
  if (!photo.dataset.src) return;
  photo.addEventListener('load', () => photo.classList.add('ready'), {
    once: true,
  });
  photo.src = photo.dataset.src;
  delete photo.dataset.src;
}

// Only the artwork follows the pointer. Text and click targets stay in place.
function addPrintDepth(surface) {
  let frame = 0;
  let pointerX = 0;
  let pointerY = 0;
  function draw() {
    frame = 0;
    const box = surface.getBoundingClientRect();
    if (!box.width || !box.height) return;
    const x = ((pointerX - box.left) / box.width - 0.5) * 14;
    const y = ((pointerY - box.top) / box.height - 0.5) * 8;
    surface.style.setProperty('--ink-x', x.toFixed(1) + 'px');
    surface.style.setProperty('--ink-y', y.toFixed(1) + 'px');
  }
  function reset() {
    cancelAnimationFrame(frame);
    frame = 0;
    surface.style.removeProperty('--ink-x');
    surface.style.removeProperty('--ink-y');
  }
  surface.addEventListener(
    'pointermove',
    (event) => {
      if (
        !precisePointer.matches ||
        motionPreference.matches ||
        event.pointerType === 'touch'
      )
        return;
      pointerX = event.clientX;
      pointerY = event.clientY;
      if (!frame) frame = requestAnimationFrame(draw);
    },
    { passive: true }
  );
  surface.addEventListener('pointerleave', reset);
  surface.addEventListener('pointercancel', reset);
}

function buildCommitteeList() {
  for (const [key, c] of Object.entries(chapters)) {
    const press = key === 'ip';
    const article = element('article', undefined, 'brief-row');
    article.classList.add(press ? 'press-row' : 'speaker-row');
    article.dataset.committee = key;
    const toggle = button(
      '',
      () => setBrief(key, !article.classList.contains('open')),
      'brief-toggle'
    );
    toggle.id = 'open-' + key;
    const portrait = press
      ? null
      : setPortrait(template('committee-portrait').firstElementChild, key);
    const artLabel = portrait || buildPressStrip();
    function prepareCover() {
      if (motionPreference.matches) return;
      if (press) loadDeferredPhoto($('.press-second', artLabel));
      else loadPose(portrait, 'floor');
    }
    onPreview(toggle, prepareCover);
    const names = element('span', undefined, 'brief-name');
    names.append(element('b', c.code), element('span', committeeNames[c.code]));
    const mark = element('i', '+', 'expand-mark');
    mark.setAttribute('aria-hidden', 'true');
    const caption = element('span', undefined, 'brief-caption');
    caption.append(names, mark);
    toggle.append(artLabel, caption);
    const drawer = element('div', undefined, 'brief-drawer');
    drawer.id = 'brief-' + key;
    drawer.inert = true;
    toggle.setAttribute('aria-expanded', 'false');
    toggle.setAttribute('aria-controls', drawer.id);
    drawer.setAttribute('role', 'region');
    drawer.setAttribute('aria-labelledby', toggle.id);
    const clip = element('div');
    const content = element('div', undefined, 'brief-content');
    const copy = element('div', undefined, 'brief-copy');
    copy.append(
      element(
        'small',
        press ? 'Participation / Press' : 'XIV agenda / ' + c.place
      ),
      element('h3', c.title),
      element('p', c.agenda)
    );
    const actions = element('div', undefined, 'brief-actions');
    const guide = button(
      'Read ' + c.code + ' guide ↗',
      () => openGuide(c.code),
      'outline'
    );
    const apply = button(
      'Start registration →',
      () => openRegistration(press ? '' : c.code),
      'primary'
    );
    apply.dataset.preference = key;
    for (const control of [guide, apply]) {
      control.classList.add('magnetic');
      control.replaceChildren(
        element('span', control.textContent, 'magnet-label')
      );
    }
    actions.append(guide, apply);
    copy.append(actions);
    const art = element('div', undefined, 'brief-art');
    const picture = element('img');
    picture.alt = press
      ? 'International Press correspondent photographing the session'
      : 'Map highlighting ' + c.place;
    picture.decoding = 'async';
    picture.dataset.src = press
      ? pressArt.floor
      : 'assets/' + key + '-map.webp';
    art.append(picture);
    art.classList.add(press ? 'press-portrait-art' : 'agenda-map');
    content.append(copy, art);
    clip.append(content);
    drawer.append(clip);
    article.append(toggle, drawer);
    $('#committee-list').append(article);
    briefRows.set(key, {
      article,
      toggle,
      drawer,
      portrait,
      picture,
      prepareCover,
    });
  }
}
function setBrief(key, expanded) {
  for (const [
    name,
    { article, toggle, drawer, picture, prepareCover },
  ] of briefRows) {
    const selected = name === key && expanded;
    article.classList.toggle('open', selected);
    toggle.setAttribute('aria-expanded', String(selected));
    drawer.inert = !selected;
    if (selected) {
      prepareCover();
      loadDeferredPhoto(picture);
    }
  }
}
function jumpTo(id, smooth = true) {
  const section = document.getElementById(id);
  if (!section) return;
  if (
    id !== 'event-opening' &&
    document.documentElement.classList.contains('cover-active')
  )
    startScrollPose();
  const title = section.querySelector('h1, h2') || section;
  title.tabIndex = -1;
  title.focus({ preventScroll: true });
  section.scrollIntoView({
    block: 'start',
    behavior: smooth && !motionPreference.matches ? 'smooth' : 'instant',
  });
}
function cancelIntroHandoff() {
  waitingForIntro = false;
  clearTimeout(introTimer);
}
$('#event-title').addEventListener('animationend', (event) => {
  if (event.animationName !== 'title-in' || !waitingForIntro) return;
  introTimer = setTimeout(() => {
    waitingForIntro = false;
    if (document.hidden || panel.open || window.scrollY > 2) return;
    if ([document.body, $('#main')].includes(document.activeElement))
      jumpTo('about-event');
  }, 3500);
});
for (const type of ['pointerdown', 'touchstart', 'wheel', 'keydown', 'click']) {
  document.addEventListener(type, cancelIntroHandoff, {
    capture: true,
    passive: true,
  });
}
document.addEventListener('visibilitychange', cancelIntroHandoff);
document.addEventListener(
  'pointermove',
  (event) => {
    if (
      waitingForIntro &&
      (event.movementX || event.movementY) &&
      event.target.closest(
        '.hero-delegate, .topbar a, .topbar button, .cover-scroll'
      )
    )
      cancelIntroHandoff();
  },
  { passive: true }
);

function prepareHeading(heading) {
  const text = heading.textContent.trim();
  const words = document.createDocumentFragment();
  let index = 0;
  for (const word of text.split(/\s+/)) {
    const group = element('span', undefined, 'heading-word');
    group.setAttribute('aria-hidden', 'true');
    for (const letter of word) {
      const glyph = element('span', letter, 'heading-letter');
      glyph.style.setProperty('--letter', index++);
      group.append(glyph);
    }
    if (words.childNodes.length) words.append(' ');
    words.append(group);
  }
  heading.setAttribute('aria-label', text);
  heading.classList.add('wave-heading');
  heading.replaceChildren(words);
}

function setupEntrances() {
  if (!('IntersectionObserver' in window)) return;
  const headings = $$('.event-dock h2, .event-body .section-heading h2');
  headings.forEach(prepareHeading);
  const previews = new Map();
  const addRow = (cards) =>
    cards.forEach((control, order) => {
      previews.set(control, { order, timer: 0 });
    });
  addRow($$('.desk-grid .art-card'));
  addRow($$('.speaker-row .brief-toggle'));
  const blocks = $$('.about-grid article, .archive-clock, .desk-extras');
  const targets = [...headings, ...blocks, ...previews.keys()];
  const played = new Set();
  const sections = new Map();
  const reveals = new IntersectionObserver(
    (entries) => {
      for (const { target, isIntersecting } of entries) {
        if (!isIntersecting || played.has(target)) continue;
        // Stop observing before the first animation frame can move or resize the target.
        reveals.unobserve(target);
        played.add(target);
        const preview = previews.get(target);
        if (!preview) {
          target.classList.add('section-enter');
          continue;
        }
        if (motionPreference.matches) continue;
        const row = briefRows.get(
          target.closest('.brief-row')?.dataset.committee
        );
        if (row) {
          row.prepareCover();
          loadPose(row.portrait, 'rest');
        }
        preview.timer = setTimeout(() => {
          if (motionPreference.matches) return;
          target.classList.add('auto-preview');
          preview.timer = setTimeout(
            () => target.classList.remove('auto-preview'),
            390
          );
        }, 60 + preview.order * 150);
      }
    },
    { rootMargin: '0px 0px -3% 0px' }
  );
  for (const target of targets) {
    const section = target.closest('[data-scroll-section]');
    if (!sections.has(section)) sections.set(section, []);
    sections.get(section).push(target);
    if (!previews.has(target)) target.classList.add('reveal-ready');
    reveals.observe(target);
  }
  // A new visit starts only after the entire, stationary section has left a generous viewport margin.
  const departures = new IntersectionObserver(
    (entries) => {
      for (const { target: section, isIntersecting } of entries) {
        if (isIntersecting) continue;
        for (const target of sections.get(section)) {
          if (!played.delete(target)) continue;
          const preview = previews.get(target);
          if (preview) clearTimeout(preview.timer);
          target.classList.remove('section-enter', 'auto-preview');
          reveals.observe(target);
        }
      }
    },
    { rootMargin: '14% 0px' }
  );
  for (const section of sections.keys()) departures.observe(section);
  motionPreference.addEventListener('change', () => {
    for (const [target, preview] of previews) {
      clearTimeout(preview.timer);
      target.classList.remove('auto-preview');
    }
  });
}

function setupMagneticLabels() {
  const selector = '.magnetic, .art-card, .desk-feature';
  let resumeAt = 0;
  let active, frame, x, y;
  function clear() {
    cancelAnimationFrame(frame);
    frame = 0;
    if (!active) return;
    active.style.removeProperty('--pull-x');
    active.style.removeProperty('--pull-y');
    active = null;
  }
  function draw() {
    frame = 0;
    let nearest,
      bounds,
      distance = 36;
    for (const node of $$(selector, panel.open ? panel : document)) {
      if (node.closest('[inert]')) continue;
      const box = node.getBoundingClientRect();
      if (!box.width || !box.height) continue;
      const gap = Math.hypot(
        Math.max(box.left - x, x - box.right, 0),
        Math.max(box.top - y, y - box.bottom, 0)
      );
      if (gap >= distance) continue;
      nearest = node;
      bounds = box;
      distance = gap;
    }
    if (nearest !== active) clear();
    if (!nearest) return;
    active = nearest;
    const strength = 1 - distance / 36;
    const pull = (offset, limit) =>
      (Math.max(-limit, Math.min(limit, offset * 0.15)) * strength).toFixed(2) +
      'px';
    active.style.setProperty(
      '--pull-x',
      pull(x - bounds.left - bounds.width / 2, 7)
    );
    active.style.setProperty(
      '--pull-y',
      pull(y - bounds.top - bounds.height / 2, 4)
    );
  }
  document.addEventListener(
    'pointermove',
    (event) => {
      if (
        event.pointerType === 'touch' ||
        performance.now() < resumeAt ||
        !precisePointer.matches ||
        motionPreference.matches
      )
        return;
      x = event.clientX;
      y = event.clientY;
      if (!frame) frame = requestAnimationFrame(draw);
    },
    { passive: true }
  );
  document.addEventListener('pointerout', (event) => {
    if (!event.relatedTarget) clear();
  });
  document.addEventListener('keydown', clear);
  window.addEventListener(
    'scroll',
    () => {
      resumeAt = performance.now() + 90;
      if (active || frame) clear();
    },
    { passive: true }
  );
  window.addEventListener('blur', clear);
  motionPreference.addEventListener('change', clear);
}
let paintRequest = 0;
let poseHoldUntil = 0;
function startScrollPose() {
  const pin = $('.hero-pin');
  if (motionPreference.matches || pin.classList.contains('turning')) return;
  pin.classList.remove('arrive');
  pin.classList.add('turning');
  poseHoldUntil = performance.now() + 320;
  setTimeout(requestPaint, 335);
}
$('#event-opening').addEventListener(
  'wheel',
  (event) => {
    if (
      !event.ctrlKey &&
      !event.shiftKey &&
      event.deltaY > Math.abs(event.deltaX)
    )
      startScrollPose();
  },
  { passive: true }
);
function prepareAssemblyPoses() {
  for (const delegate of $$('.hero-delegate')) {
    loadPose(delegate, 'floor');
    if (delegate.dataset.committee === 'unga') loadPose(delegate, 'rest');
  }
}
function setCoverActive(active) {
  const root = document.documentElement;
  if (root.classList.contains('cover-active') === active) return;
  root.classList.toggle('cover-active', active);
  $('.section-rail').inert = active;
  $('.skip').textContent = active
    ? 'Skip to conference information'
    : 'Skip to content';
  if (active) prepareAssemblyPoses();
}
function paint() {
  paintRequest = 0;
  if ($('#event').hidden) return;
  if (waitingForIntro && window.scrollY > 2) cancelIntroHandoff();
  const pin = $('.hero-pin');
  const bounds = pin.getBoundingClientRect();
  const headerHeight = $('.topbar').offsetHeight;
  setCoverActive(bounds.bottom > (innerHeight + headerHeight) / 2);
  const marker = headerHeight + window.innerHeight * 0.35;
  const active = sectionsFromBottom.find(
    (section) => section.getBoundingClientRect().top <= marker
  );
  if (active && active !== currentSection) {
    currentSection = active;
    for (const stop of sectionStops) {
      if (stop.dataset.jump === active.id)
        stop.setAttribute('aria-current', 'location');
      else stop.removeAttribute('aria-current');
    }
  }
  const progress = motionPreference.matches
    ? 0
    : Math.max(
        0,
        Math.min(
          1,
          (headerHeight - bounds.top) / Math.max(1, bounds.height * 0.36)
        )
      );
  if (progress > 0) startScrollPose();
  else if (motionPreference.matches || performance.now() >= poseHoldUntil)
    pin.classList.remove('turning');
  pin.style.setProperty('--zoom', String(1 + progress * 0.12));
  pin.style.setProperty('--mask', progress * 36 + '%');
}
function requestPaint() {
  if (!paintRequest) paintRequest = requestAnimationFrame(paint);
}
function renderRoute(focus = true) {
  const route = location.hash.slice(2).toLowerCase();
  const legacyBrief = Object.hasOwn(chapters, route);
  const opening =
    eventEntries.includes(route) ||
    (!homeGrid && !legacyBrief && route !== 'about');
  const inEvent = opening || legacyBrief || route === 'about';
  if (panel.open) closePanel();
  cancelIntroHandoff();
  if (homeGrid) homeGrid.hidden = inEvent;
  $('#event').hidden = !inEvent;
  document.documentElement.classList.toggle('event-scroll', inEvent);
  if (!inEvent) setCoverActive(false);
  $$('[data-home]').forEach((n) => (n.hidden = inEvent));
  $$('[data-event]').forEach((n) => (n.hidden = !inEvent));
  if (homeGrid)
    $('.brand span').textContent = inEvent ? '← Home' : 'The Literary Circle';
  document.title = inEvent
    ? 'NITMUN XV · Faces of the Forum'
    : 'The Literary Circle · Events & publications';
  setBrief(legacyBrief ? route : '', legacyBrief);
  const cover = $('.hero-pin');
  poseHoldUntil = 0;
  cover.classList.remove('arrive', 'turning');
  window.scrollTo({ top: 0, behavior: 'instant' });
  if (inEvent) {
    waitingForIntro =
      firstEventVisit &&
      opening &&
      !motionPreference.matches &&
      !document.hidden;
    firstEventVisit = false;
    void cover.offsetWidth;
    cover.classList.add('arrive');
  }
  if (focus) $('#main').focus({ preventScroll: true });
  if (legacyBrief) {
    const { toggle } = briefRows.get(route);
    toggle.focus({ preventScroll: true });
    toggle.scrollIntoView({ block: 'start', behavior: 'instant' });
  }
  if (route === 'about') jumpTo('about-event', false);
  refreshEvent();
  paint();
}
window.addEventListener('hashchange', () => {
  cancelIntroHandoff();
  if (document.startViewTransition && !motionPreference.matches) {
    const transition = document.startViewTransition(() => renderRoute());
    // A viewport resize can skip the animation while the route still renders.
    transition.ready.catch(() => {});
  } else renderRoute();
});
window.addEventListener(
  'scroll',
  () => {
    if (
      window.scrollY > 0 &&
      document.documentElement.classList.contains('cover-active')
    )
      startScrollPose();
    requestPaint();
  },
  { passive: true }
);
window.addEventListener('resize', requestPaint);
motionPreference.addEventListener('change', () => {
  cancelIntroHandoff();
  if (document.documentElement.classList.contains('cover-active'))
    prepareAssemblyPoses();
  requestPaint();
});
document.addEventListener('click', (event) => {
  const jump = event.target.closest('[data-jump]');
  if (jump) jumpTo(jump.dataset.jump);
  const edit = event.target.closest('[data-edit]');
  if (edit) editAbout(edit.dataset.edit);
  const action = event.target.closest('[data-action]')?.dataset.action;
  if (action === 'register') isStaff() ? openAdmin() : openRegistration();
  if (action === 'guides') openGuides();
  if (action === 'gallery') openGallery();
  if (action === 'assistant') openAssistant();
  if (action === 'preview') showPreview();
  if (action === 'home-account') openHomeAccount();
});
$('.skip').onclick = (e) => {
  e.preventDefault();
  if (document.documentElement.classList.contains('cover-active'))
    jumpTo('about-event', false);
  else $('#main').focus();
};
const brand = $('.brand');
const backToOpening = $('.site-foot a');
if (homeGrid) {
  brand.href = backToOpening.href = '#/';
  brand.setAttribute('aria-label', 'Literary Circle home');
  backToOpening.textContent = '← Literary Circle home';
} else {
  for (const link of [brand, backToOpening]) {
    link.addEventListener('click', () => {
      if (location.hash === link.hash) jumpTo('event-opening');
    });
  }
}
buildAssembly();
buildCommitteeList();
setupEntrances();
setupMagneticLabels();
$$('.featured, .speaker-row .brief-toggle, .desk-grid .art-card').forEach(
  addPrintDepth
);
save();
renderRoute(false);
setInterval(() => {
  if (!$('#event').hidden) tick();
}, 1000);
