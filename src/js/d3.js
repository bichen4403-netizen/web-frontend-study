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

  document.getElementById('stat-' + id).textContent = fmt(data.text.stat, { h: treeHeight(tree), asl: asl(tree) });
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

function bar(x, value, max, cls) {
  let h = max > 0 ? value / max * 150 : 0;
  let y = 180 - h;
  let html = '<rect class="' + cls + '" x="' + x + '" y="' + y + '" width="50" height="' + h + '"></rect>';
  html += '<text class="chart-num" x="' + (x + 25) + '" y="' + (y - 8) + '">' + value + '</text>';
  return html;
}

function drawChart(treeA, treeB) {
  let t = data.text;
  let groups = [
    { name: t.chartHeight, a: treeHeight(treeA), b: treeHeight(treeB), max: n },
    { name: t.chartAsl, a: asl(treeA), b: asl(treeB), max: (n + 1) / 2 }
  ];
  let html = '<line class="chart-axis" x1="30" y1="180" x2="530" y2="180"></line>';
  for (let g = 0; g < groups.length; g++) {
    let x = 90 + g * 240;
    html += bar(x, groups[g].a, groups[g].max, 'bar-a');
    html += bar(x + 70, groups[g].b, groups[g].max, 'bar-b');
    html += '<text class="chart-label" x="' + (x + 60) + '" y="205">' + groups[g].name + '</text>';
  }
  let a = Number(document.getElementById('sel-a').value);
  let b = Number(document.getElementById('sel-b').value);
  html += '<rect class="bar-a" x="150" y="216" width="12" height="12"></rect>';
  html += '<text class="chart-legend" x="168" y="226">' + t.left + '：' + data.orders[a].name + '</text>';
  html += '<rect class="bar-b" x="330" y="216" width="12" height="12"></rect>';
  html += '<text class="chart-legend" x="348" y="226">' + t.right + '：' + data.orders[b].name + '</text>';
  document.getElementById('chart').innerHTML = html;
}
