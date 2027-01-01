/* ------------------------------------------------------------
   THE DRAWINGS PAGE
   Counts the pictures of each kind, and shows one kind when its
   name is pressed. The address remembers it, so a link such as
   drawings.html?show=models opens on the models.
   ------------------------------------------------------------ */
document.addEventListener('DOMContentLoaded', () => {
  const kinds = [...document.querySelectorAll('.all section')];
  const buttons = [...document.querySelectorAll('.sorts button')];
  const fits = (kind, name) => name === 'all' || kind.dataset.kind === name;

  buttons.forEach(button => {
    const count = document.createElement('small');
    count.textContent = `(${kinds.filter(kind => fits(kind, button.dataset.show)).reduce((sum, kind) => sum + kind.querySelectorAll('figure').length, 0)})`;
    button.append(' ', count);
    button.addEventListener('click', () => {
      const name = button.dataset.show;
      show(name);
      history.replaceState(history.state, '', name === 'all' ? location.pathname : `?show=${name}`);
      const top = document.querySelector('.all');
      if (top.getBoundingClientRect().top < 0) top.scrollIntoView({ behavior: 'instant' });
    });
  });

  function show(name) {
    buttons.forEach(button => button.setAttribute('aria-pressed', button.dataset.show === name));
    kinds.forEach(kind => kind.hidden = !fits(kind, name));
  }

  const asked = new URLSearchParams(location.search).get('show');
  if (buttons.some(button => button.dataset.show === asked)) show(asked);

  // Map and Grid are two views of the projects page. This tells it which one to open.
  document.querySelectorAll('[data-view-of]').forEach(link => link.addEventListener('click', () => {
    try { sessionStorage.setItem('view', JSON.stringify(link.dataset.viewOf)); } catch {}
  }));
});
