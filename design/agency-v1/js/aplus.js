/* Ishavya: A+ content for product pages (rich, image-led modules below the buy box).
   Content is chosen by product category; each product can override with its own `aplus` block later. */
(function () {
  const U = (...a) => window.ISH.U(...a);
  const IMG = {
    gem1: '1605821771565-35e0d046a2fb', gem2: '1705575472028-d92d0bba6608', gem3: '1678245687839-231ed039a18b', ring: '1592317295760-5c1f677dfc78',
    rud1: '1678920005141-8832ef4a090a', rud2: '1650809652935-2e5002ba40bf', petals: '1705575480602-8bbd28173fdc', mala: '1685419367862-1dd40253bf2b',
    yantra: '1782486072366-34564a7030be', aarti: '1716573260891-23ad993e8833', diya: '1606458146026-c9c889b0478f', kashi: '1661771402987-9dc9db2cbb63',
    thali: '1761295908075-065ac2db0f5c', clay: '1675507313033-3ac8ae16ef37', brass: '1783255571174-d329a3895407', dhoop: '1783142978783-c141673fe042',
    shiv: '1712777021832-d6ba7a865093', lakshmi: '1789971649652-ae5dfeeaa7b4', vivah: '1738849760236-541fcdd3931d',
  };
  const C = {
    gemstones: {
      banner: [IMG.gem2, 'Natural, untreated, <em>and proven</em>.', 'Every stone is mined, cut and tested before it is ever offered to you. If it were treated, the lab report would say so.'],
      tiles: [[IMG.gem1, 'Natural and untreated', 'No heating, glass filling or dye. Colour and clarity are the stone’s own.'],
              [IMG.gem3, 'Lab report with every stone', 'An independent lab confirms weight, origin and treatment. Check the number online.'],
              [IMG.ring, 'Set by hand, open back', 'Rings are made so the stone touches your skin, the way the shastras prescribe.']],
      proof: 'Lab-certified (IGI / GIA)',
    },
    rudraksha: {
      banner: [IMG.rud1, 'Real beads, <em>seen from the inside</em>.', 'Sourced directly from growers in Nepal and checked under X-ray, so the mukhis you count are the mukhis inside.'],
      tiles: [[IMG.rud2, 'Natural mukhis', 'Lines run top to bottom, uneven and deep. Never carved, never glued.'],
              [IMG.petals, 'X-ray tested', 'Each bead’s inner seed compartments are checked against its outer mukhis.'],
              [IMG.shiv, 'Energised at Kashi', 'Abhishek and pran pratishtha by our pandits, with your name in the sankalp.']],
      proof: 'X-ray report',
    },
    malas: {
      banner: [IMG.mala, 'Strung for <em>daily japa</em>.', 'Hand-knotted between every bead so the mala sits right in your hand and lasts for years of practice.'],
      tiles: [[IMG.mala, 'Knotted by hand', 'A knot between each bead stops wear and keeps your count steady.'],
              [IMG.petals, 'Natural beads only', 'Rudraksha, sphatik and gemstone beads, never plastic or glass.'],
              [IMG.aarti, 'Energised for you', 'Blessed in your name before it leaves us, with a video of the ritual.']],
      proof: 'Quality-checked bead by bead',
    },
    yantras: {
      banner: [IMG.yantra, 'Sacred geometry, <em>engraved by hand</em>.', 'Our craftsmen engrave each yantra to the exact proportions of the texts, on solid copper.'],
      tiles: [[IMG.yantra, 'Hand-engraved copper', 'Thick, pure copper plates engraved line by line, never printed.'],
              [IMG.kashi, 'Correct geometry', 'Every triangle and petal checked against the shastra before energising.'],
              [IMG.aarti, 'Pran pratishtha included', 'Energised by our pandits with your name, ready to place in your home.']],
      proof: 'Checked by our pandits',
    },
    puja: {
      banner: [IMG.thali, 'Made for <em>your daily puja</em>.', 'Simple, honest puja essentials, made by artisan families we have worked with for years.'],
      tiles: [[IMG.brass, 'Solid brass and clay', 'Real materials that age beautifully. No coated alloys.'],
              [IMG.clay, 'Handmade by artisans', 'Thrown, cast and polished by hand in small batches.'],
              [IMG.dhoop, 'Natural ingredients', 'Guggal, sandal and herbs. No charcoal or synthetic fragrance.']],
      proof: 'Quality-checked before packing',
    },
    kits: {
      banner: [IMG.diya, 'One kit, <em>everything you need</em>.', 'Put together by our astrologers for a specific concern, energised together, with a simple guide to follow.'],
      tiles: [[IMG.lakshmi, 'Chosen by an astrologer', 'Every item is there for a reason. Nothing added to raise the price.'],
              [IMG.rud1, 'Certified where it matters', 'Rudraksha and gemstones in the kit come with their own reports.'],
              [IMG.shiv, 'Energised as one', 'The whole kit is energised together in your name, on video.']],
      proof: 'Certified items inside',
    },
  };
  const STEPS = [
    ['Sourced', 'Directly from growers, miners and artisan families we know.'],
    ['Tested', 'Lab or X-ray checked, then inspected by our team.'],
    ['Chart-checked', 'An astrologer confirms it suits the birth details you share.'],
    ['Energised', 'Pran pratishtha in your name, recorded on video.'],
    ['Delivered', 'Sealed, insured and tracked to your door.'],
  ];
  const ICO = ['<path d="M12 21s7-6.2 7-11a7 7 0 0 0-14 0c0 4.8 7 11 7 11Z"/><circle cx="12" cy="10" r="2.5"/>',
    '<path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 1.7 3h10.6A2 2 0 0 0 19 18l-5-9V3"/>',
    '<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>',
    '<path d="M12 3c2 3 4 5 4 8a4 4 0 0 1-8 0c0-3 2-5 4-8Z"/><path d="M12 21v-4"/>',
    '<path d="M3 7h11v9H3zM14 10h4l3 3v3h-7"/><circle cx="7" cy="18" r="1.8"/><circle cx="17" cy="18" r="1.8"/>'];
  const svg = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7">${d}</svg>`;

  window.ISH_APLUS = function (p) {
    const c = C[p.cat] || C.puja;
    const cert = ['rudraksha', 'gemstones', 'kits'].includes(p.cat);
    const rows = [
      [c.proof, true, cert ? 'Rarely' : 'Sometimes'],
      ['Energised in your name, with video', true, false],
      ['Free chart check before dispatch', true, false],
      ['Tamper-proof, insured packing', true, 'Sometimes'],
      ['Damaged item replaced', true, 'Sometimes'],
      ['Astrologer support after you buy', true, false],
    ];
    const cell = v => v === true ? '<span class="ap-y" aria-label="Yes">✓</span>' : v === false ? '<span class="ap-n" aria-label="No">✕</span>' : `<span class="ap-m">${v}</span>`;
    const box = p.cat === 'kits' && p.items
      ? [...p.items.map(([a, b]) => [a, b]), ['Step-by-step guide', 'What to do, and when'], ['Energising video', 'Sent on WhatsApp']]
      : [[p.name, p.sub], cert ? [p.cat === 'rudraksha' ? 'X-ray report' : 'Lab certificate', 'Original, with its number'] : ['Care card', 'How to clean and store it'],
         ['Wearing or placement guide', 'Day, time and mantra'], ['Energising video', 'Sent on WhatsApp']];
    const wear = (p.wear || []).slice(0, 4);
    return `
<section class="ap" aria-label="More about ${p.name}">
  <div class="ap-banner rv"><img src="${U(c.banner[0], 1600, 640)}" alt="" loading="lazy"><div class="in"><h2>${c.banner[1]}</h2><p>${c.banner[2]}</p></div></div>
  <div class="ap-tiles grid-stagger">${c.tiles.map(([im, t, d]) => `<div class="rv"><div class="ph"><img src="${U(im, 700, 520)}" alt="" loading="lazy"></div><h3>${t}</h3><p>${d}</p></div>`).join('')}</div>
  <div class="ap-journey rv"><h2>From source <em>to your door</em></h2><ol>${STEPS.map(([t, d], i) => `<li><span class="ic">${svg(ICO[i])}</span><b>${t}</b><span>${d}</span></li>`).join('')}</ol></div>
  <div class="ap-split">
    <div class="ap-compare rv"><h2>Why buy it <em>from Ishavya</em></h2>
      <table><thead><tr><th></th><th>Ishavya</th><th>Typical market</th></tr></thead><tbody>${rows.map(([l, a, b]) => `<tr><td>${l}</td><td>${cell(a)}</td><td>${cell(b)}</td></tr>`).join('')}</tbody></table></div>
    <div class="ap-side rv">
      ${wear.length ? `<div class="ap-wear"><h3>${p.cat === 'yantras' || p.cat === 'puja' ? 'How to use it' : 'How to wear it'}</h3><dl>${wear.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>${p.planet ? `<p class="pl">Ruled by <b>${p.planet}</b></p>` : ''}</div>` : ''}
      <div class="ap-box"><h3>${p.cat === 'kits' ? 'What’s inside' : 'In the box'}</h3><ul>${box.map(([a, b]) => `<li><b>${a}</b><span>${b}</span></li>`).join('')}</ul></div>
    </div>
  </div>
</section>`;
  };
})();
