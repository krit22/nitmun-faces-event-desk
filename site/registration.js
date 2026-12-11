function credentialScreen(onSuccess, back, home = false) {
  showPanel('Welcome back', 'Log in with your existing credentials', { back });
  body.append(template('credentials'));
  const form = $('form', body);

  form.elements.userId.oninput = () => {
    form.elements.userId.value = form.elements.userId.value.toUpperCase();
  };
  if (home)
    body.append(
      button(
        'Sign up with institute email',
        () => googleScreen(onSuccess, openHomeAccount),
        'text'
      )
    );
  form.onsubmit = (event) => {
    event.preventDefault();
    const found = Object.keys(accounts).find(
      (key) =>
        regNumber(accounts[key].email).toUpperCase() ===
        form.elements.userId.value.trim().toUpperCase()
    );
    let message = '';
    if (!found) message = 'User not found. Please sign up first.';
    else if (found === 'newStudent' && !state.demoPasswordSet)
      message = 'Password not set. Please use Google Sign-In.';
    else if (form.elements.password.value !== 'forum')
      message = 'Incorrect password.';
    if (message) {
      const alert = $('.error', form);
      alert.textContent = message;
      alert.hidden = false;
    } else onSuccess(found);
  };
}
function googleScreen(onSuccess, back) {
  showPanel('Choose an account', 'Simulated Google sign-up', {
    back,
    dismiss: back,
  });
  body.append(element('p', 'Select a sample account to continue.'));
  for (const key of ['newStudent', 'student', 'returning']) {
    body.append(
      row(accounts[key].name, accounts[key].email, () => onSuccess(key))
    );
  }
  body.append(
    row('Personal account', 'visitor@example.org', () => {
      showPanel('Intruder Alert!', 'Institute workspace required', {
        dismiss: back,
      });
      body.append(
        element(
          'p',
          'Only NIT Durgapur students have permission to access this portal. Use your institute workspace profile.'
        ),
        button('Try again', back, 'primary')
      );
    })
  );
}
// One modal visit owns one draft. Back preserves it. Opening registration again starts fresh.
function openRegistration(initialCommittee = '') {
  if (isStaff()) return;
  let cohort = 'inhouse';
  let role = '';
  const contacts = { inhouse: {}, outhouse: {} };
  const prefs = { committeePref1: initialCommittee };
  const context = () =>
    cohort === 'inhouse' ? 'NIT Durgapur' : 'Other institutes';

  function institute() {
    showPanel('Are you a student of NIT Durgapur?', 'Register for NITMUN XV');
    body.append(template('institute'));
    for (const choice of $$('[data-choice]', body))
      choice.onclick = () => {
        cohort = choice.dataset.choice;
        if (cohort === 'inhouse' && !account()) signIn();
        else chooseRole();
      };
  }
  function signIn() {
    showPanel('Registration for NITMUN', 'NIT Durgapur delegate', {
      back: institute,
    });
    body.append(template('signin'));
    $('[data-auth="login"]').onclick = () =>
      credentialScreen(afterSignIn, signIn);
    $('[data-auth="google"]').onclick = () => googleScreen(afterSignIn, signIn);
  }
  function afterSignIn(identity) {
    setIdentity(identity);
    if (isStaff()) {
      closePanel();
      return;
    }
    checkAccount();
  }
  function checkAccount() {
    if (!account()) return institute();
    cohort = 'inhouse';
    const id = regNumber(account().email);
    if (
      state.records.some(
        (record) => record.type === 'inhouse' && record.id === id
      )
    )
      already();
    else chooseRole();
  }
  function chooseRole() {
    role = '';
    showPanel('Select registration capacity', context(), { back: institute });
    body.append(template('roles'));
    for (const choice of $$('[data-role]', body))
      choice.onclick = () => {
        role = choice.dataset.role;
        application();
      };
  }
  function already() {
    showPanel('Already registered', 'NITMUN XV');
    body.append(template('already'));
    $('#already-copy').textContent =
      "You've already registered for NITMUN, " +
      account().name +
      '! See you at the MUN.';
  }

  function rankFields(rank) {
    const group = template('preference');
    $('legend', group).textContent = 'Preference ' + rank;
    const select = $('select', group);
    const ports = $('.portfolios', group);
    select.name = 'committeePref' + rank;
    options(select, committeeCodes);
    select.value = prefs[select.name] || '';
    function listPortfolios() {
      ports.replaceChildren();
      if (!select.value || role === 'International Press') return;
      const choices =
        select.value === 'AIPPM'
          ? AIPPM_PORTFOLIOS
          : select.value === 'UNHRC'
          ? UNHRC_PORTFOLIOS
          : null;
      for (let index = 1; index <= 3; index++) {
        const name = 'portfolio' + rank + '_' + index;
        const label = element('label', 'Portfolio ' + index);
        const input = element(choices ? 'select' : 'input');
        if (choices) {
          input.add(
            new Option(
              select.value === 'UNHRC' ? 'Select state' : 'Select portfolio',
              ''
            )
          );
          options(input, choices);
        } else input.placeholder = 'Portfolio ' + index;
        input.required = true;
        input.name = name;
        input.value = prefs[name] || '';
        input.oninput = () => {
          prefs[name] = input.value;
        };
        label.append(input);
        ports.append(label);
      }
    }
    select.onchange = () => {
      prefs[select.name] = select.value;
      for (let index = 1; index <= 3; index++)
        delete prefs['portfolio' + rank + '_' + index];
      listPortfolios();
    };
    listPortfolios();
    return group;
  }
  function application() {
    const inside = cohort === 'inhouse';
    showPanel('Registration for NITMUN', context() + ' / ' + role, {
      back: chooseRole,
    });
    body.append(template('application'));
    const form = $('.application');
    $('#welcome').textContent = inside
      ? 'Welcome onboard, ' +
        account().name +
        '. Enter your phone number below to proceed.'
      : 'Enter your contact and institute details.';
    for (const label of $$('[data-visitor]', form)) {
      label.hidden = inside;
      $('input,select', label).disabled = inside;
    }
    options(form.elements.yearOfStudy, years);
    const draft = contacts[cohort];
    for (const field of $$('.fields input,.fields select', form)) {
      field.value = draft[field.name] || '';
      field.oninput = () => {
        draft[field.name] = field.value;
      };
    }
    for (let rank = 1; rank <= 3; rank++)
      $('.preferences', form).append(rankFields(rank));
    form.onsubmit = (event) => {
      event.preventDefault();
      const data = Object.fromEntries(new FormData(form));
      const email = (inside ? account().email : data.email)
        .trim()
        .toLowerCase();
      const id = inside ? regNumber(email) : email;
      const cohortRecords = state.records.filter(
        (record) => record.type === cohort
      );
      const duplicateId = cohortRecords.some((record) => record.id === id);
      if (inside && duplicateId) return already();
      const duplicatePhone = cohortRecords.some(
        (record) => record.phone === data.phone
      );
      if (duplicateId || duplicatePhone) {
        const alert = $('.error', form);
        alert.textContent = duplicateId
          ? 'This email is already registered.'
          : 'This phone number is already registered.';
        alert.hidden = false;
        alert.scrollIntoView({ block: 'nearest' });
        return;
      }
      const entry = {
        ...data,
        type: cohort,
        role,
        email,
        id,
        timestamp: new Date().toISOString(),
      };
      if (inside) {
        entry.fullName = account().name;
        entry.regNumber = id;
        entry.yearOfStudy =
          {
            25: '1st Year',
            24: '2nd Year',
            23: '3rd Year',
            22: '4th Year',
            21: '5th Year',
          }[id.slice(0, 2)] || 'Other';
      }
      state.records.push(entry);
      save();
      showPanel('Registration successful!', 'NITMUN XV');
      body.append(template('success'));
    };
  }
  checkAccount();
}

// The home header also allows a student to arrive at the event already signed in.
function openHomeAccount() {
  if (account()) {
    showPanel(account().name, 'Literary Circle account');
    body.append(
      element('p', account().email),
      button(
        'Sign out',
        () => {
          setIdentity('guest');
          closePanel();
        },
        'primary'
      )
    );
    return;
  }
  credentialScreen(
    (identity) => {
      setIdentity(identity);
      if (identity === 'newStudent' && !state.demoPasswordSet) passwordSetup();
      else closePanel();
    },
    null,
    true
  );
}
function passwordSetup() {
  showPanel('Set your password', 'Literary Circle account');
  body.append(
    element(
      'p',
      'This sample account has no password yet. Set its demo password to “forum” to try credential login later.'
    )
  );
  const actions = element('div', undefined, 'toolbar');
  actions.append(
    button(
      'Save demo password',
      () => {
        state.demoPasswordSet = true;
        save();
        closePanel();
      },
      'primary'
    ),
    button('Set later', closePanel)
  );
  body.append(actions);
}
