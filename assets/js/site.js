// Comportamentos progressivos. Sem este arquivo o site continua completo e legível.
(() => {
  'use strict';

  document.querySelectorAll('[data-year]').forEach((el) => { el.textContent = String(new Date().getFullYear()); });

  // Memória de cálculo: imprime uma vez ao carregar; o botão permite repetir.
  const printout = document.querySelector('.printout[data-animate]');
  if (printout) {
    const replay = printout.querySelector('.replay');
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    const print = () => {
      printout.classList.remove('is-printing');
      void printout.offsetWidth; // reinicia as animações CSS
      printout.classList.add('is-printing');
    };
    if (!reduce.matches) {
      print();
      if (replay) {
        replay.hidden = false;
        replay.addEventListener('click', print);
      }
    }
  }

  // Copiar e-mail, com confirmação anunciada por leitores de tela.
  document.querySelectorAll('[data-copy]').forEach((button) => {
    if (!navigator.clipboard) return;
    const status = button.parentElement.querySelector('.copy-status');
    button.hidden = false;
    button.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(button.dataset.copy);
        if (status) status.textContent = button.dataset.done;
      } catch {
        if (status) status.textContent = button.dataset.copy;
      }
    });
  });
})();
