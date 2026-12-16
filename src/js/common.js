let pages = [
  ['index', 'index.html', '首页'],
  ['d1', 'd1.html', '插入'],
  ['d2', 'd2.html', '删除'],
  ['d3', 'd3.html', '插入顺序']
];

function icon(name) {
  return '<svg class="i" aria-hidden="true"><use href="img/icons.svg#' + name + '"></use></svg>';
}

function renderNav() {
  let page = document.body.dataset.page;
  let progress = loadProgress();
  let html = '<a class="brand" href="index.html"><svg class="logo" viewBox="0 0 26 26" aria-hidden="true"><path d="M13 6 6 19M13 6l7 13"></path><circle cx="13" cy="6" r="3.5"></circle><circle cx="6" cy="19" r="3.5"></circle><circle cx="20" cy="19" r="3.5"></circle></svg><span>二叉搜索树</span></a>';
  for (let i = 0; i < pages.length; i++) {
    let active = pages[i][0] === page;
    let name = (i > 0 ? '<span class="n">' + i + '</span>' : '') + pages[i][2];
    if (progress[pages[i][0]] && progress[pages[i][0]].done) name += '<span class="tick">✓</span>';
    html += '<a class="' + (active ? 'link active' : 'link') + '"' + (active ? ' aria-current="page"' : '') + ' href="' + pages[i][1] + '">' + name + '</a>';
  }
  let nav = document.getElementById('nav');
  nav.className = 'nav';
  nav.innerHTML = html;
}

function renderPager() {
  let box = document.getElementById('pager');
  if (box === null) return;
  let page = document.body.dataset.page;
  let i = 1;
  while (i < pages.length - 1 && pages[i][0] !== page) i++;
  let progress = loadProgress();
  let done = progress[page] && progress[page].done;
  let cls = done ? 'next primary' : 'next';
  let html = '<a class="prev" href="' + pages[i - 1][1] + '">' + icon('arrow-left') + pages[i - 1][2] + '</a>';
  html += '<span class="' + (done ? 'pager-note done' : 'pager-note') + '">' + (done ? '已学会 ✓' : '看完所有步骤就算学会') + '</span>';
  if (i < pages.length - 1) html += '<a class="' + cls + '" href="' + pages[i + 1][1] + '">接着学：' + pages[i + 1][2] + icon('arrow-right') + '</a>';
  else html += '<a class="' + cls + '" href="index.html">回首页看进度' + icon('arrow-right') + '</a>';
  box.innerHTML = html;
}

function loadData(name) {
  return fetch('../data/' + name + '.json')
    .then(function (res) {
      return res.json();
    })
    .catch(function (err) {
      let p = document.createElement('p');
      p.className = 'load-error';
      p.textContent = '没有读到 data/' + name + '.json，请用 Live Server 或在线地址打开，不要直接双击 HTML 文件。';
      document.querySelector('main').prepend(p);
      throw err;
    });
}

function loadProgress() {
  let all;
  try {
    all = JSON.parse(localStorage.getItem('bst-progress'));
  } catch (e) {
    return {};
  }
  if (all && typeof all === 'object' && !Array.isArray(all)) return all;
  return {};
}

function saveProgress(page, obj) {
  let all = loadProgress();
  if (!all[page] || typeof all[page] !== 'object') all[page] = {};
  for (let key in obj) {
    all[page][key] = obj[key];
  }
  try {
    localStorage.setItem('bst-progress', JSON.stringify(all));
  } catch (e) {
    return;
  }
  if (obj.done) {
    renderNav();
    renderPager();
  }
}

function clearProgress() {
  try {
    localStorage.removeItem('bst-progress');
  } catch (e) {
    return;
  }
  location.reload();
}

function showHead(data) {
  document.getElementById('kind').textContent = data.interaction;
  document.getElementById('title').textContent = data.title;
  document.getElementById('question').textContent = data.question;
}

function renderPanel(data) {
  document.getElementById('lead').textContent = data.lead;
  let html = '';
  for (let i = 0; i < data.idea.length; i++) {
    html += '<li>' + data.idea[i] + '</li>';
  }
  document.getElementById('idea').innerHTML = html;
  let code = document.getElementById('code');
  code.textContent = '';
  for (let i = 0; i < data.code.length; i++) {
    let line = document.createElement('span');
    line.className = data.code[i][1].trim().indexOf('//') === 0 ? 'ln cm' : 'ln';
    line.dataset.r = data.code[i][0];
    line.textContent = data.code[i][1];
    code.appendChild(line);
  }
}

function showLines(id) {
  let items = document.querySelectorAll('#idea li');
  for (let i = 0; i < items.length; i++) {
    items[i].className = i + 1 === id ? 'on' : '';
  }
  let lines = document.querySelectorAll('#code .ln');
  for (let i = 0; i < lines.length; i++) {
    lines[i].classList.toggle('on', Number(lines[i].dataset.r) === id);
  }
  document.getElementById('now').textContent = id > 0 ? items[id - 1].textContent : '—';
}

function showTab(name) {
  let work = document.getElementById('work');
  work.dataset.tab = name;
  document.getElementById('tab-idea').setAttribute('aria-selected', name === 'idea');
  document.getElementById('tab-code').setAttribute('aria-selected', name === 'code');
  if (work.classList.contains('fold')) toggleFold();
}

function toggleFold() {
  let fold = document.getElementById('work').classList.toggle('fold');
  let btn = document.getElementById('fold');
  btn.setAttribute('aria-expanded', !fold);
  btn.setAttribute('aria-label', fold ? '展开思路和代码' : '收起思路和代码');
  btn.dataset.tip = fold ? '展开思路和代码' : '收起';
  btn.innerHTML = icon(fold ? 'panel-left-open' : 'panel-left-close');
  saveProgress(document.body.dataset.page, { fold: fold });
}

function initFold() {
  let work = document.getElementById('work');
  if (work === null) return;
  let saved = loadProgress()[document.body.dataset.page];
  if (saved && typeof saved.fold === 'boolean' && saved.fold !== work.classList.contains('fold')) toggleFold();
}

function fmt(str, obj) {
  for (let key in obj) {
    str = str.split('{' + key + '}').join(obj[key]);
  }
  return str;
}

function insertNode(root, v) {
  let node = { v: v, left: null, right: null };
  if (root === null) return node;
  let cur = root;
  while (cur.v !== v) {
    if (v < cur.v) {
      if (cur.left === null) cur.left = node;
      cur = cur.left;
    } else {
      if (cur.right === null) cur.right = node;
      cur = cur.right;
    }
  }
  return root;
}

function buildTree(values) {
  let root = null;
  for (let i = 0; i < values.length; i++) {
    root = insertNode(root, values[i]);
  }
  return root;
}

function findNode(root, v) {
  let cur = root;
  while (cur !== null && cur.v !== v) {
    cur = v < cur.v ? cur.left : cur.right;
  }
  return cur;
}

function cloneTree(node) {
  if (node === null) return null;
  return { v: node.v, left: cloneTree(node.left), right: cloneTree(node.right) };
}

function inorder(node, list) {
  if (node === null) return list;
  inorder(node.left, list);
  list.push(node.v);
  inorder(node.right, list);
  return list;
}

function treeHeight(node) {
  if (node === null) return 0;
  return 1 + Math.max(treeHeight(node.left), treeHeight(node.right));
}

function drawTree(svg, root, opt) {
  let gapX = 56;
  let gapY = opt.gapY || 72;
  let top = 60;
  let pos = {};
  let count = 0;
  let rows = 1;

  function walk(node, depth) {
    if (node === null) return;
    walk(node.left, depth + 1);
    count++;
    let i = opt.order ? opt.order.indexOf(node.v) + 1 : count;
    pos[node.v] = { x: i * gapX, y: top + depth * gapY };
    if (depth + 1 > rows) rows = depth + 1;
    walk(node.right, depth + 1);
  }
  walk(root, 0);

  if (opt.order) count = opt.order.length;
  if (opt.rows && opt.rows > rows) rows = opt.rows;
  let w = (count + 1) * gapX;
  let h = top + (rows - 1) * gapY + 40;

  let edgeList = [];
  let nodeList = [];
  function collect(node) {
    if (node === null) return;
    if (node.left && node.left.v !== opt.hidden) edgeList.push({ a: node.v, b: node.left.v });
    if (node.right && node.right.v !== opt.hidden) edgeList.push({ a: node.v, b: node.right.v });
    if (node.v !== opt.hidden) nodeList.push(node.v);
    collect(node.left);
    collect(node.right);
  }
  collect(root);

  let ms = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : Math.min(400, speed * 0.8);
  let s = d3.select(svg).attr('viewBox', '0 0 ' + w + ' ' + h);
  if (s.select('g.layer-edges').empty()) {
    s.html('');
    s.append('g').attr('class', 'layer-under');
    s.append('g').attr('class', 'layer-edges');
    s.append('g').attr('class', 'layer-nodes');
    s.append('g').attr('class', 'layer-extra');
  }
  s.select('g.layer-under').html('');
  s.select('g.layer-extra').html('');

  s.select('g.layer-edges').selectAll('line')
    .data(edgeList, function (d) { return d.b; })
    .join(
      function (enter) {
        return enter.append('line')
          .attr('x1', function (d) { return pos[d.a].x; }).attr('y1', function (d) { return pos[d.a].y; })
          .attr('x2', function (d) { return pos[d.a].x; }).attr('y2', function (d) { return pos[d.a].y; });
      },
      function (update) { return update; },
      function (exit) { exit.transition().duration(ms).style('opacity', 0).remove(); }
    )
    .attr('class', function (d) {
      if (d.b === opt.ghost) return 'ghost-edge';
      return 'edge ' + (opt.edgeClass ? opt.edgeClass(d.a, d.b) : '');
    })
    .style('opacity', null)
    .transition().duration(ms)
    .attr('x1', function (d) { return pos[d.a].x; }).attr('y1', function (d) { return pos[d.a].y; })
    .attr('x2', function (d) { return pos[d.b].x; }).attr('y2', function (d) { return pos[d.b].y; });

  let nodes = s.select('g.layer-nodes').selectAll('g')
    .data(nodeList, function (v) { return v; })
    .join(
      function (enter) {
        let g = enter.append('g').attr('transform', function (v) { return 'translate(' + pos[v].x + ' ' + pos[v].y + ')'; });
        g.append('circle').attr('r', 21);
        g.append('text');
        return g;
      },
      function (update) { return update; },
      function (exit) { exit.on('click', null).transition().duration(ms).style('opacity', 0).remove(); }
    )
    .attr('class', function (v) {
      if (v === opt.ghost) return 'ghost';
      return 'node ' + (opt.nodeClass ? opt.nodeClass(v) : '');
    })
    .attr('data-v', function (v) { return v; })
    .style('opacity', null)
    .on('click', opt.onClick ? function (event, v) { opt.onClick(v); } : null);
  nodes.select('text').text(function (v) { return opt.label ? opt.label(v) : v; });
  nodes.transition().duration(ms)
    .attr('transform', function (v) { return 'translate(' + pos[v].x + ' ' + pos[v].y + ')'; });

  return { w: w, h: h, pos: pos, under: s.select('g.layer-under').node(), extra: s.select('g.layer-extra').node() };
}

function arrowSvg(p, q) {
  let dx = q.x - p.x;
  let dy = q.y - p.y;
  let len = Math.sqrt(dx * dx + dy * dy);
  let ux = dx / len;
  let uy = dy / len;
  let tx = q.x - ux * 25;
  let ty = q.y - uy * 25;
  let bx = tx - ux * 12;
  let by = ty - uy * 12;
  let head = tx + ',' + ty + ' ' + (bx - uy * 6) + ',' + (by + ux * 6) + ' ' + (bx + uy * 6) + ',' + (by - ux * 6);
  return '<line class="arrow" x1="' + (p.x + ux * 25) + '" y1="' + (p.y + uy * 25) + '" x2="' + bx + '" y2="' + by + '"></line><polygon class="arrowhead" points="' + head + '"></polygon>';
}

let steps = [];
let cursor = 0;
let timer = null;
let speed = 600;

function initPlayer(list, start) {
  pause();
  steps = list;
  cursor = start;
  draw();
}

function draw() {
  render(steps[cursor]);
  updatePanel();
}

function next() {
  if (cursor < steps.length - 1) {
    cursor++;
    draw();
  }
  if (cursor === steps.length - 1) {
    pause();
  }
}

function prev() {
  pause();
  if (cursor > 0) {
    cursor--;
    draw();
  }
}

function play() {
  if (timer || steps.length < 2) return;
  if (cursor === steps.length - 1) {
    cursor = 0;
    draw();
  }
  timer = setInterval(next, speed);
  updatePanel();
}

function pause() {
  clearInterval(timer);
  timer = null;
  updatePanel();
}

function setSpeed(ms) {
  speed = ms;
  if (timer) {
    clearInterval(timer);
    timer = setInterval(next, speed);
  }
}

function jump(i) {
  pause();
  cursor = i;
  draw();
}

function reset() {
  pause();
  cursor = 0;
  draw();
}

function updatePanel() {
  let btn = document.getElementById('btn-play');
  if (steps.length === 0 || btn === null) return;
  document.getElementById('btn-prev').disabled = cursor === 0;
  document.getElementById('btn-next').disabled = cursor === steps.length - 1;
  btn.disabled = steps.length < 2;
  btn.innerHTML = icon(timer ? 'pause' : 'play') + (timer ? '暂停' : '播放');
  btn.classList.toggle('nudge', cursor === 0 && !timer && steps.length > 1);
  document.getElementById('progress').textContent = '第 ' + (cursor + 1) + ' / ' + steps.length + ' 步';
  let seek = document.getElementById('seek');
  seek.max = steps.length - 1;
  seek.value = cursor;
  seek.disabled = steps.length < 2;
  seek.style.setProperty('--p', (steps.length > 1 ? cursor / (steps.length - 1) * 100 : 100) + '%');
}

document.addEventListener('keydown', function (e) {
  let tag = e.target.tagName;
  if (steps.length === 0 || tag === 'INPUT' || tag === 'SELECT') return;
  if (e.code === 'Space') {
    e.preventDefault();
    e.target.blur();
    if (timer) pause();
    else play();
  }
  if (e.code === 'ArrowRight') next();
  if (e.code === 'ArrowLeft') prev();
});

renderNav();
renderPager();
initFold();
