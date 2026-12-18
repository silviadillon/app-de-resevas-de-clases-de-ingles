'use strict';

// Escribe el número autorizado con código de país y solo dígitos.
const whatsappNumber = '593999543946';
const formats = {
  trial: { label: 'Clase de prueba · 30 minutos', rate: 0 },
  regular: { label: 'Clase individual · 60 minutos', rate: 20 }
};
const money = new Intl.NumberFormat('es-EC', { style: 'currency', currency: 'USD' });
const planner = document.querySelector('#planner');
const format = planner.elements.namedItem('format');
const quantity = planner.elements.namedItem('quantity');
const panel = document.querySelector('#message-panel');
const message = document.querySelector('#message');
const status = document.querySelector('#status');
const link = document.querySelector('#whatsapp');
const hasNumber = /^[1-9]\d{7,14}$/.test(whatsappNumber);

for (const [value, details] of Object.entries(formats)) {
  format.add(new Option(details.label, value));
}

function plan() {
  const parts = new FormData(planner);
  const trial = format.value === 'trial';
  const details = formats[format.value];
  const count = trial ? 1 : Number(quantity.value);
  return { parts, trial, details, count, total: money.format(count * details.rate) };
}

function renderPrice() {
  const { trial, details, total } = plan();
  document.querySelector('#quantity-row').hidden = trial;
  quantity.disabled = trial;
  document.querySelector('#rate').textContent = trial
    ? 'Sin costo en esta demo.'
    : money.format(details.rate) + ' por clase (tarifa de ejemplo).';
  document.querySelector('#total').textContent = total;
}

const requiredFields = [...planner.querySelectorAll('select[required]')];
const summary = planner.querySelector('.summary');

function showFieldError(field, invalid) {
  document.getElementById(field.getAttribute('aria-describedby')).hidden = !invalid;
  if (invalid) field.setAttribute('aria-invalid', 'true');
  else field.removeAttribute('aria-invalid');
}

if ('ResizeObserver' in window) {
  new ResizeObserver(() => {
    document.documentElement.style.setProperty('--summary-height', summary.offsetHeight + 'px');
  }).observe(summary);
}

planner.addEventListener('change', event => {
  if (requiredFields.includes(event.target)) showFieldError(event.target, !event.target.value);
  planner.classList.remove('preview-open');
  renderPrice();
  panel.hidden = true;
  link.removeAttribute('href');
});

planner.addEventListener('submit', event => {
  event.preventDefault();
  const missing = requiredFields.filter(field => !field.value);
  for (const field of requiredFields) showFieldError(field, !field.value);
  if (missing.length) {
    missing[0].focus();
    return;
  }
  const { parts, trial, count, total } = plan();
  const lessons = trial
    ? 'Clase de prueba individual (30 minutos)'
    : count + (count === 1 ? ' clase individual' : ' clases individuales') + ' de 60 minutos';
  message.value = [
    'Hola, Silvia. Quisiera solicitar clases de inglés online.',
    'Objetivo: ' + parts.get('focus') + '.',
    'Nivel de inglés: ' + parts.get('level') + '.',
    'Formato: ' + lessons + '.',
    'Preferencia: ' + parts.get('day').toLowerCase() + ' a las ' + parts.get('time') + ' (hora de Quito).',
    'Total estimado con tarifa de ejemplo: ' + total + ' USD.',
    '¿Me puedes confirmar la disponibilidad y el precio?'
  ].join('\n');
  link.hidden = !hasNumber;
  document.querySelector('#demo-note').hidden = hasNumber;
  if (hasNumber) link.href = 'https://wa.me/' + whatsappNumber + '?text=' + encodeURIComponent(message.value);
  panel.hidden = false;
  planner.classList.add('preview-open');
  status.textContent = '';
  document.querySelector('#message-title').focus();
});

document.querySelector('#copy').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(message.value);
    status.textContent = 'Mensaje copiado.';
  } catch {
    message.focus();
    message.select();
    status.textContent = 'Mensaje seleccionado. Usa la opción Copiar de tu dispositivo.';
  }
});

renderPrice();
