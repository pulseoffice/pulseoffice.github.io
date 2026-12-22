(function () {
  var pick = document.querySelector('.langpick');
  if (!pick) return;
  document.addEventListener('click', function (e) { if (pick.open && !pick.contains(e.target)) pick.open = false; });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && pick.open) { pick.open = false; pick.querySelector('summary').focus(); }
  });
})();
