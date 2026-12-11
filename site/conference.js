// Archive viewers retain the parent list and scroll position on return.
function returnToList(render, selector) {
  const top = panel.scrollTop;
  return () => {
    render();
    panel.scrollTop = top;
    $(selector, body)?.focus({ preventScroll: true });
  };
}
function openGuide(code, back = closePanel) {
  const name = committeeNames[code];
  showPanel(code + ' study guide', name, { back, dismiss: back, wide: true });
  const url = 'assets/guides/' + code + '_Study_Guide.pdf';
  const mobile =
    matchMedia('(max-width:767px)').matches ||
    /Android|iPhone|iPad/.test(navigator.userAgent);
  const viewer = element(mobile ? 'iframe' : 'object', undefined, 'pdf');
  viewer.title = name + ' study guide';
  if (mobile) viewer.src = url;
  else {
    viewer.type = 'application/pdf';
    viewer.data = url;
    viewer.append(element('p', 'Use the PDF link below to read the guide.'));
  }
  const link = element(
    'a',
    mobile ? 'Download PDF ↓' : 'Open guide in a new tab ↗',
    'text'
  );
  link.href = url;
  link.target = '_blank';
  link.rel = 'noopener';
  if (mobile) link.download = code + '_Study_Guide.pdf';
  body.append(viewer, link);
}
function openGuides() {
  showPanel('Study guides', 'Committee library');
  for (const [code, name] of Object.entries(committeeNames)) {
    const item = row(code, name + ' ↗', () => {
      openGuide(code, returnToList(openGuides, '[data-guide="' + code + '"]'));
    });
    item.dataset.guide = code;
    body.append(item);
  }
}
function archiveImage(src, alt) {
  const image = element('img');
  image.src = src;
  image.alt = alt;
  image.loading = 'lazy';
  return image;
}
function openGallery() {
  showPanel('Photo gallery', 'NITMUN XIV archive', { wide: true });
  body.append(
    element('h3', 'Meet the team behind NITMUN'),
    archiveImage(
      'assets/group_photo.webp',
      'The Literary Circle group photograph'
    )
  );
  const grid = element('div', undefined, 'photo-grid');
  archivePhotos.forEach((filename, index) => {
    const src = 'assets/gallery/' + encodeURIComponent(filename);
    const label = 'Conference photograph ' + (index + 1);
    const item = button(
      '',
      () => {
        const back = returnToList(openGallery, '[data-photo="' + index + '"]');
        showPanel(label, 'NITMUN XIV archive', {
          back,
          dismiss: back,
          wide: true,
        });
        const photo = archiveImage(src, label);
        photo.className = 'gallery-expanded';
        body.append(photo);
      },
      ''
    );
    item.dataset.photo = index;
    item.classList.add('magnetic');
    const caption = element('span', label, 'photo-label magnet-label');
    caption.setAttribute('aria-hidden', 'true');
    item.append(archiveImage(src, label), caption);
    grid.append(item);
  });
  body.append(grid);
}

function openAssistant() {
  if (!/@(?:btech\.)?nitdgp\.ac\.in$/i.test(account()?.email || '')) {
    showPanel('Unauthorised access', 'NITMUN AI');
    body.append(
      element(
        'p',
        'The committee assistant is available to NIT Durgapur students. Sign in with your institute email ID.'
      ),
      button(
        'Proceed to Login / Sign Up',
        () => {
          if (isStaff()) closePanel();
          else openRegistration();
        },
        'primary'
      )
    );
    return;
  }
  const id = regNumber(account().email);
  const past = state.attempts[id] || { count: 0, last: '' };
  const answers = [];
  let current = 0;
  showPanel('Committee assistant', 'NITMUN AI', { back: closePanel });
  const log = element('div', undefined, 'chat-log');
  log.setAttribute('role', 'log');
  log.setAttribute('aria-live', 'polite');
  body.append(
    element('p', 'Preview interview · Local sample recommendation', 'hint'),
    log
  );
  function message(text, className) {
    log.append(element('p', text, className));
    log.scrollTop = log.scrollHeight;
  }
  function handoff() {
    body.append(element('h3', 'Select your committee'));
    const actions = element('div', undefined, 'toolbar');
    for (const code of committeeCodes)
      actions.append(
        button('Proceed to ' + code, () => {
          if (isStaff()) closePanel();
          else openRegistration(code);
        })
      );
    body.append(actions);
  }
  if (past.count >= 3) {
    message(
      'You have exhausted all your attempts. View your last response below.'
    );
    message(past.last);
    handoff();
    return;
  }
  message(interviewQuestions[0]);
  const form = element('form', undefined, 'chat-form');
  const input = element('input');
  input.required = true;
  input.placeholder = 'Type your response…';
  input.setAttribute('aria-label', 'Your response');
  const send = element('button', 'Send →', 'primary');
  send.disabled = true;
  input.oninput = () => {
    send.disabled = !input.value.trim();
  };
  form.append(input, send);
  body.append(form);
  form.onsubmit = (event) => {
    event.preventDefault();
    const value = input.value.trim();
    if (!value) return;
    answers[current] = value;
    message(value, 'answer');
    input.value = '';
    send.disabled = true;
    const domestic = answers[2]?.toLowerCase().includes('indian');
    current++;
    if (!domestic && current === 7) current = 10;
    if ((domestic && current === 10) || current >= interviewQuestions.length) {
      form.remove();
      const rights =
        /yes|rights|human|oppress/i.test(answers[5]) &&
        !/^(no\b|not\b)/i.test(answers[5]);
      const code = domestic ? 'AIPPM' : rights ? 'UNHRC' : 'UNGA';
      const reason = {
        AIPPM:
          'Its electoral reform agenda gives you room to debate party positions and political representation in India.',
        UNHRC:
          'Its Bangladesh agenda connects human rights with democratic governance and the rule of law.',
        UNGA: 'Its Iran agenda brings regional security and international diplomacy into the same debate.',
      }[code];
      const result =
        'Your sample recommendation is ' +
        code +
        '. ' +
        reason +
        ' You can choose any committee below.';
      state.attempts[id] = { count: past.count + 1, last: result };
      save();
      message(result);
      handoff();
    } else {
      message(interviewQuestions[current]);
      input.focus({ preventScroll: true });
    }
  };
}

function openAdmin() {
  if (!isStaff()) return;
  let cohort = 'inhouse';
  let search = '';
  function records() {
    return state.records
      .filter((record) => record.type === cohort)
      .sort((a, b) => b.timestamp.localeCompare(a.timestamp));
  }
  function dashboard() {
    showPanel('Registrations', 'Administration', { wide: true });
    const tabs = element('div', undefined, 'tabs');
    for (const [key, name] of [
      ['inhouse', 'NIT Durgapur'],
      ['outhouse', 'Other institutes'],
    ]) {
      const tab = button(
        name,
        () => {
          cohort = key;
          dashboard();
        },
        ''
      );
      tab.setAttribute('aria-pressed', String(key === cohort));
      tabs.append(tab);
    }
    const label = element('label', 'Search registrations');
    const input = element('input');
    input.type = 'search';
    input.value = search;
    input.placeholder = 'Name, email or phone';
    label.append(input);
    const exportButton = button(
      'Export CSV ↓',
      () => exportCohort(cohort, records()),
      'text'
    );
    exportButton.disabled = records().length === 0;
    const list = element('div');
    function updateList() {
      list.replaceChildren();
      const needle = search.trim().toLowerCase();
      const filtered = records().filter((record) =>
        [record.fullName, record.email, record.phone].some((value) =>
          value.toLowerCase().includes(needle)
        )
      );
      list.append(
        element(
          'p',
          filtered.length +
            (filtered.length === 1 ? ' registration' : ' registrations'),
          'hint'
        )
      );
      filtered.forEach((record, index) => {
        const item = row(
          record.fullName,
          record.role + ' · ' + record.email,
          () =>
            details(
              record,
              returnToList(dashboard, '[data-record="' + index + '"]')
            )
        );
        item.dataset.record = index;
        list.append(item);
      });
      if (!filtered.length)
        list.append(element('p', 'No registrations found.'));
    }
    input.oninput = () => {
      search = input.value;
      updateList();
    };
    body.append(tabs, label, exportButton, list);
    updateList();
  }
  function details(record, back) {
    showPanel(
      record.fullName,
      record.role +
        ' / ' +
        (cohort === 'inhouse' ? 'NIT Durgapur' : 'Other institutes'),
      { back, dismiss: back, wide: true }
    );
    const info = element('dl', undefined, 'contacts');
    for (const [label, value] of [
      ['Email', record.email],
      ['Phone', record.phone],
      [
        'Roll / registration number',
        record.rollNumber || record.regNumber || record.id,
      ],
      ['College', record.college || 'NIT Durgapur'],
      ['Year of study', record.yearOfStudy],
      ['Submitted', new Date(record.timestamp).toLocaleString()],
      ['Payment reference', record.paymentReferenceNumber],
    ]) {
      if (!value) continue;
      const group = element('div');
      group.append(element('dt', label), element('dd', value));
      info.append(group);
    }
    body.append(info, element('h3', 'Preferences'));
    for (let rank = 1; rank <= 3; rank++) {
      const block = element('div', undefined, 'preference');
      block.append(
        element(
          'strong',
          'Preference ' + rank + ' · ' + record['committeePref' + rank]
        )
      );
      if (record.role !== 'International Press') {
        const list = element('ol');
        for (let i = 1; i <= 3; i++)
          list.append(
            element('li', record['portfolio' + rank + '_' + i] || '—')
          );
        block.append(list);
      }
      body.append(block);
    }
  }
  dashboard();
}
function exportCohort(cohort, records) {
  const header = [
    'ID',
    'Full Name',
    'Email',
    'Phone Number',
    'Role',
    'Type',
    'College/NIT',
    'Roll Number',
    'Year/Year of Study',
  ];
  for (let rank = 1; rank <= 3; rank++)
    header.push(
      'Committee Pref ' + rank,
      ...[1, 2, 3].map((i) => 'Portfolio ' + rank + '.' + i)
    );
  header.push('Payment Ref', 'Timestamp');
  function csvField(value) {
    let text = String(value ?? '');
    if (/^\s*[=+@-]/.test(text)) text = "'" + text;
    return '"' + text.replaceAll('"', '""') + '"';
  }
  const lines = [header.join(',')];
  for (const r of records) {
    const fields = [
      r.id,
      r.fullName,
      r.email,
      r.phone,
      r.role,
      r.type,
      r.college || 'NIT Durgapur',
      r.rollNumber,
      r.yearOfStudy,
    ];
    for (let rank = 1; rank <= 3; rank++)
      fields.push(
        r['committeePref' + rank],
        ...[1, 2, 3].map((i) => r['portfolio' + rank + '_' + i])
      );
    fields.push(
      r.paymentReferenceNumber,
      new Date(r.timestamp).toLocaleString()
    );
    lines.push(fields.map(csvField).join(','));
  }
  const url = URL.createObjectURL(
    new Blob([lines.join('\r\n')], { type: 'text/csv;charset=utf-8' })
  );
  const link = element('a');
  link.href = url;
  link.download =
    'nitmun_' +
    cohort +
    '_registrations_' +
    new Date().toISOString().slice(0, 10) +
    '.csv';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
