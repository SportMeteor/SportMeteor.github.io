(function () {
  var toggle = document.getElementById('theme-toggle');
  var root = document.documentElement;

  function apply(theme) {
    if (theme === 'dark') {
      root.setAttribute('data-theme', 'dark');
      toggle.textContent = '☀️';
    } else {
      root.removeAttribute('data-theme');
      toggle.textContent = '🌙';
    }
    localStorage.setItem('theme', theme);
  }

  toggle.addEventListener('click', function () {
    apply(root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark');
  });

  // 初始化按钮图标（与页面当前主题一致）
  apply(root.getAttribute('data-theme') === 'dark' ? 'dark' : 'light');
})();
