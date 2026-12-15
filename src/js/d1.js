let data;
let baseValues;
let value;
let added = [];
let finished = false;
let guessing = false;
let score = [0, 0];
let answered = -1;
let answerOk = false;

loadData('d1').then(function (d) {
  data = d;
  showHead(data);
  let html = '';
  for (let i = 0; i < data.rules.length; i++) {
    html += '<li>' + data.rules[i] + '</li>';
  }
  document.getElementById('code').innerHTML = html;
  baseValues = data.presetTree;
  document.getElementById('value').value = data.defaultValue;
  let saved = loadProgress().d1;
  if (saved && saved.guess === true) {
    guessing = true;
    document.getElementById('guess').checked = true;
  }
  if (saved && goodList(saved.tree) && saved.tree.length > 0 && goodList(saved.added, saved.tree)) {
    baseValues = saved.tree;
    added = saved.added;
    randomValue();
  }
  startInsert();
});

function goodList(list, within) {
  if (!Array.isArray(list)) return false;
  for (let i = 0; i < list.length; i++) {
    let v = list[i];
    if (!Number.isInteger(v) || v < data.min || v > data.max || list.indexOf(v) !== i) return false;
    if (within && within.indexOf(v) < 0) return false;
  }
  return true;
}

function readValue() {
  let v = Number(document.getElementById('value').value);
  if (Number.isInteger(v) && v >= data.min && v <= data.max) return v;
  pause();
  document.getElementById('note').textContent = fmt(data.text.invalid, { min: data.min, max: data.max });
  return null;
}

function startInsert() {
  let v = readValue();
  if (v === null) return;
  if (finished) {
    baseValues = baseValues.concat([value]);
    added = added.concat([value]);
  }
  begin(v);
}

function begin(v) {
  value = v;
  finished = false;
  score = [0, 0];
  answered = -1;
  saveProgress('d1', { tree: baseValues, added: added });
  initPlayer(buildSteps(baseValues, v), 0);
}

function setGuess(on) {
  guessing = on;
  saveProgress('d1', { guess: on });
  begin(value);
}

function answer(dir) {
  let state = steps[cursor];
  if (!state.ask) return;
  if (answered !== cursor + 1) {
    score[1]++;
    if (dir === state.ask) score[0]++;
  }
  answerOk = dir === state.ask;
  answered = cursor + 1;
  next();
}

function randomInt() {
  return data.min + Math.floor(Math.random() * (data.max - data.min + 1));
}

function randomValue() {
  let free = [];
  for (let v = data.min; v <= data.max; v++) {
    if (baseValues.indexOf(v) < 0 && v !== value) free.push(v);
  }
  if (free.length === 0) return;
  document.getElementById('value').value = free[Math.floor(Math.random() * free.length)];
}

function setTree(values) {
  let v = readValue();
  if (v === null) return;
  baseValues = values;
  added = [];
  begin(v);
}

function randomTree() {
  let values = [];
  while (values.length < data.randomSize) {
    let v = randomInt();
    if (values.indexOf(v) < 0) values.push(v);
  }
  setTree(values);
}

function buildSteps(values, v) {
  let t = data.text;
  let root = buildTree(values);
  let list = [];
  let path = [];
  let log = [];
  list.push({ path: [], cur: null, line: 1, note: fmt(t.start, { v: v, root: root.v }), log: [] });

  let cur = root;
  while (true) {
    path.push(cur.v);
    if (v === cur.v) {
      log.push(fmt(t.logEqual, { v: v, x: cur.v }));
      list.push({ path: path.slice(), cur: cur.v, same: true, line: 4, note: fmt(t.equal, { v: v, x: cur.v }), log: log.slice() });
      break;
    }
    let left = v < cur.v;
    let child = left ? cur.left : cur.right;
    if (guessing) list.push({ path: path.slice(), cur: cur.v, ask: left ? 'left' : 'right', line: 0, note: fmt(t.ask, { v: v, x: cur.v }), log: log.slice() });
    let note;
    if (child) note = fmt(left ? t.goLeft : t.goRight, { v: v, x: cur.v, next: child.v });
    else note = fmt(left ? t.goLeftEnd : t.goRightEnd, { v: v, x: cur.v });
    log.push(fmt(left ? t.logLeft : t.logRight, { v: v, x: cur.v }));
    list.push({ path: path.slice(), cur: cur.v, to: child ? child.v : v, line: left ? 2 : 3, note: note, log: log.slice() });

    if (child === null) {
      list.push({ path: path.slice(), cur: null, ghost: true, line: 5, note: fmt(left ? t.slotLeft : t.slotRight, { v: v, x: cur.v }), log: log.slice() });
      list.push({ path: path.concat([v]), cur: null, done: true, line: 6, note: fmt(t.done, { v: v, x: cur.v, k: path.length }), log: log.slice() });
      break;
    }
    cur = child;
  }
  return list;
}

function render(state) {
  let svg = document.getElementById('tree');
  let isNew = baseValues.indexOf(value) < 0;
  let tree = buildTree(baseValues.concat([value]));
  let opt = {
    nodeClass: function (x) {
      if (x === state.cur) return state.same ? 'current same' : 'current';
      if (state.done && x === value) return 'new pop';
      if (state.path.indexOf(x) >= 0) return 'visited';
      if (added.indexOf(x) >= 0) return 'added';
      return '';
    },
    edgeClass: function (a, b) {
      if (state.path.indexOf(a) >= 0 && state.path.indexOf(b) >= 0) return 'path';
      return '';
    }
  };
  if (isNew && state.ghost) opt.ghost = value;
  else if (isNew && !state.done) opt.hidden = value;

  let box = drawTree(svg, tree, opt);
  let extra = '';
  if (state.to !== undefined) extra += arrowSvg(box.pos[state.cur], box.pos[state.to]);
  if (!state.done && !state.same) {
    extra += '<text class="top-label" x="' + box.w / 2 + '" y="24">' + fmt(data.text.label, { v: value }) + '</text>';
  }
  svg.insertAdjacentHTML('beforeend', extra);

  let note = state.note;
  let panel = guessing ? 'glass box status guessing' : 'glass box status';
  if (cursor === answered) {
    note = (answerOk ? data.text.right : data.text.wrong) + '\n' + note;
    panel += answerOk ? ' good' : ' oops';
  }
  document.getElementById('status').className = panel;
  document.getElementById('note').textContent = note;
  document.getElementById('ask').className = state.ask ? 'ask on' : 'ask';
  document.getElementById('score').textContent = guessing ? fmt(data.text.score, { r: score[0], n: score[1] }) : '';
  if (state.ask && timer) pause();

  let lines = document.querySelectorAll('#code li');
  for (let i = 0; i < lines.length; i++) {
    lines[i].className = i + 1 === state.line ? 'on' : '';
  }

  let html = '';
  for (let i = 0; i < state.log.length; i++) {
    let cls = i === state.log.length - 1 ? ' class="current"' : '';
    html += '<li' + cls + '>' + state.log[i] + '</li>';
  }
  if (state.log.length === 0) html = '<li class="empty">' + data.text.logEmpty + '</li>';
  if (state.done) html += '<li class="total">' + fmt(data.text.total, { k: state.log.length }) + '</li>';
  document.getElementById('log').innerHTML = html;

  let list = state.done ? added.concat([value]) : added;
  if (list.length > 0) document.getElementById('history').textContent = fmt(data.text.history, { list: list.join('、') });
  else document.getElementById('history').textContent = data.text.continueHint;
  if (state.done && !finished) {
    finished = true;
    saveProgress('d1', { done: true, tree: baseValues.concat([value]), added: added.concat([value]) });
  }
}
