'use strict'
const $ = (s) => document.querySelector(s)
const dlg = $('dialog')
const paths = {
  heart: 'M12 21 3 12C-2 4 7 0 12 6 17 0 26 4 21 12Z',
  calendar: 'M4 5h16v16H4zM8 3v5m8-5v5M4 11h16M8 15h2m4 0h2',
  compare: 'M3 5h7v14H3zM14 5h7v14h-7z',
  globe: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M2 12h20M12 2Q4 12 12 22Q20 12 12 2',
  search: 'M17 10A7 7 0 1 1 3 10a7 7 0 1 1 14 0m-2 5 6 6',
  down: 'm6 9 6 6 6-6',
  more: 'M3 7h3m5 0h10M3 17h10m5 0h3M11 7a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0M18 17a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0',
  sort: 'M7 20V4L3 8m14-4v16l4-4',
  map: 'M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2zM9 3v16M15 5v16',
  list: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  train: 'M5 17V6Q5 3 12 3T19 6V17H5ZM5 11H19M9 14h.2M15 14h.2M8 17l-3 4m11-4 3 4M12 4v7',
  bed: 'M2 19V9m20 10v-5Q22 12 20 12H4Q2 12 2 14v3h20M5 12V6h14v6M12 8v4',
  bath: 'M2 12h20M4 12q0 7 4 7h8q4 0 4-7M6 12V6q0-5 5-2l1 1m-2 2 4-4M8 19v2m8-2v2',
  size: 'M9 4H4v5m11-5h5v5M4 15v5h5m6 0h5v-5M8 16l8-8',
  plus: 'M4 12h16M12 4v16',
  minus: 'M4 12h16',
  close: 'M5 5l14 14M5 19 19 5',
  center: 'M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0M12 1v5m0 12v5M1 12h5m12 0h5M11 12h2',
  expand: 'M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6',
  check: 'm4 12 5 5 11-11',
  pin: 'M20 10q0 5-8 12Q4 15 4 10a8 8 0 1 1 16 0M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
}
const icon = (k) => `<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${paths[k]}"/></svg>`
const locales = ['zh-Hant', 'en', 'ja']
const translate = (s) => s.split('|')[lang]
const t = (k) => translate(words[k])
const key = 'nook.20261231.'
const home = (id) => homes.find((h) => h.id === Number(id))
// Sale prices in units of 10,000 still need to distinguish individual NT dollars.
const num = new Intl.NumberFormat('en-US', { maximumFractionDigits: 4 }).format
const name = (h) => translate(h.name)
const district = (h) => translate(districts[h.d])
const station = (h) => translate(stations[h.spot])
const addresses = (h) => {
  const areas = districts[h.d].split('|')
  return stations[h.spot].split('|').map((s, i) => areas[i] + ' · ' + s + ['站', '', '駅'][i])
}
const money = (p, sale) => (sale && lang !== 1 ? num(p / 10000) + t('ten') : num(p))
const price = (h) =>
  `<strong>NT$ ${money(h.price, h.sale)}</strong>${h.sale ? '' : `<small>${t('mo')}</small>`}`
const photo = (h) => `<img src="images/${h.photo}.webp" alt="${name(h)} · ${t('image')}">`
const options = (items, value) =>
  items
    .map(
      ([k, v]) => `<option value="${k}" ${String(k) === String(value) ? 'selected' : ''}>${v}</option>`,
    )
    .join('')
const button = (act, label, cls = '', id = '', attrs = '') =>
  `<button class="${cls}" data-act="${act}" data-id="${id}" ${attrs}>${label}</button>`
const ib = (k, id = '', label = k) =>
  button(k, icon(k), 'icon', id, `title="${t(label)}" aria-label="${t(label)}"`)
const clean = () => ({ q: '', d: '', min: 0, max: 0, beds: 0, walk: 0, size: 0, tags: [] })
let lang = 0,
  state = { saved: [], compare: [], visits: [] },
  visibleVisitCount = 0,
  sale = false,
  saved = false,
  f = clean(),
  sort = 'rec',
  zoom = 1,
  view = 'split',
  modal = '',
  item,
  original,
  returnFocus,
  noticeTimer
const times = ['10:00', '13:00', '15:00', '17:00']
function today(n = 0) {
  return new Date(Date.now() + 28800000 + n * 86400000).toISOString().slice(0, 10)
}
const slots = () => Array.from({ length: 14 }, (_, i) => today(i + 1))
const upcoming = (v) => Date.parse(v.date + 'T' + v.time + ':00+08:00') > Date.now()
const active = () =>
  state.visits.filter(upcoming).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))
const visit = (id) => active().find((v) => v.id === id)
const equal = (a, b) => a?.token === b?.token
function read() {
  const data = JSON.parse(localStorage.getItem(key + 'data') || 'null')
  if (data === null) return { saved: [], compare: [], visits: [] }
  for (const k of ['saved', 'compare']) if (!data[k].every((id) => home(id)?.id === id)) throw Error()
  if (
    !data.visits.every(
      (v) =>
        Number.isInteger(v.id) &&
        home(v.id)?.id === v.id &&
        times.includes(v.time) &&
        /^\d{4}-\d\d-\d\d$/.test(v.date) &&
        typeof v.token === 'string',
    )
  )
    throw Error()
  return data
}
function warn() {
  $('#warning').hidden = false
  $('#warning').textContent = t('error')
  if (dlg.open) fail('error')
}
function refresh() {
  try {
    state = read()
    $('#warning').hidden = true
  } catch {
    warn()
  }
}
function fail(k) {
  if (dlg.open) {
    $('.feedback').textContent = t(k)
    $('.feedback').scrollIntoView({ block: 'nearest' })
  } else message(k)
}
function message(k) {
  clearTimeout(noticeTimer)
  $('#notice').textContent = t(k)
  noticeTimer = setTimeout(() => ($('#notice').textContent = ''), 3200)
}
// Re-read under the same exclusive lock in every tab. Never show a successful write before setItem.
async function change(edit, done) {
  const current = dlg.querySelector('h2')
  function save() {
    const next = read()
    next.visits = next.visits.filter(upcoming)
    const reason = edit(next)
    if (reason) {
      refresh()
      render()
      if (current === dlg.querySelector('h2')) fail(reason)
      return
    }
    localStorage.setItem(key + 'data', JSON.stringify(next))
    state = next
    $('#warning').hidden = true
    render()
    if (current === dlg.querySelector('h2')) done?.()
  }
  try {
    if (navigator.locks) await navigator.locks.request(key, save)
    else save()
  } catch {
    warn()
  }
}
function toggle(k, h) {
  const added = state[k].includes(h.id)
  change(
    (next) => {
      if (added) next[k] = next[k].filter((x) => x !== h.id)
      else if (!next[k].includes(h.id)) {
        if (k === 'compare' && next[k].length >= 3) return 'limit'
        next[k].push(h.id)
      }
    },
    () => {
      if (modal === 'compare') show('compare')
      else if (modal === 'details') show('details', h)
    },
  )
}
function header() {
  visibleVisitCount = active().length
  const nav = (k, i, selected, n) =>
    button(k, (i ? icon(i) : '') + t(k) + (n ? `<b>${n}</b>` : ''), selected ? 'active' : '')
  $('header').innerHTML =
    `<a class="skip" href="#list">${t('skip')}</a><button class="brand" data-act="explore" data-id="home"><img src="mark.svg" alt="">Nook</button><span class="demo">${t('sample')}</span>
 <nav>${nav('explore', '', !saved)}${nav('saved', 'heart', saved, state.saved.length)}${nav('visits', 'calendar', false, visibleVisitCount)}</nav>
 <div class="actions">${button('compare', icon('compare') + t('compare') + `<b>${state.compare.length}</b>`, 'outline')}
 <label class="language">${icon('globe')}${['繁中', 'EN', '日本語'][lang]}${icon('down')}<select id="language" aria-label="${t('lang')}">${options(
   [
     [0, '繁體中文'],
     [1, 'English'],
     [2, '日本語'],
   ],
   lang,
 )}</select></label></div>`
}
function priceLabel() {
  if (!f.max && !f.min) return t('price')
  const from = f.min ? money(f.min, sale) : '0'
  const to = f.max ? money(f.max, sale) : '∞'
  return `<span class="range">${from}–${to}</span><span class="compact">${t('price')} ✓</span>`
}
function filterBar() {
  const drop = (k, v, opts, label) =>
    `<label class="drop ${v ? 'chosen' : ''}">${v ? opts.find(([id]) => id == v)[1] : t(label)}${icon('down')}<select id="${k}" aria-label="${t(label)}">${options([['', t('all')], ...opts], v)}</select></label>`
  const extra = f.tags.length + !!f.size + !!f.walk
  $('#filters').hidden = saved
  $('#filters').innerHTML =
    `<div class="segment">${['rent', 'buy'].map((k, i) => button(k, t(k), sale === !!i ? 'selected' : '', '', `aria-pressed="${sale === !!i}"`)).join('')}</div>
 <label class="search">${icon('search')}<input id="query" type="search" autocomplete="off" placeholder="${t('search')}" aria-label="${t('search')}"></label>
 ${drop(
   'district',
   f.d,
   districts.map((d, i) => [String(i + 1), translate(d)]),
   'district',
 )}
 ${button('price', priceLabel() + icon('down'), 'drop cost ' + (f.max || f.min ? 'chosen' : ''))}
 ${drop(
   'beds',
   f.beds,
   [1, 2, 3, 4].map((i) => [i, i + (i === 4 ? '+' : '') + ' ' + t('bed')]),
   'beds',
 )}
 ${button('more', icon('more') + t('more') + (extra ? ' (' + extra + ')' : ''), 'drop ' + (extra ? 'chosen' : ''))}
 ${button('reset', t('reset'), 'reset')}`
  $('#query').value = f.q
}
const norm = (s) =>
  s
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[\s’'・·]/g, '')
    .replaceAll('臺', '台')
const searchText = new Map(homes.map((h) => [h.id, norm([h.name, ...addresses(h)].join('|'))]))
function results() {
  if (saved) return state.saved.map(home)
  const query = norm(f.q)
  const matches = homes.filter(
    (h) =>
      h.sale === sale &&
      (!f.d || h.d + 1 == f.d) &&
      h.price >= f.min &&
      (!f.max || h.price <= f.max) &&
      (!f.beds || Math.min(h.beds, 4) === f.beds) &&
      (!f.walk || h.walk <= f.walk) &&
      h.size >= f.size &&
      f.tags.every((k) => h.tags.includes(k)) &&
      searchText.get(h.id).includes(query),
  )
  const by = {
    low: (a, b) => a.price - b.price,
    high: (a, b) => b.price - a.price,
    large: (a, b) => b.size - a.size,
    near: (a, b) => a.walk - b.walk,
  }
  return sort === 'rec' ? matches : matches.sort(by[sort])
}
function heart(h) {
  const on = state.saved.includes(h.id)
  return button(
    'heart',
    icon('heart'),
    'heart icon ' + (on ? 'liked' : ''),
    h.id,
    `aria-label="${t(on ? 'unsave' : 'save')} ${name(h)}" aria-pressed="${on}"`,
  )
}
function compare(h) {
  const on = state.compare.includes(h.id)
  return button(
    'toggle',
    icon(on ? 'check' : 'compare') + t(on ? 'added' : 'add'),
    'toggle ' + (on ? 'chosen' : ''),
    h.id,
    `aria-label="${t(on ? 'remove' : 'add')} ${name(h)}" aria-pressed="${on}"`,
  )
}
const stats = (h) =>
  `<div class="stats">${[
    ['bed', h.beds],
    ['bath', h.baths],
    ['size', h.size],
  ]
    .map(([k, v]) => `<span>${icon(k)}${v} ${t(k === 'size' ? 'ping' : k)}</span>`)
    .join('')}</div>`
function card(h) {
  return `<article data-home="${h.id}"><div class="photo">${photo(h)}<span class="badge">${icon('train')}${h.walk} ${t('min')}</span>${heart(h)}</div>
 <div class="desc"><div class="row"><div class="price">${price(h)}</div>${compare(h)}</div>
 <h2><a href="#home/${h.id}">${name(h)}</a></h2>
 <div class="address">${icon('pin')}${addresses(h)[lang]}</div>
 ${stats(h)}</div></article>`
}
const blank = (a, b, i, heading = 'h2') =>
  `<div class="empty">${icon(i)}<${heading}>${t(a)}</${heading}><p>${t(b)}</p>${button(a === 'empty' ? 'reset' : 'explore', t(a === 'empty' ? 'clear' : 'explore'), 'primary')}</div>`
function listings() {
  const list = results()
  $('#heading').innerHTML =
    `<div class="summary"><h1 id="title">${t(saved ? 'saved' : sale ? 'saleTitle' : 'rentTitle')}</h1><span role="status">${list.length} ${t('count')}</span></div>
 <div class="sorting">${
   saved
     ? ''
     : `<label>${icon('sort')}${t(sort)}<select id="sort" aria-label="${t('sort')}">${options(
         ['rec', 'low', 'high', 'large', 'near'].map((k) => [k, t(k)]),
         sort,
       )}</select></label>`
 }
 ${saved ? '' : button('map', icon('map') + t('map'), 'switch')}</div>`
  $('#cards').innerHTML = list.length
    ? list.map(card).join('')
    : saved
      ? blank('noSaved', 'heart', 'heart')
      : blank('empty', 'try', 'search')
  $('footer').textContent = t('demo')
  document.body.dataset.view = saved ? 'list' : view
  if (!saved) drawMap(list)
}
function render() {
  const focus = document.activeElement
  document.documentElement.lang = locales[lang]
  document.title = 'Nook · ' + t(saved ? 'saved' : sale ? 'saleTitle' : 'rentTitle')
  header()
  filterBar()
  listings()
  if (!focus?.isConnected && !dlg.open) restore(focus)
}
function restore(el) {
  if (!el) return
  const { act, id } = el.dataset
  const target = el.isConnected
    ? el
    : el.id
      ? document.getElementById(el.id)
      : act
        ? document.querySelector(`[data-act="${act}"][data-id="${id || ''}"]`)
        : el.closest('article')
          ? document.querySelector(`[data-home="${el.closest('article').dataset.home}"] a`)
          : null
  ;(target || $('#list')).focus({ preventScroll: true })
}

const viewport = $('#viewport')
const canvas = $('#canvas')
function drawMap(list) {
  const labels = [
    [30, 30, districts[0]],
    [74, 35, districts[1]],
    [24, 59, districts[2]],
    [48, 64, districts[3]],
    [82, 58, districts[4]],
    [55, 70, '大安森林公園|Daan Park|大安森林公園'],
    [30, 47, '台北車站|Taipei Main|台北駅'],
    [73, 66, '台北 101|Taipei 101|台北101'],
    [48, 38, '南京復興|Nanjing Fuxing|南京復興'],
    [70, 9, '基隆河|Keelung River|基隆河'],
    [32, 85, '師大|NTNU|師範大学'],
    [70, 88, '六張犁|Liuzhangli|六張犁'],
  ]
  const pos = (x, y) => `style="left:${x}%;top:${y}%"`
  $('#map').setAttribute('aria-label', t('diagram'))
  viewport.setAttribute('aria-label', t('hint'))
  canvas.innerHTML =
    labels
      .map(
        ([x, y, s], i) =>
          `<span class="place ${i < 5 ? 'area' : i === 5 ? 'park' : i === 9 ? 'river' : ''}" ${pos(x, y)}>${translate(s)}</span>`,
      )
      .join('') +
    list
      .map((h) => {
        const [x, y] = points[h.spot]
        const value = h.sale && lang === 1 ? h.price / 1e6 + 'M' : money(h.price, h.sale)
        return button(
          'pin',
          value,
          'pin',
          h.id,
          `${pos(x, y)} aria-label="${name(h)} NT$ ${num(h.price)}"`,
        )
      })
      .join('')
  $('#tools').innerHTML = `<span class="legend">${icon('map')}${t('diagram')}</span>
 ${button('backList', icon('list') + t('list'), 'backList')}
 <div class="zooms">${ib('center')}${ib('plus')}${ib('minus')}</div>
 ${list.length ? '' : button('reset', t('clear'), 'primary mapClear')}`
  zoomState()
}
function zoomState() {
  canvas.style.width = canvas.style.height = zoom * 100 + '%'
  $('[data-act=plus]').disabled = zoom >= 2.5
  $('[data-act=minus]').disabled = zoom <= 1
}
function scale(k) {
  const x = (viewport.scrollLeft + viewport.clientWidth / 2) / zoom,
    y = (viewport.scrollTop + viewport.clientHeight / 2) / zoom
  zoom = k === 'center' ? 1 : Math.min(2.5, Math.max(1, zoom + (k === 'plus' ? 0.5 : -0.5)))
  zoomState()
  viewport.scrollTo(x * zoom - viewport.clientWidth / 2, y * zoom - viewport.clientHeight / 2)
}
let drag
viewport.onpointerdown = (e) => {
  if (e.pointerType !== 'mouse' || e.target.closest('button')) return
  viewport.setPointerCapture(e.pointerId)
  drag = [e.clientX + viewport.scrollLeft, e.clientY + viewport.scrollTop]
}
viewport.onpointermove = (e) => {
  if (drag) viewport.scrollTo(drag[0] - e.clientX, drag[1] - e.clientY)
}
viewport.onlostpointercapture = () => (drag = null)
for (const event of ['pointerover', 'focusin', 'pointerout', 'focusout'])
  document.addEventListener(event, (e) => {
    const card = e.target.closest('article,.pin')
    if (!card) return
    const id = card.dataset.home || card.dataset.id
    document
      .querySelectorAll(`[data-home="${id}"],.pin[data-id="${id}"]`)
      .forEach((el) => el.classList.toggle('highlight', event === 'pointerover' || event === 'focusin'))
  })
function moreForm() {
  const select = (k, values, suffix) =>
    `<label>${t(k)}<select name="${k}">${options([['0', t('all')], ...values.map((n) => [n, n + ' ' + suffix])], f[k])}</select></label>`
  return `<form id="moreForm">${select('size', [15, 20, 25, 30, 40], t('ping') + ' ' + t('above'))}${select('walk', [3, 5, 8], t('min') + ' ' + t('within'))}
 <fieldset><legend>${t('extras')}</legend>${['b', 'c', 'p'].map((k) => `<label class="choice"><input type="checkbox" name="tags" value="${k}" ${f.tags.includes(k) ? 'checked' : ''}>${t(k)}</label>`).join('')}</fieldset>
 <button class="primary">${t('apply')}</button></form>`
}
function priceForm() {
  return `<form id="priceForm" novalidate><div class="pair">${['min', 'max'].map((k) => `<label>${t(k === 'min' ? 'from' : 'to')} (NT$)<input inputmode="numeric" name="${k}" value="${f[k] || ''}" placeholder="${t('all')}"></label>`).join('')}</div><button class="primary">${t('apply')}</button></form>`
}
function details(h) {
  const v = visit(h.id)
  return `<div class="hero">${photo(h)}${heart(h)}</div><div class="row"><div class="price">${price(h)}</div>${compare(h)}</div>
 <p class="address">${icon('pin')}${district(h)} · ${station(h)} · ${t('walk')} ${h.walk} ${t('min')}</p>
 ${stats(h)}
 <div class="tags"><span>${t(h.sale ? 'buy' : 'rent')}</span><span>${h.floor}F</span>${[...h.tags].map((k) => `<span>${t(k)}</span>`).join('')}</div>
 <p>${t('unit')} · NT$ ${num(Math.round(h.price / h.size))}${h.sale ? '' : t('mo')}</p>
 <p class="note">${t('demo')}</p>
 ${v ? button('visits', icon('calendar') + v.date + ' ' + v.time + ' · ' + t('visits'), 'primary') : button('book', icon('calendar') + t('book'), 'primary', h.id)}`
}
function comparison() {
  const rows = state.compare.map(home)
  if (!rows.length) return blank('noCompare', 'pick', 'compare', 'h3')
  const fields = {
    price: (h) => price(h),
    district,
    station,
    walk: (h) => h.walk + ' ' + t('min'),
    beds: (h) => h.beds,
    bath: (h) => h.baths,
    size: (h) => h.size,
    unit: (h) => 'NT$ ' + num(Math.round(h.price / h.size)) + (h.sale ? '' : t('mo')),
    level: (h) => h.floor + 'F',
    extras: (h) => [...h.tags].map(t).join(' · ') || '—',
  }
  return `<p>${rows.length} / 3 · ${t('pick')}<span class="scrollHint" hidden> ↔ ${t('scroll')}</span></p><div class="tableWrap"  tabindex="0"><table><thead><tr><th>${t('compare')}</th>${rows.map((h) => `<th scope="col">${photo(h)}${button('pin', name(h), 'link', h.id)}<br>${t(h.sale ? 'buy' : 'rent')}</th>`).join('')}</tr></thead>
 <tbody>${Object.entries(fields)
   .map(
     ([k, get]) =>
       `<tr><th scope="row">${t(k)}</th>${rows.map((h) => `<td>${get(h)}</td>`).join('')}</tr>`,
   )
   .join('')}
 <tr><td></td>${rows.map((h) => `<td>${button('toggle', t('remove'), 'outline', h.id)}</td>`).join('')}</tr></tbody></table></div>`
}
function bookings() {
  const rows = active()
  if (!rows.length) return blank('noVisits', 'info', 'calendar', 'h3')
  return `<p>${t('tz')}</p>${rows
    .map(
      (
        v,
      ) => `<div class="booking">${photo(home(v.id))}<div>${button('pin', name(home(v.id)), 'link', v.id)}
 <p>${v.date} · ${v.time}</p><div class="pair">${button('move', t('move'), 'outline', v.id)}${button('cancel', t('cancel'), 'outline', v.id)}</div></div></div>`,
    )
    .join('')}`
}
function bookingForm(h) {
  return `<h3>${name(h)}</h3><p>${t('info')}</p>
 ${original ? `<p>${original.date} · ${original.time}</p>` : ''}
 <form id="bookForm" novalidate>
 <label>${t('date')}<select name="date">${options(
   slots().map((d) => [
     d,
     d +
       ' · ' +
       new Date(d + 'T12:00:00+08:00').toLocaleDateString(locales[lang], {
         weekday: 'short',
         timeZone: 'Asia/Taipei',
       }),
   ]),
   original?.date,
 )}</select></label>
 <fieldset><legend>${t('time')}</legend><div class="times">${times.map((time) => `<label class="choice"><input type="radio" name="time" value="${time}">${time}</label>`).join('')}</div></fieldset>
 <button class="primary">${t('confirm')}</button></form>`
}
function busy() {
  const date = $('#bookForm select').value
  for (const input of document.querySelectorAll('.times input')) {
    input.disabled = active().some((v) => v.date === date && v.time === input.value)
    if (input.disabled && input.checked) {
      input.checked = false
      fail('taken')
    }
  }
}
function show(k, h) {
  $('#notice').textContent = ''
  if (!dlg.open) returnFocus = document.activeElement
  modal = k
  item = h
  const title = k === 'details' ? name(h) : t(k === 'book' ? 'bookTitle' : k === 'cancel' ? 'sure' : k)
  const contents = {
    price: priceForm,
    more: moreForm,
    compare: comparison,
    visits: bookings,
    details: () => details(h),
    book: () => bookingForm(h),
    move: () => bookingForm(h),
    cancel: () =>
      `<p>${name(h)} · ${original.date} · ${original.time}</p><div class="pair">${button('visits', t('keep'), 'outline')}${button('confirmCancel', t('cancel'), 'primary', h.id)}</div>`,
    missing: () => t('demo'),
  }
  dlg.className = k === 'price' ? 'budget' : k
  dlg.innerHTML = `<div class="row"><h2 id="dialogTitle" tabindex="-1">${title}</h2>${ib('close')}</div>${contents[k]()}<div class="feedback" role="alert"></div>`
  if (!dlg.open) dlg.showModal()
  if ($('.tableWrap')) {
    const wrap = $('.tableWrap')
    $('.scrollHint').hidden = wrap.scrollWidth <= wrap.clientWidth
  }
  if ($('#bookForm')) busy()
  dlg.scrollTop = 0
  $('#dialogTitle').focus({ preventScroll: true })
}
function close() {
  if (!dlg.open) return
  dlg.close()
  modal = ''
  item = null
  original = null
  dlg.innerHTML = ''
  if (location.hash.startsWith('#home/'))
    history.replaceState(null, '', location.pathname + location.search)
  restore(returnFocus)
}
dlg.oncancel = (e) => {
  e.preventDefault()
  close()
}
dlg.onclick = (e) => {
  if (e.target !== dlg) return
  const r = dlg.getBoundingClientRect()
  if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) close()
}
function route() {
  if (location.hash.startsWith('#home/')) {
    const id = location.hash.slice(6)
    const h = /^[1-9]\d*$/.test(id) && home(id)
    show(h ? 'details' : 'missing', h)
  } else if (dlg.open) close()
}
window.onhashchange = route
function schedule(cancel, date, time) {
  const expected = original,
    h = item
  change(
    (next) => {
      const current = next.visits.find((v) => v.id === h.id)
      if (!equal(current, expected)) return 'changed'
      if (!cancel) {
        if (!slots().includes(date) || !times.includes(time)) return 'invalid'
        if (next.visits.some((v) => v.date === date && v.time === time)) return 'taken'
      }
      next.visits = next.visits.filter((v) => v.id !== h.id)
      if (!cancel) next.visits.push({ id: h.id, date, time, token: crypto.randomUUID() })
    },
    () => {
      show('visits')
      if (!cancel) {
        $('.feedback').textContent = t('booked')
        $('.feedback').scrollIntoView({ block: 'nearest' })
      }
    },
  )
}
document.onsubmit = (e) => {
  e.preventDefault()
  const data = new FormData(e.target)
  if (e.target.id === 'bookForm') return schedule(false, data.get('date'), data.get('time'))
  if (e.target.id === 'priceForm') {
    const vals = ['min', 'max'].map((k) => data.get(k).trim().normalize('NFKC'))
    if (
      vals.some((v) => v && (!/^\d{1,9}$/.test(v) || Number(v) < 1)) ||
      (vals[1] && +vals[0] > +vals[1])
    )
      return fail('bad')
    f.min = +vals[0]
    f.max = +vals[1]
  } else {
    f.tags = data.getAll('tags')
    f.size = +data.get('size')
    f.walk = +data.get('walk')
  }
  close()
  update()
}
function update() {
  $('#list').scrollTop = 0
  if (!saved) {
    zoom = 1
    viewport.scrollTo(0, 0)
  }
  render()
}
document.onclick = (e) => {
  const b = e.target.closest('[data-act]')
  if (!b) return
  e.preventDefault()
  const k = b.dataset.act,
    h = home(b.dataset.id)
  switch (k) {
    case 'close':
      return close()
    case 'heart':
      return toggle('saved', h)
    case 'toggle':
      return toggle('compare', h)
    case 'pin':
      if (dlg.open) {
        history.replaceState(null, '', '#home/' + h.id)
        return show('details', h)
      }
      if (location.hash !== '#home/' + h.id) location.hash = 'home/' + h.id
      else show('details', h)
      return
    case 'saved':
    case 'explore':
      close()
      saved = k === 'saved'
      view = 'split'
      break
    case 'buy':
    case 'rent':
      if (sale === (k === 'buy')) return
      sale = k === 'buy'
      f.min = f.max = 0
      break
    case 'reset':
      f = clean()
      sort = 'rec'
      break
    case 'map':
      view = 'map'
      update()
      viewport.focus()
      return
    case 'backList':
      view = 'split'
      update()
      $('.switch').focus()
      return
    case 'plus':
    case 'minus':
    case 'center':
      return scale(k)
    case 'more':
    case 'price':
    case 'visits':
    case 'compare':
      return show(k)
    case 'move':
    case 'book':
    case 'cancel':
      original = k === 'book' ? null : visit(h.id)
      if ((!original && k !== 'book') || (k === 'book' && visit(h.id))) return show('visits')
      return show(k, h)
    case 'confirmCancel':
      return schedule(true)
    default:
      return
  }
  update()
}
document.oninput = (e) => {
  if (dlg.open && e.target.closest('form')) $('.feedback').textContent = ''
  if (e.target.id === 'query') {
    f.q = e.target.value
    $('#list').scrollTop = 0
    zoom = 1
    listings()
  }
}
document.onchange = (e) => {
  const v = e.target.value
  switch (e.target.id) {
    case 'language':
      lang = Number(v)
      try {
        localStorage.setItem(key + 'lang', v)
      } catch {
        warn()
      }
      if (!$('#warning').hidden) warn()
      $('#notice').textContent = ''
      break
    case 'district':
      f.d = v
      break
    case 'beds':
      f.beds = +v
      break
    case 'sort':
      sort = v
      break
    default:
      if (e.target.name === 'date') busy()
      return
  }
  update()
}
function sync() {
  refresh()
  render()
  if (modal === 'visits' || modal === 'compare' || modal === 'details') show(modal, item)
  else if ($('#bookForm')) busy()
}
window.addEventListener('storage', (e) => {
  if (!e.key || e.key === key + 'data') sync()
})
window.addEventListener('pageshow', (e) => {
  if (e.persisted) sync()
})
let last = today()
function tick() {
  const day = today()
  const newDay = last !== day
  last = day
  // Only time has changed. Compare with the last render, even before the first tick.
  if (active().length !== visibleVisitCount) {
    render()
    if (modal === 'visits' || modal === 'details') show(modal, item)
  }
  if ((modal === 'move' || modal === 'cancel') && !upcoming(original)) {
    show('visits')
    fail('changed')
  } else if (newDay && $('#bookForm')) {
    show(modal, item)
    fail('invalid')
  }
}
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) tick()
})
setInterval(tick, 15000)
refresh()
try {
  const v = localStorage.getItem(key + 'lang')
  if (['0', '1', '2'].includes(v)) lang = +v
} catch {
  warn()
}
render()
route()
