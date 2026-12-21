const meta = {
  title: "Kartikey Sondhi — AI Engineer",
  description: "Kartikey Sondhi — AI engineer building LLM applications, guardrails and evaluation. Bengaluru.",
};

const intro = {
  name: "Kartikey Sondhi",
  status: "Available for conversations · Bengaluru",
  lede: "Agents, retrieval, guardrails and evaluation — shipped to production. Founder of Usovo, a local-first AI audio studio.",
};

const experience = [
  {
    role: "Data Scientist 2",
    org: "Deloitte",
    flex: "Big Four",
    dates: "Jul 2025 — Present",
    team: "Product Engineering · Strategy, Audit, Tax, Risk Advisory",
    points: [
      "Lifted SQL-generation query pass rates to 92% and cut evaluation noise by 76% with replay diagnostics.",
      "20x faster queries with async requests, dependency graphs and batching; report generation down from 12–14 hours to 2.",
      "Output guardrails that remove up to 98% of faulty chatbot answers, plus Neo4j Graph RAG for contextual reasoning.",
    ],
  },
  {
    role: "Founder & Engineer",
    org: "Usovo",
    flex: "Paying customers",
    dates: "Apr 2024 — Present",
    team: "Voice AI for macOS",
    points: [
      "On-device speech models for system-wide read-aloud, voice cloning and multi-voice audiobooks.",
      "0.4–0.8s to first audio through model pre-warming and streaming generation, with no cloud inference bill.",
      "350+ downloads and 10+ paying customers.",
    ],
  },
  {
    role: "Data Scientist Intern",
    org: "Deloitte",
    dates: "Apr–Jul 2024 · Jan–Jul 2025",
    team: "Audit AI",
    points: [
      "Agentic OCR and vision-model extraction for messy audit documents: 21% more accurate.",
      "Corrective RAG for accounting-standard questions: 18% better answers.",
    ],
  },
];

const recommendations = [
  { quote: "A fantastic grasp on AI — an excellent resource/leader that one can have in the team.", name: "Rohit Bhatia", title: "Senior Engineer, Cognition ($78B valuation) · ex Dyte (acq. by Cloudflare)" },
  { quote: "Kartikey clears any hurdle with research-backed solutions.", name: "Drew Kirchhoff", title: "ex Product Manager, TikTok (ByteDance)" },
  { quote: "A sound engineer that embodies the vision and executes end-to-end.", name: "Samridhhi Sondhi", title: "Strategic Art Director, Sui Foundation · business partner on freelance work" },
];

const projects = [
  { title: "Usovo", tag: "Founder · Paying customers", desc: "Local-first AI audio studio for Apple silicon. Solo build — design system, Electron app, MLX inference. Voice clones cut from 345s to under 7s.", link: "https://usovo.in" },
  { title: "Prosody", tag: "Voice agent humanizer · In progress", desc: "Real-time voice engine on Whisper.cpp and WavLM that reads 6 acoustic signals to shape how an AI character replies. 372ms median processing against a 400ms target." },
  { title: "Tag Bench", tag: "Multi-agent LLM & RL benchmark", desc: "A 5v5 partial-information tag game for testing AI agents. Across 2,800+ LLM calls, abliterated Llama 3.2 hallucinated 5x more targets. Both teams also train by PPO self-play.", link: "https://github.com/KabhiCodeKabhiFork/Tag" },
  { title: "Lifelong Dynamic Timed A*", tag: "First author · VEHITS 2024", desc: "Time-aware replanning for congested road networks. 29–48% less travel time than A* in simulation.", link: "https://pdfs.semanticscholar.org/1f56/313f3f5f090c94ecba7101ddf6f6dc21c125.pdf" },
  { title: "PromptGuard", tag: "Open source · MIT", desc: "Python library that flags prompt injection before it reaches an LLM. Keyword pass plus embedding check, with explainable results.", link: "https://github.com/KabhiCodeKabhiFork/PromptGaurd-main" },
  { title: "Truck route & ELD planner", tag: "In production", desc: "Heuristic truck routing with printable ELD plans, used daily by a US trucking company.", link: "https://truck-route-eld.vercel.app" },
  { title: "Self-driving simulation", tag: "Neural nets · vanilla JS", desc: "A from-scratch neural network learns to drive a track through human feedback.", link: "https://self-driving-1.onrender.com/" },
  { title: "CNN-LSTM market prediction", tag: "Deep learning", desc: "Ensemble trained from scratch for the Jane Street Market Prediction challenge.", link: "https://github.com/KabhiCodeKabhiFork/CNN_LSTM_Ensemble_Stock_Prediction" },
];

const skills = [
  { title: "Languages", items: ["Python", "SQL", "JavaScript", "TypeScript"] },
  { title: "AI", items: ["PyTorch", "Hugging Face", "Apple MLX", "Whisper.cpp", "WavLM", "MiniLM", "LoRA", "Ollama"] },
  { title: "Backend & apps", items: ["FastAPI", "Django", "PostgreSQL", "Redis", "Neo4j", "Docker", "Electron", "React"] },
  { title: "Agentic tooling", items: ["Claude Code", "MCP"] },
];

const contactConfig = {
  YOUR_EMAIL: "kartikeysondhi@gmail.com",
  description: "Open to collaborators, investors, early users and teams that move fast.",
  // EmailJS — if these env vars are set the form sends directly; otherwise it falls back to mailto.
  YOUR_SERVICE_ID: process.env.REACT_APP_EMAILJS_SERVICE_ID,
  YOUR_TEMPLATE_ID: process.env.REACT_APP_EMAILJS_TEMPLATE_ID,
  YOUR_USER_ID: process.env.REACT_APP_EMAILJS_USER_ID,
};

const socialprofils = {
  github: { label: "KabhiCodeKabhiFork", url: "https://github.com/KabhiCodeKabhiFork" },
  linkedin: { label: "/in/kartikeysondhi", url: "https://www.linkedin.com/in/kartikeysondhi/" },
};

export { meta, intro, experience, recommendations, projects, skills, contactConfig, socialprofils };
