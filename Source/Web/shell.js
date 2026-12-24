// SPDX-License-Identifier: MIT
// The page around the artwork: which panel shows, the order of its settings, the layer rail, the
// floating tools and Find. It presents controls owned by the other modules and keeps no second copy of a
// setting. The inspector is rebuilt after every edit, so arrange() runs after each rebuild.
(() => {
  'use strict';
  const { all, own, flash, slides } = JagoLook;
  const svg = (d, small) => `<svg class="i${small ? ' s' : ''}" viewBox="0 0 24 24">${d}</svg>`;
  const make = (tag, cls, text) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text) e.textContent = text;
    return e;
  };
  const button = (text, run, cls = '') => {
    const b = make('button', cls, text);
    b.type = 'button';
    b.onclick = run;
    return b;
  };
  const say = (e, text) => e && (e.textContent = text);
  const setLabel = (label, text) => {
    const n = [...label.childNodes].find((n) => n.nodeType === 3 && n.textContent.trim());
    if (n) n.textContent = text;
    return label;
  };

  /* ---------- Settings that stay put ---------- */
  function extras(id, tab, title) {
    const box = make('section', 'extras');
    box.id = id;
    box.dataset.tab = tab;
    box.append(make('h3', '', title));
    $('panel').append(box);
    return box;
  }
  // Playback keeps its place while the Motion settings above it are rebuilt.
  const loop = extras('loopSettings', 'motion', 'Loop'),
    motionStrip = $('motionPlay').closest('.motion-bar');
  loop.append(setLabel($('motionSeconds').closest('label'), 'Seconds'), setLabel($('motionFPS').closest('label'), 'Frames a second'), setLabel($('playbackQuality').closest('label'), 'Playback detail'));
  const loopActs = make('div', 'acts');
  loopActs.append($('bufferMotion'), $('exportLoop'));
  loop.append(loopActs);
  $('timeStrip').append($('motionPlay'), $('motionScrub'), $('motionTime'));
  $('motionScrub').setAttribute('aria-label', 'Loop position');
  $('motionPlay').className = 'play';
  motionStrip.remove();
  const playState = () => {
    const name = $('motionPlay').textContent === 'Pause' ? 'Pause' : 'Play';
    $('motionPlay').setAttribute('aria-label', name);
    $('motionPlay').title = name;
  };
  new MutationObserver(playState).observe($('motionPlay'), { childList: true, characterData: true, subtree: true });
  playState();

  const canvasBox = extras('canvasSettings', 'arrange', 'On the canvas'),
    snap = $('snapPlacement').closest('label');
  snap.className = 'check';
  setLabel(snap, 'Snap while moving, scaling and turning');
  $('selectionHint').className = 'help';
  canvasBox.append(snap, $('selectionHint'));

  /* ---------- Floating tools ---------- */
  const tool = (kind) => document.querySelector(`[data-canvas-tool="${kind}"]`);
  function icon(b, title, path, name = title) {
    b.classList.add('sq');
    b.innerHTML = svg(path);
    b.title = title;
    b.setAttribute('aria-label', name);
    return b;
  }
  toolBar.querySelector('strong').remove();
  const moveOnly = make('div', 'acts');
  moveOnly.append(tool('move'), tool('none'));
  say(tool('move'), 'Move this layer only');
  say(tool('none'), 'Lock the canvas');
  canvasBox.append(moveOnly);
  const pen = icon(
    button('', () => activatePath('pen')),
    'Draw a shape (P)',
    '<path d="m4 20 1.5-5L16 4.500l3.500 3.500L9 18.500zM13.500 7l3.500 3.500"/>',
    'Draw a shape'
  );
  pen.id = 'penTool';
  toolBar.replaceChildren(
    icon(tool('select'), 'Select and move (V)', '<path d="m5 4 14 7-6 2-2 6z"/>', 'Select and move'),
    icon(tool('scale'), 'Scale', '<path d="M4 10V4h6M20 14v6h-6M4 4l7 7M20 20l-7-7"/>'),
    icon(tool('rotate'), 'Turn', '<path d="M20 12a8 8 0 1 1-3-6l3 2M20 3v5h-5"/>'),
    icon(handButton, 'Look around (H, or hold Space)', '<path d="M12 3v18M3 12h18M12 3 9.500 5.500M12 3l2.500 2.500M12 21l-2.500-2.500M12 21l2.500-2.500M3 12l2.500-2.500M3 12l2.500 2.500M21 12l-2.500-2.500M21 12l-2.500 2.500"/>', 'Look around'),
    pen
  );
  for (const bar of [toolBar, brushBar, pathBar]) {
    bar.classList.add('pill');
    $('toolDock').append(bar);
  }

  /* ---------- View menu ---------- */
  const menu = $('viewMenu'),
    menuRow = menu.querySelector('.row'),
    parked = make('div'),
    lit = make('label', 'check'),
    litBox = make('input'),
    channel = make('label', '', 'Show');
  parked.hidden = true;
  document.body.append(parked);
  parked.append($('viewSingle'), $('moveLayer'), $('pressFinishButton'), $('metalLetteringButton'), $('viewLit'));
  channel.append($('channelView'));
  litBox.type = 'checkbox';
  litBox.id = 'litSwitch';
  litBox.onchange = () => $('viewLit').click();
  lit.append(litBox, 'Light the surface');
  const quality = setLabel($('previewQuality').closest('label'), 'Detail');
  for (const [id, text] of Object.entries({ lightingSettings: 'Move the light…', inspectMaterialSurface: 'Compare finishes and maps…', inspectDetail: 'Look closely at full size…', inspectTile: 'Check and repair the repeat…', surfacePackButton: 'Export surface maps…', actualSize: 'Actual pixels (1)' })) {
    say($(id), text);
    menuRow.append($(id));
  }
  menuRow.className = 'stack';
  menu.querySelector('h2').after(channel, quality, lit, menuRow);
  // Pressing Repeat again returns to the single canvas.
  const showTiles = $('viewTile').onclick;
  $('viewTile').onclick = () => (view === 'tile' ? $('viewSingle').click() : showTiles());

  /* ---------- Reading order of the inspector ---------- */
  const names = {
    'Material structure': 'Structure',
    'Paint coverage': 'Paint where it shows',
    'Repeat-edge workshop': 'Repair the repeat edges',
    'Object edge & finish': 'Edges',
    'Variations & combinations': 'Vary and combine',
    'Condition & wear': 'Age and wear',
    'Glass panes': 'Panes',
    'Drawing outlines': 'Pieces and shapes',
    'Glass construction': 'Construction',
    'Glass workshop': 'Glass',
    'Lettering workshop': 'Lettering',
    'Glass & solder detail': 'Seeds and solder',
    'Make lettering from a material': 'Turn words into a material',
    'Material construction': 'Fill',
    'Drawing fill & outline': 'Fill and outline',
    Finishes: 'Finishes on this layer',
    'Make something with this layer': 'Burn, carve and glass',
    'Paint surface work': 'Raise and cut by hand',
    'Transform selected layer': 'Size and turn',
    'Align artwork': 'Line up',
    'Placement & blending': 'Position and blending',
    'Motion for this layer': 'Movement',
    'Shape the motion': 'Shape',
    'Motion starters': 'Ready-made movement',
    'Direction & timing': 'Direction and timing'
  };
  const order = ['Source', 'Glass character', 'Lettering workshop', 'Drawing fill & outline', 'Material construction', 'Glass workshop', 'Drawing outlines', 'Material structure', 'Glass construction', 'Glass design', 'Glass panes', 'Pen & freehand', 'Condition & wear'],
    last = ['Repeat-edge workshop', 'Variations & combinations'],
    open = ['Glass character', 'Drawing fill & outline', 'Lettering workshop', 'Material construction', 'Glass workshop', 'Material structure', 'Drawing outlines', 'Finishes', 'Placement & blending', 'Align artwork', 'Motion for this layer', 'Shape the motion', 'Motion starters', 'Direction & timing'];
  const rank = (t) => (order.includes(t) ? order.indexOf(t) : last.includes(t) ? 100 + last.indexOf(t) : 50);

  // A caption followed by its control becomes one row.
  function rows(root) {
    for (const label of all('label:not(.sr-only)', root)) {
      if (!label.querySelector('input,select,textarea')) {
        const next = label.nextElementSibling;
        if (next?.matches('input:not([type=checkbox]),select,textarea')) label.append(next);
        else if (label.htmlFor && next?.matches('.row')) {
          const fields = all('input', next);
          if (fields.length === 1) label.append(fields[0]);
        }
      }
      const input = label.querySelector('input,select,textarea');
      if (!input) {
        label.classList.add('caption');
        continue;
      }
      if (input.type === 'checkbox') label.className = 'check';
      if (input.tagName === 'TEXTAREA') label.classList.add('tall');
      if (input.type !== 'range') continue;
      const value = label.querySelector('span[data-value]');
      if (value) {
        const out = make('output', '', value.textContent);
        out.dataset.value = value.dataset.value;
        out.dataset.own = '';
        value.replaceWith(out);
      }
      label.append(input, ...all('output', label));
    }
    slides(root);
  }

  // Every titled group becomes a card that remembers whether it is open.
  function card(block) {
    const isCard = block.tagName === 'DETAILS',
      head = block.querySelector(isCard ? ':scope>summary' : ':scope>h3');
    const title = head?.textContent.trim() || '';
    if (!title || title === 'Source') {
      head?.remove();
      return { block, title: title || block.dataset.title || '' };
    }
    let d = block;
    if (isCard) {
      const again = [...block.querySelectorAll('h3')].find((h) => h.textContent.trim() === title);
      again?.remove();
      head.textContent = names[title] || title;
    } else {
      d = make('details', block.className);
      d.dataset.craftSection = block.dataset.craftSection || craftTab;
      head.remove();
      d.append(make('summary', '', names[title] || title), ...block.childNodes);
      block.replaceWith(d);
    }
    remember(d, 'card:' + title, open.includes(title));
    return { block: d, title };
  }
  function remember(d, key, start) {
    d.ontoggle = null;
    d.open = inspectorOpen.has(key) ? inspectorOpen.get(key) : start;
    d.querySelector(':scope>summary').addEventListener('click', () => inspectorOpen.set(key, !d.open));
  }

  function layerAction(root, name, title, path) {
    const b = root.querySelector(`[data-layer="${name}"]`);
    b.className = 'sq';
    b.innerHTML = svg(path, true);
    b.title = title;
    b.setAttribute('aria-label', title);
    return b;
  }
  function arrange() {
    const root = $('inspector'),
      l = current();
    if (!l) {
      root.replaceChildren(
        make('h2', '', 'Nothing selected'),
        make('p', 'help', project.layers.length ? 'Choose a layer on the left, or click the artwork.' : 'Add a material, a drawing, words or a picture first.'),
        button('Add something', () => showLibrary('create'))
      );
      return;
    }
    root.querySelector(':scope>h2')?.remove();
    for (const e of all(':scope>.inspector-tabs,:scope>.layer-compositing', root)) e.hidden = true;

    // Name and layer actions share one line.
    const head = make('div', 'head layer-head'),
      field = $('layerName'),
      actions = make('span', 'icons'),
      oldRow = root.querySelector('[data-layer]').parentElement;
    root.querySelector('label[for=layerName]')?.remove();
    field.setAttribute('aria-label', 'Layer name');
    field.title = 'Rename this layer';
    actions.append(
      layerAction(root, 'up', 'Bring forward', '<path d="m6 14 6-6 6 6"/>'),
      layerAction(root, 'down', 'Send back', '<path d="m6 10 6 6 6-6"/>'),
      layerAction(root, 'duplicate', 'Duplicate', '<path d="M9 9h11v11H9zM5 15H4V4h11v1"/>'),
      layerAction(root, 'delete', 'Remove', '<path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/>')
    );
    if (!oldRow.children.length) oldRow.remove();
    head.append(field, actions);
    root.prepend(head);

    // Take wrappers apart so each group can sit in reading order.
    for (const d of all(':scope>details', root)) for (const inner of all(':scope>.surface-settings,:scope>.surface-settings>.section', d)) if (inner.isConnected) inner.replaceWith(...inner.childNodes);
    for (const wrap of all(':scope>.surface-settings', root)) {
      for (const part of wrap.children) if (wrap.hidden) part.hidden = true;
      wrap.replaceWith(...wrap.childNodes);
    }
    for (const box of all(':scope>section', root)) {
      const only = box.children.length === 1 && box.firstElementChild;
      if (only && only.tagName === 'DETAILS') {
        only.hidden = box.hidden;
        box.replaceWith(only);
      }
    }
    const motion = root.querySelector(':scope>.craft-motion');
    if (motion && !motion.hidden) {
      motion.querySelector('.motion-guide')?.remove();
      for (const part of all(':scope>section', motion)) {
        const starters = all(':scope>h3', part).find((h) => h.textContent === 'Motion starters');
        if (starters) {
          const box = make('section');
          while (starters.nextSibling) box.append(starters.nextSibling);
          box.prepend(starters);
          root.append(box);
        }
        root.append(part);
      }
    }
    // Words and lettering appear once; the lettering card keeps size and spacing.
    if (l.source.kind === 'text')
      for (const id of ['typeText', 'typeFont']) {
        root.querySelector(`label[for=${id}]`)?.remove();
        $(id)?.remove();
      }
    const compare = all(':scope>button.full', root).find((b) => /Compare finishes/.test(b.textContent));
    if (compare) {
      compare.hidden = craftTab !== 'treatments';
      say(compare, 'Compare with and without finishes…');
    }
    all('.section>.hint', root).find((h) => h.textContent === SOURCES[l.source.kind])?.remove();
    if (craftTab === 'treatments') effects(root);

    const blocks = [...root.children].filter((e) => e !== head && !e.hidden && !e.matches('.piece-focus')).map(card);
    if (craftTab === 'source') blocks.sort((a, b) => rank(a.title) - rank(b.title));
    if (craftTab === 'arrange') {
      const places = ['Placement & blending', 'Align artwork', 'Transform selected layer', 'Reusable material kit'],
        at = (t) => (places.includes(t) ? places.indexOf(t) : 2.5);
      blocks.sort((a, b) => at(a.title) - at(b.title));
      lineUp(root);
    }
    root.append(...blocks.map((b) => b.block));
    const focus = root.querySelector('.piece-focus');
    if (focus) {
      focus.append(button('All pieces', () => showLayers('pieces'), 'link'));
      head.after(focus);
    }
    rows(root);
    if (craftTab === 'source') blocks.forEach(shorten);
    for (const row of all('.row', root)) {
      if (!row.children.length) row.remove();
      else if (row.children.length === all(':scope>input[type=color]', row).length) row.classList.add('colours');
    }
    say(root.querySelector('#addEffect option'), 'Add a finish…');
  }

  // The five edges and the middle sit in one row of pictures.
  const edges = {
    left: '<path d="M4 4v16M8 7h12v4H8zM8 14h7v3H8z"/>',
    centre: '<path d="M12 3v18M3 12h18M7 8h10v8H7z"/>',
    right: '<path d="M20 4v16M4 7h12v4H4zM9 14h7v3H9z"/>',
    top: '<path d="M4 4h16M7 8h4v12H7zM14 8h3v7h-3z"/>',
    bottom: '<path d="M4 20h16M7 4h4v12H7zM14 9h3v7h-3z"/>'
  };
  function lineUp(root) {
    const found = Object.keys(edges).map((k) => root.querySelector(`[data-align-art="${k}"]`));
    if (found.some((b) => !b)) return;
    const row = found[0].parentElement;
    row.classList.add('icon-row');
    for (const b of found) {
      const name = b.dataset.alignArt;
      b.setAttribute('aria-label', name === 'centre' ? 'Centre' : 'Line up ' + name);
      b.title = b.getAttribute('aria-label');
      b.className = 'sq';
      b.innerHTML = svg(edges[name]);
      row.append(b);
    }
  }
  // A long group of sliders shows its first few; the rest wait under one line that stays as you left it.
  function shorten({ block, title }) {
    if (block.tagName !== 'DETAILS') return;
    const sliders = [...block.children].filter((e) => e.tagName === 'LABEL' && e.querySelector('input[type=range]'));
    if (sliders.length < 7) return;
    const rest = sliders.slice(4),
      more = make('details', 'more');
    rest[0].before(more);
    more.append(make('summary', '', `${rest.length} more settings`), ...rest);
    remember(more, 'more:' + title, false);
  }

  // A few finishes as they would look on this layer. One click adds one.
  const quick = ['distress', 'stipple', 'goldleaf', 'patina', 'varnish', 'engrave'];
  function finishPicks() {
    const box = make('section', 'finish-picks'),
      grid = make('div', 'library-cards');
    for (const kind of quick) {
      if (!EFFECTS[kind]) continue;
      const b = button('', () => {
        const l = current();
        if (!l) return;
        if (l.effects.length >= 16) return status('This layer has 16 finishes.');
        change(() => l.effects.push(effect(kind, 0.5)));
        craftTab = 'treatments';
        renderUI();
        status(EFFECTS[kind] + ' added to ' + l.name);
      });
      b.dataset.finishPick = kind;
      b.append(make('strong', '', EFFECTS[kind].split(' / ')[0]));
      const sample = { ...clone(current()), x: 0, y: 0, scale: 1, rotation: 0, opacity: 1, visible: true, effects: [{ ...effect(kind, 0.6), id: 'sample' }] };
      delete sample.motion;
      libraryThumbnail(b, 'finish:' + kind + ':' + JSON.stringify(sample.source).slice(0, 4000), [sample]);
      grid.append(b);
    }
    box.append(grid);
    return box;
  }

  // A finish shows its switch, name and strength; everything else opens underneath.
  function effects(root) {
    const list = all('.effect', root);
    list.forEach((row, i) => {
      const id = row.dataset.treatmentId,
        head = row.querySelector('.effect-head');
      head.querySelector('[data-effect-toggle]').classList.add('switch');
      for (const [name, title, path] of [
        ['up', 'Earlier', '<path d="m6 14 6-6 6 6"/>'],
        ['down', 'Later', '<path d="m6 10 6 6 6-6"/>'],
        ['remove', 'Remove', '<path d="M6 6l12 12M18 6 6 18"/>']
      ]) {
        const b = head.querySelector(`[data-effect-${name}]`);
        b.className = 'sq';
        b.innerHTML = svg(path, true);
        b.title = title;
      }
      const amount = $('effect-' + id),
        keep = [head, amount?.previousElementSibling, amount],
        more = make('details', 'more');
      more.append(make('summary', '', 'Settings'), ...[...row.childNodes].filter((n) => !keep.includes(n)));
      remember(more, 'finish:' + id, i === list.length - 1);
      row.append(more);
    });
    const finish = $('finishWorkbench')?.closest('section');
    if (!finish) return;
    finish.querySelector('h3')?.remove();
    finish.querySelector('.hint')?.remove();
    finish.dataset.title = 'Finish workbench';
    const more = make('div', 'pair two');
    more.append(
      button('Foil and stamping…', () => $('pressFinishButton').click()),
      button('Raised metal letters…', () => $('metalLetteringButton').click())
    );
    say($('finishWorkbench'), 'Compare finish recipes…');
    const wide = make('div', 'pair two');
    wide.append(button('All finishes', () => showLibrary('treatments')), $('finishWorkbench'));
    // Surface maps are for after the look is right, so they close the panel.
    const maps = $('surfacePackInspector');
    say(maps, 'Export surface maps…');
    finish.prepend(finishPicks(), wide);
    finish.append(more);
    root.append(maps);
  }

  /* ---------- Which panel is showing ---------- */
  let panel = 'add',
    seen = { tab: craftTab, layer: selected, effects: current()?.effects.length || 0 };
  function show(next) {
    const changed = panel !== next;
    panel = next;
    if (next === 'add' && staleLibrary) renderStarters();
    $('library').hidden = next !== 'add';
    inspectorHost.hidden = next !== 'edit';
    layerDock.hidden = next !== 'layers';
    for (const box of all('.extras')) box.hidden = next !== 'edit' || box.dataset.tab !== craftTab || !current();
    for (const b of all('#tasks button')) b.setAttribute('aria-current', next === 'add' ? b.dataset.task === 'add' : next === 'edit' && b.dataset.benchTab === craftTab);
    $('railLayers').setAttribute('aria-pressed', next === 'layers');
    if (changed) $('panel').scrollTop = 0;
    page();
  }
  function showLayers(tab) {
    if (tab) $(tab === 'pieces' ? 'dockPiecesTab' : 'dockLayersTab').click();
    show('layers');
  }
  // The library is only rebuilt while it can be seen.
  let staleLibrary = false;
  const drawLibrary = renderStarters;
  renderStarters = function () {
    staleLibrary = panel !== 'add';
    if (staleLibrary) return;
    drawLibrary();
    rows($('library'));
  };
  const openLibrary = showLibrary;
  showLibrary = function (which) {
    panel = 'add';
    openLibrary(which);
    show('add');
    $('panel').scrollTop = 0;
  };
  JagoMaterial.showLibrary = showLibrary;

  const moves = () => project.layers.some((l) => l.visible && ((l.motion?.kind && l.motion.kind !== 'none') || l.effects.some((e) => e.enabled && e.animate) || l.source.frames || l.source.fill?.input?.frames));
  const spark = '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.500 2.500M15.500 15.500 18 18M6 18l2.500-2.500M15.500 8.500 18 6"/>',
    nextSteps = {
      source: ['Generate a material', spark, () => SeedWorkshop.open()],
      treatments: ['Try a finish', spark, () => $('finishWorkbench')?.click()],
      motion: ['Export this loop', '<path d="M12 4v11M8 11l4 4 4-4M5 19h14"/>', () => $('exportLoop').click()]
    };
  function page() {
    const timed = (panel === 'edit' && craftTab === 'motion') || moves(),
      key = panel === 'edit' ? craftTab : 'source',
      step = nextSteps[key],
      b = $('surprise');
    $('timeStrip').hidden = !timed;
    $('desk').classList.toggle('timed', timed);
    $('emptyStage').hidden = !!project.layers.length || !!constructionTool || !!paintTarget;
    toolBar.hidden = !!paintTarget || constructionTool === 'path';
    b.hidden = !step || panel === 'layers' || (key !== 'source' && !current()) || !$('emptyStage').hidden;
    if (!step) return;
    if (b.dataset.step !== key) {
      b.dataset.step = key;
      b.innerHTML = svg(step[1]) + step[0];
    }
    b.onclick = step[2];
  }

  /* ---------- Layer rail ---------- */
  function chips() {
    const box = $('railChips'),
      list = [...project.layers].reverse();
    while (box.children.length > list.length) box.lastChild.remove();
    list.forEach((l, i) => {
      let b = box.children[i];
      if (!b) {
        b = button(
          '',
          () => {
            select(b.dataset.layer);
            if (panel === 'add') show('edit');
          },
          'chip'
        );
        const c = make('canvas');
        c.width = c.height = 64;
        b.append(c);
        box.append(b);
      }
      const map = selectionMaps.get(l.id);
      if (b.dataset.layer !== l.id || b._key !== map?.key) {
        const g = b.firstChild.getContext('2d');
        g.clearRect(0, 0, 64, 64);
        if (map) g.putImageData(new ImageData(new Uint8ClampedArray(map.data), 64, 64), 0, 0);
        b._key = map?.key;
      }
      b.dataset.layer = l.id;
      b.title = l.name;
      b.setAttribute('aria-label', l.name + (l.visible ? '' : ', hidden'));
      b.setAttribute('aria-pressed', l.id === selected);
      b.classList.toggle('off', !l.visible);
    });
  }
  const paintArtwork = paint;
  paint = async function () {
    await paintArtwork();
    if (motionPlaying) return;
    chips();
    litBox.checked = litPreview;
  };
  JagoMaterial.render = paint;

  const drawLayers = renderLayers;
  renderLayers = function () {
    drawLayers();
    for (const row of all('#layers .layer')) {
      const l = project.layers.find((l) => l.id === row.dataset.layerId);
      row.querySelector('.eye').innerHTML = svg('<path d="M2 12s4-6 10-6 10 6 10 6-4 6-10 6S2 12 2 12z"/><circle cx="12" cy="12" r="2.500"/>' + (l.visible ? '' : '<path d="M4 20 20 4"/>'), true);
      const lock = row.querySelector('.layer-lock');
      lock.innerHTML = svg('<path d="M6 11h12v9H6zM9 11V7a3 3 0 0 1 ' + (l.locked ? '6 0v4' : '5.800-1') + '"/>', true);
      lock.classList.toggle('on', !!l.locked);
      lock.title = l.locked ? 'Unlock' : 'Lock';
    }
  };

  /* ---------- After every edit ---------- */
  const drawUI = renderUI;
  renderUI = function () {
    const active = document.activeElement,
      focus = active && $('panel').contains(active) && active.id,
      scroll = $('panel').scrollTop,
      count = current()?.effects.length || 0,
      layerChanged = seen.layer !== selected,
      tabChanged = seen.tab !== craftTab;
    if (tabChanged || (panel === 'add' && (layerChanged || count > seen.effects))) panel = 'edit';
    seen = { tab: craftTab, layer: selected, effects: count };
    drawUI();
    arrange();
    chips();
    show(panel);
    $('panel').scrollTop = layerChanged || tabChanged ? 0 : scroll;
    if (focus && document.activeElement !== $(focus)) $(focus)?.focus({ preventScroll: true });
  };
  for (const b of all('[data-bench-tab]'))
    b.onclick = () => {
      craftTab = b.dataset.benchTab;
      panel = 'edit';
      renderUI();
      $('panel').scrollTop = 0;
    };
  document.querySelector('[data-task=add]').onclick = () => showLibrary(libraryPanel);
  $('railAdd').onclick = () => showLibrary('create');
  $('railLayers').onclick = () => showLayers();
  $('emptyMaterials').onclick = () => showLibrary('materials');
  $('emptyDraw').onclick = () => showLibrary('create');
  layerDock.addEventListener('click', (e) => {
    if (e.target.closest('[data-dock-piece],#editDockPieces')) show('edit');
  });
  $('inspector').addEventListener('click', (e) => {
    if (e.target.closest('#showPaneList')) show('layers');
  });

  /* ---------- Messages ---------- */
  let hide;
  new MutationObserver(() => {
    const box = $('status');
    if (!box.textContent) return;
    box.classList.add('on');
    clearTimeout(hide);
    hide = setTimeout(() => box.classList.remove('on'), Math.max(3200, box.textContent.length * 55));
  }).observe($('status'), { childList: true, characterData: true, subtree: true });

  /* ---------- Find ---------- */
  const tabNames = { source: 'Material', treatments: 'Finish', arrange: 'Place', motion: 'Motion' };
  const openTab = (tab) => document.querySelector(`[data-bench-tab=${tab}]`).click();
  function collect(add) {
    // Settings are drawn one tab at a time, so each tab is read in turn and the open one restored.
    if (current()) {
      const kept = craftTab,
        at = panel,
        found = [];
      for (const tab in tabNames) {
        craftTab = tab;
        renderInspector();
        bindControls();
        arrange();
        for (const tag of ['label', 'summary', 'button'])
          all('#inspector ' + tag).forEach((e, i) => {
            if (e.closest('[hidden],.effect') || e.matches('.sq,.link,.caption')) return;
            const name = own(e),
              group = e.closest('details')?.querySelector('summary')?.textContent;
            if (name.length > 2) found.push([name, group && group !== name ? tabNames[tab] + ' · ' + group : tabNames[tab], tab, tag, i]);
          });
      }
      craftTab = kept;
      panel = at;
      renderUI();
      for (const [name, where, tab, tag, i] of found)
        add(name, where, () => {
          openTab(tab);
          const e = all('#inspector ' + tag)[i];
          if (!e) return;
          flash(e);
          if (/…$/.test(e.textContent)) e.click();
        });
    }
    for (const [tab, where] of Object.entries(tabNames)) add(where, 'Settings', () => openTab(tab));
    for (const box of all('.extras'))
      for (const e of all('label,button', box))
        add(own(e), tabNames[box.dataset.tab], () => {
          openTab(box.dataset.tab);
          flash(e);
        });
    PRESETS.forEach((p, i) => add(p.name, 'Add a material', () => chooseStart('material', i)));
    CRAFT_RECIPES.forEach((r, i) => JagoNearCopies.includes(r.name) || add(r.name, 'Example', () => chooseStart('starter', i)));
    CraftBench.studies.forEach((s, i) => add(s.name, 'Guided example', () => CraftBench.openStudy(i)));
    if (current())
      for (const [kind, name] of Object.entries(EFFECTS))
        if (!['imprint', 'surfacework'].includes(kind))
          add(name, 'Add a finish', () => {
            if (current().effects.length >= 16) return status('This layer has 16 finishes.');
            change(() => current().effects.push(effect(kind, 0.5)));
            openTab('treatments');
          });
    for (const b of all('#creationControls button,.creation-shelf button')) add(b.textContent.replace(/…$|^\+ /g, ''), 'Create', () => b.click());
    for (const e of all('#viewMenu button,#viewMenu label,#viewPill button'))
      add(own(e) || e.title, 'View', () => {
        if (e.tagName === 'BUTTON') return e.click();
        if (!menu.matches(':popover-open')) menu.showPopover({ source: $('viewBtn') });
        flash(e);
      });
    for (const id of ['pressFinishButton', 'metalLetteringButton']) add(own($(id)), 'Finish', () => $(id).click());
    add('Generate a material', 'Material', () => SeedWorkshop.open());
    add('Layers', 'Order, group and hide', () => showLayers('layers'));
    add('Pieces', 'Drawings and glass', () => showLayers('pieces'));
    for (const b of all('#appMenu button:not(.narrow),#save,#export,#sendSlot button')) add(b.textContent.trim().replace(/…$/, ''), 'Material menu', () => b.click());
    for (const l of project.layers)
      add(l.name, 'Layer', () => {
        select(l.id);
        show('edit');
      });
    for (const o of $('studioTheme').options) add(o.textContent + ' appearance', 'Appearance', () => JagoLook.choose($('studioTheme'), o.value));
  }
  $('findTool').onclick = JagoLook.finder(collect, () => !!editDrag || motionPlaying);

  JagoLook.dress(loop);
  JagoLook.menus();
  JagoLook.placeSend();
  renderUI();
  schedule();
  if (window.JagoSuite?.adapter) JagoSuite.adapter.openExamples = () => showLibrary('starters');
  window.materialShellReady = true;
})();
