// Closes the phone menu after a link is tapped, on a tap outside it, with Escape, or when Tab moves past it.
const menu = document.querySelector('details.menu');
document.addEventListener('click', (e) => {
  if (!menu.contains(e.target) || e.target.closest('.menu a')) menu.open = false;
});
menu.addEventListener('focusout', (e) => {
  if (e.relatedTarget && !menu.contains(e.relatedTarget)) menu.open = false;
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && menu.open) {
    menu.open = false;
    menu.querySelector('summary').focus();
  }
});
