// Shows the theme the visitor picked before the page is first painted, so that a visitor of the
// light theme never sees the dark one flash. index.html loads it as a classic script in its <head>,
// which the browser runs before it paints: the Content Security Policy of _headers refuses inline
// scripts. Vite copies this file as it is, so it cannot import src/utils/theme/constants.js: the
// key and the themes are written here again, and src/theme-init.test.js checks that both agree.
{
  let theme = 'dark';

  try {
    if (window.localStorage.getItem('pb-theme') === 'light') {
      theme = 'light';
    }
  } catch {
    // A storage that the browser blocks leaves the default theme
  }

  document.documentElement.setAttribute('data-theme', theme);
}
