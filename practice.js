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

  const topicGrid = document.querySelector('.landing-topic-grid');
  if (topicGrid) {
    const tiles = [...topicGrid.querySelectorAll('.topic-tile')];
    const first = tiles[0];
    const restPosition = () => ({ x: first.clientWidth * .63, y: first.clientHeight * .34 });
    let position;
    let destination;
    let returning = false;
    let topicFrame = 0;
    let lastTopicFrame = 0;

    function resetTopicSpot() {
      cancelAnimationFrame(topicFrame);
      topicFrame = 0;
      position = undefined;
      topicGrid.classList.remove('is-tracking');
      tiles.forEach(tile => {
        tile.style.removeProperty('--topic-spot-x');
        tile.style.removeProperty('--topic-spot-y');
      });
    }

    function moveTopicSpot(now) {
      const dx = destination.x - position.x;
      const dy = destination.y - position.y;
      const settled = Math.hypot(dx, dy) < .75;
      const ease = settled ? 1 : 1 - Math.exp(-Math.min(now - lastTopicFrame, 50) / 82);
      lastTopicFrame = now;
      position.x += dx * ease;
      position.y += dy * ease;

      // Sample all card offsets before changing their shared spotlight coordinates.
      const offsets = tiles.map(tile => [tile.offsetLeft + tile.clientLeft, tile.offsetTop + tile.clientTop]);
      tiles.forEach((tile, index) => {
        tile.style.setProperty('--topic-spot-x', (position.x - offsets[index][0]) + 'px');
        tile.style.setProperty('--topic-spot-y', (position.y - offsets[index][1]) + 'px');
      });
      if (settled && returning) resetTopicSpot();
      else topicFrame = settled ? 0 : requestAnimationFrame(moveTopicSpot);
    }

    function scheduleTopicSpot() {
      if (topicFrame) return;
      lastTopicFrame = performance.now() - 8;
      topicFrame = requestAnimationFrame(moveTopicSpot);
    }

    topicGrid.addEventListener('pointermove', event => {
      if (event.pointerType !== 'mouse' || reducedMotion.matches) return;
      const bounds = topicGrid.getBoundingClientRect();
      destination = { x: event.clientX - bounds.left, y: event.clientY - bounds.top };
      position ??= restPosition();
      returning = false;
      topicGrid.classList.add('is-tracking');
      scheduleTopicSpot();
    });
    topicGrid.addEventListener('pointerleave', () => {
      if (!position) return;
      returning = true;
      destination = restPosition();
      scheduleTopicSpot();
    });
    window.addEventListener('resize', resetTopicSpot);
    reducedMotion.addEventListener('change', resetTopicSpot);
  }

  const visitFlow = document.querySelector('.visit-flow');
  if (visitFlow) {
    const tabs = [...visitFlow.querySelectorAll('[role="tab"]')];
    const panels = tabs.map(tab => document.getElementById(tab.getAttribute('aria-controls')));
    const activate = index => {
      tabs.forEach((tab, position) => {
        const selected = index === position;
        tab.setAttribute('aria-selected', String(selected));
        tab.tabIndex = selected ? 0 : -1;
        panels[position].hidden = !selected;
      });
      visitFlow.dataset.step = index;
    };
    tabs.forEach((tab, index) => {
      tab.addEventListener('click', () => activate(index));
      tab.addEventListener('keydown', event => {
        const destinations = {
          ArrowRight: (index + 1) % tabs.length,
          ArrowLeft: (index + tabs.length - 1) % tabs.length,
          Home: 0,
          End: tabs.length - 1
        };
        if (!Object.hasOwn(destinations, event.key)) return;
        event.preventDefault();
        const next = destinations[event.key];
        activate(next);
        tabs[next].focus();
      });
    });
    if ('IntersectionObserver' in window) {
      const observer = new IntersectionObserver(([entry]) => {
        if (!entry.isIntersecting) return;
        visitFlow.classList.add('visit-map-seen');
        observer.disconnect();
      }, { threshold: .22 });
      observer.observe(visitFlow);
    } else {
      visitFlow.classList.add('visit-map-seen');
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
  const bookingError = document.querySelector('#booking-error');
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
      <ul class="calendar-entries" aria-label="Демо-записи на выбранную дату"></ul>
      <button class="calendar-book" type="button">Записаться</button>
    `;
    const [previous, month, next] = root.querySelector('.calendar-nav').children;
    const dayGrid = root.querySelector('.calendar-days');
    const timeGrid = root.querySelector('.calendar-times');
    const book = root.querySelector('.calendar-book');
    const bookedList = root.querySelector('.calendar-entries');
    let page = 0;
    let selectedDate;
    let selectedTime;

    function render() {
      const entries = readBookings();
      const dates = daysFromTomorrow().slice(page * pageSize, (page + 1) * pageSize);
      const schedule = dates.map(date => availableTimes(id, date, entries));
      const bookingsByDay = dates.map(date => entries.filter(entry => entry.id === id && entry.date === date));
      const selectable = schedule.map((slots, index) => Boolean(slots.length || bookingsByDay[index].length));
      if (!selectable[dates.indexOf(selectedDate)]) selectedDate = dates[selectable.indexOf(true)];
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
        const label = dateLabel.format(dateObject);
        day.setAttribute('aria-label', bookingsByDay[index].length ? `${label}, есть демо-запись` : label);
        day.setAttribute('aria-pressed', String(date === selectedDate));
        day.disabled = !selectable[index];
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
      const booked = bookingsByDay[dates.indexOf(selectedDate)] ?? [];
      bookedList.replaceChildren(...booked.map(entry => {
        const row = document.createElement('li');
        const details = document.createElement('span');
        details.textContent = `${entry.time} · Записано`;
        const cancel = button('Отменить');
        cancel.setAttribute('aria-label', `Отменить запись: ${describe(entry)}`);
        cancel.addEventListener('click', async () => {
          cancel.disabled = true;
          try {
            await withBookingLock(() => {
              const remaining = readBookings().filter(saved => !sameSlot(saved, entry));
              localStorage.setItem(storageKey, JSON.stringify(remaining));
            });
            render();
            focusDay();
            liveStatus.textContent = 'Демо-запись отменена.';
          } catch {
            cancel.disabled = false;
            liveStatus.textContent = 'Не удалось сохранить изменения в браузере.';
          }
        });
        row.append(details, cancel);
        return row;
      }));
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

    function focusDay() {
      (dayGrid.querySelector('button[aria-pressed="true"]') ?? (next.disabled ? previous : next)).focus();
    }

    render();
    return { render, focus: focusDay };
  }

  let pending;
  const cards = [...document.querySelectorAll('[data-specialist]')];
  const names = new Map(cards.map(card => [card.dataset.specialist, card.querySelector('.specialist-name').textContent]));
  const calendars = new Map(cards.map(card => [card.dataset.specialist, createCalendar(card)]));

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
      const calendar = calendars.get(entry.id);
      calendar.render();
      if (booking.open && pending === entry) {
        booking.close();
        calendar.focus();
      }
      liveStatus.textContent = 'Демо-запись сохранена в календаре.';
    } catch {
      bookingError.textContent = 'Не удалось сохранить запись в браузере.';
    } finally {
      confirmation.disabled = false;
      if (booking.open && document.activeElement === document.body) confirmation.focus();
    }
  });

  booking.addEventListener('close', () => {
    if (document.activeElement === document.body && pending) {
      calendars.get(pending.id).focus();
    }
  });
  window.addEventListener('storage', event => {
    if (event.key !== storageKey && event.key !== null) return;
    calendars.forEach(calendar => calendar.render());
  });
})();
