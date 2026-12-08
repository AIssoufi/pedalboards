// Shows the theme the visitor picked before the page is first painted, so that a visitor of the
// light theme never sees the dark one flash, and gives the address bar of phone browsers the page
// color of that theme, so that the bar continues the page. index.html loads it as a classic script
// in its <head>, after the theme-color tag, which the browser runs before it paints: the Content
// Security Policy of _headers refuses inline scripts. Vite copies this file as it is, so it cannot
// import src/utils/theme/constants.js: the key, the themes and their colors are written here
// again, and src/theme-init.test.js checks that both agree.
{
  const themeColors = { dark: '#0C0C0E', light: '#F5F4F0' };
  let theme = 'dark';

  try {
    if (window.localStorage.getItem('pb-theme') === 'light') {
      theme = 'light';
    }
  } catch {
    // A storage that the browser blocks leaves the default theme
  }

  document.documentElement.setAttribute('data-theme', theme);

  const themeColorTag = document.querySelector('meta[name="theme-color"]');
  if (themeColorTag) {
    themeColorTag.setAttribute('content', themeColors[theme]);
  }
}
