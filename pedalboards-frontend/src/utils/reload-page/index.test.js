// Utils
import { reloadPage } from '.';

it('reloads its location once', () => {
  const location = { reload: vi.fn() };

  reloadPage({ location });

  expect(location.reload).toHaveBeenCalledTimes(1);
  expect(location.reload).toHaveBeenCalledWith();
});
