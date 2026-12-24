// Runs before the first paint: dimmed colours and the marker that scripts work.
document.documentElement.classList.add('js');
try {
  const choice = localStorage.getItem('farben');
  const dimmed =
    choice === 'hell' || choice === 'dunkel' ? choice === 'dunkel' : matchMedia('(prefers-color-scheme: dark)').matches;
  document.documentElement.classList.toggle('dunkel', dimmed);
} catch {
  // Storage may be blocked; then the page stays light.
}
