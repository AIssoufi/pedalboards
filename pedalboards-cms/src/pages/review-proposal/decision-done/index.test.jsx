// Dependencies
import { createMemoryRouter, RouterProvider } from 'react-router';

// Utils
import { render } from '../../../test-utils';

// Components
import DecisionDone from '.';

const renderDone = (props) => {
  const router = createMemoryRouter([{ path: '*', element: <DecisionDone {...props} /> }]);

  return render(<RouterProvider router={router} />);
};

describe('DecisionDone', () => {
  it('tells that the proposal is published, focuses its title and leads to the next proposal', () => {
    const { container } = renderDone({ decision: 'approve', firstName: 'Léa', nextId: 'proposal-2' });
    const title = container.querySelector('h2');

    expect(title.textContent).toBe('Published');
    expect(document.activeElement).toBe(title);
    expect(container.querySelector('p').textContent).toBe('It is live on the site. Léa gets an email.');
    expect(container.querySelector('a').textContent).toBe('Next in the queue');
    expect(container.querySelector('a').getAttribute('href')).toBe('/review/proposal-2');
  });

  it.each([
    ['ask_changes', 'Request sent', 'Léa gets your note by email, and the proposal moves to Changes requested.'],
    ['reject', 'Proposal rejected', 'Léa gets your reason by email. The site does not change.']
  ])('tells what %s did', (decision, title, text) => {
    const { container } = renderDone({ decision, firstName: 'Léa' });

    expect(container.querySelector('section').getAttribute('data-decision')).toBe(decision);
    expect(container.querySelector('h2').textContent).toBe(title);
    expect(container.querySelector('p').textContent).toBe(text);
  });

  it.each([null, '', undefined])('leads back to the queue without a next proposal (%j)', (nextId) => {
    const { container } = renderDone({ decision: 'reject', firstName: 'Léa', nextId });

    expect(container.querySelector('a').textContent).toBe('Back to the queue');
    expect(container.querySelector('a').getAttribute('href')).toBe('/review');
  });

  it('reads an unknown decision as an approval', () => {
    const { container } = renderDone({ decision: 'toString' });

    expect(container.querySelector('h2').textContent).toBe('Published');
  });

  it.each([
    ['approve', 'It is live on the site. The author gets an email.'],
    ['ask_changes', 'The author gets your note by email, and the proposal moves to Changes requested.'],
    ['reject', 'The author gets your reason by email. The site does not change.']
  ])('names an author without a first name in a sentence that starts with a capital (%s)', (decision, text) => {
    const { container } = renderDone({ decision, firstName: '  ' });

    expect(container.querySelector('p').textContent).toBe(text);
  });
});
