/**
 * Computes the `pathSegmentsToKeep` value for the spa-github-pages 404 redirect
 * script based on the configured Vite `base` path.
 *
 * Examples:
 * - '/' -> 0
 * - '/kontur-engineering/' -> 1
 * - '/a/b/' -> 2
 */
export function computePathSegmentsToKeep(basePath: string): number {
  const normalized = basePath.trim();
  if (!normalized || normalized === '/' || normalized === './') {
    return 0;
  }

  return normalized
    .split('/')
    .map((segment) => segment.trim())
    .filter((segment) => segment.length > 0 && segment !== '.').length;
}

/**
 * Generates a GitHub Pages SPA 404.html document that redirects deep links
 * back to index.html while preserving pathname, query string, and hash.
 */
export function createSpa404Html(basePath: string): string {
  const pathSegmentsToKeep = computePathSegmentsToKeep(basePath);

  return `<!DOCTYPE html>
<html lang="ru">
  <head>
    <meta charset="utf-8" />
    <title>КОНТУР ИНЖИНИРИНГ — Переадресация</title>
    <style>
      html, body { background-color: #0A0D12; color: #F1F5F9; margin: 0; }
    </style>
    <script type="text/javascript">
      // Single Page Apps for GitHub Pages
      // https://github.com/rafgraph/spa-github-pages
      var pathSegmentsToKeep = ${pathSegmentsToKeep};

      var l = window.location;
      l.replace(
        l.protocol + '//' + l.hostname + (l.port ? ':' + l.port : '') +
        l.pathname.split('/').slice(0, 1 + pathSegmentsToKeep).join('/') + '/?/' +
        l.pathname.slice(1).split('/').slice(pathSegmentsToKeep).join('/').replace(/&/g, '~and~') +
        (l.search ? '&' + l.search.slice(1).replace(/&/g, '~and~') : '') +
        l.hash
      );
    </script>
  </head>
  <body></body>
</html>
`;
}
