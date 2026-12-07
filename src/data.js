import { asset } from './asset.js'
export const profile = {
  name: 'Vanshika',
  fullName: 'Vanshika Munjal',
  email: 'workvanshika3112@gmail.com',
  phone: '+91 7908542628',
  linkedin: 'https://linkedin.com/in/vanshikamunjal3112',
  github: 'https://github.com/Vanshika02006',
  resume: asset('/Vanshika_Munjal_Resume.pdf'),
  tagline: 'a full-stack developer who ships with computer vision, GenAI and a little chaos.',
}

export const stats = [
  { n: '25,000+', l: 'users on a platform I built' },
  { n: '9.3', l: 'CGPA at SRMIST' },
  { n: '2', l: 'internships shipped' },
  { n: '5+', l: 'tech events organised' },
]

export const projects = [
  {
    name: 'TraceMe',
    live: 'https://vanshika02006.github.io/traceme/',
    code: 'https://github.com/Vanshika02006/traceme',
    shot: asset('/shots/traceme'),
    device: 'browser',
    h: ['One username in.', 'Everything out.'],
    kind: 'Digital Footprint Investigator',
    stack: 'Node.js · Three.js · NLP',
    points: [
      'One username in, accounts across 12 platforms out: GitHub, GitLab, Hacker News, Codeforces, Bluesky, npm and more.',
      'Jaro-Winkler + TF-IDF matching, a 0–100 exposure score and timezone fingerprinting from activity times.',
      'Results on a Three.js globe and 3D identity graph, shipped with GitHub Actions.',
    ],
  },
  {
    name: 'HisabJi',
    live: 'https://play.google.com/store/apps/details?id=com.ledgerbook.ledger_book_app',
    liveLabel: 'Google Play',
    code: null,
    device: 'phone',
    h: ['A ledger shopkeepers', 'actually trust.'],
    kind: 'Digital Ledger App · Live on Google Play',
    stack: 'Android · Finance',
    points: [
      'A ledger for small businesses: customer credit, payments, balances, full history.',
      '100+ downloads. Privacy-first: no data collected, no data shared.',
    ],
  },
  {
    name: 'JollyRx Plant Vault',
    live: 'https://demo-60098864948.zohoecommerce.in/collections/nodes',
    liveLabel: 'Live demo store',
    code: 'https://github.com/Vanshika02006/JollyRx-Plant-Vault',
    shot: asset('/shots/jollyrx'),
    device: 'browser',
    h: ['Secret plants,', 'public storefront.'],
    kind: 'B2B Pharma Commerce Prototype',
    stack: 'Zoho Creator · Deluge · REST · JS',
    points: [
      'A Creator vault that auto-syncs whitelisted fields to a live Zoho Commerce store over OAuth.',
      'A Deluge leak-guard that blocks confidential plant details from public listings.',
      'Swapped the cart for a Request-for-Quote popup with MOQ checks.',
    ],
  },
  {
    name: 'Emotionally Intelligent Chatbot',
    live: null,
    code: null,
    device: 'phone',
    h: ['Feelings, tuned.', 'Zero API calls.'],
    kind: 'Local LLM + Personality Engine',
    stack: 'Ollama · Python',
    points: [
      'Runs entirely on-device on Ollama: zero external API calls.',
      'Real-time tunable empathy, dominance and tone, multi-character switching and cross-session memory.',
    ],
  },
  {
    name: 'Compliora',
    live: 'https://compliora.netlify.app/',
    code: 'https://github.com/Vanshika02006/Compliora',
    shot: asset('/shots/compliora'),
    device: 'browser',
    h: ['Figma to six pages.', 'Zero reloads.'],
    kind: 'Compliance Services Website',
    stack: 'JavaScript · Three.js · Netlify',
    points: [
      'Figma to a six-page site with a custom no-reload router, hover prefetching and View Transitions.',
      'A 2,600-particle Three.js morph scene that lazy-loads and pauses off-screen.',
    ],
  },
  {
    name: 'CliDemy',
    live: 'https://vanshika02006.github.io/clidemy/',
    code: 'https://github.com/Vanshika02006/clidemy',
    shot: asset('/shots/clidemy'),
    device: 'browser',
    h: ['Climate class', 'for 3-year-olds.'],
    kind: 'Climate Academy for Kids',
    stack: 'JavaScript · Three.js · Web Speech',
    points: [
      'A climate-learning site for ages 3–8: interactive 3D Earth and a scroll-driven flight between islands.',
      'Quizzes, badges, read-aloud for pre-readers, a screen-time timer and reduced-motion support.',
    ],
  },
  {
    name: 'Study Time Tracker',
    live: 'https://vanshika02006.github.io/timeplanner/',
    code: 'https://github.com/Vanshika02006/timeplanner',
    shot: asset('/shots/timeplanner'),
    device: 'browser',
    h: ['My study habits,', 'as a dashboard.'],
    kind: 'Analytics Dashboard',
    stack: 'JavaScript · Three.js',
    points: ['Turns study logs into habit insights with daily-to-cumulative line, bar and pie dashboards.'],
  },
]

export const experience = [
  {
    role: 'Full Stack Developer Intern',
    org: 'SRMIST',
    when: 'Jun 2025 – Nov 2025',
    points: [
      'Built and deployed an academic workflow platform (attendance, achievements, placements) for 25,000+ users.',
      'Owned frontend, backend, database, cloud and QA, and improved workflow efficiency by 80%.',
    ],
    stack: 'React · Next.js · Node.js · Firebase',
  },
  {
    role: 'Full Stack Developer Intern',
    org: 'Keyracer',
    when: 'Sep 2025 – Nov 2025',
    points: [
      'Redesigned UI/UX and shipped SEO-optimised components, lifting visibility and reliability by 50%.',
      'Fixed a critical cross-platform rendering flaw that broke padding and margins across devices.',
    ],
    stack: 'Node.js · Express · EJS · SQL',
  },
  {
    role: 'Research & Development Head',
    org: 'ACM SIGKDD, SRMIST',
    when: 'Ongoing',
    points: [
      'Leading ML/DL research across CNNs, OpenCV, YOLO, NLP, GenAI and RAG, building production-accuracy vision classifiers.',
      'Organised 5+ workshops, bootcamps and hackathons.',
    ],
    stack: 'PyTorch · TensorFlow · YOLO · RAG',
  },
]

export const skills = {
  'Languages & Core': ['Python', 'Java', 'C++', 'C', 'JavaScript', 'TypeScript', 'SQL', 'OOP', 'DSA'],
  Web: ['React', 'Next.js', 'Node.js', 'Express', 'EJS', 'REST', 'Three.js', 'Zoho Creator / Deluge'],
  'Data & Cloud': ['MongoDB', 'Firebase', 'MySQL', 'AWS', 'GCP', 'Vercel', 'Render', 'Docker', 'Flask'],
  'AI / ML': ['TensorFlow', 'PyTorch', 'scikit-learn', 'CNNs', 'Transformers', 'YOLO', 'OpenCV', 'LLMs', 'RAG', 'Ollama', 'n8n'],
}

export const certs = [
  'SAP Generative AI Developer',
  'OCI AI Foundations Associate',
  'Oracle AI Agent Studio Foundations',
  'OOP · IIT Roorkee',
  'Java · CMI',
  'DBMS · NPTEL',
  'CBSE 10th Board Topper',
  'Top 10 · HackerRank ReactJS Contest',
]

export const faq = [
  {
    q: 'What makes you dangerous?',
    a: 'I can take an idea from a Figma file to a deployed app with a database, a CI pipeline and a 3D scene, and then train the vision model it needs. Front to back, pixels to PyTorch.',
  },
  {
    q: "What's the work you're proudest of?",
    a: 'A platform 25,000+ students and faculty actually use every day. Plus HisabJi, an app real shopkeepers trust with their ledgers.',
  },
  {
    q: 'What do you still suck at?',
    a: "Leaving a project alone. If something renders 2px off on one phone, I won't sleep until it doesn't.",
  },
  {
    q: 'Who should not hire you?',
    a: "Anyone who wants code shipped without tests, or data sent somewhere it shouldn't go. Privacy-first isn't a slogan for me.",
  },
  {
    q: 'How soon can you start?',
    a: "yesterday. okay, the day you email me.",
  },
  {
    q: "What's the fastest way to get your best work?",
    a: 'give me a real problem, real users and honest feedback. then get out of my way and watch the commits roll in.',
  },
]

// one primary link per project (live first, else code)
projects.forEach((p) => { p.link = p.live || p.code || null })

// six ways of working (story chapter "modes"): chips come from the skills above / project write-ups
export const modes = [
  { name: 'Frontend', line: 'React, Next.js and TypeScript. Interfaces that render right on every device, down to the last 2px.',
    chips: ['React', 'Next.js', 'TypeScript', 'JavaScript', 'EJS', 'REST'],
    code: ['export default function Globe({ hits }) {', '  const [open, setOpen] = useState(false)', '  return <Scene points={hits} onPick={setOpen} />', '}'] },
  { name: 'Backend', line: 'Node, Express, Flask and SQL. APIs, databases and deploys, owned end to end.',
    chips: ['Node.js', 'Express', 'Flask', 'MongoDB', 'MySQL', 'Firebase'],
    code: ["app.post('/api/attendance', auth, async (req, res) => {", '  const row = await db.attendance.insert(req.body)', '  res.status(201).json(row)', '})'] },
  { name: 'AI / ML', line: 'PyTorch, YOLO, OpenCV and RAG. Vision models and local LLMs that run where the data lives.',
    chips: ['PyTorch', 'TensorFlow', 'scikit-learn', 'YOLO', 'OpenCV', 'RAG', 'Ollama'],
    code: ["model = YOLO('best.pt')", 'boxes = model.predict(frame, conf=0.4)', "reply = ollama.chat('local-model', history)", 'mood = empathy_engine.tune(reply)'] },
  { name: '3D & Motion', line: 'Three.js scenes that load lazily, pause off-screen and still hit 60 fps.',
    chips: ['Three.js', 'View Transitions', 'Web Speech API', 'Figma → code'],
    code: ['const cloud = new THREE.Points(geo, mat) // 2,600 particles', 'cloud.morphTo(nextShape, { duration: 1.2 })', 'io.observe(canvas) // pause when off-screen', 'renderer.setAnimationLoop(tick)'] },
  { name: 'Mobile', line: 'Android apps people trust with their money: HisabJi is live on Google Play.',
    chips: ['Android', 'Google Play', 'Privacy-first', '100+ downloads'],
    code: ['ledger.add(new Entry(customer, amount));', 'balance = credits.sum() - payments.sum();', 'history.log(customer, entry);', '// no data collected, no data shared'] },
  { name: 'Cloud & DevOps', line: 'AWS, GCP, Docker and GitHub Actions. Shipping is part of building.',
    chips: ['AWS', 'GCP', 'Docker', 'Vercel', 'Render', 'Netlify', 'GitHub Actions', 'n8n'],
    code: ['$ docker build -t traceme .', '$ gh workflow run deploy.yml', '$ vercel --prod', '✓ deployed'] },
]

// the path so far (dates only where the résumé gives them)
export const journey = [
  { when: 'School', title: 'CBSE 10th board topper', body: 'Top of the board in class 10, then senior school at Modern Delhi Public School (2021 – 2023).' },
  { when: '2024', title: 'B.Tech CSE (Core), SRMIST', body: 'Computer Science & Engineering at SRM Institute of Science and Technology, Chennai. CGPA 9.3 / 10.' },
  { when: 'Foundations', title: 'OOP, Java, DBMS', body: 'OOP from IIT Roorkee, Java from CMI, DBMS from NPTEL. And a top-10 finish in HackerRank\'s ReactJS contest.' },
  { when: 'Jun – Nov 2025', title: 'Full Stack Developer Intern, SRMIST', body: 'Built and deployed an academic workflow platform for attendance, achievements and placements. Owned frontend, backend, database, cloud and QA; workflows got 80% faster.' },
  { when: 'Sep – Nov 2025', title: 'Full Stack Developer Intern, Keyracer', body: 'Redesigned the UI/UX and shipped SEO-optimised components (+50% visibility), and fixed a cross-platform rendering bug that broke spacing across devices.' },
  { when: 'GenAI', title: 'SAP, Oracle and OCI certified', body: 'SAP Generative AI Developer, OCI AI Foundations Associate and Oracle AI Agent Studio Foundations.' },
  { when: 'Feb 2026', title: 'A chatbot with feelings, offline', body: 'A local LLM with a personality engine: tunable empathy and tone, memory across sessions, zero API calls.' },
  { when: 'Now', title: 'Seven builds shipped', body: 'From a Google Play ledger to an OSINT investigator, and still building.' },
]

export const spoken = ['English', 'Hindi', 'Punjabi', 'German (elementary)']

// next stops (the intro's promise: code to see the world). Photos: Unsplash License, see public/pl/v2/CREDITS.txt
export const postcards = [
  { img: asset('/pl/v2/sm/fuji.jpg'), place: 'Mt. Fuji', country: 'Japan' },
  { img: asset('/pl/v2/sm/nyc.jpg'), place: 'New York', country: 'USA' },
  { img: asset('/pl/v2/sm/santorini.jpg'), place: 'Santorini', country: 'Greece' },
  { img: asset('/pl/v2/sm/tokyo.jpg'), place: 'Tokyo', country: 'Japan' },
  { img: asset('/pl/v2/sm/sf.jpg'), place: 'San Francisco', country: 'USA' },
  { img: asset('/pl/v2/sm/paris.jpg'), place: 'Paris', country: 'France' },
]

// in numbers (all from the résumé / shipped work). from: where the counter starts (0 API calls counts down)
export const numbers = [
  { n: 9.3, d: 1, label: 'CGPA, B.Tech CSE at SRMIST' },
  { n: 7, label: 'builds shipped, five of them live' },
  { n: 2, label: 'full-stack internships' },
  { n: 80, suffix: '%', label: 'faster workflows on the SRMIST platform' },
  { n: 50, prefix: '+', suffix: '%', label: 'visibility after the Keyracer redesign' },
  { n: 100, suffix: '+', label: 'downloads of HisabJi on Google Play' },
  { n: 12, label: 'platforms TraceMe searches from one username' },
  { n: 0, from: 99, label: 'API calls made by the chatbot' },
]

// how she builds: three rules, each backed by shipped work
export const values = [
  { title: 'Privacy is a feature.', line: "If data doesn't need to leave the device, it doesn't.",
    proof: ['HisabJi: declared on Google Play as collecting and sharing no data', 'The chatbot: zero API calls, every conversation stays on-device', 'JollyRx: a leak-guard workflow keeps confidential details off public listings'] },
  { title: 'Built for real people.', line: 'Shopkeepers, students, kids aged 3 to 8. The user is never hypothetical.',
    proof: ['HisabJi: a ledger small businesses trust with their money', 'CliDemy: read-aloud for pre-readers and a screen-time timer', 'SRMIST: attendance, achievements and placements in one platform'] },
  { title: 'Smooth, down to the pixel.', line: 'Fast on an ordinary phone, right on every screen.',
    proof: ['Compliora: a 2,600-particle scene that lazy-loads and pauses off-screen', 'Keyracer: fixed a rendering bug that broke spacing across devices', 'CliDemy: reduced-motion support, built in from day one'] },
]

// where each tool was actually used (projects + internships); tools with an entry are lit up in the toolbox
export const usedIn = {
  JavaScript: ['Compliora', 'CliDemy', 'Study Time Tracker', 'JollyRx'],
  Python: ['Chatbot'],
  SQL: ['Keyracer'],
  React: ['SRMIST platform'],
  'Next.js': ['SRMIST platform'],
  'Node.js': ['TraceMe', 'SRMIST platform', 'Keyracer'],
  Express: ['Keyracer'],
  EJS: ['Keyracer'],
  REST: ['JollyRx'],
  'Three.js': ['TraceMe', 'Compliora', 'CliDemy', 'Study Time Tracker'],
  'Zoho / Deluge': ['JollyRx'],
  Firebase: ['SRMIST platform'],
  LLMs: ['Chatbot'],
  Ollama: ['Chatbot'],
}
