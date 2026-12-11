// Shared dialog and tab-local demo state. All user-entered text goes through textContent.
const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
const panel = $('#panel');
const body = $('#panel-body');
function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (className) node.className = className;
  return node;
}
function button(label, action, className = 'outline') {
  const node = element('button', label, className);
  node.type = 'button';
  node.addEventListener('click', action);
  return node;
}
function template(id) {
  return document.getElementById(id).content.cloneNode(true);
}
function options(select, values) {
  for (const value of values) select.add(new Option(value, value));
}
function row(label, detail, action) {
  const node = button('', action, 'row-btn');
  node.append(element('strong', label), element('small', detail));
  return node;
}

const accounts = {
  student: {
    name: 'Mira Sen',
    email: 'mira.25cs101@btech.nitdgp.ac.in',
    role: 'student',
  },
  returning: {
    name: 'Dev Rao',
    email: 'dev.24cs205@btech.nitdgp.ac.in',
    role: 'student',
  },
  staff: { name: 'Sam Das', email: 'sam.22cs017@nitdgp.ac.in', role: 'staff' },
  newStudent: {
    name: 'Riya Roy',
    email: 'riya.25ce102@nitdgp.ac.in',
    role: 'student',
  },
};
function regNumber(email) {
  return (email.match(/\.([^.@]+)@/)?.[1] || email.split('@')[0]).toLowerCase();
}
const storageKey = 'nitmun-faces-event-desk-v1';
function initialState() {
  const base = {
    role: 'International Press',
    committeePref1: 'UNHRC',
    committeePref2: 'UNGA',
    committeePref3: 'AIPPM',
    timestamp: '2026-03-05T08:00:00Z',
  };
  return {
    identity: 'guest',
    records: [
      {
        ...base,
        type: 'inhouse',
        id: '24cs205',
        fullName: accounts.returning.name,
        email: accounts.returning.email,
        phone: '0000000205',
        yearOfStudy: '2nd Year',
      },
      {
        ...base,
        type: 'outhouse',
        id: 'visitor@example.org',
        fullName: 'Arun Pal',
        email: 'visitor@example.org',
        phone: '0000000101',
        college: 'Example College',
        rollNumber: 'DEMO101',
        yearOfStudy: '1st Year',
      },
    ],
    attempts: {},
    about: {},
    clockStart: Date.now(),
    live: false,
  };
}
function readState() {
  try {
    return JSON.parse(sessionStorage.getItem(storageKey)) || initialState();
  } catch {
    return initialState();
  }
}
const state = readState();
function save() {
  try {
    sessionStorage.setItem(storageKey, JSON.stringify(state));
  } catch {
    /* File previews can also run in memory. */
  }
}
const account = () => accounts[state.identity];
const isStaff = () => account()?.role === 'staff';
let dismissChild;
function closePanel() {
  panel.close();
}
function dismissPanel() {
  if (dismissChild) dismissChild();
  else closePanel();
}
function showPanel(title, context, { back, dismiss, wide = false } = {}) {
  dismissChild = dismiss;
  $('#panel-title').textContent = title;
  $('#panel-context').textContent = context;
  $('#back').hidden = !back;
  $('#back').onclick = back || null;
  panel.classList.toggle('wide', wide);
  body.replaceChildren();
  if (!motionPreference.matches) {
    body.animate(
      [
        { opacity: 0, transform: 'translateY(9px)' },
        { opacity: 1, transform: 'translateY(0)' },
      ],
      { duration: 260, easing: 'cubic-bezier(.2,.8,.2,1)' }
    );
  }
  if (!panel.open) panel.showModal();
  panel.scrollTop = 0;
  $('#panel-title').focus({ preventScroll: true });
}
// Escape returns from the child viewer before the browser dismisses its parent dialog.
panel.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape' || !dismissChild) return;
  event.preventDefault();
  if (!event.repeat) dismissChild();
});
panel.addEventListener('cancel', (event) => {
  event.preventDefault();
  dismissPanel();
});
panel.addEventListener('click', (event) => {
  if (event.target.closest('[data-dismiss]')) return dismissPanel();
  if (event.target !== panel) return;
  const rect = panel.getBoundingClientRect();
  if (
    event.clientX < rect.left ||
    event.clientX > rect.right ||
    event.clientY < rect.top ||
    event.clientY > rect.bottom
  )
    dismissPanel();
});
panel.addEventListener('close', () => {
  if (!panel.open) {
    dismissChild = null;
    body.replaceChildren();
  }
});
function setIdentity(identity) {
  state.identity = identity;
  save();
  refreshEvent();
}

function showAbout() {
  for (const [key, fallback] of [
    ['club', defaultTlcText],
    ['forum', defaultNitmunText],
  ]) {
    const paragraphs = (state.about[key]?.text ?? fallback).split(/\n\s*\n/);
    const article = $('#about-' + key);
    article.replaceChildren(element('p', paragraphs[0]));
    if (paragraphs.length > 1) {
      const more = element('details');
      more.append(
        element('summary', 'Read more'),
        ...paragraphs.slice(1).map((text) => element('p', text))
      );
      article.append(more);
    }
    if (state.about[key] && isStaff())
      article.append(element('small', 'Last edited by ' + state.about[key].by));
    $('[data-edit="' + key + '"]').hidden = !isStaff();
  }
}
function editAbout(key) {
  if (!isStaff()) return;
  showPanel(
    'Edit ' + (key === 'club' ? 'Literary Circle' : 'About NITMUN'),
    'Editorial desk'
  );
  const form = element('form', undefined, 'stack');
  const label = element('label', 'About text');
  const area = element('textarea');
  area.value =
    state.about[key]?.text ??
    (key === 'club' ? defaultTlcText : defaultNitmunText);
  area.required = true;
  label.append(area);
  form.append(label, element('button', 'Save changes', 'primary'));
  form.onsubmit = (event) => {
    event.preventDefault();
    state.about[key] = { text: area.value, by: account().name };
    save();
    showAbout();
    closePanel();
  };
  body.append(form);
}
function tick() {
  const left = state.live
    ? 0
    : Math.max(0, Math.ceil((state.clockStart + 86400000 - Date.now()) / 1000));
  const clock = $('#clock');
  const heading = $('#clock-heading');
  const title = left ? 'Commencing in' : 'NITMUN is on!';
  if (heading.textContent !== title) heading.textContent = title;
  if (!left) {
    if (clock.textContent !== 'A forum for the formidable.')
      clock.textContent = 'A forum for the formidable.';
    return;
  }
  const values = [
    Math.floor(left / 86400),
    Math.floor(left / 3600) % 24,
    Math.floor(left / 60) % 60,
    left % 60,
  ];
  if (!clock.childElementCount) {
    clock.replaceChildren(
      ...['Days', 'Hours', 'Minutes', 'Seconds'].map((unit) => {
        const item = element('span', unit);
        item.prepend(element('b'));
        return item;
      })
    );
  }
  values.forEach((value, index) => {
    const digit = clock.children[index].firstElementChild;
    const number = String(value).padStart(2, '0');
    if (digit.textContent !== number) digit.textContent = number;
  });
}
function refreshEvent() {
  $('.nav-register .magnet-label').textContent = isStaff()
    ? 'Dashboard'
    : 'Register';
  $('.card-register b').textContent = isStaff()
    ? 'Registrations'
    : 'Register now';
  $('.card-register span').textContent = isStaff()
    ? 'Review registered participants →'
    : 'Apply as a delegate or press member →';
  $('.hero-register .magnet-label').textContent = isStaff()
    ? 'Open dashboard →'
    : 'Register now →';
  for (const link of $$('[data-preference]')) link.hidden = isStaff();
  const homeAccount = $('.nav-account');
  if (homeAccount)
    homeAccount.textContent = account()
      ? regNumber(account().email).toUpperCase()
      : 'Log in';
  showAbout();
  tick();
}
function showPreview() {
  showPanel('Preview session', 'Local prototype');
  body.append(
    element(
      'p',
      'Choose a sample identity to review the event. Registrations and edits stay in this tab. Use fictional details.'
    )
  );
  const labels = {
    guest: 'Signed-out guest',
    student: 'NIT student',
    returning: 'Registered NIT student',
    staff: 'Conference staff',
  };
  for (const [identity, name] of Object.entries(labels)) {
    body.append(
      row(
        name,
        accounts[identity]?.email || 'Start at the institute question',
        () => {
          setIdentity(identity);
          closePanel();
        }
      )
    );
  }
  body.append(
    element('p', 'Current identity · ' + (account()?.name || 'Guest'), 'hint')
  );
  body.append(
    button(
      state.live ? 'Replay countdown' : 'Preview event in progress',
      () => {
        state.live = !state.live;
        state.clockStart = Date.now();
        save();
        tick();
        closePanel();
      },
      'text'
    )
  );
}
