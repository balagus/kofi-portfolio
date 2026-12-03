// Small interactive illustrations. Nothing is stored or sent anywhere.
const all = (selector) => [...document.querySelectorAll(selector)];
const press = (buttons, chosen) =>
  buttons.forEach((b) => b.setAttribute('aria-pressed', String(b === chosen)));

// Scroll reveal
document.documentElement.classList.add('js');
const reveals = all('.reveal');
if ('IntersectionObserver' in window) {
  const seen = new IntersectionObserver((entries) =>
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('in');
      seen.unobserve(entry.target);
    }), { rootMargin: '0px 0px -10% 0px' });
  reveals.forEach((el, i) => {
    el.style.transitionDelay = `${(i % 3) * 80}ms`;
    seen.observe(el);
  });
} else {
  reveals.forEach((el) => el.classList.add('in'));
}

// Quick form sketch
const scale = all('[data-single] button');
scale.forEach((b) => b.addEventListener('click', () => press(scale, b)));

all('.chips button').forEach((b) =>
  b.addEventListener('click', () =>
    b.setAttribute('aria-pressed', String(b.getAttribute('aria-pressed') !== 'true'))));

all('.slider input').forEach((input) =>
  input.addEventListener('input', () => {
    input.parentElement.querySelector('output').value = input.value;
  }));

// Session timer: computed from an end timestamp, as the app does
const timer = document.getElementById('timer');
const toggle = document.getElementById('timer-toggle');
const ring = document.getElementById('ring');
const circumference = 2 * Math.PI * Number(ring.getAttribute('r'));
let total = 240;
let remaining = total;
let endsAt = null;
let tick = null;

const render = () => {
  const s = Math.max(0, Math.ceil(remaining));
  timer.textContent = `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
  ring.style.strokeDashoffset = String(circumference * (1 - Math.max(0, remaining) / total));
};

const stop = (label) => {
  clearInterval(tick);
  endsAt = null;
  toggle.textContent = label;
};

toggle.addEventListener('click', () => {
  if (endsAt) return stop('Resume timer');
  if (remaining <= 0) return;
  endsAt = Date.now() + remaining * 1000;
  toggle.textContent = 'Pause timer';
  tick = setInterval(() => {
    remaining = (endsAt - Date.now()) / 1000;
    render();
    if (remaining <= 0) stop('Done');
  }, 200);
});

const tabs = all('.stage-tabs button');
tabs.forEach((tab) =>
  tab.addEventListener('click', () => {
    press(tabs, tab);
    stop('Start timer');
    total = remaining = Number(tab.dataset.seconds);
    document.getElementById('stage-number').textContent = tab.dataset.n;
    document.getElementById('stage-name').textContent = tab.dataset.name;
    render();
  }));

ring.style.strokeDasharray = String(circumference);
render();

// Blind reveal
const reveal = document.getElementById('reveal');
const cups = document.querySelector('.cups');
reveal.addEventListener('click', () => {
  const show = reveal.getAttribute('aria-pressed') !== 'true';
  reveal.setAttribute('aria-pressed', String(show));
  reveal.textContent = show ? 'Hide again' : 'Reveal all';
  cups.toggleAttribute('data-revealed', show);
  all('.cups span').forEach((cup) => {
    cup.textContent = show ? cup.dataset.secret : 'Hidden';
  });
});
