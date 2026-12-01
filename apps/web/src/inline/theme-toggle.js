(function () {
  var root = document.documentElement;
  var btns = document.querySelectorAll('[data-theme-toggle]');
  function paint() {
    var light = root.dataset.theme === 'light';
    btns.forEach(function (b) {
      b.hidden = false;
      b.setAttribute('aria-pressed', light ? 'true' : 'false');
      b.querySelector('.label').textContent = light ? 'Modo oscuro' : 'Modo claro';
    });
  }
  btns.forEach(function (b) {
    b.addEventListener('click', function () {
      root.dataset.theme = root.dataset.theme === 'light' ? 'dark' : 'light';
      try { localStorage.setItem('ag-tema', root.dataset.theme); } catch (e) {}
      paint();
    });
  });
  paint();
})();
