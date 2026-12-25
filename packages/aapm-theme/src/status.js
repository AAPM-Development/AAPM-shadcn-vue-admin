// Keep the links usable without JavaScript. Never include the query string or hash in the path.
;(() => {
  const path = document.querySelector('[data-fill="path"]')
  if (path) {
    path.textContent = location.pathname
    try {
      path.textContent = decodeURI(location.pathname)
    }
    catch {
      // A malformed URL is a normal reason to reach this page.
    }
  }
  document.querySelector('[data-action="reload"]')?.addEventListener('click', (event) => {
    event.preventDefault()
    location.reload()
  })
  document.querySelector('[data-action="back"]')?.addEventListener('click', (event) => {
    if (history.length > 1 && document.referrer) {
      event.preventDefault()
      history.back()
    }
  })
  const clock = document.getElementById('clock')
  if (!clock)
    return
  const format = new Intl.DateTimeFormat('id-ID', {
    timeZone: 'Asia/Jakarta',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  })
  const tick = () => {
    clock.textContent = format.format(new Date()).replaceAll('.', ':')
  }
  let timer
  function syncClock() {
    clearInterval(timer)
    if (!document.hidden) {
      tick()
      timer = setInterval(tick, 1000)
    }
  }
  document.addEventListener('visibilitychange', syncClock)
  syncClock()
})()
