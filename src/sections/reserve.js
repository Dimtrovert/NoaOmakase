import { GUEST_LIMIT } from '../content/facts.js';
import { FORM_ERRORS, FORM_STATUS } from '../content/messages.js';
import { toIsoDate } from '../lib/hours.js';
import { clamp } from '../lib/math.js';
import { buildReservationMessage, previewReservationMessage, validateReservation, whatsappUrl } from '../lib/reservation.js';

function readValues(form) {
  const data = new FormData(form);
  const text = (name) => String(data.get(name) ?? '');
  return { name: text('name'), date: text('date'), guests: text('guests'), seating: text('seating'), note: text('note') };
}

/** Menulis kesalahan di bawah kolomnya dan menandai kolom itu untuk pembaca layar. */
function showErrors(form, errors, i18n) {
  form.querySelectorAll('[data-error]').forEach((slot) => {
    const code = errors[slot.dataset.error];
    slot.textContent = code ? i18n.pick(FORM_ERRORS[code]) : '';
    const field = form.elements[slot.dataset.error];
    if (field instanceof HTMLElement) field.setAttribute('aria-invalid', String(Boolean(code)));
  });
}

/** Membuka WhatsApp di tab baru. Menghasilkan false bila browser memblokirnya. */
function openTab(url) {
  const tab = window.open(url, '_blank');
  if (tab) tab.opener = null;
  return Boolean(tab);
}

/** Tombol dan tautan di luar kolom teks yang ikut mengisi formulir. */
function setupShortcuts({ form, pick }) {
  const { name, date, guests, seating } = form.elements;
  form.querySelectorAll('[data-guests]').forEach((button) => button.addEventListener('click', () => {
    pick(guests, String(clamp((Number(guests.value) || 0) + Number(button.dataset.guests), 1, GUEST_LIMIT)));
  }));
  document.querySelector('[data-pick-date]').addEventListener('click', (event) => {
    pick(date, event.currentTarget.dataset.pickDate);
    name.focus();
  });
  // tautan "minta kursi di konter / ruang privat" ikut memilihkan tempat duduk
  document.querySelectorAll('[data-seating]').forEach((anchor) => anchor.addEventListener('click', () => {
    pick(seating, anchor.dataset.seating);
  }));
}

/** Formulir reservasi: diperiksa di sini, lalu WhatsApp dibuka dengan pesan yang sudah jadi. */
export function setupReserve({ i18n }) {
  const form = document.querySelector('[data-form]');
  const status = form.querySelector('[data-form-status]');
  const link = form.querySelector('[data-form-link]');
  const preview = document.querySelector('[data-form-preview]');
  let errors = {};
  let statusKey = null;
  form.elements.date.min = toIsoDate(new Date());

  function render() {
    showErrors(form, errors, i18n);
    status.textContent = statusKey ? i18n.pick(FORM_STATUS[statusKey]) : '';
    link.hidden = statusKey !== 'blocked';
    preview.textContent = previewReservationMessage(readValues(form), i18n.language);
  }

  function submit(event) {
    event.preventDefault();
    const values = readValues(form);
    errors = validateReservation(values, new Date());
    const [firstInvalid] = Object.keys(errors);
    if (firstInvalid) {
      statusKey = 'invalid';
    } else {
      link.href = whatsappUrl(buildReservationMessage(values, i18n.language));
      statusKey = openTab(link.href) ? 'sent' : 'blocked';
    }
    render();
    const field = firstInvalid && form.elements[firstInvalid];
    if (field instanceof HTMLElement) field.focus();
  }

  /** Setelah satu kali dikirim, kesalahan menghilang begitu kolomnya dibetulkan. */
  function revise() {
    if (Object.keys(errors).length) errors = validateReservation(readValues(form), new Date());
    statusKey = Object.keys(errors).length ? 'invalid' : null;
    render();
  }

  function pick(field, value) {
    field.value = value;
    revise();
  }

  form.addEventListener('submit', submit);
  form.addEventListener('input', revise);
  setupShortcuts({ form, pick });
  i18n.onChange(render);
}
