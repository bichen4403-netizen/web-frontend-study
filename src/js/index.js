let demo;

loadData('home').then(function (d) {
  demo = d;
  let html = '';
  for (let i = 0; i < demo.list.length; i++) {
    html += '<button onclick="seek(' + demo.list[i] + ')">' + demo.list[i] + '</button>';
  }
  document.getElementById('scan').innerHTML = html;
  setSpeed(demo.speed);
  seek(demo.start, true);
});

function seek(v, still) {
  let path = [];
  let cur = buildTree(demo.values);
  while (cur.v !== v) {
    path.push(cur.v);
    cur = v < cur.v ? cur.left : cur.right;
  }
  path.push(v);
  let scan = demo.list.indexOf(v) + 1;
  let list = [];
  for (let t = 0; t <= scan; t++) list.push({ t: t, v: v, path: path, scan: scan });
  initPlayer(list, still ? scan : 0);
  if (!still) play();
}

function render(state) {
  let a = Math.min(state.t, state.scan);
  let b = Math.min(state.t, state.path.length);
  let chips = document.querySelectorAll('#scan button');
  for (let i = 0; i < chips.length; i++) {
    let cls = '';
    if (i < a - 1) cls = 'miss';
    if (i === a - 1) cls = a === state.scan ? 'hit' : 'look';
    chips[i].className = cls;
  }
  drawTree(document.getElementById('tree'), buildTree(demo.values), {
    nodeClass: function (x) {
      let i = state.path.indexOf(x);
      if (i < 0 || i >= b) return '';
      if (i < b - 1) return 'visited';
      return x === state.v ? 'new' : 'current';
    },
    onClick: seek
  });
  setCount('scan', a);
  setCount('tree', b);
}

function setCount(id, k) {
  document.getElementById('count-' + id).innerHTML = k + '<small>次</small>';
  document.getElementById('bar-' + id).style.width = k / demo.list.length * 100 + '%';
}

function renderHome() {
  let progress = loadProgress();
  let count = 0;
  let next = null;
  let started = false;
  for (let i = 1; i < pages.length; i++) {
    let id = pages[i][0];
    let state = document.getElementById('state-' + id);
    if (progress[id]) started = true;
    if (progress[id] && progress[id].done) {
      count++;
      state.textContent = '已学会 ✓';
      state.className = 'state done';
    } else {
      if (next === null) next = pages[i];
      if (progress[id]) {
        state.textContent = '学习中';
        state.className = 'state doing';
      }
    }
  }
  let note = document.getElementById('path-note');
  let link = document.getElementById('path-next');
  if (next === null) {
    note.textContent = '三个都学会了 ✓';
    link.innerHTML = '再复习一遍：' + pages[1][2] + icon('arrow-right');
    link.href = pages[1][1];
  } else if (started) {
    note.textContent = '已学会 ' + count + ' / ' + (pages.length - 1);
    link.innerHTML = '继续学：' + next[2] + icon('arrow-right');
    link.href = next[1];
  }
}

renderHome();
