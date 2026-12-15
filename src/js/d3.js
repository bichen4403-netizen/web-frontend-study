let data;
let n;
let seqA;
let seqB;
let customA;
let customB;
let rows;
let dragSide;
let dragIndex;
let pickSide = null;
let pickIndex = 0;

loadData('d3').then(function (d) {
  data = d;
  showHead(data);
  renderPanel(data);
  let html = '';
  for (let i = 0; i < data.sizes.length; i++) {
    html += '<option value="' + data.sizes[i] + '">' + fmt(data.text.size, { n: data.sizes[i] }) + '</option>';
  }
  document.getElementById('sel-n').innerHTML = html;
  let options = '';
  for (let i = 0; i < data.orders.length; i++) {
    options += '<option value="' + i + '">' + data.orders[i].name + '</option>';
  }
  document.getElementById('sel-a').innerHTML = options;
  document.getElementById('sel-b').innerHTML = options;
  document.getElementById('challenge').textContent = data.text.challenge;

  let saved = loadProgress().d3;
  if (saved && data.sizes.indexOf(saved.size) >= 0 && goodIndex(saved.a) && goodIndex(saved.b) && goodCustom(saved.customA, saved.size) && goodCustom(saved.customB, saved.size)) {
    document.getElementById('sel-n').value = saved.size;
    document.getElementById('sel-a').value = saved.a;
    document.getElementById('sel-b').value = saved.b;
    n = saved.size;
    customA = saved.customA;
    customB = saved.customB;
    changeOrder();
  } else {
    document.getElementById('sel-n').value = data.size;
    document.getElementById('sel-a').value = data.left;
    document.getElementById('sel-b').value = data.right;
    changeSize();
  }
});

function goodIndex(i) {
  return Number.isInteger(i) && i >= 0 && i < data.orders.length;
}

function goodCustom(list, size) {
  if (!Array.isArray(list) || list.length !== size) return false;
  let sorted = list.slice().sort(function (x, y) {
    return x - y;
  });
  for (let i = 0; i < size; i++) {
    if (sorted[i] !== (i + 1) * 10) return false;
  }
  return true;
}

function ascList() {
  let list = [];
  for (let i = 1; i <= n; i++) list.push(i * 10);
  return list;
}

function minHeight() {
  let h = 0;
  while (Math.pow(2, h) - 1 < n) h++;
  return h;
}

function middleFirst(list) {
  let result = [];
  let queue = [[0, list.length - 1]];
  while (queue.length > 0) {
    let r = queue.shift();
    if (r[0] > r[1]) continue;
    let m = Math.floor((r[0] + r[1]) / 2);
    result.push(list[m]);
    queue.push([r[0], m - 1]);
    queue.push([m + 1, r[1]]);
  }
  return result;
}

function shuffle(list) {
  for (let i = list.length - 1; i > 0; i--) {
    let j = Math.floor(Math.random() * (i + 1));
    let tmp = list[i];
    list[i] = list[j];
    list[j] = tmp;
  }
  return list;
}

function makeOrder(id, side) {
  let list = ascList();
  if (id === 'desc') return list.reverse();
  if (id === 'mid') return middleFirst(list);
  if (id === 'random') return shuffle(list);
  if (id === 'custom') return side === 'a' ? customA : customB;
  return list;
}

function changeSize() {
  n = Number(document.getElementById('sel-n').value);
  customA = ascList();
  customB = ascList();
  changeOrder();
}

function changeOrder() {
  pickSide = null;
  let a = Number(document.getElementById('sel-a').value);
  let b = Number(document.getElementById('sel-b').value);
  seqA = makeOrder(data.orders[a].id, 'a');
  seqB = makeOrder(data.orders[b].id, 'b');
  rows = Math.max(treeHeight(buildTree(seqA)), treeHeight(buildTree(seqB)));
  saveProgress('d3', { size: n, a: a, b: b, customA: customA, customB: customB });
  initPlayer(buildSteps(seqA, seqB), 0);
}

function asl(tree) {
  let count = 0;
  let sum = 0;
  function walk(node, depth) {
    if (node === null) return;
    count++;
    sum += depth;
    walk(node.left, depth + 1);
    walk(node.right, depth + 1);
  }
  walk(tree, 1);
  if (count === 0) return 0;
  return Math.round(sum / count * 100) / 100;
}

function buildSteps(a, b) {
  let t = data.text;
  let list = [];
  list.push({ k: 0, note: t.start });
  for (let k = 1; k <= a.length; k++) {
    list.push({ k: k, note: fmt(t.insert, { k: k, a: a[k - 1], b: b[k - 1] }) });
  }
  let treeA = buildTree(a);
  let treeB = buildTree(b);
  list.push({ k: a.length, end: true, note: fmt(t.done, { ha: treeHeight(treeA), aa: asl(treeA), hb: treeHeight(treeB), ab: asl(treeB) }) });
  return list;
}

function render(state) {
  let treeA = drawSide('a', seqA, state);
  let treeB = drawSide('b', seqB, state);
  drawChart(treeA, treeB);
  document.getElementById('note').textContent = state.note;
  showLines(state.end ? 4 : state.k > 0 ? 1 : 0);
  if (state.end) saveProgress('d3', { done: true });
}

function drawSide(id, values, state) {
  let part = values.slice(0, state.k);
  let tree = buildTree(part);
  let last = state.end ? null : part[part.length - 1];
  let index = Number(document.getElementById('sel-' + id).value);
  let isCustom = data.orders[index].id === 'custom';

  drawTree(document.getElementById('tree-' + id), tree, {
    order: ascList(),
    rows: rows,
    gapY: 46,
    nodeClass: function (x) {
      return x === last ? 'new pop' : '';
    }
  });

  let side = id === 'a' ? data.text.left : data.text.right;
  document.getElementById('name-' + id).textContent = side + '：' + data.orders[index].name;

  let html = '';
  for (let i = 0; i < values.length; i++) {
    let cls = 'chip';
    if (i < state.k) cls += ' done';
    if (values[i] === last) cls = 'chip current';
    if (isCustom && pickSide === id && pickIndex === i) cls += ' picked';
    html += '<span class="' + cls + '">' + values[i] + '</span>';
  }
  document.getElementById('chips-' + id).innerHTML = html;
  document.getElementById('drag-' + id).textContent = isCustom ? data.text.drag : '';
  if (isCustom) addDrag(id);

  let h = treeHeight(tree);
  let tag = '';
  if (state.end && h === n) tag = '<span class="tag chain">' + data.text.chain + '</span>';
  else if (state.end && h === minHeight()) tag = '<span class="tag best">' + data.text.best + '</span>';
  document.getElementById('tag-' + id).innerHTML = tag;
  document.getElementById('stat-' + id).innerHTML = '<span>' + fmt(data.text.statH, { h: h }) + '</span><span>' + fmt(data.text.statA, { asl: asl(tree) }) + '</span>';
  return tree;
}

function addDrag(id) {
  let chips = document.querySelectorAll('#chips-' + id + ' .chip');
  for (let i = 0; i < chips.length; i++) {
    chips[i].draggable = true;
    chips[i].addEventListener('dragstart', function (e) {
      e.dataTransfer.setData('text', i);
      dragSide = id;
      dragIndex = i;
    });
    chips[i].addEventListener('dragover', function (e) {
      e.preventDefault();
    });
    chips[i].addEventListener('drop', function (e) {
      e.preventDefault();
      if (dragSide !== id) return;
      let list = id === 'a' ? customA : customB;
      let item = list.splice(dragIndex, 1)[0];
      list.splice(i, 0, item);
      changeOrder();
    });
    chips[i].addEventListener('click', function () {
      if (pickSide === id && pickIndex !== i) {
        let list = id === 'a' ? customA : customB;
        let tmp = list[pickIndex];
        list[pickIndex] = list[i];
        list[i] = tmp;
        changeOrder();
        return;
      }
      pickSide = pickSide === id ? null : id;
      pickIndex = i;
      draw();
    });
  }
}

function bar(y, value, max, cls) {
  let w = max > 0 ? value / max * 150 : 0;
  let html = '<rect class="bar-bg" x="40" y="' + y + '" width="150" height="16" rx="8"></rect>';
  html += '<rect class="' + cls + '" x="40" y="' + y + '" width="' + w + '" height="16" rx="8"></rect>';
  html += '<text class="chart-num" x="' + (48 + w) + '" y="' + (y + 13) + '">' + value + '</text>';
  return html;
}

function drawChart(treeA, treeB) {
  let t = data.text;
  let groups = [
    { name: t.chartHeight, a: treeHeight(treeA), b: treeHeight(treeB), max: n },
    { name: t.chartAsl, a: asl(treeA), b: asl(treeB), max: (n + 1) / 2 }
  ];
  let html = '';
  for (let g = 0; g < groups.length; g++) {
    let y = g * 82;
    html += '<text class="chart-label" x="0" y="' + (y + 14) + '">' + groups[g].name + '</text>';
    html += '<text class="chart-side" x="0" y="' + (y + 37) + '">' + t.left + '</text>';
    html += bar(y + 24, groups[g].a, groups[g].max, 'bar-a');
    html += '<text class="chart-side" x="0" y="' + (y + 61) + '">' + t.right + '</text>';
    html += bar(y + 48, groups[g].b, groups[g].max, 'bar-b');
  }
  document.getElementById('chart').innerHTML = html;
}
