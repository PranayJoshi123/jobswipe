const sleep = ms => new Promise(r => setTimeout(r, ms))
const norm = s => (s || '').replace(/[*✱]/g, ' ').replace(/\s+/g, ' ').trim()
const visible = el => el.getClientRects().length > 0

function setValue(el, value) {
  const proto = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement : HTMLInputElement
  Object.getOwnPropertyDescriptor(proto.prototype, 'value').set.call(el, value)
  for (const type of ['input', 'change', 'blur']) el.dispatchEvent(new Event(type, { bubbles: true }))
}

function labelOf(el) {
  const byId = (el.getAttribute('aria-labelledby') || '').split(/\s+/).map(id => document.getElementById(id)?.textContent).join(' ')
  const own = el.getAttribute('aria-label') || byId.trim() || (el.id && document.querySelector(`label[for="${CSS.escape(el.id)}"]`)?.textContent)
  const group = el.closest('.application-question, [data-automation-id^="formField"], fieldset')
  return norm(own || group?.querySelector('.application-label, label, legend')?.textContent || el.placeholder || el.name)
}

function rules({ profile, answers, coverLetter }) {
  const [first, ...rest] = profile.name.trim().split(/\s+/)
  const a = answers || {}
  return [
    [/^(legal |given |preferred )?first name|^given name|^preferred name$/i, first],
    [/^(legal )?last name|^(surname|family name)/i, rest.join(' ')],
    [/^(full |your |legal )?name$|^full (legal )?name/i, profile.name],
    [/^e-?mail( address)?$/i, profile.email],
    [/^(mobile |cell )?phone( number)?$|^mobile( number)?$|^contact number$/i, profile.phone],
    [/linkedin/i, profile.linkedinUrl],
    [/github/i, profile.githubUrl],
    [/^current (company|employer|organi[sz]ation)( name)?$/i, profile.currentCompany],
    [/^current (job )?(title|role|designation)$/i, profile.currentRole],
    [/^(current )?location( \(city\))?$|^current city$|^where are you (currently )?(based|located)\??$/i, profile.location],
    [/notice period/i, a.noticePeriod],
    [/expected.{0,30}(ctc|salary|compensation|pay)|(salary|compensation) expectation/i, a.expectedCtc],
    [/current.{0,30}(ctc|salary|compensation)/i, a.currentCtc],
    [/^(total )?(years of )?(work |professional )?experience( \(?in years\)?)?\??$/i, String(profile.yearsOfExperience || '')],
    [/^cover letter$|^additional information$/i, coverLetter],
  ].filter(([, value]) => value)
}

const isCombo = el => el.getAttribute('role') === 'combobox'
const isFilled = el => {
  if (el.type === 'radio' || el.type === 'checkbox') return [...document.getElementsByName(el.name)].some(o => o.checked)
  if (isCombo(el)) return !!el.value || !!el.closest('.select__control')?.querySelector('.select__single-value, .select__multi-value')
  return !!el.value
}

async function chooseOption(el, text) {
  const wanted = text.toLowerCase()
  el.focus()
  // Tabs in the background get no focus events from the browser, and these dropdowns won't open without one.
  el.dispatchEvent(new FocusEvent('focusin', { bubbles: true }))
  await sleep(200)
  for (const type of ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'click']) {
    el.dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true, button: 0 }))
  }
  await sleep(300)
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(el, text)
  el.dispatchEvent(new Event('input', { bubbles: true }))
  for (let i = 0; i < 28; i++) {
    await sleep(250)
    const list = document.getElementById(el.getAttribute('aria-controls') || '') || document
    const option = [...list.querySelectorAll('[role="option"]')].filter(visible).find(o => norm(o.textContent).toLowerCase().startsWith(wanted))
    if (option) {
      option.click()
      await sleep(150)
      el.dispatchEvent(new FocusEvent('focusout', { bubbles: true }))
      return
    }
  }
  // Leave the field empty for the user instead of half-typed.
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(el, '')
  el.dispatchEvent(new Event('input', { bubbles: true }))
  el.dispatchEvent(new FocusEvent('focusout', { bubbles: true }))
  el.blur()
}

const resumeInput = () => {
  const inputs = [...document.querySelectorAll('input[type="file"]')]
  return inputs.find(i => /resume|cv/i.test(`${i.id} ${i.name} ${i.dataset.automationId || ''}`)) || (inputs.length === 1 ? inputs[0] : null)
}

async function attachResume({ resume }) {
  if (!resume) return false
  const shown = () => document.body.innerText.toLowerCase().includes(resume.filename.toLowerCase())
  const bytes = Uint8Array.from(atob(resume.base64), c => c.charCodeAt(0))
  // The form ignores the file if its scripts aren't running yet, so repeat until it displays the filename.
  for (let attempt = 0; attempt < 4 && !shown(); attempt++) {
    const target = resumeInput()
    if (!target) break
    const files = new DataTransfer()
    files.items.add(new File([bytes], resume.filename, { type: resume.mime }))
    target.files = files.files
    target.dispatchEvent(new Event('input', { bubbles: true }))
    target.dispatchEvent(new Event('change', { bubbles: true }))
    for (let i = 0; i < 8 && !shown(); i++) await sleep(500)
  }
  // Some forms swap the file input for a progress bar until the upload is done.
  for (let i = 0; i < 30 && !shown() && document.querySelector('[role="progressbar"]'); i++) await sleep(500)
  return shown()
}

const FIELDS = 'input:not([type="hidden"]):not([type="file"]):not([type="submit"]):not([type="button"]), textarea, select'
const formFields = () => [...document.querySelectorAll(FIELDS)].filter(el => (visible(el) || el.type === 'radio') && !el.closest('#jobswipe-panel') && el.getAttribute('aria-hidden') !== 'true')

async function fill(packet) {
  for (const el of formFields()) {
    if (['radio', 'checkbox'].includes(el.type) || el instanceof HTMLSelectElement || isFilled(el)) continue
    const label = labelOf(el)
    if (isCombo(el)) {
      const [city, ...rest] = packet.profile.location.split(',').map(s => s.trim())
      if (/^country/i.test(label) && rest.length) await chooseOption(el, rest[rest.length - 1])
      else if (/^(current )?location/i.test(label) && city) await chooseOption(el, city)
      continue
    }
    const rule = rules(packet).find(([pattern]) => pattern.test(label))
    if (rule) setValue(el, rule[1])
  }
}

function missing() {
  const seen = new Set()
  return formFields().filter(el => {
    const required = el.required || el.getAttribute('aria-required') === 'true'
    if (!required || isFilled(el)) return false
    const id = el.name || el.id
    return !seen.has(id) && seen.add(id)
  })
}

function panel(packet) {
  document.getElementById('jobswipe-panel')?.remove()
  const host = document.createElement('div')
  host.id = 'jobswipe-panel'
  host.style.cssText = 'position:fixed;right:16px;bottom:16px;z-index:2147483647'
  const root = host.attachShadow({ mode: 'closed' })
  root.innerHTML = `<style>
    div{font:14px system-ui;background:#111827;color:#f8fafc;width:290px;padding:14px;border-radius:14px;box-shadow:0 10px 40px #0008}
    b{display:block;margin-bottom:6px} p{margin:0 0 8px;color:#cbd5e1;font-size:13px}
    button{all:unset;cursor:pointer;display:block;color:#c4b5fd;font-size:13px;padding:3px 0;max-width:260px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    button.main{background:#7c3aed;color:#fff;border-radius:8px;padding:7px 12px;margin-top:8px;font-weight:600}
  </style><div><b></b><p></p><section></section><button class="main">Fill again</button></div>`
  const show = (title, text, items = []) => {
    root.querySelector('b').textContent = title
    root.querySelector('p').textContent = text
    root.querySelector('section').replaceChildren(...items.slice(0, 8).map(el => {
      const b = document.createElement('button')
      b.textContent = `→ ${labelOf(el)}`
      b.onclick = () => { el.scrollIntoView({ block: 'center', behavior: 'smooth' }); el.focus() }
      return b
    }))
  }
  root.querySelector('.main').onclick = () => run(packet, show)
  const mount = () => { if (!host.isConnected) document.documentElement.append(host) }
  mount()
  // Some forms rebuild the whole page and drop anything they didn't create.
  setInterval(mount, 1000)
  return { show, hideFill: () => root.querySelector('.main').remove() }
}

async function run(packet, show) {
  show('JobSwipe', 'Filling in this form…')
  const attached = await attachResume(packet)
  // Some forms read the resume and overwrite fields, so give that a moment first.
  if (attached) await sleep(2500)
  await fill(packet)
  const update = () => {
    const left = missing()
    show(left.length ? `${left.length} required question${left.length > 1 ? 's' : ''} left for you` : 'Ready to submit',
      `${attached ? '' : 'Attach your resume yourself on this form. '}Check the answers, then press the company's Submit button.`, left)
  }
  update()
  document.addEventListener('change', () => setTimeout(update, 200))
}

const CONFIRMED = /thank(s| you) for (applying|your application)|application (has been |was )?(successfully )?(submitted|received)/i
let formSeen = false
function isConfirmed() {
  if (/\/(confirmation|thanks)\b/.test(location.pathname)) return true
  const form = document.querySelector('input[type="email"], input[type="file"], #email, [data-automation-id^="formField"]')
  // Only trust the wording after the form was on screen: closed postings use similar phrases.
  if (form) formSeen = true
  return formSeen && !form && CONFIRMED.test(document.body.innerText)
}

// The part of the apply link that identifies the job, so a stray visit elsewhere on the same site is never filled.
function jobKey(url) {
  const u = new URL(url)
  return u.searchParams.get('token') || (u.hostname.endsWith('myworkdayjobs.com') ? u.pathname.match(/_([^/_]+)\/apply/)?.[1] : u.pathname.split('/')[2])
}

// Forms set up their file uploader with late requests, so wait until nothing new has loaded for two seconds.
async function pageSettled() {
  let count = -1
  let quiet = 0
  for (let i = 0; i < 30 && quiet < 4; i++) {
    const now = performance.getEntriesByType('resource').length
    quiet = document.readyState === 'complete' && now === count ? quiet + 1 : 0
    count = now
    await sleep(500)
  }
}

async function main() {
  const packet = await chrome.runtime.sendMessage({ type: 'packet' })
  if (!packet?.applyUrl || new URL(packet.applyUrl).hostname !== location.hostname) return
  const id = jobKey(packet.applyUrl)
  if (!id || !location.href.includes(id)) return

  let ui
  const watch = setInterval(async () => {
    if (!isConfirmed()) return
    clearInterval(watch)
    const { ok } = await chrome.runtime.sendMessage({ type: 'confirm' })
    ui ??= panel(packet)
    ui.hideFill()
    ui.show('Application submitted', ok ? 'Marked as applied in JobSwipe.' : 'We could not update JobSwipe. Please mark it as applied there.')
  }, 1000)

  // Adding to the page while it is still starting up makes some forms reload themselves.
  await pageSettled()
  if (isConfirmed()) return
  ui = panel(packet)

  for (let i = 0; i < 40 && !document.querySelector('input[type="file"], input[type="email"], #email'); i++) await sleep(500)
  if (isConfirmed()) return
  if (packet.atsType === 'workday' && !document.querySelector('input[type="file"], [data-automation-id^="formField"]')) {
    ui.show('Sign in to continue', `${packet.company} uses Workday, which needs an account. Sign in, then press "Fill again" on each page.`)
    return
  }
  await run(packet, ui.show)
}

main()
