const search = document.querySelector('#cari')
const recipes = [...document.querySelectorAll('[data-recipe]')]
const groups = [...document.querySelectorAll('[data-recipe-group]')]
const count = document.querySelector('[data-search-result]')
const empty = document.querySelector('[data-no-results]')
const theme = document.querySelector('[data-theme-switch]')
const feedback = document.querySelector('[data-copy-status]')

function filter() {
  const words = search.value.toLowerCase().trim().split(/\s+/).filter(Boolean)
  let visible = 0
  for (const recipe of recipes) {
    recipe.hidden = !words.every(word => recipe.dataset.recipe.toLowerCase().includes(word))
    if (!recipe.hidden)
      visible++
  }
  for (const group of groups) {
    group.hidden = !group.querySelector('[data-recipe]:not([hidden])')
    const heading = group.getAttribute('aria-labelledby')
    const link = document.querySelector(`[data-group-link][href="#${heading}"]`)
    link.hidden = group.hidden
  }
  count.textContent = `${visible} dari ${recipes.length} komponen`
  empty.hidden = visible !== 0
}

search.closest('[data-search]').hidden = false
search.addEventListener('input', filter)
search.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && search.value) {
    search.value = ''
    filter()
  }
})

theme.hidden = false
function setTheme(dark) {
  document.documentElement.dataset.theme = dark ? 'dark' : 'light'
  theme.setAttribute('aria-pressed', String(dark))
}
setTheme(window.matchMedia('(prefers-color-scheme: dark)').matches)
theme.addEventListener('click', () => setTheme(theme.getAttribute('aria-pressed') !== 'true'))

for (const button of document.querySelectorAll('[data-copy-source]')) {
  button.hidden = false
  button.addEventListener('click', async () => {
    const code = button.closest('details').querySelector('code')
    try {
      await navigator.clipboard.writeText(code.textContent)
      feedback.textContent = 'Kode tersalin.'
      button.textContent = 'Tersalin'
    }
    catch {
      const selection = window.getSelection()
      if (selection) {
        const range = document.createRange()
        range.selectNodeContents(code)
        selection.removeAllRanges()
        selection.addRange(range)
      }
      button.textContent = 'Salin manual'
      feedback.textContent = 'Clipboard tidak tersedia. Pilih kode dan salin manual atau unduh berkas HTML.'
    }
  })
}
