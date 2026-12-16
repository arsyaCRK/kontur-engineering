import { describe, expect, it } from 'vitest';
import { computePathSegmentsToKeep, createSpa404Html } from '../spa404';

describe('GitHub Pages SPA 404 generator', () => {
  it('computes pathSegmentsToKeep accurately for root and nested base paths', () => {
    expect(computePathSegmentsToKeep('/')).toBe(0);
    expect(computePathSegmentsToKeep('')).toBe(0);
    expect(computePathSegmentsToKeep('./')).toBe(0);
    expect(computePathSegmentsToKeep('/kontur-engineering/')).toBe(1);
    expect(computePathSegmentsToKeep('/kontur-engineering')).toBe(1);
    expect(computePathSegmentsToKeep('/a/b/')).toBe(2);
  });

  it('embeds exact pathSegmentsToKeep in generated 404.html', () => {
    const rootHtml = createSpa404Html('/');
    expect(rootHtml).toContain('var pathSegmentsToKeep = 0;');
    expect(rootHtml).toContain('window.location');

    const projectHtml = createSpa404Html('/kontur-engineering/');
    expect(projectHtml).toContain('var pathSegmentsToKeep = 1;');
    expect(projectHtml).toContain('~and~');
  });
});
