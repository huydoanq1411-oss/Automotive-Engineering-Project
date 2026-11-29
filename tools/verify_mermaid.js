async page => {
  const response = await page.request.get('http://127.0.0.1:8765/docs/diagrams.md');
  const source = await response.text();
  const blocks = [...source.matchAll(/```mermaid\n([\s\S]*?)```/g)].map(match => match[1]);
  await page.goto('about:blank');
  await page.addScriptTag({ url: 'https://cdn.jsdelivr.net/npm/mermaid@11.12.0/dist/mermaid.min.js' });
  const result = await page.evaluate(async blocks => {
    mermaid.initialize({ startOnLoad: false, securityLevel: 'strict' });
    const results = [];
    for (const [index, text] of blocks.entries()) {
      await mermaid.parse(text);
      const rendered = await mermaid.render(`diagram-${index}`, text);
      results.push({ diagram: index + 1, parsed: true, rendered: rendered.svg.includes('<svg') });
    }
    return results;
  }, blocks);
  if (result.length !== 4 || result.some(item => !item.rendered)) throw new Error('Sơ đồ chưa đủ hoặc không render được');
  return result;
}
