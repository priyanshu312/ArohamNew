// Blog posts: the agency's six articles (their text and Unsplash images).
// Who wrote each one is set in the database (blog_post_authors, by slug), so
// changing an author there updates the site; `author` here is the fallback.
// bodyHtml is our own static, trusted content (h2, p, ul/ol, li, strong, em,
// blockquote), rendered as-is by the article page.

export type BlogCategory = "Planets" | "Rudraksha" | "Gemstones" | "Rituals" | "Guides";

export interface BlogPost {
  id: string;
  title: string;
  slug: string;
  category: BlogCategory;
  readTime: string;
  date: string;
  author: { name: string; role: string; avatar: string };
  /** Wide image for the article header. */
  coverImage: string;
  /** 4:3 image for cards. */
  cardImage: string;
  excerpt: string;
  bodyHtml: string;
  recommendedProduct?: { title: string; price: number; originalPrice?: number; image: string; slug: string; badge?: string };
}

export const BLOG_POSTS: BlogPost[] = [
  {
    "id": "1",
    "slug": "sade-sati",
    "title": "Sade Sati, without the panic: what Saturn’s 7½ years really ask of you",
    "category": "Planets",
    "readTime": "8 min read",
    "date": "28 Nov 2026",
    "author": {
      "name": "Ishavya Editorial",
      "role": "Ishavya",
      "avatar": ""
    },
    "coverImage": "https://images.unsplash.com/photo-1711989327828-8f7109424a88?auto=format&fit=crop&w=1600&h=690&q=75",
    "cardImage": "https://images.unsplash.com/photo-1711989327828-8f7109424a88?auto=format&fit=crop&w=800&h=600&q=75",
    "excerpt": "Seven and a half years sounds frightening. It needn’t be. Here is what Sade Sati actually is, how to tell if you’re in it, and what genuinely helps.",
    "bodyHtml": "<p>Few phrases cause more worry in an Indian household than “Sade Sati chal rahi hai.” It is usually said in a lowered voice, as if Saturn might overhear. But in twenty years of reading charts, I have seen Sade Sati bring as many promotions, marriages and hard-won clarity as it has brought difficulty.</p>\n<h2>What Sade Sati actually is</h2>\n<p>Saturn takes roughly two and a half years to cross each sign. Sade Sati is the period when Saturn moves through the sign before your Moon sign, your Moon sign itself, and the sign after it: three signs, about seven and a half years in all.</p>\n<p>Because the Moon represents the mind, this transit is felt most in how we think and feel: more responsibility, more scrutiny, less patience for anything that isn’t real.</p>\n<blockquote>Saturn does not punish. It audits. Whatever is built on weak foundations is asked to rebuild.</blockquote>\n<h2>The three phases</h2>\n<ul>\n<li><strong>Rising phase.</strong> Expenses, restlessness, a sense that old arrangements no longer fit.</li>\n<li><strong>Peak phase.</strong> Saturn over your Moon. Emotionally the heaviest, and often when the most important decisions are made.</li>\n<li><strong>Setting phase.</strong> Consolidation. What you rebuilt starts to hold.</li>\n</ul>\n<h2>Why two people feel it so differently</h2>\n<p>Saturn’s strength in your birth chart, your running dasha, and which houses it rules for you change everything. For some ascendants Saturn is a friendly, even benefic planet. That is why a blanket “wear Neelam” is poor advice. For many people it is the wrong stone entirely.</p>\n<h2>What genuinely helps</h2>\n<ul>\n<li>Discipline in small things: sleep, money, keeping your word. Saturn rewards consistency.</li>\n<li>Service, especially to elders, workers and those with less.</li>\n<li>Hanuman Chalisa or Shani mantra on Saturdays, if it suits your practice.</li>\n<li>A gemstone <em>only</em> after someone has looked at your full chart.</li>\n</ul>\n<p>If you’d like to know where you stand, a short call with your birth details is the quickest way to find out, and far kinder to your nerves than guessing.</p>"
  },
  {
    "id": "2",
    "slug": "real-rudraksha",
    "title": "How to tell a real rudraksha from a carved one",
    "category": "Rudraksha",
    "readTime": "5 min read",
    "date": "21 Nov 2026",
    "author": {
      "name": "Ishavya Editorial",
      "role": "Ishavya",
      "avatar": ""
    },
    "coverImage": "https://images.unsplash.com/photo-1685419368164-eb624c946062?auto=format&fit=crop&w=1600&h=690&q=75",
    "cardImage": "https://images.unsplash.com/photo-1685419368164-eb624c946062?auto=format&fit=crop&w=800&h=600&q=75",
    "excerpt": "Carved, glued and dyed beads are everywhere. Four checks you can do at home, and the one test that settles it.",
    "bodyHtml": "<p>Rudraksha is one of the most faked spiritual products in India. Wood carved to look like seeds, two beads glued together as a “Gauri Shankar,” extra lines cut into a common five mukhi to pass it off as a rare one. Here is how we check every bead before it reaches you.</p>\n<h2>1. Count the lines, then look closely</h2>\n<p>Natural mukhis run from the top hole to the bottom, unevenly, with slight variations in depth. Carved lines are suspiciously regular and often stop short of the holes.</p>\n<h2>2. Look at the hole</h2>\n<p>A natural rudraksha has a channel through its centre. A smooth, perfectly drilled hole with fresh wood inside is a warning sign.</p>\n<h2>3. Check the surface</h2>\n<p>Real beads have sharp, well-defined protrusions (the “thorns”). Moulded or carved imitations look soft and rounded under a magnifying glass.</p>\n<h2>4. Be wary of the water test</h2>\n<p>You’ll hear that a real bead sinks and a fake floats. Unfortunately, dense wood also sinks, and immature real beads can float. It proves very little.</p>\n<h2>The test that settles it: X-ray</h2>\n<p>An X-ray shows the seed compartments inside. A genuine five mukhi has five; a carved bead won’t match its outside. This is why every rudraksha at Ishavya ships with an X-ray report, and why you should ask for one wherever you buy.</p>\n<blockquote>If a seller can’t show you inside the bead, you’re buying on faith alone.</blockquote>"
  },
  {
    "id": "3",
    "slug": "manik",
    "title": "Manik, the ruby: who should wear it, and who shouldn’t",
    "category": "Gemstones",
    "readTime": "6 min read",
    "date": "14 Nov 2026",
    "author": {
      "name": "Ishavya Editorial",
      "role": "Ishavya",
      "avatar": ""
    },
    "coverImage": "https://images.unsplash.com/photo-1761754642919-207d8dd8d1e2?auto=format&fit=crop&w=1600&h=690&q=75",
    "cardImage": "https://images.unsplash.com/photo-1761754642919-207d8dd8d1e2?auto=format&fit=crop&w=800&h=600&q=75",
    "excerpt": "Ruby strengthens the Sun: confidence, authority, vitality. That is exactly why it isn’t for everyone.",
    "bodyHtml": "<p>Manik is the gemstone of Surya, the Sun. It is associated with leadership, recognition, government and health of the heart and eyes. It is also one of the stones I most often advise people <em>not</em> to wear.</p>\n<h2>Who it can suit</h2>\n<ul>\n<li>Leo and Aries ascendants, where the Sun rules or strongly supports key houses.</li>\n<li>People whose Sun is well placed but weak, and running a Sun dasha.</li>\n<li>Roles that need visibility and authority, when the chart supports it.</li>\n</ul>\n<h2>Who should be careful</h2>\n<p>For Taurus, Libra, Capricorn and Aquarius ascendants, the Sun often rules difficult houses. Strengthening it can bring ego clashes, friction with seniors, or health strain. Wearing a ruby with blue sapphire is also traditionally avoided, since the Sun and Saturn are enemies.</p>\n<h2>Quality matters more than size</h2>\n<p>A clean, natural, untreated ruby of modest weight works better than a large glass-filled one. Most cheap “rubies” in the market are heavily treated. Ask for a lab report that states treatment clearly.</p>\n<h2>How it’s worn</h2>\n<p>Traditionally in gold or copper, on the ring finger of the right hand, on a Sunday morning during Shukla paksha, after energising. Your astrologer may give a more precise muhurat.</p>"
  },
  {
    "id": "4",
    "slug": "pran-pratishtha",
    "title": "Pran pratishtha: what actually happens when a remedy is energised",
    "category": "Rituals",
    "readTime": "7 min read",
    "date": "7 Nov 2026",
    "author": {
      "name": "Ishavya Editorial",
      "role": "Ishavya",
      "avatar": ""
    },
    "coverImage": "https://images.unsplash.com/photo-1705575480602-8bbd28173fdc?auto=format&fit=crop&w=1600&h=690&q=75",
    "cardImage": "https://images.unsplash.com/photo-1705575480602-8bbd28173fdc?auto=format&fit=crop&w=800&h=600&q=75",
    "excerpt": "Every remedy we send is energised in the buyer’s name. Here is what that ceremony involves, step by step.",
    "bodyHtml": "<p>“Energised” is printed on a lot of packaging these days. Usually it means nothing. At Ishavya it means a specific ceremony, performed by our pandits, recorded on video and sent to you.</p>\n<h2>1. Shuddhi: purification</h2>\n<p>The item is washed with Ganga jal and panchamrit (milk, curd, ghee, honey and sugar) to clear it of handling and travel.</p>\n<h2>2. Sankalp: your intention</h2>\n<p>The pandit takes your name, gotra and the purpose of the remedy, out loud, on camera. This is what makes it yours.</p>\n<h2>3. Pran pratishtha mantras</h2>\n<p>Vedic mantras invite the deity or planetary energy associated with the item to reside in it. For a gemstone, the planet’s beej mantra is chanted 108 times or more.</p>\n<h2>4. Offering and aarti</h2>\n<p>Flowers, kumkum and a diya are offered. The item is placed before the deity during aarti.</p>\n<h2>5. Sealing and dispatch</h2>\n<p>It is wrapped in red cloth, sealed in a tamper-proof box with its certificate and wearing instructions, and dispatched. The video reaches you on WhatsApp the same day.</p>\n<blockquote>We record it because you deserve to see it, not just be told it happened.</blockquote>"
  },
  {
    "id": "5",
    "slug": "which-finger",
    "title": "Which finger, which metal: a simple guide to wearing gemstones",
    "category": "Gemstones",
    "readTime": "6 min read",
    "date": "31 Oct 2026",
    "author": {
      "name": "Ishavya Editorial",
      "role": "Ishavya",
      "avatar": ""
    },
    "coverImage": "https://images.unsplash.com/photo-1592317295760-5c1f677dfc78?auto=format&fit=crop&w=1600&h=690&q=75",
    "cardImage": "https://images.unsplash.com/photo-1592317295760-5c1f677dfc78?auto=format&fit=crop&w=800&h=600&q=75",
    "excerpt": "A quick reference for wearing the nine planetary gemstones, and the one rule that overrides all of it.",
    "bodyHtml": "<p>Each gemstone traditionally has a finger, a metal and a day. These are the classical guidelines. The rule that overrides them: wear nothing your astrologer hasn’t checked against your chart.</p>\n<h2>The quick reference</h2>\n<ul>\n<li><strong>Ruby (Sun):</strong> ring finger · gold or copper · Sunday</li>\n<li><strong>Pearl (Moon):</strong> little finger · silver · Monday</li>\n<li><strong>Red coral (Mars):</strong> ring finger · gold or copper · Tuesday</li>\n<li><strong>Emerald (Mercury):</strong> little finger · gold or silver · Wednesday</li>\n<li><strong>Yellow sapphire (Jupiter):</strong> index finger · gold · Thursday</li>\n<li><strong>Diamond or opal (Venus):</strong> middle or ring finger · silver or platinum · Friday</li>\n<li><strong>Blue sapphire (Saturn):</strong> middle finger · silver or panchdhatu · Saturday</li>\n<li><strong>Hessonite (Rahu) and cat’s eye (Ketu):</strong> middle finger · silver · Saturday</li>\n</ul>\n<h2>Why the stone must touch your skin</h2>\n<p>Rings are made with an open back so the gemstone touches the finger. That is part of why we set stones ourselves rather than sending them loose to be set elsewhere.</p>\n<h2>Right hand or left?</h2>\n<p>Generally the working hand: right for most people. Some traditions differ; your astrologer will tell you what they follow.</p>"
  },
  {
    "id": "6",
    "slug": "first-consult",
    "title": "Your first consultation: five questions worth asking",
    "category": "Guides",
    "readTime": "4 min read",
    "date": "24 Oct 2026",
    "author": {
      "name": "Ishavya Editorial",
      "role": "Ishavya",
      "avatar": ""
    },
    "coverImage": "https://images.unsplash.com/photo-1783255571174-d329a3895407?auto=format&fit=crop&w=1600&h=690&q=75",
    "cardImage": "https://images.unsplash.com/photo-1783255571174-d329a3895407?auto=format&fit=crop&w=800&h=600&q=75",
    "excerpt": "Ten minutes with an astrologer goes much further with the right questions. Here are five we’d ask.",
    "bodyHtml": "<p>A first consultation can feel strange. What do you ask? How much should you share? After thousands of sessions, here is what helps people get the most from those first minutes.</p>\n<h2>Have your birth details ready</h2>\n<p>Date, exact time and place of birth. If you don’t know the time, say so: a good astrologer can still help, and may suggest prashna (horary) instead.</p>\n<h2>Five questions worth asking</h2>\n<ol>\n<li><strong>Which period (dasha) am I in right now, and what does it ask of me?</strong> This frames everything else.</li>\n<li><strong>What is the one area of my life to focus on this year?</strong></li>\n<li><strong>Is there anything in my chart I should be careful about in the next six months?</strong></li>\n<li><strong>Do I actually need a remedy, or is time and effort enough?</strong> A good astrologer is happy to say “nothing needed.”</li>\n<li><strong>If I need a remedy, what is the simplest one?</strong> Mantra and habit before gemstones.</li>\n</ol>\n<h2>Signs you’re in good hands</h2>\n<p>They explain their reasoning. They don’t frighten you. They don’t push expensive remedies in the first five minutes. If any of that feels off, end the call. You only pay for the minutes you use.</p>"
  }
];
