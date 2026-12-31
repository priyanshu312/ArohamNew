/* Ishavya: content blocks shared by the home, consult, store and about pages.
   Put <div data-block="name"></div> on a page and load this after data.js and site.js. */
(function () {
  const T = {};
  T.concerns = () => `<section class="sec" id="start">
  <div class="wrap">
    <div class="sec-head rv">
      <div><h2>What's on your <em>mind</em>?</h2></div>
      <p>Pick what you're going through. We'll show who can help, and what usually helps.</p>
    </div>
    <div class="concerns rv" id="concerns"><button class="concern active" data-c="career"><img src="https://images.unsplash.com/photo-1521737711867-e3b97375f902?auto=format&fit=crop&w=500&h=660&q=75" alt=""><span class="lbl"><b>Career</b><span>करियर</span></span></button><button class="concern" data-c="marriage"><img src="https://images.unsplash.com/photo-1722952934708-749c22eb2e58?auto=format&fit=crop&w=500&h=660&q=75" alt=""><span class="lbl"><b>Marriage</b><span>विवाह</span></span></button><button class="concern" data-c="health"><img src="https://images.unsplash.com/photo-1549951490-363c7e240302?auto=format&fit=crop&w=500&h=660&q=75" alt=""><span class="lbl"><b>Health</b><span>स्वास्थ्य</span></span></button><button class="concern" data-c="money"><img src="https://images.unsplash.com/photo-1565374392032-8007fb37c26e?auto=format&fit=crop&w=500&h=660&q=75" alt=""><span class="lbl"><b>Money</b><span>धन</span></span></button><button class="concern" data-c="family"><img src="https://images.unsplash.com/photo-1780980301761-f6e0fa6f0bdf?auto=format&fit=crop&w=500&h=660&q=75" alt=""><span class="lbl"><b>Family</b><span>परिवार</span></span></button><button class="concern" data-c="home"><img src="https://images.unsplash.com/photo-1787390629829-abb32b3025c5?auto=format&fit=crop&w=500&h=660&q=75" alt=""><span class="lbl"><b>Home &amp; Vastu</b><span>वास्तु</span></span></button></div>
    <div class="match rv" id="match"></div>
  </div>
</section>`;
  T.film = () => `<section class="sec film" id="process">
  <div class="wrap">
    <div class="sec-head rv">
      <div><h2>Watch your remedy being <em>made ready</em>.</h2></div>
      <p>Every rudraksha and gemstone goes through the same four steps before it reaches you. Pick a step to jump straight to it.</p>
    </div>
    <div class="film-grid">
      <div class="player rv" id="player">
        <img src="https://images.unsplash.com/photo-1705575480602-8bbd28173fdc?auto=format&fit=crop&w=1400&h=788&q=75" alt="A rudraksha on rose petals beside a lit diya, ready for pran pratishtha" loading="lazy">
        <video id="filmVideo" playsinline controls preload="none"></video>
        <button class="play" id="filmPlay" aria-label="Play the process film"><svg viewBox="0 0 24 24"><path d="M7 4.5v15l12.5-7.5z"/></svg></button>
        <div class="p-meta"><div><small>Now showing</small><b id="filmNow">Pran pratishtha in your name</b></div><span class="p-dur">2:48 · full process</span></div>
        <div class="p-soon">Process film coming soon</div>
        <div class="p-bar"><span id="filmBar" style="width:51%"></span></div>
      </div>
      <ol class="chapters rv" id="chapters">
        <li data-t="0"><button><span class="ts">0:00</span><div><b>Sourced at origin</b><small>Rudraksha from Nepal, gemstones from Sri Lanka and Burma, bought only from suppliers we know.</small></div></button></li>
        <li data-t="42"><button><span class="ts">0:42</span><div><b>Lab-tested and certified</b><small>X-ray for every rudraksha, an IGI or GIA report for every gemstone. The certificate number stays with your order.</small></div></button></li>
        <li data-t="85" class="on"><button><span class="ts">1:25</span><div><b>Pran pratishtha in your name</b><small>Our pandits energise it with Vedic mantras, your name and your gotra. You get the recording.</small></div></button></li>
        <li data-t="130"><button><span class="ts">2:10</span><div><b>Sealed and sent</b><small>Tamper-proof box with the original certificate, the puja recording and a wearing guide.</small></div></button></li>
      </ol>
    </div>
    <div class="usp rv">
      <div><span class="ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M6 3h12l3 6-9 12L3 9Z"/><path d="M3 9h18"/></svg></span><div><b>Lab certificate with every stone</b><small>Check the report number on the lab's own website.</small></div></div>
      <div><span class="ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M12 3c2 3 4 5 4 8a4 4 0 0 1-8 0c0-3 2-5 4-8Z"/><path d="M12 21v-4"/></svg></span><div><b>Energised in your name</b><small>One sankalp per order, never a batch puja.</small></div></div>
      <div><span class="ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="3" y="6" width="13" height="12" rx="2"/><path d="m16 10 5-3v10l-5-3"/></svg></span><div><b>Video proof, every time</b><small>The recording of your pran pratishtha, sent on WhatsApp.</small></div></div>
      <div><span class="ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M3 7h11v9H3zM14 10h4l3 3v3h-7"/><circle cx="7" cy="18" r="1.8"/><circle cx="17" cy="18" r="1.8"/></svg></span><div><b>Insured, pan-India delivery</b><small>Sealed packing, delivered in 5–7 days.</small></div></div>
    </div>
  </div>
</section>`;
  T.reviews = () => `<section class="sec" id="reviews">
  <div class="wrap">
    <div class="sec-head rv">
      <div><h2>Trusted by people <em>like you</em>.</h2></div>
      <div class="rev-score"><span class="big">4.8<i>★</i></span><span>Average from 1,24,000<br>verified reviews</span></div>
    </div>
    <div class="rev-grid">
      <article class="rev rv">
        <div class="rev-stars" aria-label="5 out of 5">★★★★★</div>
        <p>“I was sceptical. Acharya ji didn't sell me fear. He explained my Saturn period calmly, suggested one simple remedy, and the mala arrived in three days with its certificate.”</p>
        <span class="used">Consultation + 5 Mukhi Rudraksha</span>
        <div class="who"><img src="https://images.unsplash.com/photo-1757744705465-ea08b0ddc38a?auto=format&fit=crop&w=120&h=120&q=75&crop=faces" alt="Rohit Deshmukh" loading="lazy"><div><b>Rohit Deshmukh</b><small>Software engineer · Pune</small><small class="vf">✓ Verified buyer</small></div></div>
      </article>
      <article class="rev rv">
        <div class="rev-stars" aria-label="5 out of 5">★★★★★</div>
        <p>“I once bought a “sapphire” online that turned out to be glass. Here I saw the IGI report before I paid, and the stone matched it exactly.”</p>
        <span class="used">Blue Sapphire · Neelam</span>
        <div class="who"><img src="https://images.unsplash.com/photo-1779281128550-8cc634361a17?auto=format&fit=crop&w=120&h=120&q=75&crop=faces" alt="Rajesh Malhotra" loading="lazy"><div><b>Rajesh Malhotra</b><small>Textile business owner · Ludhiana</small><small class="vf">✓ Verified buyer</small></div></div>
      </article>
      <article class="rev rv">
        <div class="rev-stars" aria-label="5 out of 5">★★★★★</div>
        <p>“Booked the Rudrabhishek for my mother's health. We watched it live, heard our names in the sankalp, and the prasad came within a week.”</p>
        <span class="used">Rudrabhishek puja</span>
        <div class="who"><img src="https://images.unsplash.com/photo-1774437678715-fb40846dc252?auto=format&fit=crop&w=120&h=120&q=75&crop=faces" alt="Subrata Ghosh" loading="lazy"><div><b>Subrata Ghosh</b><small>School teacher · Kolkata</small><small class="vf">✓ Verified buyer</small></div></div>
      </article>
      <article class="rev rv">
        <div class="rev-stars" aria-label="5 out of 5">★★★★★</div>
        <p>“Living abroad, I can't just visit a temple. The pran pratishtha video of my kit, with my own name in the sankalp, made it feel personal.”</p>
        <span class="used">Shani Shanti Kit</span>
        <div class="who"><img src="https://images.unsplash.com/photo-1741363863033-2d68f0bd9fde?auto=format&fit=crop&w=120&h=120&q=75&crop=faces" alt="Arjun Nair" loading="lazy"><div><b>Arjun Nair</b><small>Product manager · London</small><small class="vf">✓ Verified buyer</small></div></div>
      </article>
    </div>
  </div>
</section>`;
  T.reels = () => `<section class="sec" id="reels" style="padding-top:0">
  <div class="wrap">
    <div class="sec-head rv">
      <div><h2>Seen it, <em>worn</em> it, filmed it.</h2></div>
      <p>Short videos sent in by our customers. Tap one to watch, or shop what's in it.</p>
    </div>
    <div class="reel-track" id="reelTrack">
      <div class="reel-card rv">
        <button class="reel" data-i="0" data-big="https://images.unsplash.com/photo-1774438466338-c5de7419f9c5?auto=format&fit=crop&w=640&h=1138&q=75" aria-label="Play reel: Unboxing my first rudraksha, with the X-ray certificate">
          <img src="https://images.unsplash.com/photo-1774438466338-c5de7419f9c5?auto=format&fit=crop&w=440&h=782&q=75" alt="" loading="lazy">
          <span class="r-top"><span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M2 12s3.5-6.5 10-6.5S22 12 22 12s-3.5 6.5-10 6.5S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg>12.4k</span><span>0:34</span></span>
          <span class="r-play"><svg viewBox="0 0 24 24"><path d="M7 4.5v15l12.5-7.5z"/></svg></span>
          <span class="r-cap"><b>@vivek.hyd</b><p>Unboxing my first rudraksha, with the X-ray certificate</p></span>
        </button>
        <a href="product.html?id=rudraksha-5-mukhi" class="r-prod"><img src="https://images.unsplash.com/photo-1678920005141-8832ef4a090a?auto=format&fit=crop&w=120&h=120&q=75" alt="" loading="lazy"><span>5 Mukhi Rudraksha Mala<b>₹1,250</b></span></a>
      </div>
      <div class="reel-card rv">
        <button class="reel" data-i="1" data-big="https://images.unsplash.com/photo-1757693352771-0e7ac1f790a4?auto=format&fit=crop&w=640&h=1138&q=75" aria-label="Play reel: We watched our Rudrabhishek live from Pune">
          <img src="https://images.unsplash.com/photo-1757693352771-0e7ac1f790a4?auto=format&fit=crop&w=440&h=782&q=75" alt="" loading="lazy">
          <span class="r-top"><span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M2 12s3.5-6.5 10-6.5S22 12 22 12s-3.5 6.5-10 6.5S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg>8.1k</span><span>0:52</span></span>
          <span class="r-play"><svg viewBox="0 0 24 24"><path d="M7 4.5v15l12.5-7.5z"/></svg></span>
          <span class="r-cap"><b>@meghana.k</b><p>We watched our Rudrabhishek live from Pune</p></span>
        </button>
        <a href="puja.html?id=rudrabhishek" class="r-prod"><img src="https://images.unsplash.com/photo-1757693352771-0e7ac1f790a4?auto=format&fit=crop&w=120&h=120&q=75" alt="" loading="lazy"><span>Rudrabhishek puja<b>₹1,551</b></span></a>
      </div>
      <div class="reel-card rv">
        <button class="reel" data-i="2" data-big="https://images.unsplash.com/photo-1774437676976-655ad890b6ff?auto=format&fit=crop&w=640&h=1138&q=75" aria-label="Play reel: Three months with Neelam: my honest review">
          <img src="https://images.unsplash.com/photo-1774437676976-655ad890b6ff?auto=format&fit=crop&w=440&h=782&q=75" alt="" loading="lazy">
          <span class="r-top"><span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M2 12s3.5-6.5 10-6.5S22 12 22 12s-3.5 6.5-10 6.5S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg>21.7k</span><span>1:12</span></span>
          <span class="r-play"><svg viewBox="0 0 24 24"><path d="M7 4.5v15l12.5-7.5z"/></svg></span>
          <span class="r-cap"><b>@sanjay.rao</b><p>Three months with Neelam: my honest review</p></span>
        </button>
        <a href="product.html?id=neelam" class="r-prod"><img src="https://images.unsplash.com/photo-1605821771565-35e0d046a2fb?auto=format&fit=crop&w=120&h=120&q=75" alt="" loading="lazy"><span>Blue Sapphire · Neelam<b>₹42,000</b></span></a>
      </div>
      <div class="reel-card rv">
        <button class="reel" data-i="3" data-big="images/hero-shop.jpg" aria-label="Play reel: What's inside the Shani Shanti Kit">
          <img src="images/hero-shop.jpg" alt="" loading="lazy">
          <span class="r-top"><span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M2 12s3.5-6.5 10-6.5S22 12 22 12s-3.5 6.5-10 6.5S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg>9.6k</span><span>0:41</span></span>
          <span class="r-play"><svg viewBox="0 0 24 24"><path d="M7 4.5v15l12.5-7.5z"/></svg></span>
          <span class="r-cap"><b>@priya.tales</b><p>What's inside the Shani Shanti Kit</p></span>
        </button>
        <a href="product.html?id=shani-shanti-kit" class="r-prod"><img src="https://images.unsplash.com/photo-1606458146026-c9c889b0478f?auto=format&fit=crop&w=120&h=120&q=75" alt="" loading="lazy"><span>Shani Shanti Kit<b>₹3,999</b></span></a>
      </div>
      <div class="reel-card rv">
        <button class="reel" data-i="4" data-big="https://images.unsplash.com/photo-1639575668826-d6378418b110?auto=format&fit=crop&w=640&h=1138&q=75" aria-label="Play reel: Papa's Mahalakshmi puja, done in his name">
          <img src="https://images.unsplash.com/photo-1639575668826-d6378418b110?auto=format&fit=crop&w=440&h=782&q=75" alt="" loading="lazy">
          <span class="r-top"><span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M2 12s3.5-6.5 10-6.5S22 12 22 12s-3.5 6.5-10 6.5S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg>6.3k</span><span>0:47</span></span>
          <span class="r-play"><svg viewBox="0 0 24 24"><path d="M7 4.5v15l12.5-7.5z"/></svg></span>
          <span class="r-cap"><b>@kavya.ganesh</b><p>Papa's Mahalakshmi puja, done in his name</p></span>
        </button>
        <a href="puja.html?id=mahalakshmi" class="r-prod"><img src="https://images.unsplash.com/photo-1565373679107-344d38dbf734?auto=format&fit=crop&w=120&h=120&q=75" alt="" loading="lazy"><span>Mahalakshmi Puja<b>₹1,251</b></span></a>
      </div>
      <div class="reel-card rv">
        <button class="reel" data-i="5" data-big="https://images.unsplash.com/photo-1772460759845-671d3e70ce2b?auto=format&fit=crop&w=640&h=1138&q=75" aria-label="Play reel: The pran pratishtha recording I received">
          <img src="https://images.unsplash.com/photo-1772460759845-671d3e70ce2b?auto=format&fit=crop&w=440&h=782&q=75" alt="" loading="lazy">
          <span class="r-top"><span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M2 12s3.5-6.5 10-6.5S22 12 22 12s-3.5 6.5-10 6.5S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg>15.2k</span><span>0:29</span></span>
          <span class="r-play"><svg viewBox="0 0 24 24"><path d="M7 4.5v15l12.5-7.5z"/></svg></span>
          <span class="r-cap"><b>@arun.vlogs</b><p>The pran pratishtha recording I received</p></span>
        </button>
        <a href="product.html?id=lakshmi-kit" class="r-prod"><img src="https://images.unsplash.com/photo-1565373679107-344d38dbf734?auto=format&fit=crop&w=120&h=120&q=75" alt="" loading="lazy"><span>Lakshmi Kit<b>₹3,499</b></span></a>
      </div>
    </div>
  </div>
</section>
<div class="reel-modal" id="reelModal" aria-hidden="true">
  <button class="rm-btn rm-prev" aria-label="Previous reel">←</button>
  <div class="rm-frame"><img id="rmImg" alt=""><span class="rm-note">Customer video plays here</span>
    <div class="rm-info"><b id="rmWho"></b><p id="rmCap"></p><a href="shop.html" class="btn btn-primary" id="rmShop">Shop this <span class="arr">→</span></a></div>
  </div>
  <button class="rm-btn rm-next" aria-label="Next reel">→</button>
  <button class="rm-btn rm-close" aria-label="Close">✕</button>
</div>`;

  /* Trust numbers */
  T.trust = () => `<div class="proof"><div class="wrap">
    <div><b>480<sup>+</sup></b><span>astrologers, interviewed in person</span></div>
    <div><b>2.1M</b><span>consultations since 2018</span></div>
    <div><b>4.8<sup>★</sup></b><span>from 1.2 lakh+ reviews</span></div>
    <div><b>100<sup>%</sup></b><span>gemstones lab-certified</span></div>
  </div></div>`;

  /* Image + text process steps */
  const P = id => ISH.U(id, 600, 450);
  const H = 'images/hero-consult.jpg';
  const J = {
    call: [1, [[P('1770626894265-bdb99db109f1'), 'Pick an astrologer', 'Compare ratings, languages and per-minute rates. Everyone listed was interviewed in person.'],
      [H, 'Share birth details', 'Date, time and place of birth, so your chart is ready before the call starts.'],
      [P('1757744705465-ea08b0ddc38a'), 'Call or chat', 'We ring your phone, or you type in a private chat. Ask anything.'],
      [P('1565374392032-8007fb37c26e'), 'Pay for minutes used', 'First 5 minutes free. After that the rate is shown up front.']]],
    consult: [1, [[P('1565374392032-8007fb37c26e'), 'Add money to your wallet', 'Recharge from ₹100 by UPI or card. Unused balance stays in your wallet.'],
      [P('1653674136728-a24982136e60'), 'Pick an astrologer', 'Share your birth details once. They only see them during your session.'],
      [P('1757744705465-ea08b0ddc38a'), 'First 5 minutes free', 'On your first consultation, so you can see if it feels right.'],
      [H, 'Pay per minute, stop anytime', 'The rate is shown before you start. Hang up whenever you like.']]],
    trust: [0, [[P('1770626894265-bdb99db109f1'), 'Interviewed in person', 'Credentials checked, a blind chart test and an ethics interview with our senior panel.'],
      [P('1795883103418-5d7d58d145d5'), 'No fear, no pressure', 'Trained to explain, not to scare. Anyone who pushes remedies is removed.'],
      [P('1774438466338-c5de7419f9c5'), 'Rated by real clients', 'Every call is rated. 4.8★ on average across more than a lakh of verified reviews.']]],
    believe: [0, [[P('1795883103418-5d7d58d145d5'), 'No fear-selling', 'Our astrologers explain what a period asks of you. They are trained never to frighten a client into buying.'],
      [P('1650809652935-2e5002ba40bf'), 'Remedy last, not first', 'Mantra, habit and patience come before gemstones. “Nothing to buy” is a good session.'],
      [P('1705575472028-d92d0bba6608'), 'Proof, not promises', 'Lab reports for gemstones, X-ray for rudraksha, and a video of the energising in your name.']]],
    why: [1, [[P('1678245687839-231ed039a18b'), 'Sourced at origin', 'Rudraksha from Nepal, gemstones from Sri Lanka and Burma, from suppliers we know.'],
      [P('1705575472028-d92d0bba6608'), 'Lab-tested', 'An X-ray for every rudraksha and a lab report for every gemstone.'],
      [P('1721786838752-aada8c94d732'), 'Energised in your name', 'Pran pratishtha with your name and gotra. You receive the recording.'],
      [H, 'Checked against your chart', 'An astrologer confirms it suits you before it ships, free.']]],
    choose: [1, [[P('1678245687839-231ed039a18b'), 'Sourced at the origin', 'Trusted mines and growers, never anonymous wholesalers.'],
      [P('1705575472028-d92d0bba6608'), 'Tested in a lab', 'Independent reports for gemstones. Rudraksha X-rayed to count mukhis.'],
      [P('1721786838752-aada8c94d732'), 'Energised by pandits', 'Consecrated with mantra in your name, with a video of the ceremony.'],
      [P('1622993361118-b6365d859ab6'), 'Honest pricing', 'One clear price, certificate included. No “astrological” markups.']]],
  };
  const journey = key => { const [num, items] = J[key]; return `<ol class="jn" style="--n:${items.length}">${items.map(([img, t, d], i) =>
    `<li class="rv"><div class="jn-img"><img src="${img}" alt="" loading="lazy">${num ? `<i>${i + 1}</i>` : ''}</div><div class="jn-body"><h3>${t}</h3><p>${d}</p></div></li>`).join('')}</ol>`; };

  document.querySelectorAll('[data-block]').forEach(el => {
    const n = el.dataset.block;
    el.outerHTML = n === 'journey' ? journey(el.dataset.set) : T[n]();
  });

  const has = id => document.getElementById(id);

  /* What's on your mind */
  if (has('concerns')) {
  // Concern picker
  const CD={"career": {"a": [["https://images.unsplash.com/photo-1531339413195-cc6c17163974?auto=format&fit=crop&w=160&h=160&q=75&crop=faces", "Acharya Raghav Mishra", "Vedic · KP · 22 yrs", "₹32/min"], ["https://images.unsplash.com/photo-1774437678561-c321687f6986?auto=format&fit=crop&w=160&h=160&q=75&crop=faces", "Siddharth Joshi", "KP · Horary · 14 yrs", "₹26/min"]], "k": ["https://images.unsplash.com/photo-1622993361118-b6365d859ab6?auto=format&fit=crop&w=200&h=200&q=75", "Surya Yantra + 12 Mukhi Rudraksha", "For confidence and recognition at work", "₹2,450"], "p": ["https://images.unsplash.com/photo-1721786838752-aada8c94d732?auto=format&fit=crop&w=200&h=200&q=75", "Navagraha Shanti Puja", "Sunday · Haridwar", 0, "₹2,100"]}, "marriage": {"a": [["https://images.unsplash.com/photo-1653674136728-a24982136e60?auto=format&fit=crop&w=160&h=160&q=75&crop=faces", "Pt. Devendra Shastri", "Vedic · Muhurat · 31 yrs", "₹45/min"], ["https://images.unsplash.com/photo-1795883103418-5d7d58d145d5?auto=format&fit=crop&w=160&h=160&q=75&crop=faces", "Ananya Kapoor", "Numerology · Vedic · 7 yrs", "₹22/min"]], "k": ["https://images.unsplash.com/photo-1738849760236-541fcdd3931d?auto=format&fit=crop&w=200&h=200&q=75", "Vivah Kit", "4 items · for delays and Manglik dosha", "₹4,999"], "p": ["https://images.unsplash.com/photo-1721786838752-aada8c94d732?auto=format&fit=crop&w=200&h=200&q=75", "Mangal Dosh Nivaran", "Tuesday · Ujjain", 2, "₹2,100"]}, "health": {"a": [["https://images.unsplash.com/photo-1653674136728-a24982136e60?auto=format&fit=crop&w=160&h=160&q=75&crop=faces", "Pt. Devendra Shastri", "Vedic · Muhurat · 31 yrs", "₹45/min"], ["https://images.unsplash.com/photo-1531339413195-cc6c17163974?auto=format&fit=crop&w=160&h=160&q=75&crop=faces", "Acharya Raghav Mishra", "Vedic · KP · 22 yrs", "₹32/min"]], "k": ["https://images.unsplash.com/photo-1685419368164-eb624c946062?auto=format&fit=crop&w=200&h=200&q=75", "Mahamrityunjaya Kit", "5 Mukhi mala, yantra and jaap", "₹2,999"], "p": ["https://images.unsplash.com/photo-1721786838752-aada8c94d732?auto=format&fit=crop&w=200&h=200&q=75", "Rudrabhishek", "Monday · Varanasi", 1, "₹1,551"]}, "money": {"a": [["https://images.unsplash.com/photo-1531339413195-cc6c17163974?auto=format&fit=crop&w=160&h=160&q=75&crop=faces", "Acharya Raghav Mishra", "Vedic · KP · 22 yrs", "₹32/min"], ["https://images.unsplash.com/photo-1774437678561-c321687f6986?auto=format&fit=crop&w=160&h=160&q=75&crop=faces", "Siddharth Joshi", "KP · Horary · 14 yrs", "₹26/min"]], "k": ["https://images.unsplash.com/photo-1565373679107-344d38dbf734?auto=format&fit=crop&w=200&h=200&q=75", "Lakshmi Kit", "4 items · for income and debts", "₹3,499"], "p": ["https://images.unsplash.com/photo-1721786838752-aada8c94d732?auto=format&fit=crop&w=200&h=200&q=75", "Mahalakshmi Puja", "Friday · Kolhapur", 5, "₹1,251"]}, "family": {"a": [["https://images.unsplash.com/photo-1759840278381-bf7d5e332050?auto=format&fit=crop&w=160&h=160&q=75&crop=faces", "Meera Iyer", "Tarot · Numerology · 9 yrs", "₹18/min"], ["https://images.unsplash.com/photo-1628477116196-48afe0d209e0?auto=format&fit=crop&w=160&h=160&q=75&crop=faces", "Nandini Bose", "Tarot · Angel cards · 11 yrs", "₹20/min"]], "k": ["https://images.unsplash.com/photo-1622993361118-b6365d859ab6?auto=format&fit=crop&w=200&h=200&q=75", "Gauri Shankar Rudraksha", "For harmony between family members", "₹2,200"], "p": ["https://images.unsplash.com/photo-1721786838752-aada8c94d732?auto=format&fit=crop&w=200&h=200&q=75", "Satyanarayan Katha", "Thursday · Varanasi", 4, "₹1,100"]}, "home": {"a": [["https://images.unsplash.com/photo-1742981365880-698cfb84492d?auto=format&fit=crop&w=160&h=160&q=75&crop=faces", "Vikram Rao", "Vastu · Feng shui · 16 yrs", "₹30/min"], ["https://images.unsplash.com/photo-1653674136728-a24982136e60?auto=format&fit=crop&w=160&h=160&q=75&crop=faces", "Pt. Devendra Shastri", "Vedic · Vastu · 31 yrs", "₹45/min"]], "k": ["https://images.unsplash.com/photo-1710983162841-0f39e5b836d2?auto=format&fit=crop&w=200&h=200&q=75", "Vastu Dosh Nivaran Kit", "Pyramid, yantra and brass idols", "₹2,799"], "p": ["https://images.unsplash.com/photo-1721786838752-aada8c94d732?auto=format&fit=crop&w=200&h=200&q=75", "Vastu Shanti Puja", "Sunday · at your home city", 0, "₹2,500"]}};
  const AID=Object.fromEntries(ISH.ASTROS.map(a=>[a.name,a.id]));
  const KL={career:'shop.html?cat=yantras',marriage:'product.html?id=vivah-kit',health:'shop.html?cat=rudraksha',money:'product.html?id=lakshmi-kit',family:'shop.html?cat=rudraksha',home:'shop.html?cat=yantras'};
  const PL={career:'puja.html?id=navagraha-shanti',marriage:'puja.html?id=mangal-dosh',health:'puja.html?id=rudrabhishek',money:'puja.html?id=mahalakshmi',family:'pujas.html',home:'pujas.html'};
  const DN2=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
  const nextDay=w=>{const d=new Date();let a=(w-d.getDay()+7)%7;if(a===0&&d.getHours()>=10)a=7;d.setDate(d.getDate()+a);return (a===0?'Today':DN2[d.getDay()])+', '+d.getDate()+' '+d.toLocaleDateString('en-IN',{month:'short'})};
  const mEl=document.getElementById('match');
  function renderMatch(c){const d=CD[c];
    mEl.innerHTML=`<div class="mbox"><h5>Best matched astrologers</h5>${d.a.map(a=>`<div class="mrow"><img src="${a[0]}" alt=""><div><b><a href="astrologer.html?id=${AID[a[1]]}">${a[1]}</a></b><small>${a[2]} · ${a[3]}</small></div><a class="mchat" href="astrologer.html?id=${AID[a[1]]}&start=1">Call</a></div>`).join('')}<a href="astrologers.html?concern=${c}" class="go">All astrologers for this →</a></div>
    <div class="mbox"><h5>Often recommended</h5><div class="mitem"><img src="${d.k[0]}" alt=""><div><b>${d.k[1]}</b><small>${d.k[2]}</small><span class="pr">${d.k[3]}</span></div></div><a href="${KL[c]}" class="go">See the remedy →</a></div>
    <div class="mbox"><h5>Puja for this</h5><div class="mitem"><img src="${d.p[0]}" alt=""><div><b>${d.p[1]}</b><small>${d.p[2]}</small><small>Next: ${nextDay(d.p[3])}</small><span class="pr">from ${d.p[4]}</span></div></div><a href="${PL[c]}" class="go">Book this puja →</a></div>`;}
  document.getElementById('concerns').addEventListener('click',e=>{const b=e.target.closest('.concern');if(!b)return;
    document.querySelectorAll('.concern').forEach(x=>x.classList.toggle('active',x===b));
    mEl.classList.add('fade');setTimeout(()=>{renderMatch(b.dataset.c);mEl.classList.remove('fade')},220);});
  renderMatch('career');

  }

  /* Process film */
  if (has('player')) {
    // Process film chapters
  const film=document.getElementById('filmVideo'),player=document.getElementById('player'),chs=[...document.querySelectorAll('#chapters li')],DUR=168;
  function soon(){player.classList.add('soon');clearTimeout(player._t);player._t=setTimeout(()=>player.classList.remove('soon'),2200)}
  function startFilm(t){if(!film.currentSrc&&!film.getAttribute('src')){soon();return}film.currentTime=t;player.classList.add('playing');film.play()}
  chs.forEach(li=>li.querySelector('button').addEventListener('click',()=>{
    chs.forEach(x=>x.classList.toggle('on',x===li));
    document.getElementById('filmNow').textContent=li.querySelector('b').textContent;
    document.getElementById('filmBar').style.width=(+li.dataset.t/DUR*100+8)+'%';
    if(player.classList.contains('playing'))startFilm(+li.dataset.t);
  }));
  document.getElementById('filmPlay').addEventListener('click',()=>startFilm(+document.querySelector('#chapters li.on').dataset.t));


  }

  /* Reels */
  if (has('reelModal')) {
    // Reels
  const reels=[...document.querySelectorAll('.reel')],rm=document.getElementById('reelModal');let ri=0;
  function showReel(i){ri=(i+reels.length)%reels.length;const r=reels[ri],card=r.closest('.reel-card');
    const im=document.getElementById('rmImg');im.src=r.querySelector('img').currentSrc||r.querySelector('img').src;const hi=new Image();hi.onload=()=>{if(reels[ri]===r)im.src=hi.src};hi.src=r.dataset.big;
    document.getElementById('rmWho').textContent=r.querySelector('.r-cap b').textContent;
    document.getElementById('rmCap').textContent=r.querySelector('.r-cap p').textContent;
    const rs=document.getElementById('rmShop');rs.innerHTML='Shop '+card.querySelector('.r-prod span').firstChild.textContent+' <span class="arr">→</span>';rs.href=card.querySelector('.r-prod').getAttribute('href');}
  function closeReel(){rm.classList.remove('open');rm.setAttribute('aria-hidden','true');document.body.style.overflow=''}
  reels.forEach((r,i)=>r.addEventListener('click',()=>{showReel(i);rm.classList.add('open');rm.setAttribute('aria-hidden','false');document.body.style.overflow='hidden'}));
  rm.querySelector('.rm-prev').onclick=()=>showReel(ri-1);
  rm.querySelector('.rm-next').onclick=()=>showReel(ri+1);
  rm.querySelector('.rm-close').onclick=closeReel;
  rm.addEventListener('click',e=>{if(e.target===rm)closeReel()});
  addEventListener('keydown',e=>{if(!rm.classList.contains('open'))return;if(e.key==='Escape')closeReel();if(e.key==='ArrowRight')showReel(ri+1);if(e.key==='ArrowLeft')showReel(ri-1)});

  }

  ISH.reveal();
})();
