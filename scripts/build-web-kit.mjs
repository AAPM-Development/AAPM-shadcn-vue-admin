const groups = { application: 'Kerangka dan pola aplikasi', forms: 'Aksi dan formulir', data: 'Konten dan data', navigation: 'Navigasi', feedback: 'Status dan overlay' }
const escapeHtml = value => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')

export function buildWebKit(read) {
  const prefix = 'packages/aapm-theme/src'
  const manifest = read(`${prefix}/web/recipes.json`)
  const recipes = JSON.parse(manifest)
  const files = { 'web/recipes.json': manifest }
  const cards = new Map(Object.keys(groups).map(category => [category, []]))
  for (const { id, title, description, guidance, category, runtime, wide } of recipes) {
    if (!/^[a-z][a-z0-9-]*$/.test(id) || Object.hasOwn(files, `web/${id}.html`) || id === 'index' || !cards.has(category))
      throw new Error(`Invalid or duplicate web recipe: ${id} (${category})`)
    const html = read(`${prefix}/web/${id}.html`)
    files[`web/${id}.html`] = html
    cards.get(category).push(`<article id="web-${id}" class="kit-card"${wide ? ' data-wide' : ''} data-recipe="${escapeHtml(`${id} ${title} ${description} ${groups[category]}`)}" aria-labelledby="title-${id}">
  <div class="kit-card-title">
    <h3 id="title-${id}" translate="no">${escapeHtml(title)}</h3>
    <span class="kit-meta">${runtime ? 'HTML + JS' : 'HTML/CSS'}</span>
  </div>
  <p class="kit-note">${escapeHtml(description)}</p>
  <div class="kit-demo">
${html.trim()}
  </div>
  <details class="kit-source">
    <summary>Kode dan panduan</summary>
    <p>${escapeHtml(guidance)}</p>
    <div class="aapm-web-actions">
      <button type="button" class="aapm-web-button" data-variant="outline" data-copy-source hidden aria-label="Salin HTML ${escapeHtml(title)}">Salin HTML</button>
      <a href="${id}.html" download class="kit-link" aria-label="Unduh HTML ${escapeHtml(title)}">Unduh .html</a>
    </div>
    <pre tabindex="0" aria-label="Kode HTML ${escapeHtml(title)}" translate="no"><code>${escapeHtml(html.trim())}</code></pre>
  </details>
</article>`)
  }
  const links = Object.entries(groups).map(([id, label]) => `<a class="aapm-web-button" data-variant="outline" href="#group-${id}" data-group-link>${label}</a>`)
  const sections = Object.entries(groups).map(([id, label]) => `<section data-recipe-group aria-labelledby="group-${id}">
    <h3 class="kit-group-title" id="group-${id}">${label}</h3>
    <div class="kit-grid">${cards.get(id).join('\n')}</div>
  </section>`)
  files['web/catalog.css'] = read(`${prefix}/web-catalog.css`)
  files['web/catalog.js'] = read(`${prefix}/web-catalog.js`)
  files['web/index.html'] = read(`${prefix}/web-catalog.html`)
    .replaceAll('<!-- count -->', String(recipes.length))
    .replace('<!-- groups -->', () => links.join('\n        '))
    .replace('<!-- recipes -->', () => sections.join('\n'))
  return files
}
