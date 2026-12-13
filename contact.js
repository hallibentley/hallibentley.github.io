(() => {
  const dialog = document.querySelector('#contact');
  const form = dialog.querySelector('form');
  const send = form.querySelector('[type=submit]');
  const status = form.querySelector('[role=status]');
  const fields = ['name','email','message'].map(name => form.elements.namedItem(name));
  let sending = false;

  document.querySelector('[aria-controls="contact"]').addEventListener('click', () => {
    dialog.showModal();
  });
  dialog.querySelector('.close').addEventListener('click', () => dialog.close());
  send.disabled = false;

  function validate(field) {
    const empty = !field.value.trim();
    const error = empty ? 'Please enter your ' + field.name + '.' :
      field.validity.typeMismatch ? 'Please enter a valid email address.' : '';
    if (error) {
      field.setAttribute('aria-invalid','true');
      status.textContent = error;
    } else {
      field.removeAttribute('aria-invalid');
    }
    return !error;
  }
  for (const field of fields) {
    field.addEventListener('blur', () => {
      if (!sending && field.value) validate(field);
    });
    field.addEventListener('input', () => {
      field.removeAttribute('aria-invalid');
      status.textContent = '';
    });
  }

  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (sending || form.elements._gotcha.value) return;
    const invalid = fields.find(field => !validate(field));
    if (invalid) {
      invalid.focus();
      return;
    }
    sending = true;
    send.disabled = true;
    fields.forEach(field => field.readOnly = true);
    status.textContent = 'Sending…';
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 20000);
    try {
      const response = await fetch(form.action, {
        method: 'POST',
        headers: {Accept: 'application/json'},
        body: new FormData(form),
        signal: controller.signal
      });
      const result = await response.json();
      if (!response.ok || result.ok !== true) {
        status.textContent = response.status === 429
          ? 'Too many attempts. Please try again later.'
          : 'Your message could not be sent. Please try again later.';
        return;
      }
      form.reset();
      status.textContent = 'Thank you. Your message was sent.';
    } catch {
      status.textContent = 'Could not confirm delivery. Please check your connection and try again.';
    } finally {
      clearTimeout(timer);
      sending = false;
      fields.forEach(field => field.readOnly = false);
      send.disabled = false;
    }
  });
})();
