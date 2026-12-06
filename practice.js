(() => {
  'use strict';

  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  if ('IntersectionObserver' in window && !reducedMotion.matches) {
    const observer = new IntersectionObserver(entries => {
      for (const { target, isIntersecting } of entries) {
        if (!isIntersecting) continue;
        target.classList.replace('text-pending', 'text-visible');
        observer.unobserve(target);
      }
    });
    for (const node of document.querySelectorAll('[data-reveal]')) {
      node.classList.add('text-pending');
      observer.observe(node);
    }
  }

  // Keep a single interpolation running as new wheel steps extend its destination.
  let wheelFrame = 0;
  let wheelTarget = 0;
  let wheelPosition = 0;
  let lastFrameTime = 0;

  function stopWheelScroll() {
    cancelAnimationFrame(wheelFrame);
    wheelFrame = 0;
  }

  function scrollStep(now) {
    const elapsed = Math.min(42, Math.max(0, now - lastFrameTime));
    lastFrameTime = now;
    const remaining = wheelTarget - wheelPosition;
    if (Math.abs(remaining) < 1) {
      scrollTo({ top: wheelTarget, behavior: 'instant' });
      wheelFrame = 0;
      return;
    }
    wheelPosition += remaining * (1 - Math.exp(-elapsed / 46));
    scrollTo({ top: wheelPosition, behavior: 'instant' });
    wheelFrame = requestAnimationFrame(scrollStep);
  }

  window.addEventListener('wheel', event => {
    // Read deltaMode first so browsers report the units they normally use.
    const { deltaMode, deltaX, deltaY } = event;
    const steps = deltaMode === WheelEvent.DOM_DELTA_LINE ||
      (deltaMode === WheelEvent.DOM_DELTA_PIXEL && (deltaY % 100 === 0 || deltaY % 120 === 0));
    if (!steps || !deltaY || deltaX || event.ctrlKey || event.metaKey || event.shiftKey ||
        event.defaultPrevented || !event.cancelable || reducedMotion.matches ||
        event.composedPath().some(node => node.matches?.('dialog') ||
          (node.matches?.('.case-inner') && node.scrollHeight > node.clientHeight))) {
      stopWheelScroll();
      return;
    }

    const start = scrollY;
    const delta = deltaMode === WheelEvent.DOM_DELTA_LINE ? deltaY * 16 : deltaY;
    const base = wheelFrame && Math.sign(wheelTarget - start) === Math.sign(delta) ? wheelTarget : start;
    const max = Math.max(0, document.documentElement.scrollHeight - innerHeight);
    wheelTarget = Math.min(max, Math.max(0, base + delta));
    if (wheelTarget === start) {
      stopWheelScroll();
      return;
    }
    event.preventDefault();

    if (!wheelFrame) {
      wheelPosition = start;
      lastFrameTime = performance.now() - 8;
      wheelFrame = requestAnimationFrame(scrollStep);
    }
  }, { passive: false });
  for (const type of ['keydown', 'pointerdown', 'touchstart', 'hashchange']) {
    window.addEventListener(type, stopWheelScroll, { passive: true });
  }
  reducedMotion.addEventListener('change', stopWheelScroll);

  if ('IntersectionObserver' in window) {
    const calendarVisibility = new IntersectionObserver(entries => {
      for (const { target, isIntersecting } of entries) {
        target.classList.toggle('is-in-view', isIntersecting);
      }
    });
    document.querySelectorAll('.booking-calendar').forEach(calendar => calendarVisibility.observe(calendar));
  }

  const storageKey = 'intervision.demo-bookings.v1';
  const booking = document.querySelector('#booking-dialog');
  const account = document.querySelector('#account-dialog');
  const accountButton = document.querySelector('#open-account');
  const bookingList = document.querySelector('#account-bookings');
  const bookingError = document.querySelector('#booking-error');
  const accountStatus = document.querySelector('#account-status');
  const confirmation = document.querySelector('#confirm-booking');
  const liveStatus = document.querySelector('#booking-status');
  const moscowDate = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Moscow', dateStyle: 'short' });
  const dateLabel = new Intl.DateTimeFormat('ru-RU', { dateStyle: 'long', timeZone: 'UTC' });
  const monthLabel = new Intl.DateTimeFormat('ru-RU', { month: 'long', year: 'numeric', timeZone: 'UTC' });
  const weekdayLabel = new Intl.DateTimeFormat('ru-RU', { weekday: 'short', timeZone: 'UTC' });
  const dayCount = 40;
  const pageSize = 5;
  const times = ['10:00', '11:30', '13:00', '15:00', '16:30', '18:00', '19:30'];

  function daysFromTomorrow() {
    const today = Date.parse(moscowDate.format(new Date()) + 'T00:00:00Z');
    return Array.from({ length: dayCount }, (_, index) =>
      new Date(today + (index + 1) * 86400000).toISOString().slice(0, 10));
  }

  function demoTimes(id, date) {
    // A repeatable pseudo-random choice keeps each date's schedule stable after reload.
    const seed = Number(date.replaceAll('-', '')) + Number(id) * 92821;
    const random = Math.imul(seed ^ (seed >>> 7), 1597334677) >>> 0;
    if (random % 4 === 0) return [];
    return times.filter((_, index) => (random >>> (index + 4)) & 1).slice(0, 4);
  }

  function readBookings() {
    try {
      const entries = JSON.parse(localStorage.getItem(storageKey) ?? '[]');
      return Array.isArray(entries) ? entries.filter(entry =>
        entry && /^[1-4]$/.test(entry.id) && /^\d{4}-\d{2}-\d{2}$/.test(entry.date) &&
        Number.isFinite(Date.parse(entry.date)) && times.includes(entry.time)) : [];
    } catch {
      return [];
    }
  }

  const sameSlot = (left, right) =>
    left.id === right.id && left.date === right.date && left.time === right.time;
  const withBookingLock = change => navigator.locks ? navigator.locks.request(storageKey, change) : change();

  function availableTimes(id, date, entries) {
    return demoTimes(id, date).filter(time => !entries.some(entry => sameSlot(entry, { id, date, time })));
  }

  function button(label, className = '') {
    const element = document.createElement('button');
    element.type = 'button';
    element.textContent = label;
    element.className = className;
    return element;
  }

  function describe(entry) {
    return `${names.get(entry.id)} · ${dateLabel.format(new Date(entry.date))}, ${entry.time} МСК`;
  }

  function createCalendar(card) {
    const id = card.dataset.specialist;
    const root = card.querySelector('.booking-calendar');
    root.innerHTML = `
      <p class="calendar-title">Ближайшие даты</p>
      <div class="calendar-nav">
        <button type="button" aria-label="Предыдущие пять дней">‹</button>
        <span aria-live="polite"></span>
        <button type="button" aria-label="Следующие пять дней">›</button>
      </div>
      <div class="calendar-days" role="group" aria-label="Дата консультации"></div>
      <p class="calendar-zone">Время по Москве</p>
      <div class="calendar-times" role="group" aria-label="Время консультации"></div>
      <button class="calendar-book" type="button">Записаться</button>
    `;
    const [previous, month, next] = root.querySelector('.calendar-nav').children;
    const dayGrid = root.querySelector('.calendar-days');
    const timeGrid = root.querySelector('.calendar-times');
    const book = root.querySelector('.calendar-book');
    let page = 0;
    let selectedDate;
    let selectedTime;

    function render() {
      const entries = readBookings();
      const dates = daysFromTomorrow().slice(page * pageSize, (page + 1) * pageSize);
      const schedule = dates.map(date => availableTimes(id, date, entries));
      const firstAvailable = schedule.findIndex(slots => slots.length);
      if (!schedule[dates.indexOf(selectedDate)]?.length) selectedDate = dates[firstAvailable];
      const slots = schedule[dates.indexOf(selectedDate)] ?? [];
      if (!slots.includes(selectedTime)) selectedTime = undefined;
      const firstMonth = monthLabel.format(new Date(dates[0]));
      const lastMonth = monthLabel.format(new Date(dates.at(-1)));
      month.textContent = firstMonth === lastMonth ? firstMonth : `${firstMonth} / ${lastMonth}`;
      previous.disabled = page === 0;
      next.disabled = (page + 1) * pageSize >= dayCount;

      dayGrid.replaceChildren(...dates.map((date, index) => {
        const day = button('', 'calendar-day');
        const dateObject = new Date(date);
        const weekday = document.createElement('span');
        const number = document.createElement('strong');
        weekday.textContent = weekdayLabel.format(dateObject);
        number.textContent = dateObject.getUTCDate();
        day.append(weekday, number);
        day.setAttribute('aria-label', dateLabel.format(dateObject));
        day.setAttribute('aria-pressed', String(date === selectedDate));
        day.disabled = !schedule[index].length;
        day.addEventListener('click', () => {
          if (selectedDate === date) return;
          selectedDate = date;
          selectedTime = undefined;
          render();
          dayGrid.children[index].focus();
        });
        return day;
      }));

      if (slots.length) {
        timeGrid.replaceChildren(...slots.map((time, index) => {
          const slot = button(time, 'calendar-time');
          slot.setAttribute('aria-pressed', String(time === selectedTime));
          slot.addEventListener('click', () => {
            selectedTime = time;
            render();
            timeGrid.children[index].focus();
          });
          return slot;
        }));
      } else {
        const empty = document.createElement('p');
        empty.className = 'calendar-empty';
        empty.textContent = 'На эти даты нет свободного времени';
        timeGrid.replaceChildren(empty);
      }
      book.disabled = !selectedTime;
    }

    function changePage(delta) {
      page += delta;
      selectedDate = undefined;
      selectedTime = undefined;
      render();
      if (document.activeElement === document.body) {
        (dayGrid.querySelector('button[aria-pressed="true"]') ?? (delta > 0 ? previous : next)).focus();
      }
    }

    previous.addEventListener('click', () => changePage(-1));
    next.addEventListener('click', () => changePage(1));
    book.addEventListener('click', () => {
      pending = { id, date: selectedDate, time: selectedTime };
      bookingError.textContent = '';
      document.querySelector('#booking-details').textContent = describe(pending);
      booking.showModal();
    });

    render();
    return { render, focus: () => (dayGrid.querySelector('button[aria-pressed="true"]') ?? next).focus() };
  }

  let pending;
  const cards = [...document.querySelectorAll('[data-specialist]')];
  const names = new Map(cards.map(card => [card.dataset.specialist, card.querySelector('.specialist-name').textContent]));
  const calendars = new Map(cards.map(card => [card.dataset.specialist, createCalendar(card)]));

  function renderAccount() {
    const entries = readBookings().sort((a, b) =>
      (a.date + a.time).localeCompare(b.date + b.time));
    if (!entries.length) {
      const empty = document.createElement('li');
      empty.textContent = 'У вас пока нет записей.';
      bookingList.replaceChildren(empty);
      return;
    }
    bookingList.replaceChildren(...entries.map(entry => {
      const row = document.createElement('li');
      const details = document.createElement('p');
      details.textContent = describe(entry);
      const cancel = button('Отменить');
      cancel.setAttribute('aria-label', `Отменить запись: ${details.textContent}`);
      cancel.addEventListener('click', async () => {
        cancel.disabled = true;
        try {
          await withBookingLock(() => {
            const remaining = readBookings().filter(saved => !sameSlot(saved, entry));
            localStorage.setItem(storageKey, JSON.stringify(remaining));
          });
          calendars.get(entry.id).render();
          renderAccount();
          accountStatus.textContent = 'Запись отменена.';
          (bookingList.querySelector('button') ?? document.querySelector('#account-team')).focus();
        } catch {
          cancel.disabled = false;
          accountStatus.textContent = 'Не удалось сохранить изменения в браузере.';
        }
      });
      row.append(details, cancel);
      return row;
    }));
  }

  function showAccount(message = '') {
    renderAccount();
    accountStatus.textContent = message;
    account.showModal();
  }

  confirmation.addEventListener('click', async () => {
    const entry = pending;
    if (!entry || confirmation.disabled) return;
    confirmation.disabled = true;
    try {
      const saved = await withBookingLock(() => {
        const entries = readBookings();
        if (!daysFromTomorrow().includes(entry.date) ||
            !availableTimes(entry.id, entry.date, entries).includes(entry.time)) return false;
        localStorage.setItem(storageKey, JSON.stringify([...entries, entry]));
        return true;
      });
      if (!saved) {
        calendars.get(entry.id).render();
        bookingError.textContent = 'Это время уже недоступно. Выберите другое.';
        return;
      }
      calendars.get(entry.id).render();
      if (booking.open && pending === entry) {
        booking.close();
        accountButton.focus({ preventScroll: true });
        showAccount('Демо-запись сохранена.');
      } else {
        liveStatus.textContent = 'Демо-запись сохранена в личном кабинете.';
        if (account.open) renderAccount();
      }
    } catch {
      bookingError.textContent = 'Не удалось сохранить запись в браузере.';
    } finally {
      confirmation.disabled = false;
      if (booking.open && document.activeElement === document.body) confirmation.focus();
    }
  });

  booking.addEventListener('close', () => {
    if (!account.open && document.activeElement === document.body && pending) {
      calendars.get(pending.id).focus();
    }
  });
  accountButton.addEventListener('click', () => showAccount());
  document.querySelector('#account-team').addEventListener('click', () => account.close());
  window.addEventListener('storage', event => {
    if (event.key !== storageKey && event.key !== null) return;
    calendars.forEach(calendar => calendar.render());
    if (account.open) renderAccount();
  });
})();
