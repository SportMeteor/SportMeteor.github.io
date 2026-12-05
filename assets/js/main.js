(function () {
  var root = document.documentElement;

  /* 深浅色切换 */
  var toggle = document.getElementById('theme-toggle');
  if (toggle) {
    toggle.addEventListener('click', function () {
      var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      root.setAttribute('data-theme', next);
      localStorage.setItem('theme', next);
    });
  }

  /* 滚动：进度条 / 顶栏收起 / 回到顶部 */
  var bar = document.getElementById('progress');
  var toTop = document.getElementById('to-top');
  var lastY = 0;
  function onScroll() {
    var y = window.pageYOffset || root.scrollTop;
    var max = root.scrollHeight - window.innerHeight;
    if (bar) bar.style.transform = 'scaleX(' + (max > 0 ? Math.min(y / max, 1) : 0) + ')';
    document.body.classList.toggle('scrolled', y > 8);
    document.body.classList.toggle('nav-hide', y > lastY && y > 160);
    if (toTop) toTop.classList.toggle('show', y > 600);
    lastY = y;
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
  if (toTop) {
    toTop.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  var prose = document.getElementById('prose');
  if (!prose) return;

  /* 自动目录：3 个以上小标题时显示 */
  var heads = prose.querySelectorAll('h2[id], h3[id]');
  if (heads.length >= 3) {
    var toc = document.createElement('details');
    toc.className = 'toc';
    var html = '<summary>目录</summary><ol>';
    for (var i = 0; i < heads.length; i++) {
      html += '<li class="toc-' + heads[i].tagName.toLowerCase() + '"><a href="#' + heads[i].id + '">' + heads[i].textContent + '</a></li>';
    }
    toc.innerHTML = html + '</ol>';
    prose.insertBefore(toc, prose.firstChild);
  }

  /* 代码块：语言标签 + 复制按钮 */
  var blocks = prose.querySelectorAll('div.highlighter-rouge');
  for (var j = 0; j < blocks.length; j++) {
    (function (block) {
      var m = block.className.match(/language-([\w+#-]+)/);
      var lang = m ? m[1] : 'code';
      if (lang === 'plaintext') lang = 'text';
      var head = document.createElement('div');
      head.className = 'code-head';
      head.innerHTML = '<span>' + lang + '</span><button type="button">复制</button>';
      block.insertBefore(head, block.firstChild);
      var btn = head.querySelector('button');
      btn.addEventListener('click', function () {
        navigator.clipboard.writeText(block.querySelector('pre').innerText).then(function () {
          btn.textContent = '已复制 ✓';
          setTimeout(function () { btn.textContent = '复制'; }, 1500);
        });
      });
    })(blocks[j]);
  }

  /* 图片懒加载 */
  var imgs = prose.querySelectorAll('img');
  for (var k = 0; k < imgs.length; k++) imgs[k].loading = 'lazy';
})();
