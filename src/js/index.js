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
      state.textContent = '已完成 ✓';
      state.className = 'state done';
    } else {
      if (next === null) next = pages[i];
      if (progress[id]) {
        state.textContent = '学习中';
        state.className = 'state doing';
      }
    }
  }
  let total = pages.length - 1;
  let note = document.getElementById('path-note');
  let link = document.getElementById('path-next');
  if (next === null) {
    note.textContent = '三个难点都已完成 ✓，可以随时回来复习，或者清除进度重新开始。';
    link.textContent = '再看一遍难点 1 →';
    link.href = pages[1][1];
  } else if (started) {
    note.textContent = '已完成 ' + count + ' / ' + total + ' 个难点，接着学下一个。';
    link.textContent = '继续学习：' + next[2] + ' →';
    link.href = next[1];
  }
}

renderHome();
