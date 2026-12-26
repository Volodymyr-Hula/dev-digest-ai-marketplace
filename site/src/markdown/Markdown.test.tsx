import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { Markdown } from './Markdown';

afterEach(cleanup);

test('a link inside the document scrolls to its heading and leaves the route alone', () => {
  const scroll = vi.fn();
  Element.prototype.scrollIntoView = scroll;
  window.location.hash = '#/plugin/app';
  render(<Markdown text={'[go](#the-part)\n\n## The part\n'} path="a.md" repository="https://github.com/a/b" commit="c" />);
  const notPrevented = fireEvent.click(screen.getByRole('link', { name: 'go' }));
  expect(notPrevented).toBe(false);
  expect(scroll).toHaveBeenCalledOnce();
  expect(document.activeElement?.textContent).toBe('The part');
  expect(window.location.hash).toBe('#/plugin/app');
});
