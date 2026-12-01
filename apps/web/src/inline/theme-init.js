try {
  var t = localStorage.getItem('ag-tema');
  if (t === 'light' || t === 'dark') document.documentElement.dataset.theme = t;
} catch (e) {}
