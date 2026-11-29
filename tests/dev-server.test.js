const test = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const { createDevServer } = require('../tools/dev-server');
test('dev server serves application resources and rejects private/missing paths', async () => {
  const server = createDevServer();
  server.listen(0, '127.0.0.1'); await once(server, 'listening');
  const base = `http://127.0.0.1:${server.address().port}`;
  try {
    for (const [url, type] of [['/', 'text/html'], ['/city.html', 'text/html'], ['/compare.html', 'text/html'], ['/ml.html', 'text/html'],
      ['/src/ml/report.js', 'text/javascript'], ['/assets/ml/report.json', 'application/json'],
      ['/src/adas/sim.js', 'text/javascript'], ['/src/city/city.css', 'text/css'], ['/assets/city-assets.json', 'application/json'],
      ['/assets/models/sedan.glb', 'model/gltf-binary']]) {
      const response = await fetch(base + url);
      assert.equal(response.status, 200, url); assert.ok(response.headers.get('content-type').startsWith(type)); await response.arrayBuffer();
    }
    for (const url of ['/package.json', '/datasets/v1/manifest.json', '/.git/config', '/src/missing.js', '/assets/%2e%2e%5cpackage.json']) {
      const response = await fetch(base + url); assert.ok([403,404].includes(response.status), url); await response.text();
    }
    const head = await fetch(base+'/city.html', {method:'HEAD'}); assert.equal(head.status,200); assert.equal(await head.text(),'');
    const post = await fetch(base+'/', {method:'POST'}); assert.equal(post.status,405); await post.text();
  } finally { server.closeAllConnections(); await new Promise(resolve => server.close(resolve)); }
});
