let data;
let root;

loadData('d2').then(function (d) {
  data = d;
  showHead(data);
  renderPanel(data);
  let html = '';
  for (let i = 0; i < data.guide.length; i++) {
    html += '<li>' + data.guide[i] + '</li>';
  }
  document.getElementById('guide').innerHTML = html;
  let options = '';
  for (let i = 0; i < data.trees.length; i++) {
    options += '<option value="' + i + '">' + data.trees[i].name + '</option>';
  }
  document.getElementById('tree-select').innerHTML = options;
  let saved = loadProgress().d2;
  let i = 0;
  if (saved && Number.isInteger(saved.tree) && saved.tree >= 0 && saved.tree < data.trees.length) i = saved.tree;
  document.getElementById('tree-select').value = i;
  chooseTree(i);
});

function chooseTree(i) {
  root = buildTree(data.trees[i].values);
  saveProgress('d2', { tree: i });
  initPlayer([{ target: null, cand: null, note: data.text.start }], 0);
}

function pick(x) {
  let state = steps[cursor];
  let t = data.text;
  pause();
  if (state.target === null) {
    let node = findNode(root, x);
    if (node.left === null || node.right === null) {
      warn(fmt(t.notTwo, { x: x }));
      return;
    }
    addSteps([{ target: x, cand: null, note: fmt(t.target, { x: x }) }]);
  } else {
    if (x === state.target) {
      warn(fmt(t.self, { x: x }));
      return;
    }
    addSteps(judge(state.target, x));
  }
}

function warn(text) {
  document.getElementById('status').className = 'glass box status bad';
  document.getElementById('note').textContent = text;
}

function addSteps(frames) {
  let start = cursor + 1;
  let list = steps.slice(0, start).concat(frames);
  initPlayer(list, start);
}

function hasTwo(x) {
  let node = findNode(root, x);
  return node.left !== null && node.right !== null;
}

function minValue(node) {
  while (node.left !== null) node = node.left;
  return node.v;
}

function maxValue(node) {
  while (node.right !== null) node = node.right;
  return node.v;
}

function judge(target, c) {
  let t = data.text;
  let node = findNode(root, target);
  let succ = minValue(node.right);
  let pred = maxValue(node.left);

  if (c !== succ && c !== pred) {
    let seq = afterMove(target, c);
    let i = seq.indexOf(c);
    let note;
    let other;
    if (i > 0 && seq[i - 1] > c) {
      other = seq[i - 1];
      note = fmt(t.badBig, { c: c, o: other });
    } else {
      other = seq[i + 1];
      note = fmt(t.badSmall, { c: c, o: other });
    }
    note += fmt(t.tip, { t: target });
    return [{ target: target, cand: c, bad: other, note: note }];
  }

  let orig = findNode(root, c);
  let child = orig.left !== null ? orig.left : orig.right;
  let why = c === succ ? t.whySucc : t.whyPred;
  let remove;
  if (child === null) remove = fmt(t.removeLeaf, { c: c, why: why });
  else remove = fmt(t.removeChild, { c: c, why: why, child: child.v });

  let list = [];
  list.push({ target: target, cand: c, ok: true, note: fmt(c === succ ? t.okSucc : t.okPred, { c: c, t: target }) });
  list.push({ target: target, cand: c, step: 1, note: fmt(t.copy, { c: c, t: target }) });
  list.push({ target: target, cand: c, step: 2, child: child ? child.v : null, note: remove });
  list.push({ target: target, cand: c, step: 3, note: fmt(t.done, { c: c, t: target }) });
  return list;
}

function afterMove(target, c) {
  let list = inorder(root, []);
  let seq = [];
  for (let i = 0; i < list.length; i++) {
    if (list[i] === c) continue;
    if (list[i] === target) seq.push(c);
    else seq.push(list[i]);
  }
  return seq;
}

function slots(target, c) {
  let list = inorder(root, []);
  for (let i = 0; i < list.length; i++) {
    if (list[i] === c) list[i] = null;
    else if (list[i] === target) list[i] = c;
  }
  return list;
}

function removeOne(node, v) {
  if (node === null) return null;
  if (v < node.v) node.left = removeOne(node.left, v);
  else if (v > node.v) node.right = removeOne(node.right, v);
  else return node.left !== null ? node.left : node.right;
  return node;
}

function afterDelete(target, c) {
  let tree = removeOne(cloneTree(root), c);
  findNode(tree, target).v = c;
  return tree;
}

function render(state) {
  let svg = document.getElementById('tree');
  let tree = state.step === 3 ? afterDelete(state.target, state.cand) : root;
  let opt = {
    nodeClass: function (x) {
      if (state.step === 3) return x === state.cand ? 'new' : '';
      if (state.step) {
        if (x === state.target) return state.step === 1 ? 'new pop' : 'new';
        if (x === state.cand) return state.step === 1 ? 'old' : 'target';
        return '';
      }
      let cls = 'clickable';
      if (state.target === null && hasTwo(x)) cls += ' can';
      if (x === state.target) cls += ' target';
      else if (x === state.bad || (state.bad && x === state.cand)) cls += ' bad';
      else if (x === state.cand) cls += state.ok ? ' ok' : ' candidate';
      return cls;
    }
  };
  if (state.step === 1 || state.step === 2) {
    opt.label = function (x) {
      return x === state.target ? state.cand : x;
    };
  }
  if (state.step === 3) {
    opt.order = slots(state.target, state.cand);
    opt.rows = treeHeight(root);
  }
  if (!state.step) opt.onClick = pick;

  let box = drawTree(svg, tree, opt);
  let extra = '';
  if (state.cand !== null && !state.step) {
    extra += arrowSvg(box.pos[state.cand], box.pos[state.target]);
  }
  if (state.bad) {
    let p = box.pos[state.cand];
    let q = box.pos[state.bad];
    svg.insertAdjacentHTML('afterbegin', '<line class="bad-line" x1="' + p.x + '" y1="' + p.y + '" x2="' + q.x + '" y2="' + q.y + '"></line>');
  }
  if (state.step === 2 && state.child !== null) {
    extra += arrowSvg(box.pos[state.child], box.pos[state.cand]);
  }
  svg.insertAdjacentHTML('beforeend', extra);

  let t = data.text;
  let rule = 0;
  if (state.target !== null) rule = state.cand === null ? 2 : 3;
  if (state.step === 1) rule = 4;
  if (state.step === 2) rule = 5;
  if (state.step === 3) rule = 0;
  showLines(rule);
  let level = 0;
  if (state.target !== null) level = 1;
  if (state.ok || state.step) level = 2;
  if (state.step === 3) level = 3;
  let items = document.querySelectorAll('#guide li');
  for (let i = 0; i < items.length; i++) {
    items[i].className = i < level ? 'done' : i === level ? 'on' : '';
  }
  let panel = 'glass box status';
  if (state.bad) panel += ' bad';
  else if (state.ok || state.step === 3) panel += ' ok';
  document.getElementById('status').className = panel;
  document.getElementById('note').textContent = state.note;
  document.getElementById('choice').innerHTML = '<span class="del">' + t.del + '<b>' + (state.target === null ? t.none : state.target) + '</b></span><span class="sub">' + t.sub + '<b>' + (state.cand === null ? t.none : state.cand) + '</b></span>';
  renderSeq(state, tree);
  if (state.step === 3) saveProgress('d2', { done: true });
}

function renderSeq(state, tree) {
  let list = inorder(tree, []);
  if (state.bad || state.ok) list = afterMove(state.target, state.cand);
  let html = '<span class="label">' + data.text.seq + '</span>';
  for (let i = 0; i < list.length; i++) {
    let x = list[i];
    let text = x;
    let cls = '';
    if (state.step === 3) {
      if (x === state.cand) cls = 'new';
    } else if (state.step) {
      if (x === state.target) {
        text = state.cand;
        cls = 'new';
      } else if (x === state.cand) {
        cls = state.step === 1 ? 'old' : 'target';
      }
    } else if (state.bad) {
      if (x === state.cand || x === state.bad) cls = 'bad';
    } else if (x === state.target) {
      cls = 'target';
    } else if (x === state.cand) {
      cls = state.ok ? 'new' : 'candidate';
    }
    html += '<span class="' + cls + '">' + text + '</span>';
  }
  if (!state.step || state.step === 3) {
    let sorted = true;
    for (let i = 1; i < list.length; i++) {
      if (list[i - 1] > list[i]) sorted = false;
    }
    html += sorted ? '<em class="ok">' + data.text.seqOk + '</em>' : '<em class="bad">' + data.text.seqBad + '</em>';
  }
  document.getElementById('seq').innerHTML = html;
}
