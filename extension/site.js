document.documentElement.dataset.jobswipeExtension = '1'

window.addEventListener('message', async event => {
  if (event.source !== window || event.origin !== location.origin || event.data?.type !== 'JOBSWIPE_APPLY') return
  const { applicationId } = event.data
  let ok = false
  try {
    const res = await fetch(`/api/applications/packet?id=${encodeURIComponent(applicationId)}`)
    if (res.ok) ok = (await chrome.runtime.sendMessage({ type: 'start', packet: await res.json(), site: location.origin }))?.ok === true
  } catch {}
  window.postMessage({ type: 'JOBSWIPE_RESULT', applicationId, ok }, location.origin)
})
