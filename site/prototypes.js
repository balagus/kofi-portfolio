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
})();
