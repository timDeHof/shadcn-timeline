import { viewport } from '../metadata';

it('allows pinch zoom (WCAG 1.4.4)', () => {
  expect(viewport.userScalable).not.toBe(false);
  expect(viewport.maximumScale).toBeUndefined();
});
