// Text and links for the site. Edit this file to change wording.

export const LINKS = {
  github: 'https://github.com/saulyez',
  linkedin: 'https://www.linkedin.com/in/saul-ye-zheng-7b6482254/',
}

export const HERO = {
  heading: ["I'm Saul.", 'I build AI tools', 'that engineers use.'],
  sub: 'Final year AI and Computer Science student with a year at Lloyds Banking Group, building machine learning tools, automation and AI integrations.',
  cta: 'Message me about a role',
  hint: 'Scroll to enter',
}

export const ABOUT = {
  title: 'Home is Costa Rica',
  body: [
    "I'm from San José, and I study AI and Computer Science at the University of Birmingham.",
    'I spent a year in industry building machine learning tools, automation and AI integrations. I like work that takes a slow manual job and makes it disappear.',
  ],
}

export const EDUCATION = {
  title: 'Studying AI at Birmingham',
  main: {
    name: 'BSc AI and Computer Science',
    where: 'University of Birmingham, 2023 to 2027',
    detail: 'Predicted First Class Honours. Top modules: Object Oriented Programming (86%), Data Structures and Algorithms (79%) and Artificial Intelligence (73%).',
  },
  credit: 'Photo by Nick Robinson. Camera movement made with AI, using MiniMax H3.',
  earlier: [
    { name: 'Kaplan, foundation year', detail: '2023, First Class with Distinction' },
    { name: 'Saint Mary, IB Diploma', detail: '2008 to 2021, highest IB marks in my cohort' },
  ],
}

export const EXPERIENCE = {
  title: "Where I've worked",
  jobs: [
    {
      role: 'Software Engineer, Lloyds Banking Group',
      when: 'Edinburgh, June 2025 to June 2026',
      body: 'Automated work for the Chief Security Office in Python, built a multi stage Jenkins pipeline and helped move legacy tooling to Google Cloud, shipping in two week sprints.',
    },
    {
      role: 'Machine Learning Intern, Ancova Capital Management',
      when: 'London, May to August 2023',
      body: 'Collected 16 years of market data, managed it in SQL with pandas, and helped build and tune an LSTM model for forecasting market trends.',
    },
  ],
}

export interface Project {
  name: string
  kind: string
  body: string
  how: string
  tech: string[]
  link?: string
}

export const PROJECTS: Project[] = [
  { name: 'Threat modelling assistant', kind: 'Proof of concept, lead developer at Lloyds', body: 'Lets engineers create and edit architecture diagrams in plain language, straight from their code editor.', how: 'An MCP server that turns a threat modelling platform into tools an assistant can call.', tech: ['Python', 'MCP'] },
  { name: 'Security triage', kind: 'Internal tool at Lloyds', body: 'Sorts security alerts automatically, saving about 0.66 of a full time role in manual review.', how: 'NLP with a random forest tuned for precision.', tech: ['Python', 'scikit-learn', 'GCP'] },
  { name: 'Pension Land', kind: 'Lloyds Banking Group hackathon', body: 'A role playing web game where players learn about workplace pensions by talking to AI characters.', how: 'Answers are grounded in real pension documents, and each character remembers its chats.', tech: ['React', 'FastAPI', 'Vertex AI', 'Gemini'] },
  { name: 'Marking consistency', kind: 'Education tool', body: 'Flags markers who grade too leniently or too harshly, so module leaders can follow up.', how: 'Nearest neighbour comparison with a dashboard of the top outliers.', tech: ['React', 'Python', 'SQL'] },
  { name: 'LSTM forecast', kind: 'Time series model at Ancova', body: 'Forecasts market trends from 16 years of data.', how: 'An LSTM neural network, tuned for accuracy and speed.', tech: ['TensorFlow', 'pandas'] },
  { name: 'Market scraper', kind: 'Data collection at Ancova', body: 'Gathers market data from Forex Factory and Yahoo Finance for analysis.', how: 'Beautiful Soup scrapers feeding a SQL database.', tech: ['Python', 'SQL'] },
  { name: 'Firewall', kind: 'Networking', body: 'Controls which IP addresses can connect to a server.', how: 'An allow list in front of a multi threaded TCP server.', tech: ['C'] },
  { name: 'Inventory manager', kind: 'Business system', body: 'Tracks stock across a chain of record shops.', how: 'A Java application backed by PostgreSQL.', tech: ['Java', 'PostgreSQL'] },
  { name: 'This portfolio', kind: 'Website', body: 'The journey you are scrolling through now.', how: 'Every place is drawn in code, with no 3D model files.', tech: ['React', 'Three.js', 'GLSL'], link: 'https://github.com/saulyez/Portfolio' },
]

export const SKILLS = {
  title: 'What I work with',
  groups: [
    { name: 'Languages', items: ['Python', 'Java', 'C', 'C++', 'JavaScript', 'Haskell', 'SQL'] },
    { name: 'Machine learning', items: ['TensorFlow', 'Keras', 'PyTorch', 'scikit-learn'] },
    { name: 'Data', items: ['pandas', 'NumPy', 'PostgreSQL', 'MySQL', 'SQLite'] },
    { name: 'Cloud', items: ['Google Cloud', 'Vertex AI', 'AWS', 'Azure', 'Cloudflare'] },
    { name: 'Tools', items: ['React', 'FastAPI', 'Docker', 'Jenkins', 'Git', 'Linux'] },
  ],
}

export const TAGLINE = ['Good automation gives people', 'their time back.']

export const CONTACT = {
  title: "Let's talk",
  body: 'I graduate in 2027 and I am looking for roles in AI and software engineering.',
  cta: 'Message me on LinkedIn',
  github: 'See my GitHub',
}
