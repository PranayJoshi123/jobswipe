// The extension's content script marks the page, then answers over window messages.
export function sendToExtension(applicationId: string): Promise<boolean> {
  if (!document.documentElement.dataset.jobswipeExtension) return Promise.resolve(false)
  return new Promise(resolve => {
    const done = (ok: boolean) => {
      clearTimeout(timer)
      window.removeEventListener('message', listen)
      resolve(ok)
    }
    const listen = (e: MessageEvent) => {
      if (e.source === window && e.data?.type === 'JOBSWIPE_RESULT' && e.data.applicationId === applicationId) done(e.data.ok === true)
    }
    const timer = setTimeout(() => done(false), 15000)
    window.addEventListener('message', listen)
    window.postMessage({ type: 'JOBSWIPE_APPLY', applicationId }, window.location.origin)
  })
}
