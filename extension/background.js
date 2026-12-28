const FORM_HOSTS = /^https:\/\/((job-boards|boards)\.greenhouse\.io|jobs\.lever\.co|jobs\.ashbyhq\.com|[\w-]+\.wd\d+\.myworkdayjobs\.com)\//
const key = tabId => `tab-${tabId}`

async function start({ packet, site }) {
  if (!FORM_HOSTS.test(packet.applyUrl)) return { ok: false }
  const { resume, ...rest } = packet
  // Kept once rather than per tab: session storage is limited to 10 MB.
  await chrome.storage.session.set({ resume })
  const tab = await chrome.tabs.create({ url: 'about:blank', active: false })
  await chrome.storage.session.set({ [key(tab.id)]: { ...rest, site } })
  await chrome.tabs.update(tab.id, { url: packet.applyUrl })
  return { ok: true }
}

async function packetFor(tabId) {
  const stored = await chrome.storage.session.get([key(tabId), 'resume'])
  const packet = stored[key(tabId)]
  return packet ? { ...packet, resume: stored.resume } : null
}

async function confirm(tabId) {
  const packet = await packetFor(tabId)
  if (!packet) return { ok: false }
  const res = await fetch(`${packet.site}/api/applications/confirm`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ applicationId: packet.applicationId, confirmToken: packet.confirmToken }),
  })
  if (res.ok) await chrome.storage.session.remove(key(tabId))
  return { ok: res.ok }
}

chrome.runtime.onMessage.addListener((msg, sender, reply) => {
  const tabId = sender.tab?.id
  const work = msg.type === 'start' ? start(msg) : msg.type === 'packet' ? packetFor(tabId) : msg.type === 'confirm' ? confirm(tabId) : null
  work?.then(reply, () => reply({ ok: false }))
  return !!work
})

chrome.tabs.onRemoved.addListener(tabId => chrome.storage.session.remove(key(tabId)))
