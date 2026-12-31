(function () {
  const U = (id, w, h, faces) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&h=${h}&q=75${faces ? '&crop=faces' : ''}`;

  const CONCERNS = { career: 'Career', marriage: 'Marriage', health: 'Health', money: 'Money', family: 'Family', home: 'Home & Vastu' };
  const SKILLS = { vedic: 'Vedic', kp: 'KP System', tarot: 'Tarot', numero: 'Numerology', vastu: 'Vastu', prashna: 'Prashna', lalkitab: 'Lal Kitab', nadi: 'Nadi' };

  const ASTROS = [
    { id: 'raghav-mishra', name: 'Acharya Raghav Mishra', img: '1531339413195-cc6c17163974', skills: ['vedic', 'kp', 'prashna'], langs: ['Hindi', 'English'], exp: 22, rating: 4.9, reviews: 3412, mins: '4.1L', price: 32, status: 'online', city: 'Varanasi', gender: 'm', concerns: ['career', 'money', 'health'], top: true,
      bio: 'Raghav ji trained under his grandfather in Varanasi and later studied Jyotish Acharya at Sampurnanand Sanskrit University. He is known for calm, practical readings: what a period of your chart asks of you, and the one or two remedies that actually matter.',
      edu: ['Jyotish Acharya, Sampurnanand Sanskrit University', 'KP System certification, KP Stellar Astrology Research Institute'], kits: ['shani-shanti-kit', 'rudraksha-5-mukhi'] },
    { id: 'meera-iyer', name: 'Meera Iyer', img: '1759840278381-bf7d5e332050', skills: ['tarot', 'numero'], langs: ['Tamil', 'English'], exp: 9, rating: 4.8, reviews: 1986, mins: '1.9L', price: 18, was: 28, status: 'online', city: 'Chennai', gender: 'f', concerns: ['career', 'marriage', 'family'],
      bio: 'Meera reads tarot the way a good friend listens: closely, without judgement. Her sessions suit people standing at a crossroads in work or relationships who want clarity more than prediction.',
      edu: ['Certified Tarot Reader, Tarot Guild of India', 'Diploma in Numerology'], kits: ['amethyst-bracelet', 'vivah-kit'] },
    { id: 'devendra-shastri', name: 'Pt. Devendra Shastri', img: '1653674136728-a24982136e60', skills: ['vedic', 'vastu'], langs: ['Hindi', 'Sanskrit'], exp: 31, rating: 4.9, reviews: 5203, mins: '6.8L', price: 45, status: 'busy', wait: 4, city: 'Ujjain', gender: 'm', concerns: ['marriage', 'home', 'family'], top: true,
      bio: 'A third-generation pandit from Ujjain, Shastri ji combines classical Parashari astrology with Vastu and muhurat. Families come to him for marriage matching, griha pravesh dates and long-standing doshas.',
      edu: ['Shastri, Maharshi Panini Sanskrit University, Ujjain', '31 years of practice at Mahakal Kshetra'], kits: ['vivah-kit', 'shree-yantra'] },
    { id: 'ananya-kapoor', name: 'Ananya Kapoor', img: '1795883103418-5d7d58d145d5', skills: ['numero', 'vedic'], langs: ['Hindi', 'Punjabi', 'English'], exp: 7, rating: 4.7, reviews: 842, mins: '72K', price: 22, status: 'online', city: 'Chandigarh', gender: 'f', concerns: ['money', 'career'],
      bio: 'Ananya works with founders and professionals on names, launch dates and money cycles, combining numerology with a Vedic chart reading. Clear, structured and quick.',
      edu: ['MBA, Panjab University', 'Advanced Numerology, Bharatiya Vidya Bhavan'], kits: ['lakshmi-kit', 'pukhraj'] },
    { id: 'siddharth-joshi', name: 'Siddharth Joshi', img: '1774437678561-c321687f6986', skills: ['kp', 'prashna'], langs: ['Marathi', 'Hindi'], exp: 14, rating: 4.8, reviews: 1377, mins: '1.2L', price: 26, status: 'online', city: 'Pune', gender: 'm', concerns: ['career', 'money'],
      bio: 'Siddharth specialises in KP and horary (prashna): precise answers to precise questions. Will I get this job? Is this the right month to sell? He prefers a single clear question per session.',
      edu: ['B.E., College of Engineering Pune', 'KP Jyotish Ratna'], kits: ['neelam', 'rudraksha-7-mukhi'] },
    { id: 'nandini-bose', name: 'Nandini Bose', img: '1628477116196-48afe0d209e0', skills: ['tarot'], langs: ['Bengali', 'English'], exp: 11, rating: 4.8, reviews: 1120, mins: '98K', price: 20, status: 'online', city: 'Kolkata', gender: 'f', concerns: ['marriage', 'family', 'health'],
      bio: 'Nandini combines tarot with angel cards for gentle, reflective sessions. Many of her clients come back during difficult phases: a breakup, a loss, a move.',
      edu: ['M.A. Psychology, University of Calcutta', 'Certified Tarot Practitioner'], kits: ['amethyst-bracelet'] },
    { id: 'vikram-rao', name: 'Vikram Rao', img: '1742981365880-698cfb84492d', skills: ['vastu'], langs: ['Telugu', 'Kannada', 'English'], exp: 16, rating: 4.6, reviews: 604, mins: '51K', price: 30, status: 'busy', wait: 9, city: 'Hyderabad', gender: 'm', concerns: ['home', 'money'],
      bio: 'An architect by training, Vikram brings Vastu into modern apartments and offices without asking you to break walls. Send a floor plan before the call for the best session.',
      edu: ['B.Arch, JNTU Hyderabad', 'Vastu Shastra, Maharishi Vastu Institute'], kits: ['shree-yantra'] },
    { id: 'hariprasad-trivedi', name: 'Pt. Hariprasad Trivedi', img: '1786470341931-892a31667a14', skills: ['vedic', 'lalkitab'], langs: ['Hindi', 'Gujarati'], exp: 38, rating: 4.9, reviews: 2780, mins: '3.6L', price: 50, status: 'offline', back: '6:00 pm', city: 'Dwarka', gender: 'm', concerns: ['health', 'family', 'money'], top: true,
      bio: 'With nearly four decades of practice, Trivedi ji is known for simple Lal Kitab remedies: things you can do at home, at little or no cost, before you think of buying anything.',
      edu: ['Jyotish Visharad', '38 years of practice, Dwarka'], kits: ['manik', 'puja-thali'] },
    { id: 'gopal-krishnan', name: 'Acharya Gopal Krishnan', img: '1779630986800-f0ed643f357b', skills: ['vedic', 'nadi'], langs: ['Malayalam', 'Tamil', 'English'], exp: 27, rating: 4.8, reviews: 1654, mins: '1.7L', price: 38, status: 'online', city: 'Thrissur', gender: 'm', concerns: ['marriage', 'career', 'health'],
      bio: 'Gopal ji practises Kerala-style Vedic astrology with Nadi techniques. His marriage and timing readings are detailed; expect him to ask for an accurate birth time.',
      edu: ['Jyotisha, Sree Sankaracharya University of Sanskrit', 'Nadi training, Vaitheeswaran Koil'], kits: ['vivah-kit', 'panna'] },
  ];

  // cat: rudraksha | gemstones | yantras | malas | puja | kits
  const PRODUCTS = [
    { id: 'rudraksha-5-mukhi', name: '5 Mukhi Rudraksha Mala', cat: 'rudraksha', img: '1678920005141-8832ef4a090a', price: 1250, mrp: 1600, sub: '108 beads · Nepal · X-ray certified', tag: "Astrologer's pick", rating: 4.8, reviews: 1214, planet: 'Jupiter', for: ['health', 'career'],
      about: 'Five-faced rudraksha is the most worn bead in India, associated with Jupiter and Lord Kalagni Rudra. Worn for calm, focus and steady health. Every bead in this mala is X-ray checked for natural, uncarved mukhis.',
      specs: [['Beads', '108 + 1 sumeru'], ['Origin', 'Nepal'], ['Bead size', '7–8 mm'], ['Thread', 'Red cotton, knotted'], ['Certificate', 'X-ray report']], wear: [['Day', 'Monday'], ['Time', 'Morning, after bath'], ['Mantra', 'Om Hreem Namah'], ['How', 'Around the neck or for japa']] },
    { id: 'rudraksha-7-mukhi', name: '7 Mukhi Rudraksha', cat: 'rudraksha', img: '1650809652935-2e5002ba40bf', price: 2400, sub: 'Single bead · Nepal · silver cap', rating: 4.7, reviews: 386, planet: 'Saturn', for: ['money'],
      about: 'The seven-faced bead is linked to Goddess Mahalakshmi and Saturn. Worn for financial steadiness and to ease Saturn periods.',
      specs: [['Beads', '1'], ['Origin', 'Nepal'], ['Bead size', '20–22 mm'], ['Capping', 'Pure silver'], ['Certificate', 'X-ray report']], wear: [['Day', 'Saturday'], ['Time', 'Morning'], ['Mantra', 'Om Hum Namah'], ['How', 'On a red thread or silver chain']] },
    { id: 'rudraksha-sphatik-mala', name: 'Rudraksha & Sphatik Mala', cat: 'malas', img: '1685419367862-1dd40253bf2b', price: 1850, sub: '108 beads · rudraksha with clear quartz', rating: 4.7, reviews: 522, planet: 'Moon', for: ['health', 'family'],
      about: 'Alternating rudraksha and sphatik (clear quartz) beads: rudraksha for Shiva, sphatik for a cool, calm mind. A favourite for daily japa.',
      specs: [['Beads', '108 + 1'], ['Materials', 'Rudraksha, sphatik'], ['Bead size', '6 mm'], ['Thread', 'Silk']], wear: [['Day', 'Monday'], ['Time', 'Morning or evening japa'], ['Mantra', 'Om Namah Shivaya'], ['How', 'Japa or around the neck']] },
    { id: 'neelam', name: 'Blue Sapphire · Neelam', cat: 'gemstones', img: '1605821771565-35e0d046a2fb', price: 42000, sub: 'Ceylon · 4.10 ct · unheated', tag: 'IGI certified', rating: 4.9, reviews: 211, planet: 'Saturn', for: ['career', 'money'],
      about: 'Neelam is the fastest-acting and most demanding of the nine gems. Never wear it without a chart check; we offer a trial period and our astrologers confirm suitability before dispatch.',
      specs: [['Weight', '4.10 carat (4.5 ratti)'], ['Origin', 'Sri Lanka (Ceylon)'], ['Treatment', 'Unheated, untreated'], ['Shape', 'Emerald cut'], ['Certificate', 'IGI report']], wear: [['Day', 'Saturday'], ['Finger', 'Middle finger'], ['Metal', 'Silver or panchdhatu'], ['Mantra', 'Om Sham Shanicharaya Namah']] },
    { id: 'pukhraj', name: 'Yellow Sapphire · Pukhraj', cat: 'gemstones', img: '1705575472028-d92d0bba6608', price: 36500, sub: 'Ceylon · 5.25 ct · unheated', tag: 'IGI certified', rating: 4.9, reviews: 342, planet: 'Jupiter', for: ['career', 'marriage', 'money'],
      about: 'Pukhraj is the stone of Jupiter: wisdom, marriage and prosperity. One of the safest gems to wear when Jupiter is well placed in your chart.',
      specs: [['Weight', '5.25 carat (5.8 ratti)'], ['Origin', 'Sri Lanka (Ceylon)'], ['Treatment', 'Unheated'], ['Shape', 'Octagon'], ['Certificate', 'IGI report']], wear: [['Day', 'Thursday'], ['Finger', 'Index finger'], ['Metal', 'Gold'], ['Mantra', 'Om Brim Brihaspataye Namah']] },
    { id: 'manik', name: 'Ruby · Manik', cat: 'gemstones', img: '1551122102-63cd339bfaab', price: 28000, sub: 'Burma · 3.60 ct · natural', rating: 4.8, reviews: 157, planet: 'Sun', for: ['career'],
      about: 'Manik strengthens the Sun: confidence, authority and recognition. Best for those with Leo ascendant or a well-placed Sun.',
      specs: [['Weight', '3.60 carat'], ['Origin', 'Myanmar (Burma)'], ['Treatment', 'Natural, minor heat'], ['Certificate', 'GII report']], wear: [['Day', 'Sunday'], ['Finger', 'Ring finger'], ['Metal', 'Gold or copper'], ['Mantra', 'Om Suryaya Namah']] },
    { id: 'panna', name: 'Emerald · Panna', cat: 'gemstones', img: '1678245687839-231ed039a18b', price: 24500, sub: 'Colombia · 4.20 ct · natural', rating: 4.8, reviews: 198, planet: 'Mercury', for: ['career', 'money'],
      about: 'Panna strengthens Mercury: speech, business sense and learning. Popular with students, traders and anyone who earns through communication.',
      specs: [['Weight', '4.20 carat'], ['Origin', 'Colombia'], ['Treatment', 'Minor oil'], ['Certificate', 'IGI report']], wear: [['Day', 'Wednesday'], ['Finger', 'Little finger'], ['Metal', 'Gold or silver'], ['Mantra', 'Om Budhaya Namah']] },
    { id: 'panna-pendant', name: 'Emerald Pendant in Silver', cat: 'gemstones', img: '1583937443351-f2f669fbe2cf', price: 31900, sub: 'Panna 3.1 ct · 925 silver · halo setting', rating: 4.7, reviews: 64, planet: 'Mercury', for: ['career'],
      about: 'A ready-to-wear Panna pendant in hallmarked silver, set so the stone touches the skin, as tradition prefers.',
      specs: [['Stone', 'Emerald 3.1 ct'], ['Metal', '925 silver, hallmarked'], ['Chain', '18 inch, included'], ['Certificate', 'IGI report']], wear: [['Day', 'Wednesday'], ['Time', 'Morning'], ['Mantra', 'Om Budhaya Namah'], ['How', 'Stone touching the skin']] },
    { id: 'amethyst-bracelet', name: 'Amethyst Bracelet', cat: 'malas', img: '1743127671067-62af70aa67c2', price: 899, sub: '8 mm beads · stretch fit', rating: 4.6, reviews: 874, planet: 'Saturn', for: ['health'],
      about: 'Amethyst (Jamunia) is a gentle substitute for Neelam, worn for calm sleep and to soften Saturn.',
      specs: [['Bead size', '8 mm'], ['Fit', 'Stretch, fits 6–7.5 inch wrists'], ['Material', 'Natural amethyst']], wear: [['Day', 'Saturday'], ['Hand', 'Left wrist'], ['Mantra', 'Om Sham Shanicharaya Namah'], ['Care', 'Remove before bathing']] },
    { id: 'shree-yantra', name: 'Shree Yantra, Copper', cat: 'yantras', img: '1782486072366-34564a7030be', price: 1100, sub: '6 inch · hand-engraved · energised', tag: 'Hand-engraved', rating: 4.8, reviews: 642, planet: 'Venus', for: ['money', 'home'],
      about: 'The Shree Yantra, Goddess Lakshmi’s geometry, hand-engraved on thick copper by craftsmen in Moradabad and energised with Shri Sukta path in your name.',
      specs: [['Size', '6 × 6 inch'], ['Metal', 'Pure copper, 22 gauge'], ['Finish', 'Hand-engraved'], ['Energised', 'Shri Sukta path, your name']], wear: [['Place', 'North-east of home or office'], ['Day to install', 'Friday'], ['Mantra', 'Om Shreem Hreem Shreem'], ['Care', 'Wipe with a dry cloth']] },
    { id: 'puja-thali', name: 'Brass Puja Thali Set', cat: 'puja', img: '1761295908075-065ac2db0f5c', price: 1499, sub: '7 pieces · solid brass', rating: 4.7, reviews: 433, for: ['home'],
      about: 'A complete brass thali with diya, kalash, bell, incense stand, kumkum bowl and spoon. Heavy, polished, made in Moradabad.',
      specs: [['Pieces', '7'], ['Thali', '10 inch'], ['Metal', 'Solid brass'], ['Weight', '1.2 kg']], wear: [] },
    { id: 'kumkum-set', name: 'Puja Kumkum & Gulal Set', cat: 'puja', img: '1781270520250-2bd8b8459e52', price: 649, sub: '12 natural colours · tray included', rating: 4.6, reviews: 289, for: ['home'],
      about: 'Twelve natural, skin-safe colours for tilak, rangoli and festivals, in a reusable tray.', specs: [['Colours', '12'], ['Weight', '25 g each'], ['Made from', 'Flowers, turmeric, natural pigments']], wear: [] },
    { id: 'clay-diyas', name: 'Handmade Clay Diyas', cat: 'puja', img: '1675507313033-3ac8ae16ef37', price: 399, sub: 'Set of 6 · hand-thrown', tag: 'New', rating: 4.8, reviews: 312, for: ['home'],
      about: 'Hand-thrown terracotta diyas from potters in Khurja. Unpainted, food-safe, made to be used every evening.', specs: [['Pieces', '6'], ['Size', '3 inch'], ['Material', 'Terracotta']], wear: [] },
    { id: 'aarti-diya', name: 'Brass Panch Aarti Diya', cat: 'puja', img: '1783255571174-d329a3895407', price: 1150, sub: '5 wicks · solid brass · handle', rating: 4.7, reviews: 158, for: ['home'],
      about: 'A five-wick aarti diya in solid brass with a cool-touch handle.', specs: [['Wicks', '5'], ['Height', '7 inch'], ['Metal', 'Brass']], wear: [] },
    { id: 'dhoop', name: 'Natural Dhoop Sticks', cat: 'puja', img: '1783142978783-c141673fe042', price: 249, sub: '50 sticks · guggal & sandal', rating: 4.5, reviews: 921, for: ['home'],
      about: 'Charcoal-free dhoop made with guggal, sandalwood and cow ghee. Clean smoke, long burn.', specs: [['Sticks', '50'], ['Burn time', '35 min each'], ['Ingredients', 'Guggal, sandal, ghee']], wear: [] },
    // Remedy kits (bundles)
    { id: 'shani-shanti-kit', name: 'Shani Shanti Kit', cat: 'kits', img: '1606458146026-c9c889b0478f', price: 3999, mrp: 5350, sub: 'Saturn · Sade Sati · 4 items', hindi: 'शनि शान्ति', by: 'raghav-mishra', rating: 4.9, reviews: 488, planet: 'Saturn', for: ['career', 'health'],
      about: 'For the 7½ years of Saturn: delays, pressure at work and slow progress. Everything our astrologers most often prescribe for Sade Sati, in one box, energised in your name.',
      items: [['Shani Yantra, copper', '4 in'], ['14 Mukhi Rudraksha', 'Nepal, certified'], ['Horseshoe iron ring', 'Ghode ki naal'], ['Shani Shanti Puja', 'in your name']], specs: [['Items', '4'], ['Puja', 'Saturday, Ujjain'], ['Delivery', '5–7 days after puja']], wear: [] },
    { id: 'vivah-kit', name: 'Vivah Kit', cat: 'kits', img: '1738849760236-541fcdd3931d', price: 4999, mrp: 6800, sub: 'Marriage · Manglik · 4 items', hindi: 'विवाह', by: 'devendra-shastri', rating: 4.8, reviews: 301, planet: 'Mars', for: ['marriage'],
      about: 'For delays in marriage, Manglik dosha and harmony between partners.',
      items: [['Gauri Shankar Rudraksha', 'Nepal, certified'], ['Mangal Yantra, copper', '4 in'], ['Red coral, Italian', '3 ct, lab report'], ['Mangal Dosh Nivaran Puja', 'in your name']], specs: [['Items', '4'], ['Puja', 'Tuesday, Ujjain'], ['Delivery', '5–7 days after puja']], wear: [] },
    { id: 'lakshmi-kit', name: 'Lakshmi Kit', cat: 'kits', img: '1565373679107-344d38dbf734', price: 3499, mrp: 4650, sub: 'Wealth · Business · 4 items', hindi: 'लक्ष्मी', by: 'ananya-kapoor', rating: 4.8, reviews: 412, planet: 'Venus', for: ['money'],
      about: 'For steady income, clearing debts and growth in business.',
      items: [['Shree Yantra, copper', '6 in'], ['7 Mukhi Rudraksha', 'Nepal, certified'], ['Kamalgatta mala', '108 beads'], ['Mahalakshmi Puja', 'in your name']], specs: [['Items', '4'], ['Puja', 'Friday, Kolhapur'], ['Delivery', '5–7 days after puja']], wear: [] },
  ];
  const CATS = { all: 'All products', rudraksha: 'Rudraksha', gemstones: 'Gemstones', yantras: 'Yantras', malas: 'Malas & bracelets', kits: 'Remedy kits', puja: 'Puja essentials' };

  // day: 0=Sun..6=Sat
  const PUJAS = [
    { id: 'shani-shanti', name: 'Shani Shanti Puja', temple: 'Shani Navagraha Mandir', city: 'Ujjain', day: 6, img: '1757308530438-4e2340a6475f', price: 1101, for: 'Sade Sati, Shani dasha and long delays', meta: '2 pandits · 23,000 Shani mantra jaap · 2.5 hrs', tag: 'Most booked', cat: 'graha', booked: '18,400',
      about: 'Performed on Saturdays at the Navagraha temple in Ujjain, on the banks of the Shipra. Two pandits complete 23,000 Shani mantra jaap, til abhishek and a havan with your sankalp.' },
    { id: 'rudrabhishek', name: 'Rudrabhishek', temple: 'Kashi Vishwanath Kshetra', city: 'Varanasi', day: 1, img: '1712777021832-d6ba7a865093', price: 1551, for: 'Health, peace at home and protection', meta: 'Abhishek with milk, honey & ganga jal · 2 hrs', cat: 'deity', booked: '12,950',
      about: 'Abhishek of the Shivling with milk, curd, honey, ghee and Ganga jal, with Rudri path by Kashi pandits on Mondays, Shiva’s day.' },
    { id: 'mahalakshmi', name: 'Mahalakshmi Puja', temple: 'Mahalakshmi Mandir', city: 'Kolhapur', day: 5, img: '1789971649652-ae5dfeeaa7b4', price: 1251, for: 'Wealth, debts and business growth', meta: 'Shri Sukta path · lotus offering · 1.5 hrs', cat: 'deity', booked: '9,780',
      about: 'Shri Sukta path and kamal (lotus) offering at Kolhapur, one of the Shakti Peethas, every Friday.' },
    { id: 'mangal-dosh', name: 'Mangal Dosh Nivaran', temple: 'Mangalnath Mandir', city: 'Ujjain', day: 2, img: '1630764883473-e8c2056f0589', price: 2100, for: 'Manglik dosha and delays in marriage', meta: 'Bhaat puja · 1,25,000 mantra jaap · 3 hrs', cat: 'dosha', booked: '7,120',
      about: 'Bhaat puja at Mangalnath, believed to be the birthplace of Mars, performed on Tuesdays for Manglik dosha.' },
    { id: 'navagraha-shanti', name: 'Navagraha Shanti Puja', temple: 'Har Ki Pauri', city: 'Haridwar', day: 0, img: '1716573260891-23ad993e8833', price: 2100, for: 'Balancing all nine planets', meta: '9 graha havan · 3 pandits · 3 hrs', cat: 'graha', booked: '6,340',
      about: 'A havan for all nine grahas with their individual mantras and samidha, performed on the ghats of Haridwar on Sundays.' },
    { id: 'durga-saptashati', name: 'Durga Saptashati Path', temple: 'Kalighat', city: 'Kolkata', day: 4, img: '1626094305030-351b21cea3e9', price: 1851, for: 'Protection, courage and removing obstacles', meta: '700 shlokas · 2 pandits · 3 hrs', cat: 'deity', booked: '5,210',
      about: 'Complete recitation of the 700 verses of the Devi Mahatmya, with havan, at Kalighat on Thursdays.' },
    { id: 'kashi-abhishek', name: 'Kashi Vishwanath Abhishek', temple: 'Kashi Vishwanath', city: 'Varanasi', day: 3, img: '1661771402987-9dc9db2cbb63', price: 1351, for: 'Blessings, gratitude and new beginnings', meta: 'Panchamrit abhishek · bilva patra · 1 hr', cat: 'deity', booked: '4,880',
      about: 'Panchamrit abhishek with bilva patra offering in Varanasi, Shiva’s own city.' },
    { id: 'pitru-tarpan', name: 'Pitru Dosh Shanti', temple: 'Dashashwamedh Ghat', city: 'Varanasi', day: 0, img: '1706186839147-0d708602587b', price: 2501, for: 'Ancestors’ peace and Pitru dosha', meta: 'Tarpan · pind daan · 3 pandits · 3 hrs', cat: 'dosha', booked: '3,960',
      about: 'Tarpan and pind daan on the ghats of Varanasi for your ancestors, with Narayan bali where needed.' },
  ];
  const PUJA_CATS = { all: 'All pujas', graha: 'Planets', dosha: 'Doshas', deity: 'Deities' };
  const PACKAGES = [
    { id: 'single', name: 'Individual', who: '1 person', add: 0 },
    { id: 'couple', name: 'Couple', who: '2 people', add: 500 },
    { id: 'family', name: 'Family', who: 'Up to 6 people', add: 1400 },
  ];

  const POSTS = [
    { id: 'sade-sati', title: 'Sade Sati, without the panic: what Saturn’s 7½ years really ask of you', cat: 'Planets', img: '1711989327828-8f7109424a88', by: 'devendra-shastri', mins: 8, date: '28 Nov 2026' },
    { id: 'real-rudraksha', title: 'How to tell a real rudraksha from a carved one', cat: 'Rudraksha', img: '1685419368164-eb624c946062', by: null, byName: 'Ishavya Labs', mins: 5, date: '21 Nov 2026' },
    { id: 'manik', title: 'Manik, the ruby: who should wear it, and who shouldn’t', cat: 'Gemstones', img: '1761754642919-207d8dd8d1e2', by: 'meera-iyer', mins: 6, date: '14 Nov 2026' },
    { id: 'pran-pratishtha', title: 'Pran pratishtha: what actually happens when a remedy is energised', cat: 'Rituals', img: '1705575480602-8bbd28173fdc', by: 'raghav-mishra', mins: 7, date: '7 Nov 2026' },
    { id: 'which-finger', title: 'Which finger, which metal: a simple guide to wearing gemstones', cat: 'Gemstones', img: '1592317295760-5c1f677dfc78', by: 'gopal-krishnan', mins: 6, date: '31 Oct 2026' },
    { id: 'first-consult', title: 'Your first consultation: five questions worth asking', cat: 'Guides', img: '1783255571174-d329a3895407', by: 'ananya-kapoor', mins: 4, date: '24 Oct 2026' },
  ];

  const REVIEWS = [
    ['Rohit D.', 'Pune', 5, 'Didn’t sell me fear. Explained my Saturn period calmly and suggested one simple remedy.', '2 days ago'],
    ['Kavya S.', 'Bengaluru', 5, 'Very patient. Answered my career question clearly and even told me what NOT to buy.', '5 days ago'],
    ['Anil M.', 'Jaipur', 4, 'Good reading, accurate on past events. Session ran slightly over but worth it.', '1 week ago'],
    ['Priyanka R.', 'Delhi', 5, 'Third session with them. Always practical, never dramatic.', '1 week ago'],
    ['Suresh K.', 'Kochi', 5, 'Timing prediction for my job change came true within the month.', '2 weeks ago'],
    ['Farah N.', 'Lucknow', 4, 'Kind and clear. I wish the first 5 minutes free lasted longer!', '3 weeks ago'],
  ];

  const SETTINGS = [
    { id: 'loose', name: 'Loose stone', add: 0 },
    { id: 'silver', name: 'Silver ring', add: 2500 },
    { id: 'gold', name: 'Gold ring (18k)', add: 14000 },
  ];
  const PLANETS = ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn'];

  window.ISH = { U, SETTINGS, PLANETS, CONCERNS, SKILLS, ASTROS, PRODUCTS, CATS, PUJAS, PUJA_CATS, PACKAGES, POSTS, REVIEWS,
    astro: id => ASTROS.find(a => a.id === id),
    product: id => PRODUCTS.find(p => p.id === id),
    puja: id => PUJAS.find(p => p.id === id),
    post: id => POSTS.find(p => p.id === id),
  };
})();
