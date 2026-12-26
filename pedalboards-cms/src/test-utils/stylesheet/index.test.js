// Utils
import { applyStylesheets, compileStylesheet } from '.';

const TOAST_STYLESHEET = 'components/toast/style.scss';

const readAppliedCount = () => document.head.querySelectorAll('style').length;

describe('compileStylesheet', () => {
  it('gives the CSS of a stylesheet, its variables resolved', () => {
    const css = compileStylesheet(TOAST_STYLESHEET);

    expect(css).toContain('.toast-region {');
    expect(css).not.toContain('$');
  });

  it('resolves the shared partials that a stylesheet uses', () => {
    expect(compileStylesheet('components/plugin-form/save-bar/style.scss'))
      .toContain('@media (max-width: 767px)');
  });

  it('refuses a stylesheet that does not exist', () => {
    expect(() => compileStylesheet('components/nowhere/style.scss')).toThrow();
  });
});

describe('applyStylesheets', () => {
  it('styles the elements of the page', () => {
    const region = document.createElement('div');
    region.className = 'toast-region';
    document.body.append(region);

    expect(getComputedStyle(region).position).not.toBe('fixed');

    applyStylesheets(TOAST_STYLESHEET);

    expect(readAppliedCount()).toBe(1);
    expect(getComputedStyle(region).position).toBe('fixed');

    region.remove();
  });

  it('leaves nothing to the next test', () => {
    expect(readAppliedCount()).toBe(0);
  });

  it('applies nothing without a path', () => {
    applyStylesheets();

    expect(readAppliedCount()).toBe(0);
  });
});
