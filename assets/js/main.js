(function () {
  var root = document.documentElement;
  var cfg = window.__METEOR__ || {};
  var searchCache = null;

  function esc(str) {
    return String(str || '').replace(/[&<>"']/g, function (s) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[s];
    });
  }

  /* 1. 深浅色主题切换 */
  function setTheme(theme) {
    root.setAttribute('data-theme', theme);
    localStorage.setItem('meteor-theme', theme);
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', theme === 'light' ? '#f6f5f1' : '#07080c');
  }
  function toggleTheme() {
    setTheme(root.getAttribute('data-theme') === 'light' ? 'dark' : 'light');
  }
  var themeBtn = document.getElementById('theme-toggle');
  if (themeBtn) themeBtn.addEventListener('click', toggleTheme);

  /* 2. 移动端菜单 */
  var menuBtn = document.getElementById('mobile-menu-btn');
  var drawer = document.getElementById('mobile-drawer');
  if (menuBtn && drawer) {
    menuBtn.addEventListener('click', function () {
      var open = drawer.classList.toggle('is-open');
      menuBtn.setAttribute('aria-expanded', String(open));
    });
  }

  /* 3. 滚动：阅读进度 / 顶栏状态 / 返回顶部 */
  var bar = document.getElementById('progress');
  var toTop = document.getElementById('to-top');
  function onScroll() {
    var y = window.pageYOffset || root.scrollTop;
    var max = root.scrollHeight - window.innerHeight;
    if (bar) bar.style.transform = 'scaleX(' + (max > 0 ? Math.min(y / max, 1) : 0) + ')';
    document.body.classList.toggle('is-scrolled', y > 24);
    if (toTop) toTop.classList.toggle('is-show', y > 480);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
  if (toTop) {
    toTop.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  /* 4. 首页实时时钟 (Asia/Shanghai) */
  var clockEl = document.getElementById('live-clock');
  if (clockEl) {
    function tick() {
      try {
        clockEl.textContent = new Intl.DateTimeFormat('zh-CN', {
          timeZone: 'Asia/Shanghai',
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hour12: false
        }).format(new Date());
      } catch (e) {
        clockEl.textContent = new Date().toTimeString().slice(0, 8);
      }
    }
    tick();
    setInterval(tick, 1000);
  }

  /* 5. Spotlight 鼠标追踪微光 */
  document.querySelectorAll('.spotlight').forEach(function (card) {
    card.addEventListener('pointermove', function (e) {
      var r = card.getBoundingClientRect();
      card.style.setProperty('--mx', (e.clientX - r.left) + 'px');
      card.style.setProperty('--my', (e.clientY - r.top) + 'px');
    });
  });

  /* 6. 滚动渐显入场动画 */
  var reveals = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && reveals.length) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.06, rootMargin: '0px 0px -24px 0px' });
    reveals.forEach(function (el) { io.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add('is-visible'); });
  }

  /* 7. 加载搜索索引（共享缓存） */
  function loadIndex() {
    if (searchCache) return Promise.resolve(searchCache);
    return fetch(cfg.searchUrl || '/search.json')
      .then(function (r) { return r.json(); })
      .then(function (data) { searchCache = Array.isArray(data) ? data : []; return searchCache; })
      .catch(function () { return []; });
  }

  /* 8. 全局 ⌘K / Ctrl+K 命令面板 */
  var cmdBackdrop = document.getElementById('cmd-backdrop');
  var cmdInput = document.getElementById('cmd-input');
  var cmdList = document.getElementById('cmd-list');
  var cmdOpenBtn = document.getElementById('cmd-open');
  var cmdItems = [];
  var cmdActive = 0;

  var quickActions = [
    { type: 'action', title: '切换深色 / 浅色外观', hint: 'THEME', run: toggleTheme },
    { type: 'nav', title: '回到首页', hint: 'HOME', url: cfg.homeUrl || '/' },
    { type: 'nav', title: '文章时间轴归档', hint: 'ARCHIVE', url: cfg.archiveUrl || '/archive/' },
    { type: 'nav', title: '按标签浏览', hint: 'TAGS', url: cfg.tagsUrl || '/tags/' },
    { type: 'nav', title: '关于 SportMeteor', hint: 'ABOUT', url: cfg.aboutUrl || '/about/' },
    { type: 'nav', title: '打开写作台', hint: 'ADMIN', url: cfg.adminUrl || '/admin/' },
    { type: 'nav', title: 'RSS 订阅源', hint: 'FEED', url: cfg.rssUrl || '/feed.xml' }
  ];
  if (cfg.githubUrl) {
    quickActions.push({ type: 'nav', title: '访问 GitHub 主页', hint: 'EXT', url: cfg.githubUrl, external: true });
  }

  function renderCmd(query) {
    var q = (query || '').trim().toLowerCase();
    var posts = (searchCache || []).filter(function (p) {
      if (!q) return true;
      return (p.title + ' ' + p.content + ' ' + p.date).toLowerCase().indexOf(q) !== -1;
    }).slice(0, q ? 8 : 5).map(function (p) {
      return { type: 'post', title: p.title, hint: p.date, url: p.url };
    });

    var actions = quickActions.filter(function (a) {
      return !q || (a.title + ' ' + a.hint).toLowerCase().indexOf(q) !== -1;
    });

    cmdItems = posts.concat(actions);
    cmdActive = 0;

    if (!cmdItems.length) {
      cmdList.innerHTML = '<div class="cmd-empty">没有匹配的文章或指令</div>';
      return;
    }

    var html = '';
    if (posts.length) {
      html += '<div class="cmd-group-label">文章</div>';
      posts.forEach(function (item, idx) {
        html += '<button type="button" class="cmd-item' + (idx === 0 ? ' is-selected' : '') + '" data-idx="' + idx + '">'
          + '<span class="cmd-item-title">' + esc(item.title) + '</span>'
          + '<span class="cmd-item-hint">' + esc(item.hint) + '</span></button>';
      });
    }
    if (actions.length) {
      html += '<div class="cmd-group-label">快捷指令</div>';
      actions.forEach(function (item, i) {
        var idx = posts.length + i;
        html += '<button type="button" class="cmd-item' + (idx === 0 ? ' is-selected' : '') + '" data-idx="' + idx + '">'
          + '<span class="cmd-item-title">' + esc(item.title) + '</span>'
          + '<span class="cmd-item-hint">' + esc(item.hint) + '</span></button>';
      });
    }
    cmdList.innerHTML = html;
  }

  function execCmd(idx) {
    var item = cmdItems[idx];
    if (!item) return;
    closeCmd();
    if (item.run) { item.run(); return; }
    if (item.external) { window.open(item.url, '_blank', 'noopener'); return; }
    if (item.url) window.location.href = item.url;
  }

  function openCmd() {
    if (!cmdBackdrop) return;
    cmdBackdrop.hidden = false;
    document.body.classList.add('modal-open');
    cmdInput.value = '';
    loadIndex().then(function () { renderCmd(''); });
    setTimeout(function () { cmdInput.focus(); }, 20);
  }

  function closeCmd() {
    if (!cmdBackdrop) return;
    cmdBackdrop.hidden = true;
    document.body.classList.remove('modal-open');
  }

  function highlightCmd() {
    var nodes = cmdList.querySelectorAll('.cmd-item');
    nodes.forEach(function (n, i) {
      n.classList.toggle('is-selected', i === cmdActive);
      if (i === cmdActive) n.scrollIntoView({ block: 'nearest' });
    });
  }

  if (cmdOpenBtn) cmdOpenBtn.addEventListener('click', openCmd);
  if (cmdBackdrop) {
    cmdBackdrop.addEventListener('click', function (e) {
      if (e.target === cmdBackdrop) closeCmd();
    });
    cmdList.addEventListener('click', function (e) {
      var btn = e.target.closest('.cmd-item');
      if (btn) execCmd(Number(btn.getAttribute('data-idx')));
    });
    cmdInput.addEventListener('input', function () { renderCmd(cmdInput.value); });
  }

  document.addEventListener('keydown', function (e) {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      if (cmdBackdrop && !cmdBackdrop.hidden) closeCmd(); else openCmd();
      return;
    }
    if (!cmdBackdrop || cmdBackdrop.hidden) return;
    if (e.key === 'Escape') { closeCmd(); }
    else if (e.key === 'ArrowDown' && cmdItems.length) {
      e.preventDefault(); cmdActive = (cmdActive + 1) % cmdItems.length; highlightCmd();
    } else if (e.key === 'ArrowUp' && cmdItems.length) {
      e.preventDefault(); cmdActive = (cmdActive - 1 + cmdItems.length) % cmdItems.length; highlightCmd();
    } else if (e.key === 'Enter' && cmdItems.length) {
      e.preventDefault(); execCmd(cmdActive);
    }
  });

  /* 9. 独立搜索页 (/search/) */
  var pageSearch = document.getElementById('page-search-input');
  var pageStatus = document.getElementById('page-search-status');
  var pageResults = document.getElementById('page-search-results');
  if (pageSearch && pageResults) {
    loadIndex().then(function (posts) {
      function runSearch() {
        var q = pageSearch.value.trim().toLowerCase();
        if (!q) {
          pageStatus.textContent = '共索引 ' + posts.length + ' 篇文章，输入关键词开始检索';
          pageResults.innerHTML = '';
          return;
        }
        var hits = posts.filter(function (p) {
          return (p.title + ' ' + p.content + ' ' + p.date).toLowerCase().indexOf(q) !== -1;
        });
        pageStatus.textContent = '找到 ' + hits.length + ' 篇相关文章';
        pageResults.innerHTML = hits.length ? hits.map(function (p) {
          return '<a class="archive-row" href="' + esc(p.url) + '">'
            + '<time class="archive-date">' + esc(p.date) + '</time>'
            + '<span class="archive-title">' + esc(p.title) + '</span></a>';
        }).join('') : '<div class="empty-card"><p>未找到与 “' + esc(q) + '” 匹配的结果</p></div>';
      }
      pageSearch.addEventListener('input', runSearch);
      runSearch();
    });
  }

  /* 10. 正文增强：粘性目录 / 代码复制 / 图片灯箱 */
  var prose = document.getElementById('prose');
  if (!prose) return;

  // 粘性滚动高亮目录
  var tocAside = document.getElementById('toc-aside');
  var tocNav = document.getElementById('toc-nav');
  var headings = prose.querySelectorAll('h2, h3');
  if (tocAside && tocNav && headings.length >= 2) {
    var tocHtml = '';
    headings.forEach(function (h, i) {
      if (!h.id) h.id = 'sec-' + i;
      tocHtml += '<a class="toc-link toc-' + h.tagName.toLowerCase() + '" href="#' + esc(h.id) + '">' + esc(h.textContent) + '</a>';
    });
    tocNav.innerHTML = tocHtml;
    tocAside.hidden = false;

    var tocLinks = tocNav.querySelectorAll('.toc-link');
    if ('IntersectionObserver' in window) {
      var spy = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            tocLinks.forEach(function (a) {
              a.classList.toggle('is-active', a.getAttribute('href') === '#' + entry.target.id);
            });
          }
        });
      }, { rootMargin: '-18% 0px -72% 0px' });
      headings.forEach(function (h) { spy.observe(h); });
    }
  }

  // Mac 终端质感代码块头部 + 一键复制
  prose.querySelectorAll('div.highlighter-rouge').forEach(function (block) {
    var m = block.className.match(/language-([\w+#-]+)/);
    var lang = m ? m[1] : 'code';
    if (lang === 'plaintext') lang = 'text';
    var head = document.createElement('div');
    head.className = 'code-bar';
    head.innerHTML = '<div class="code-dots"><i></i><i></i><i></i><span>' + esc(lang) + '</span></div>'
      + '<button class="code-copy" type="button">复制</button>';
    block.insertBefore(head, block.firstChild);
    var btn = head.querySelector('.code-copy');
    btn.addEventListener('click', function () {
      var text = block.querySelector('pre').innerText;
      navigator.clipboard.writeText(text).then(function () {
        btn.textContent = '已复制 ✓';
        btn.classList.add('is-copied');
        setTimeout(function () {
          btn.textContent = '复制';
          btn.classList.remove('is-copied');
        }, 1600);
      });
    });
  });

  // 图片懒加载 + 点击灯箱放大
  var lb = document.getElementById('lightbox');
  var lbImg = document.getElementById('lightbox-img');
  prose.querySelectorAll('img').forEach(function (img) {
    img.loading = 'lazy';
    img.addEventListener('click', function () {
      if (!lb || !lbImg) return;
      lbImg.src = img.src;
      lbImg.alt = img.alt || '';
      lb.hidden = false;
      document.body.classList.add('modal-open');
    });
  });
  if (lb) {
    lb.addEventListener('click', function () {
      lb.hidden = true;
      document.body.classList.remove('modal-open');
    });
  }
})();
