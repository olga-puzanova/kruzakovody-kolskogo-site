{
  const polarTour = 'Код Заполярья';
  const weekendTour = 'Выходные с крузаководами';
  document.body.insertAdjacentHTML('beforeend', `
  <dialog class="booking-dialog" id="booking" aria-labelledby="booking-title">
    <form class="booking-form">
      <div class="dialog-heading">
        <h2 id="booking-title">Заявка на тур</h2>
        <button class="dialog-close" type="button" data-close aria-label="Закрыть окно">×</button>
      </div>
      <div class="booking-fields">
        <label>Тур<select name="tour" required>
          <option value="${polarTour}">Код Заполярья</option>
          <option value="${weekendTour}">Выходные с крузаководами</option>
        </select></label>
        <label>Дата выезда<select name="date" required>
          <option value="" disabled>Выберите дату</option>
          <option value="2027-01-28">28–31 января 2027</option>
          <option value="2027-02-11">11–14 февраля 2027</option>
          <option value="2027-03-18">18–21 марта 2027</option>
          <option value="other">Хочу обсудить другую дату</option>
        </select></label>
        <label data-other-date hidden>Желаемая дата<input name="otherDate" maxlength="60" placeholder="Например, первая неделя марта"></label>
        <label>Как к вам обращаться<input name="name" autocomplete="name" maxlength="70" required></label>
        <label>Телефон для звонка<input name="phone" type="tel" autocomplete="tel" maxlength="30" required></label>
        <div class="booking-counts">
          <label>Взрослых<input name="adults" type="number" inputmode="numeric" min="1" max="12" value="1" required></label>
          <label>Детей<input name="children" type="number" inputmode="numeric" min="0" max="11" value="0" required></label>
        </div>
        <div class="booking-counts" data-child-ages hidden></div>
        <label>Вопросы или пожелания<textarea name="notes" rows="2" maxlength="500"></textarea></label>
      </div>
      <button class="button" type="submit">Подготовить заявку</button>
    </form>
  </dialog>
  <dialog class="booking-dialog" id="booking-review" aria-labelledby="booking-review-title">
    <div class="dialog-heading">
      <h2 id="booking-review-title">Заявка готова</h2>
      <button class="dialog-close" type="button" data-close aria-label="Закрыть окно">×</button>
    </div>
    <p data-booking-review-copy>Откройте личный чат Виктории в приложении Telegram. Заявка появится в поле сообщения. Нажмите «Отправить» в чате.</p>
    <label class="booking-message">Текст заявки<textarea rows="7" readonly data-booking-message></textarea></label>
    <div class="booking-actions">
      <button class="button" type="button" data-send-booking hidden>Отправить заявку</button>
      <a class="button" href="https://t.me/+79212862757" data-telegram-draft data-manual-booking>Открыть Telegram с заявкой</a>
      <button class="booking-text-button" type="button" data-copy-booking data-manual-booking>Скопировать текст</button>
      <button class="booking-text-button" type="button" data-edit-booking>Изменить данные</button>
    </div>
    <p class="booking-status" data-manual-booking>Если приложение не открылось, скопируйте заявку и <a href="https://t.me/+79212862757" target="_blank" rel="noopener noreferrer">откройте личный чат Виктории по ссылке</a>.</p>
    <p class="booking-status" role="status" data-booking-status></p>
  </dialog>
  <dialog class="booking-dialog" id="booking-confirmed" aria-labelledby="booking-confirmed-title">
    <div class="dialog-heading">
      <h2 id="booking-confirmed-title">Заявка получена</h2>
      <button class="dialog-close" type="button" data-close aria-label="Закрыть окно">×</button>
    </div>
    <p>Виктория свяжется с вами, чтобы уточнить детали и подтвердить наличие мест.</p>
  </dialog>
`);
  const booking = document.querySelector('#booking');
  const review = document.querySelector('#booking-review');
  const confirmed = document.querySelector('#booking-confirmed');
  const form = booking.querySelector('form');
  const fields = form.elements;
  const ages = form.querySelector('[data-child-ages]');
  const otherDate = form.querySelector('[data-other-date]');
  const fixedDates = [...fields.date.options].filter(option => option.value && option.value !== 'other');
  const otherDateOption = fields.date.querySelector('[value="other"]');
  const message = review.querySelector('[data-booking-message]');
  const telegramDraft = review.querySelector('[data-telegram-draft]');
  const status = review.querySelector('[data-booking-status]');
  const sendButton = review.querySelector('[data-send-booking]');
  const editButton = review.querySelector('[data-edit-booking]');
  const manualActions = [...review.querySelectorAll('[data-manual-booking]')];
  let trigger;
  let pending;
  let deliveryEnabled = false;
  let sending = false;

  fetch('/api/booking', { headers: { accept: 'application/json' } })
    .then(response => response.ok ? response.json() : null)
    .then(settings => {
      deliveryEnabled = settings?.enabled === true;
      if (!deliveryEnabled) return;
      sendButton.hidden = false;
      manualActions.forEach(action => { action.hidden = true; });
      review.querySelector('[data-booking-review-copy]').textContent =
        'Проверьте данные. По кнопке «Отправить заявку» имя, телефон и детали поездки будут переданы Виктории в Telegram.';
      status.textContent = '';
    })
    .catch(() => {});

  function updateChildren() {
    const count = Math.min(11, Math.max(0, Number(fields.children.value) || 0));
    while (ages.children.length > count) ages.lastElementChild.remove();
    while (ages.children.length < count) {
      const position = ages.children.length + 1;
      const label = document.createElement('label');
      label.append('Возраст ребёнка ' + position);
      const field = document.createElement('input');
      field.type = 'number';
      field.inputMode = 'numeric';
      field.min = '0';
      field.max = '17';
      field.required = true;
      label.append(field);
      ages.append(label);
    }
    ages.hidden = count === 0;
  }

  function updateDate() {
    otherDate.hidden = fields.date.value !== 'other';
    fields.otherDate.disabled = otherDate.hidden;
  }

  function updateTour() {
    const isWeekend = fields.tour.value === weekendTour;
    for (const option of fixedDates) {
      option.hidden = isWeekend;
      option.disabled = isWeekend;
    }
    otherDateOption.textContent = isWeekend ? 'Уточнить даты у Виктории' : 'Хочу обсудить другую дату';
    if (isWeekend) fields.date.value = 'other';
    updateDate();
  }

  for (const link of document.querySelectorAll('[data-booking]')) {
    link.addEventListener('click', event => {
      if (typeof booking.showModal !== 'function') return;
      event.preventDefault();
      trigger = link;
      fields.tour.value = document.body.classList.contains('tour-page--weekend') ? weekendTour : polarTour;
      updateTour();
      fields.date.value = link.dataset.booking;
      updateDate();
      updateChildren();
      booking.showModal();
      const firstField = fields.date.value ? fields.name : fields.date;
      firstField.focus();
    });
  }

  fields.tour.addEventListener('change', () => {
    fields.date.value = '';
    updateTour();
  });
  fields.date.addEventListener('change', updateDate);
  fields.children.addEventListener('input', updateChildren);
  fields.children.addEventListener('input', () => fields.children.setCustomValidity(''));
  fields.adults.addEventListener('input', () => fields.children.setCustomValidity(''));
  fields.phone.addEventListener('input', () => fields.phone.setCustomValidity(''));

  form.addEventListener('submit', event => {
    event.preventDefault();
    const adults = Number(fields.adults.value);
    const children = Number(fields.children.value);
    if (adults + children > 12) {
      fields.children.setCustomValidity('В форме можно указать до 12 гостей. Для большей группы свяжитесь с Викторией напрямую.');
      fields.children.reportValidity();
      return;
    }
    const rawPhone = fields.phone.value.trim();
    const digits = rawPhone.replace(/[^0-9]/g, '');
    if (digits.length < 7 || digits.length > 15) {
      fields.phone.setCustomValidity('Проверьте номер телефона.');
      fields.phone.reportValidity();
      return;
    }
    const ageList = [...ages.querySelectorAll('input')].map(field => field.value);
    const date = otherDate.hidden
      ? fields.date.selectedOptions[0].textContent
      : fields.otherDate.value.trim() || otherDateOption.textContent;
    const notes = fields.notes.value.trim();
    pending = {
      tour: fields.tour.value.trim(), date: fields.date.value, otherDate: fields.otherDate.value.trim(),
      name: fields.name.value.trim(), phone: rawPhone, adults, children,
      ages: ageList.map(Number), notes,
    };
    sendButton.disabled = false;
    message.value = [
      'Здравствуйте! Хочу записаться на тур.',
      'Тур: ' + fields.tour.value.trim(),
      'Дата: ' + date,
      'Гостей: ' + (adults + children) + '. Взрослых: ' + adults + ', детей: ' + children + '.',
      ...(children ? ['Возраст детей: ' + ageList.join(', ') + '.'] : []),
      'Имя: ' + fields.name.value.trim(),
      'Телефон: ' + rawPhone,
      ...(notes ? ['Пожелания: ' + notes] : []),
    ].join('\n');
    telegramDraft.href = 'tg://resolve?phone=79212862757&text=' + encodeURIComponent(message.value);
    status.textContent = '';
    booking.close();
    review.showModal();
  });

  review.querySelector('[data-copy-booking]').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(message.value);
      status.textContent = 'Текст скопирован. Вставьте его в личный чат Виктории и отправьте.';
    } catch {
      message.focus();
      message.select();
      status.textContent = 'Выделенный текст можно скопировать вручную.';
    }
  });

  sendButton.addEventListener('click', async () => {
    if (sending || !deliveryEnabled || !pending) return;
    sending = true;
    sendButton.disabled = true;
    editButton.disabled = true;
    status.textContent = 'Отправляем заявку…';
    try {
      const response = await fetch('/api/booking', {
        method: 'POST',
        headers: { 'content-type': 'application/json', accept: 'application/json' },
        body: JSON.stringify(pending),
      });
      const result = await response.json();
      if (response.ok && result.ok === true) {
        pending = null;
        form.reset();
        updateChildren();
        updateTour();
        review.close();
        confirmed.showModal();
        return;
      }
      if (!result.uncertain) {
        sendButton.disabled = false;
        status.textContent = 'Не удалось отправить заявку. Попробуйте ещё раз или отправьте её в мессенджере.';
      } else {
        status.textContent = 'Не удалось проверить доставку. Уточните у Виктории, получила ли она заявку.';
      }
    } catch {
      status.textContent = 'Не удалось проверить доставку. Уточните у Виктории, получила ли она заявку.';
    } finally {
      sending = false;
      editButton.disabled = false;
      if (pending) manualActions.forEach(action => { action.hidden = false; });
    }
  });

  editButton.addEventListener('click', () => {
    review.close();
    booking.showModal();
  });
  for (const dialog of [booking, review, confirmed]) {
    dialog.querySelector('[data-close]').addEventListener('click', () => { if (!sending) dialog.close(); });
    dialog.addEventListener('cancel', event => { if (sending) event.preventDefault(); });
    dialog.addEventListener('close', () => {
      if (!booking.open && !review.open && !confirmed.open) trigger?.focus();
    });
  }
}
