// Concept prototypes: the flavour dial and the swipe-to-score canvas.
// Nothing is stored or sent anywhere.
(() => {
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const buzz = (ms) => {
    if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return;
    try { navigator.vibrate?.(ms); } catch { /* not supported */ }
  };
  const make = (tag, className, text) => {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (text !== undefined) el.textContent = text;
    return el;
  };

  /* ------------------------------------------------------------------
   * Flavour dial: a 3 × 3 keypad that walks down the flavour wheel.
   * Opening a tile puts the back key in the cell you just tapped, so
   * stepping out again needs no finger movement.
   * Categories follow the coffee taster's flavour wheel (SCA / WCR
   * sensory lexicon). Colours are our own.
   * ------------------------------------------------------------------ */
  const WHEEL = [
    ['Fruity', '#c4442b', [
      ['Berry', ['Blackberry', 'Raspberry', 'Blueberry', 'Strawberry']],
      ['Dried fruit', ['Raisin', 'Prune']],
      ['Citrus', ['Grapefruit', 'Orange', 'Lime', 'Lemon']],
      ['Other fruit', ['Coconut', 'Cherry', 'Pomegranate', 'Pineapple', 'Grape', 'Apple', 'Peach', 'Pear']],
    ]],
    ['Floral', '#c9668a', ['Black tea', ['Floral', ['Chamomile', 'Rose', 'Jasmine']]]],
    ['Sweet', '#d9803f', [
      ['Brown sugar', ['Caramel', 'Maple syrup', 'Honey', 'Molasses']],
      'Vanilla', 'Vanillin', 'Overall sweet', 'Sweet aromatics',
    ]],
    ['Vegetal', '#5a8f4e', [
      'Olive oil', 'Raw',
      ['Green', ['Under-ripe', 'Peapod', 'Fresh', 'Dark green', 'Vegetative', 'Hay-like', 'Herb-like']],
      'Beany',
    ]],
    ['Other', '#6d8a95', [
      ['Papery/musty', ['Stale', 'Cardboard', 'Papery', 'Woody', 'Moldy/damp', 'Musty/dusty', 'Musty/earthy', 'Animalic', 'Meaty brothy', 'Phenolic']],
      ['Chemical', ['Bitter', 'Salty', 'Medicinal', 'Petroleum', 'Skunky', 'Rubber']],
    ]],
    ['Nutty', '#8c6a4f', [['Nutty', ['Peanuts', 'Hazelnut', 'Almond']], ['Cocoa', ['Chocolate', 'Dark chocolate']]]],
    ['Sour', '#c99a12', [
      ['Sour', ['Sour aromatics', 'Acetic acid', 'Butyric acid', 'Isovaleric acid', 'Citric acid', 'Malic acid']],
      ['Alcohol/fermented', ['Winey', 'Whiskey', 'Fermented', 'Overripe']],
    ]],
    ['Roasted', '#5e3d2c', ['Pipe tobacco', 'Tobacco', ['Burnt', ['Acrid', 'Ashy', 'Smoky', 'Brown roast']], ['Cereal', ['Grain', 'Malt']]]],
    ['Spicy', '#a8552e', ['Pungent', 'Pepper', ['Brown spice', ['Anise', 'Nutmeg', 'Cinnamon', 'Clove']]]],
  ];

  const buildNode = (spec, parent, color) => {
    const [name, kids] = typeof spec === 'string' ? [spec, null] : spec;
    const node = { name, parent, color, id: parent.id ? `${parent.id}/${name}` : name };
    if (kids) node.children = kids.map((k) => buildNode(k, node, color));
    return node;
  };
  const root = { name: 'All', id: '', parent: null };
  root.children = WHEEL.map(([name, color, kids]) => buildNode([name, kids], root, color));

  const dial = document.getElementById('dial');
  if (dial) {
    const grid = dial.querySelector('.dial-grid');
    const crumbs = dial.querySelector('.dial-crumbs');
    const addCurrent = dial.querySelector('.dial-add');
    const notes = dial.querySelector('.dial-notes');
    const selected = new Map(); // id -> node, in the order picked
    // Each view is one keypad screen: which node, from which child, and where the back key sits
    const stack = [{ node: root, start: 0, back: null }];
    const view = () => stack[stack.length - 1];

    const countUnder = (node) =>
      [...selected.keys()].filter((id) => id === node.id || id.startsWith(`${node.id}/`)).length;
    const toggle = (node) => {
      if (selected.has(node.id)) selected.delete(node.id);
      else selected.set(node.id, node);
    };

    const render = ({ animate = false, focus = null } = {}) => {
      const { node, start, back } = view();
      const free = [...Array(9).keys()].filter((i) => i !== back);
      let items = node.children.slice(start);
      let more = false;
      if (items.length > free.length) {
        items = items.slice(0, free.length - 1);
        more = true;
      }

      const cells = Array(9).fill(null);
      if (back !== null) {
        const b = make('button', 'key key-back');
        b.type = 'button';
        const to = stack[stack.length - 2];
        b.setAttribute('aria-label', `Back to ${to.node.name === 'All' ? 'all families' : to.node.name}`);
        b.append(make('span', 'key-x', '×'), make('small', '', 'Back'));
        b.addEventListener('click', () => {
          buzz(8);
          const pos = back;
          stack.pop();
          render({ animate: true, focus: pos });
        });
        cells[back] = b;
      }

      items.forEach((child, i) => {
        const pos = free[i];
        const on = selected.has(child.id);
        const b = make('button', `key${child.children ? ' key-group' : ''}${on ? ' on' : ''}`);
        b.type = 'button';
        b.style.setProperty('--c', child.color);
        b.append(make('span', 'key-name', child.name.replace('/', '/​')));
        if (child.children) {
          const count = countUnder(child);
          b.append(make('small', 'key-more', `${child.children.length} ›`));
          if (count) b.append(make('b', 'key-badge', count));
          b.setAttribute('aria-label', `${child.name}: open ${child.children.length} more specific notes${count ? `, ${count} picked` : ''}`);
        } else {
          b.setAttribute('aria-pressed', String(on));
        }
        b.addEventListener('click', () => {
          buzz(8);
          if (child.children) {
            stack.push({ node: child, start: 0, back: pos });
            render({ animate: true, focus: pos });
          } else {
            toggle(child);
            render({ focus: pos });
          }
        });
        cells[pos] = b;
      });

      if (more) {
        const pos = free[free.length - 1];
        const b = make('button', 'key key-group key-page');
        b.type = 'button';
        b.style.setProperty('--c', node.color ?? '#56625b');
        const rest = node.children.length - start - items.length;
        b.append(make('span', 'key-name', 'More'), make('small', 'key-more', `${rest} ›`));
        b.setAttribute('aria-label', `${rest} more in ${node.name}`);
        b.addEventListener('click', () => {
          buzz(8);
          stack.push({ node, start: start + items.length, back: pos });
          render({ animate: true, focus: pos });
        });
        cells[pos] = b;
      }

      grid.replaceChildren(...cells.map((cell, i) => {
        const el = cell ?? make('span', 'key key-empty');
        if (!cell) el.setAttribute('aria-hidden', 'true');
        // The back key is already under the finger; everything else arrives
        if (animate && i !== back && !reduceMotion) {
          el.classList.add('arrive');
          el.style.animationDelay = `${(Math.floor(i / 3) + (i % 3)) * 30}ms`;
        }
        return el;
      }));
      if (focus !== null && grid.contains(document.activeElement) === false && dial.dataset.keyboard === 'true') {
        grid.children[focus]?.focus();
      }

      // Breadcrumb
      const path = [];
      for (let n = node; n; n = n.parent) path.unshift(n);
      crumbs.replaceChildren(...path.flatMap((n, i) => {
        const b = make('button', '', n.name);
        b.type = 'button';
        if (n === node) b.setAttribute('aria-current', 'location');
        else {
          b.addEventListener('click', () => {
            while (view().node !== n || view().start !== 0) stack.pop();
            render({ animate: true });
          });
        }
        if (i === 0) return [b];
        const sep = make('span', '', '›');
        sep.setAttribute('aria-hidden', 'true');
        return [sep, b];
      }));

      // Stop at any depth: pick the whole group as the note
      addCurrent.hidden = node === root;
      if (node !== root) {
        const on = selected.has(node.id);
        addCurrent.setAttribute('aria-pressed', String(on));
        addCurrent.textContent = on ? `✓ ${node.name} added` : `+ Just “${node.name}”`;
      }

      // Picked notes
      if (!selected.size) {
        notes.replaceChildren(make('p', 'dial-empty', 'No notes yet. Tap a family, then go as deep as you can taste.'));
      } else {
        notes.replaceChildren(...[...selected.values()].map((n) => {
          const b = make('button');
          b.type = 'button';
          b.title = n.id.replaceAll('/', ' › ');
          b.style.setProperty('--c', n.color);
          b.setAttribute('aria-label', `Remove ${n.name}`);
          b.append(make('i'), make('span', '', n.name), make('b', '', '×'));
          b.querySelector('i').setAttribute('aria-hidden', 'true');
          b.querySelector('b').setAttribute('aria-hidden', 'true');
          b.addEventListener('click', () => { selected.delete(n.id); render(); });
          return b;
        }));
      }
    };

    // Only move focus after a re-render when the keypad is being used from the keyboard
    dial.addEventListener('keydown', () => { dial.dataset.keyboard = 'true'; });
    dial.addEventListener('pointerdown', () => { dial.dataset.keyboard = 'false'; });
    addCurrent.addEventListener('click', () => { buzz(8); toggle(view().node); render(); });
    render();
  }

  /* ------------------------------------------------------------------
   * Swipe to score: one stroke across the canvas scores every column,
   * at the height where the stroke crosses the column's middle.
   * ------------------------------------------------------------------ */
  const sw = document.getElementById('swipe');
  if (sw) {
    const MIN = 0;
    const MAX = 10;
    const STEP = 0.5;
    const CATEGORIES = ['Aroma', 'Flavor', 'Acidity', 'Body', 'Overall impression'];
    const heads = sw.querySelector('.sw-heads');
    const plot = sw.querySelector('.sw-plot');
    const curve = plot.querySelector('.sw-curve');
    const trail = plot.querySelector('.sw-trail');
    const finger = plot.querySelector('.sw-finger');
    const average = sw.querySelector('.sw-average');
    const fmt = (v) => (v === null ? '–' : (Number.isInteger(v) ? String(v) : v.toFixed(1)));
    let touched = false;
    let stroke = null; // { last: {x, y}, points: [] }
    let demo = null;

    const cols = CATEGORIES.map((name, i) => {
      const head = make('div', 'sw-head');
      const value = make('b', '', '–');
      head.append(make('span', '', name), value);
      heads.append(head);

      const col = make('div', 'sw-col');
      col.setAttribute('role', 'slider');
      col.tabIndex = 0;
      col.setAttribute('aria-label', name);
      col.setAttribute('aria-valuemin', MIN);
      col.setAttribute('aria-valuemax', MAX);
      col.setAttribute('aria-valuetext', 'Not scored');
      col.style.gridColumn = String(i + 1);
      plot.insertBefore(col, curve);
      return { name, head, value, col, v: null };
    });

    const box = () => plot.getBoundingClientRect();
    const centreX = (i, b = box()) => b.left + ((i + 0.5) / cols.length) * b.width;
    const valueAt = (y, b = box()) => {
      const raw = (1 - (y - b.top) / b.height) * (MAX - MIN) + MIN;
      return Math.min(MAX, Math.max(MIN, Math.round(raw / STEP) * STEP));
    };
    const yFor = (v, h) => (1 - (v - MIN) / (MAX - MIN)) * h;

    // Smooth curve through the scored columns (Catmull-Rom as cubic Béziers)
    const drawCurve = () => {
      const { width: w, height: h } = box();
      [curve, trail].forEach((svg) => svg.setAttribute('viewBox', `0 0 ${w} ${h}`));
      const pts = [];
      cols.forEach((c, i) => {
        if (c.v === null) return;
        const p = [((i + 0.5) / cols.length) * w, yFor(c.v, h)];
        if (i === 0) pts.push([0, p[1]]);
        pts.push(p);
        if (i === cols.length - 1) pts.push([w, p[1]]);
      });
      const line = curve.querySelector('.sw-line');
      const area = curve.querySelector('.sw-area');
      if (pts.length < 2) {
        line.setAttribute('d', pts.length ? `M${pts[0][0] - 0.1} ${pts[0][1]}h0.2` : '');
        area.setAttribute('d', '');
        return;
      }
      let d = `M${pts[0][0]} ${pts[0][1]}`;
      for (let i = 0; i < pts.length - 1; i += 1) {
        const p0 = pts[i - 1] ?? pts[i];
        const [p1, p2] = [pts[i], pts[i + 1]];
        const p3 = pts[i + 2] ?? p2;
        const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
        const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
        d += `C${c1[0]} ${c1[1]} ${c2[0]} ${c2[1]} ${p2[0]} ${p2[1]}`;
      }
      line.setAttribute('d', d);
      area.setAttribute('d', `${d}L${pts[pts.length - 1][0]} ${h}L${pts[0][0]} ${h}Z`);
    };

    const summarise = () => {
      const set = cols.filter((c) => c.v !== null);
      average.innerHTML = set.length
        ? `Average <b>${(set.reduce((t, c) => t + c.v, 0) / set.length).toFixed(1)}</b> · ${set.length}/${cols.length}`
        : 'Average <b>–</b>';
    };

    const setValue = (c, v, haptic) => {
      if (c.v === v) return;
      c.v = v;
      c.value.textContent = fmt(v);
      c.head.classList.toggle('is-set', v !== null);
      if (v === null) {
        c.col.removeAttribute('aria-valuenow');
        c.col.setAttribute('aria-valuetext', 'Not scored');
      } else {
        c.col.setAttribute('aria-valuenow', v);
        c.col.setAttribute('aria-valuetext', `${fmt(v)} of ${MAX}`);
        if (haptic) buzz(5);
      }
      drawCurve();
      summarise();
    };

    // Score every column whose middle the stroke crossed since the last
    // sample, at the crossing height, so a fast swipe cannot skip one.
    // Until the stroke has moved sideways it is an up-and-down drag that
    // adjusts just the column it started in.
    const feed = (x, y, haptic) => {
      const b = box();
      const last = stroke.last;
      const colWidth = b.width / cols.length;
      if (!last) {
        stroke.startX = x;
        stroke.home = Math.min(cols.length - 1, Math.max(0, Math.floor((x - b.left) / colWidth)));
      }
      if (Math.abs(x - stroke.startX) > colWidth * 0.4) stroke.swiping = true;
      cols.forEach((c, i) => {
        const cx = centreX(i, b);
        let at = null;
        if (last && last.x !== x && (cx - last.x) * (cx - x) <= 0) {
          at = last.y + ((y - last.y) * (cx - last.x)) / (x - last.x);
        } else if (i === stroke.home && !stroke.swiping) {
          at = y;
        }
        if (at !== null) setValue(c, valueAt(at, b), haptic);
      });
      stroke.last = { x, y };
      stroke.points.push(`${x - b.left},${y - b.top}`);
      trail.querySelector('polyline').setAttribute('points', stroke.points.join(' '));
    };

    const begin = () => {
      stroke = { last: null, points: [] };
      trail.classList.remove('fade');
      plot.classList.add('drawing');
    };
    const end = () => {
      stroke = null;
      plot.classList.remove('drawing');
      trail.classList.add('fade');
    };
    const stopDemo = () => {
      if (!demo) return;
      cancelAnimationFrame(demo);
      demo = null;
      finger.classList.remove('show');
      end();
    };

    plot.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      stopDemo();
      touched = true;
      plot.setPointerCapture(e.pointerId);
      begin();
      feed(e.clientX, e.clientY, true);
    });
    plot.addEventListener('pointermove', (e) => {
      if (!stroke || demo) return;
      (e.getCoalescedEvents?.() ?? [e]).forEach((ev) => feed(ev.clientX, ev.clientY, true));
    });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((type) =>
      plot.addEventListener(type, () => { if (stroke && !demo) end(); }));

    cols.forEach((c) => c.col.addEventListener('keydown', (e) => {
      const steps = { ArrowUp: STEP, ArrowRight: STEP, ArrowDown: -STEP, ArrowLeft: -STEP, PageUp: 1, PageDown: -1 };
      let v;
      if (e.key in steps) v = c.v === null ? (MIN + MAX) / 2 : c.v + steps[e.key];
      else if (e.key === 'Home') v = MIN;
      else if (e.key === 'End') v = MAX;
      else return;
      e.preventDefault();
      touched = true;
      stopDemo();
      setValue(c, Math.min(MAX, Math.max(MIN, v)), false);
    }));

    // A demo stroke that draws the profile from the sketch
    const PROFILE = [7.6, 4.2, 4.6, 7.4, 3.2];
    const playDemo = () => {
      stopDemo();
      cols.forEach((c) => setValue(c, null));
      begin();
      const b = box();
      const centres = cols.map((_, i) => centreX(i, b));
      const vAt = (x) => {
        if (x <= centres[0]) return PROFILE[0];
        if (x >= centres[centres.length - 1]) return PROFILE[PROFILE.length - 1];
        const i = centres.findIndex((c, j) => x < centres[j + 1]);
        const k = (x - centres[i]) / (centres[i + 1] - centres[i]);
        return PROFILE[i] + (PROFILE[i + 1] - PROFILE[i]) * k * k * (3 - 2 * k);
      };
      const duration = 1600;
      const startAt = performance.now();
      finger.classList.add('show');
      const frame = (now) => {
        const t = Math.min(1, (now - startAt) / duration);
        const x = b.left + 6 + (b.width - 12) * t;
        const y = b.top + yFor(vAt(x), b.height);
        finger.style.transform = `translate(${x - b.left}px, ${y - b.top}px)`;
        feed(x, y, false);
        if (t < 1) demo = requestAnimationFrame(frame);
        else { demo = null; finger.classList.remove('show'); end(); }
      };
      demo = requestAnimationFrame(frame);
    };

    sw.querySelector('.sw-demo').addEventListener('click', () => { touched = true; playDemo(); });
    sw.querySelector('.sw-reset').addEventListener('click', () => {
      stopDemo();
      touched = true;
      cols.forEach((c) => setValue(c, null));
      trail.querySelector('polyline').setAttribute('points', '');
    });

    summarise();
    new ResizeObserver(drawCurve).observe(plot);

    if (!reduceMotion && 'IntersectionObserver' in window) {
      const io = new IntersectionObserver((entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        io.disconnect();
        if (!touched) setTimeout(() => { if (!touched) playDemo(); }, 500);
      }, { threshold: 0.6 });
      io.observe(plot);
    }
  }

  /* ------------------------------------------------------------------
   * Room admin: the host's console for a live tasting room. The host
   * owns the timer, the lobby and the blind reveal; the graders are
   * simulated. Until the reveal, graders only ever see cup codes.
   * ------------------------------------------------------------------ */
  const room = document.getElementById('room');
  if (room) {
    const $ = (sel) => room.querySelector(sel);
    const STAGES = [
      ['Fragrance', 120], ['Pour & steep', 240], ['Break & aroma', 120], ['Skim', 60],
      ['Hot pass', 600], ['Warm pass', 600], ['Cool pass', 300], ['Final notes', 180],
    ];
    const CUPS = [
      { code: '417', sample: 'Washed lot 12', base: 85.25 },
      { code: '238', sample: 'Natural lot 4', base: 86.5 },
      { code: '905', sample: 'Honey lot 7', base: 83.75 },
      { code: '662', sample: 'Washed lot 9', base: 84.5 },
      { code: '151', sample: 'Natural lot 15', base: 82.25 },
    ];
    const HUES = ['#c4442b', '#1d3b2f', '#d9803f', '#6d8a95', '#8c6a4f', '#5a8f4e', '#c9668a', '#a8552e', '#c99a12'];
    // Made-up graders. done: cups already submitted when the page opens.
    const GRADERS = [
      { name: 'Mira K.', place: 'Addis Ababa', bias: 0.5, done: 3 },
      { name: 'Tomás R.', place: 'Huila', bias: -0.25, done: 4 },
      { name: 'Jun S.', place: 'Osaka', bias: 0.75, done: 2, odd: { 2: 2.5 } }, // well above the table on cup 905
      { name: 'Eszter B.', place: 'Budapest', bias: -0.5, done: 2 },
      { name: 'Lena W.', place: 'Hamburg', bias: 0, done: 1, offline: true },
      { name: 'Sam O.', place: 'Kampala', bias: 0.25, done: 0 },
    ];
    const KNOCKS = [{ name: 'Dani P.', place: 'São Paulo' }, { name: 'Guest 4F2', place: 'Unknown device' }];
    const LATE_KNOCK = { name: 'Guest 9C1', place: 'Unknown device' };
    const RECONNECT_AT = 14; // simulation ticks
    const KNOCK_AT = 24;
    const OUTLIER = 2; // points from the table mean

    const quarter = (v) => Math.round(v * 4) / 4;
    const mmss = (sec) => {
      const t = Math.max(0, Math.ceil(sec));
      return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;
    };
    const ago = (at) => {
      const sec = Math.round((Date.now() - at) / 1000);
      if (sec < 10) return 'now';
      return sec < 60 ? `${sec}s` : `${Math.floor(sec / 60)}m`;
    };
    const initials = (name) => name.split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase();
    const avatar = (p) => {
      const a = make('span', 'rm-avatar', initials(p.name));
      a.style.setProperty('--c', p.hue);
      a.setAttribute('aria-hidden', 'true');
      return a;
    };
    const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

    let s; // all demo state
    let hue = 0;
    let timerId = null;
    let started = false;
    let visible = !('IntersectionObserver' in window);

    const grader = (g, i) => {
      const cells = CUPS.map((_, c) => (c < (g.done ?? 0) ? 'done' : 'none'));
      if (g.done !== undefined && g.done < CUPS.length) cells[g.done] = 'scoring';
      return {
        name: g.name,
        place: g.place,
        hue: g.hue ?? HUES[hue++ % HUES.length],
        offline: !!g.offline,
        lastSeen: Date.now() - 52000,
        cells,
        local: [...cells], // what the grader's own device has, synced or not
        fresh: new Set(),
        isNew: !!g.isNew,
        scores: CUPS.map((cup, c) =>
          quarter(cup.base + (g.bias ?? 0) + ((((i ?? 0) * 2 + c * 3) % 5) - 2) * 0.25 + (g.odd?.[c] ?? 0))),
      };
    };

    const init = () => {
      hue = 0;
      const now = Date.now();
      s = {
        people: GRADERS.map(grader),
        lobby: KNOCKS.map((k) => ({ ...k, hue: HUES[hue++ % HUES.length] })),
        feed: [
          { text: 'Tomás R. submitted cup 662', at: now - 9000 },
          { text: 'Lena W. went offline. She can keep scoring; it syncs when she is back', at: now - 52000 },
          { text: 'You started Hot pass for everyone', at: now - 228000, you: true },
        ],
        locked: false,
        revealed: null,
        confirming: false,
        ticks: 0,
        stage: 4,
        total: STAGES[4][1],
        remaining: 372,
        endsAt: null,
      };
    };

    const log = (text, you = false) => {
      s.feed.unshift({ text, at: Date.now(), you });
      s.feed.length = Math.min(s.feed.length, 12);
    };

    /* ---- Shared timer ---- */
    const timeEl = $('.rm-time');
    const bar = $('.rm-bar i');
    const playBtn = $('.rm-play');
    const nextBtn = $('.rm-next');
    const syncEl = $('.rm-sync');
    const stageList = $('.rm-stages');
    const stageButtons = STAGES.map(([name, secs], i) => {
      const b = make('button');
      b.type = 'button';
      b.append(make('span', '', name), make('small', '', mmss(secs)));
      b.addEventListener('click', () => { if (i !== s.stage) goStage(i); });
      const li = make('li');
      li.append(b);
      stageList.append(li);
      return b;
    });

    const online = () => s.people.filter((p) => !p.offline).length;

    const renderClock = () => {
      timeEl.textContent = mmss(s.remaining);
      bar.style.width = `${(1 - Math.max(0, s.remaining) / s.total) * 100}%`;
      playBtn.textContent = s.endsAt ? 'Pause' : (s.remaining <= 0 ? 'Restart' : (started ? 'Resume' : 'Start'));
      nextBtn.disabled = s.stage >= STAGES.length - 1;
      syncEl.classList.toggle('on', !!s.endsAt);
      syncEl.textContent = s.endsAt
        ? `Running on ${plural(online(), 'device')}`
        : (s.remaining <= 0 ? 'Stage over. Move on when the table is ready' : 'Paused for everyone');
    };
    const renderStages = () => {
      $('.rm-stage-count').textContent = `${s.stage + 1} of ${STAGES.length}`;
      $('.rm-stage-name').textContent = STAGES[s.stage][0];
      stageButtons.forEach((b, i) => {
        b.classList.toggle('is-done', i < s.stage);
        if (i === s.stage) b.setAttribute('aria-current', 'step');
        else b.removeAttribute('aria-current');
        b.setAttribute('aria-label', `${STAGES[i][0]}, ${Math.round(STAGES[i][1] / 60)} minutes${i < s.stage ? ', done' : ''}${i === s.stage ? ', current' : ''}`);
      });
    };

    const pauseClock = () => {
      clearInterval(timerId);
      timerId = null;
      if (s.endsAt) s.remaining = Math.max(0, (s.endsAt - Date.now()) / 1000);
      s.endsAt = null;
    };
    const startClock = () => {
      if (s.remaining <= 0) return;
      started = true;
      s.endsAt = Date.now() + s.remaining * 1000;
      clearInterval(timerId);
      timerId = setInterval(() => {
        s.remaining = (s.endsAt - Date.now()) / 1000;
        if (s.remaining <= 0) {
          pauseClock();
          s.remaining = 0;
          log(`${STAGES[s.stage][0]} is over`);
          renderFeed();
        }
        renderClock();
      }, 250);
    };
    const goStage = (i) => {
      pauseClock();
      s.stage = i;
      s.total = s.remaining = STAGES[i][1];
      startClock();
      log(`You moved everyone to ${STAGES[i][0]}`, true);
      renderStages();
      renderClock();
      renderFeed();
    };

    playBtn.addEventListener('click', () => {
      buzz(8);
      if (s.endsAt) {
        pauseClock();
        log('You paused the timer for everyone', true);
      } else if (s.remaining <= 0) {
        s.remaining = s.total;
        startClock();
        log(`You restarted ${STAGES[s.stage][0]}`, true);
      } else {
        startClock();
        log('You resumed the timer for everyone', true);
      }
      renderClock();
      renderFeed();
    });
    nextBtn.addEventListener('click', () => { buzz(8); if (s.stage < STAGES.length - 1) goStage(s.stage + 1); });

    /* ---- The table ---- */
    const thead = $('.rm-table thead');
    const tbody = $('.rm-table tbody');
    const tfoot = $('.rm-table tfoot');
    const doneCount = (cells) => cells.filter((c) => c === 'done').length;
    const cupMean = (c) => {
      const got = s.people.filter((p) => p.cells[c] === 'done').map((p) => p.scores[c]);
      return got.length ? got.reduce((a, b) => a + b, 0) / got.length : null;
    };

    const renderTable = () => {
      const n = s.people.length;
      const head = make('tr');
      head.append(make('th', '', 'Grader'));
      CUPS.forEach((cup, c) => {
        const th = make('th');
        th.scope = 'col';
        const box = make('span', 'rm-cup');
        const got = s.people.filter((p) => p.cells[c] === 'done').length;
        box.append(make('b', '', cup.code));
        box.append(s.revealed ? make('span', 'rm-sample', cup.sample) : make('span', '', `${got}/${n} in`));
        th.append(box);
        th.setAttribute('aria-label', s.revealed ? `Cup ${cup.code}, ${cup.sample}` : `Cup ${cup.code}, ${got} of ${n} scores in`);
        head.append(th);
      });
      thead.replaceChildren(head);

      const means = CUPS.map((_, c) => cupMean(c));
      tbody.replaceChildren(...s.people.map((p) => {
        const tr = make('tr');
        if (p.offline) tr.className = 'is-offline';
        if (p.isNew) { tr.classList.add('is-new'); p.isNew = false; }
        const th = make('th');
        th.scope = 'row';
        const who = make('span', 'rm-who');
        who.append(avatar(p), make('span', '', p.name),
          make('small', '', p.offline ? `Offline · ${ago(p.lastSeen)}` : p.place));
        th.append(who);
        tr.append(th);
        p.cells.forEach((state, c) => {
          const td = make('td');
          let cell;
          if (state === 'done' && s.revealed) {
            const v = p.scores[c];
            const off = v - means[c];
            cell = make('span', 'rm-cell rm-score', v.toFixed(2));
            if (Math.abs(off) >= OUTLIER) {
              cell.classList.add('rm-out');
              cell.title = `${Math.abs(off).toFixed(1)} ${off > 0 ? 'above' : 'below'} the table`;
              cell.append(make('span', 'rm-sr', `, ${cell.title}`));
            }
          } else if (state === 'done') {
            cell = make('span', 'rm-cell rm-done', '✓');
            cell.append(make('span', 'rm-sr', 'Submitted'));
          } else if (state === 'scoring') {
            cell = make('span', 'rm-cell rm-typing');
            cell.append(make('i'), make('i'), make('i'), make('span', 'rm-sr', 'Scoring'));
          } else {
            cell = make('span', 'rm-cell rm-none');
            cell.append(make('span', 'rm-sr', 'Not started'));
          }
          if (p.fresh.has(c)) cell.classList.add('rm-fresh');
          td.append(cell);
          tr.append(td);
        });
        p.fresh.clear();
        return tr;
      }));

      if (s.revealed) {
        const tr = make('tr');
        tr.append(make('th', '', 'Table mean'));
        means.forEach((m, c) => {
          const td = make('td');
          const box = make('span', 'rm-mean', m === null ? '–' : m.toFixed(2));
          const got = s.people.filter((p) => p.cells[c] === 'done').map((p) => p.scores[c]);
          if (got.length > 1) box.append(make('small', '', `range ${(Math.max(...got) - Math.min(...got)).toFixed(2)}`));
          td.append(box);
          tr.append(td);
        });
        tfoot.replaceChildren(tr);
      } else {
        tfoot.replaceChildren();
      }

      const total = n * CUPS.length;
      const done = s.people.reduce((t, p) => t + doneCount(p.cells), 0);
      $('.rm-progress').innerHTML = `<b>${done}</b> of ${total} scores in`;
      const off = n - online();
      $('.rm-count').textContent = `${plural(n, 'grader')} · ${online()} online${off ? ` · ${off} offline` : ''}`;
    };

    /* ---- Blind reveal ---- */
    const revealBox = $('.rm-reveal');
    const revealText = $('.rm-reveal-text');
    const goBtn = $('.rm-reveal-go');
    const waitBtn = $('.rm-reveal-wait');
    const resetBtn = $('.rm-reset');
    const missing = () => s.people.reduce((t, p) => t + CUPS.length - doneCount(p.cells), 0);

    const renderReveal = () => {
      const left = missing();
      revealBox.classList.toggle('is-warn', s.confirming && !s.revealed);
      goBtn.hidden = !!s.revealed;
      waitBtn.hidden = !s.confirming || !!s.revealed;
      resetBtn.hidden = !s.revealed;
      if (s.revealed) {
        const flagged = s.people.some((p, i) => p.cells.some((c, j) => c === 'done' && Math.abs(p.scores[j] - cupMean(j)) >= OUTLIER));
        revealText.innerHTML = `Revealed at <b>${s.revealed}</b>. Every grader now sees the sample names. A reveal cannot be undone.${flagged ? ' Highlighted scores sit 2 or more points from the table.' : ''}`;
      } else if (s.confirming && left) {
        revealText.innerHTML = `<b>${plural(left, 'score')}</b> not in yet. Those graders would see the sample names before they score.`;
        goBtn.textContent = 'Reveal anyway';
      } else {
        s.confirming = false;
        goBtn.textContent = 'Reveal samples';
        revealText.innerHTML = left
          ? 'Graders see only cup codes. The server holds the sample names until you reveal them.'
          : '<b>Every score is in.</b> Reveal the samples when you are ready to talk about them.';
      }
    };

    goBtn.addEventListener('click', () => {
      buzz(8);
      if (missing() && !s.confirming) {
        s.confirming = true;
        renderReveal();
        return;
      }
      s.revealed = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      s.confirming = false;
      log(`You revealed the samples to ${plural(s.people.length, 'grader')}`, true);
      render();
      resetBtn.focus();
    });
    waitBtn.addEventListener('click', () => {
      s.confirming = false;
      renderReveal();
      goBtn.focus();
    });
    resetBtn.addEventListener('click', () => {
      pauseClock();
      init();
      started = false;
      if (visible) startClock();
      lockBtn.setAttribute('aria-pressed', 'false');
      lockBtn.textContent = 'Lock room';
      room.removeAttribute('data-locked');
      renderStages();
      renderClock();
      render();
      renderLobby();
      goBtn.focus();
    });

    /* ---- Lobby and lock ---- */
    const lobby = $('.rm-lobby');
    const lockBtn = $('.rm-lock');
    const renderLobby = () => {
      const list = lobby.querySelector('ul');
      $('.rm-badge').textContent = s.lobby.length || '';
      if (!s.lobby.length) {
        list.replaceChildren(make('li', 'rm-empty', s.locked
          ? 'The room is locked. New join requests are refused.'
          : `No one is waiting. Share the join code to invite graders.`));
        return;
      }
      list.replaceChildren(...s.lobby.map((k) => {
        const li = make('li');
        const who = make('span', 'rm-who');
        who.append(avatar(k), make('span', '', k.name), make('small', '', k.place));
        const actions = make('div', 'rm-lobby-actions');
        const admit = make('button', 'rm-btn', 'Let in');
        const deny = make('button', 'rm-btn ghost', 'Decline');
        admit.type = deny.type = 'button';
        admit.setAttribute('aria-label', `Let ${k.name} in`);
        deny.setAttribute('aria-label', `Decline ${k.name}`);
        const leave = (text) => {
          buzz(8);
          s.lobby.splice(s.lobby.indexOf(k), 1);
          log(text, true);
          renderLobby();
          render();
          (lobby.querySelector('.rm-btn') ?? lobby).focus();
        };
        admit.addEventListener('click', () => {
          s.people.push(grader({ ...k, bias: quarter(Math.random() - 0.5), isNew: true }, s.people.length));
          leave(`You let ${k.name} in`);
        });
        deny.addEventListener('click', () => leave(`You declined ${k.name}`));
        actions.append(admit, deny);
        li.append(who, actions);
        return li;
      }));
    };
    lockBtn.addEventListener('click', () => {
      buzz(8);
      s.locked = !s.locked;
      lockBtn.setAttribute('aria-pressed', String(s.locked));
      lockBtn.textContent = s.locked ? 'Locked' : 'Lock room';
      room.toggleAttribute('data-locked', s.locked);
      log(s.locked ? 'You locked the room' : 'You unlocked the room', true);
      renderLobby();
      renderFeed();
    });

    /* ---- Activity ---- */
    const feed = $('.rm-feed ol');
    const renderFeed = () => {
      feed.replaceChildren(...s.feed.map((f) => {
        const li = make('li', f.you ? 'is-you' : '');
        const t = make('time', '', ago(f.at));
        t.dateTime = new Date(f.at).toISOString();
        li.append(make('span', '', f.text), t);
        return li;
      }));
    };

    const render = () => {
      renderTable();
      renderReveal();
      renderFeed();
    };

    /* ---- Simulated graders ---- */
    const sync = (p) => {
      p.local.forEach((c, i) => { if (c !== p.cells[i]) p.fresh.add(i); });
      p.cells = [...p.local];
    };
    const advance = (p) => {
      const c = p.local.findIndex((x) => x !== 'done');
      if (c < 0) return;
      if (p.local[c] === 'none') {
        p.local[c] = 'scoring';
      } else {
        p.local[c] = 'done';
        if (c + 1 < CUPS.length) p.local[c + 1] = 'scoring';
        if (!p.offline) log(`${p.name} submitted cup ${CUPS[c].code}${s.revealed ? ' after the reveal' : ''}`);
      }
      if (!p.offline) sync(p);
    };

    const step = () => {
      if (!visible || document.hidden) return;
      s.ticks += 1;
      if (s.ticks === RECONNECT_AT) {
        const p = s.people.find((x) => x.offline);
        if (p) {
          const before = doneCount(p.cells);
          p.offline = false;
          sync(p);
          const n = doneCount(p.cells) - before;
          log(`${p.name} is back online${n ? `: ${plural(n, 'score')} synced` : ''}`);
        }
      }
      if (s.ticks === KNOCK_AT) {
        if (s.locked) log(`Turned away ${LATE_KNOCK.name}: the room is locked`);
        else {
          s.lobby.push({ ...LATE_KNOCK, hue: HUES[hue++ % HUES.length] });
          log(`${LATE_KNOCK.name} asked to join`);
          renderLobby();
        }
      }
      const busy = s.people.filter((p) => p.local.some((x) => x !== 'done'));
      if (busy.length && Math.random() < 0.8) advance(busy[Math.floor(Math.random() * busy.length)]);
      render();
      renderClock();
    };

    init();
    renderStages();
    renderClock();
    renderLobby();
    render();
    setInterval(step, 1300);

    if ('IntersectionObserver' in window) {
      new IntersectionObserver((entries) => {
        visible = entries.some((e) => e.isIntersecting);
        // The host started this stage before you arrived
        if (visible && !started) { startClock(); renderClock(); }
      }, { threshold: 0.2 }).observe(room);
    } else {
      startClock();
      renderClock();
    }
  }
})();
