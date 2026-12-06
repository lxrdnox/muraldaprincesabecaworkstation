(function () {
  var dateElement = document.getElementById('heroMusicDate');
  var brasiliaDate = new Intl.DateTimeFormat('pt-BR', {
    timeZone: 'America/Sao_Paulo',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  });

  function updateMusicDate() {
    var today = brasiliaDate.format(new Date());
    if (dateElement.textContent !== today) dateElement.textContent = today;
  }

  updateMusicDate();
  // Detecta a virada do dia em Brasília, inclusive com a página aberta.
  window.setInterval(updateMusicDate, 1000);
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden) updateMusicDate();
  });
  window.addEventListener('focus', updateMusicDate);
})();
