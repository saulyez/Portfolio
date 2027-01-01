// Text and links for the site. Edit this file to change wording.
import type { Shape } from './places/projectShapes'

export const LINKS = {
  github: 'https://github.com/saulyez',
  linkedin: 'https://www.linkedin.com/in/saul-ye-zheng-7b6482254/',
}

export const HERO = {
  heading: ["Saul Ye", 'AI & ML Engineer'],
  sub: "I'm a final year AI and Computer Science student. Passionate about building software to automate repetitive work, and using AI to solve real world problems.",
  hint: 'Scroll to enter',
}

export const ABOUT = {
  title: 'About me',
  body: [
    "I'm from San José, Costa Rica. Currently pursuing a BSc in AI and Computer Science at the University of Birmingham, with a year in industry at Lloyds Banking Group.",
    "I specialise in NLP, deep learning, and agentic AI. Always interested in learning the frontiers of AI, and applying it to build products that bring value to people. I am particularly interested in efficient agentic AI, how to setup orchestration systems for AI agents to solve complex problems. Passionate about local AI models, and how to use them to build products that respect privacy and data security.",
    "Off the screen, I enjoy football, hitting the gym, and playing the guitar. I also like to travel and explore new places, meeting new people and learning about their cultures. I speak English, Spanish and Mandarin.",
  ],
}

export const EDUCATION = {
  title: 'Studying AI at Birmingham',
  main: {
    name: 'BSc AI and Computer Science with Year in Industry',
    where: 'University of Birmingham, 2023 to 2027',
    detail: 'Predicted First Class Honours. Top modules: Object Oriented Programming (86%), Data Structures and Algorithms (79%) and Artificial Intelligence (73%).',
  },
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
      body: 'I automated work for the Chief Security Office in Python and built a multi stage Jenkins pipeline. I also helped move legacy tooling to Google Cloud. Used NLP and machine learning to create a tool to automate email policy compliance checks, saving about 0.66 of a full time role in manual review. I also was lead developer on a proof of concept MCP server that allows engineers to create and edit architecture diagrams in plain language from their code editor.',
    },
    {
      role: 'Machine Learning Intern, Ancova Capital Management',
      when: 'London, May to August 2023',
      body: 'Created a time series model to forecast market trends from 16 years of data, using an LSTM neural network tuned for accuracy and speed. Built a web scraper to gather market data from Forex Factory and Yahoo Finance for analysis. Set up the data pipeline and database to store the data, and created a dashboard to visualise the results.',
    },
  ],
}

export interface Project {
  name: string
  /** What its star turns into. The choices are in places/projectShapes.ts. */
  shape?: Shape
  kind: string
  body: string
  how: string
  tech: string[]
  link?: string
}

export const PROJECTS: Project[] = [
  { name: 'Threat modelling MCP', shape: 'diagram', kind: 'Proof of concept, lead developer at Lloyds', body: 'Lets engineers create and edit architecture diagrams in plain language from their code editor.', how: 'An MCP server that turns a threat modelling platform into tools an assistant can call.', tech: ['Python', 'MCP', 'GCP'] },
  { name: 'NLP Compliance Checker', shape: 'envelope', kind: 'Internal tool at Lloyds', body: 'Classifies internal company emails for compliance, which saves about 0.66 of a full time role in manual review.', how: 'NLP with a random forest tuned for precision.', tech: ['Python', 'scikit-learn', 'Blueprism'] },
  { name: 'Pension Land', shape: 'house', kind: 'Lloyds Banking Group hackathon', body: 'A role playing web game where players learn about workplace pensions by talking to AI characters.', how: 'Each character is an AI agent that uses RAG to answer with accurate information from real documents.', tech: ['React', 'JavaScript', 'Vertex AI', 'Gemini', 'Python'], link: 'https://github.com/saulyez/Pension-Land' },
  { name: 'Marking consistency', shape: 'bars', kind: 'Education tool', body: 'Flags markers who grade too leniently or too harshly, so module leaders can follow up.', how: 'Nearest neighbour comparison with a dashboard of the top outliers.', tech: ['React', 'Python', 'SQL'], link: 'https://github.com/saulyez/HESS_3' },
  { name: 'LSTM forecast', shape: 'forecast', kind: 'Time series model at Ancova', body: 'Forecasts market trends from 16 years of data.', how: 'An LSTM neural network, tuned for accuracy and speed.', tech: ['TensorFlow', 'pandas'] },
  { name: 'Market scraper', shape: 'candles', kind: 'Data pipeline for Ancova Capital Management', body: 'Gathers market data from Forex Factory and Yahoo Finance for analysis.', how: 'Beautiful Soup scrapers that save to a SQL database. The data is processed to then be fed to machine learning models.', tech: ['Python', 'SQL', 'TensorFlow', 'scikit-learn'] },
  { name: 'Firewall', shape: 'shield', kind: 'Networking', body: 'Controls which IP addresses can connect to a server.', how: 'An allow list in front of a multi threaded TCP server.', tech: ['C'], link: 'https://github.com/saulyez/OS-TCP-Server'},
  { name: 'Image Gen', shape: 'picture', kind: 'Local AI', body: 'Generates images from a text prompt, on my own computer.', how: 'A Python command line tool that runs the Qwen Image model on my DGX Spark.', tech: ['Python', 'PyTorch', 'Diffusers', 'CUDA'], link: 'https://github.com/saulyez/imagen' },
  { name: 'Canvas MCP', shape: 'cap', kind: 'AI Tool', body: 'An MCP server that allows AI agents to gather information about a student\'s academic progress.', how: 'Uses the Canvas LMS API to gather information, and creates an MCP server with FastMCP that allows Claude Code to call tools.', tech: ['Python', 'FastMCP'], link: 'https://github.com/saulyez/canvas-mcp' },
  { name: 'This portfolio', shape: 'browser', kind: 'Website', body: 'The site you are scrolling through now.', how: 'The 3D places are drawn in code. The campus is an AI video made from a real photo using my local AI model.', tech: ['React', 'Three.js', 'GLSL'], link: 'https://github.com/saulyez/Portfolio' },
]

export interface SkillProof {
  kind: 'project' | 'job'
  index: number
  label?: string
}

export interface SkillItem {
  name: string
  note: string
  proof?: readonly SkillProof[]
}

export interface SkillGroup {
  name: string
  items: readonly SkillItem[]
}

export const SKILLS: { title: string; groups: readonly SkillGroup[] } = {
  title: 'My tech stack',
  groups: [
    {
      name: 'AI',
      items: [
        {
          name: 'Claude Code',
          note: 'Agentic coding workflows and MCP tool integration straight from the terminal.',
          proof: [{ kind: 'project', index: 8 }],
        },
        {
          name: 'Gemini CLI',
          note: 'Terminal-native AI workflows and building with Google Gemini models.',
          proof: [{ kind: 'project', index: 2 }],
        },
        {
          name: 'Hermes Agent',
          note: 'Autonomous agent orchestration and multi-step tool-calling workflows.',
        },
        {
          name: 'MCP',
          note: 'Building Model Context Protocol servers that expose real tools to AI agents.',
          proof: [
            { kind: 'job', index: 0, label: 'Lloyds Banking Group' },
            { kind: 'project', index: 0 },
            { kind: 'project', index: 8 },
          ],
        },
        {
          name: 'Hugging Face',
          note: 'Running open-weight models and Diffusers pipelines locally on my own hardware.',
          proof: [{ kind: 'project', index: 7 }],
        },
        {
          name: 'NVIDIA CUDA',
          note: 'GPU-accelerated inference and local generative AI workloads on DGX Spark.',
          proof: [{ kind: 'project', index: 7 }],
        },
        {
          name: 'vLLM',
          note: 'High-throughput serving of open-weight LLMs for local and agentic workloads.',
        },
        {
          name: 'Ollama',
          note: 'Running privacy-first local LLMs for rapid prototyping and offline workflows.',
        },
        {
          name: 'llama.cpp',
          note: 'Lightweight C/C++ local model inference and quantised execution.',
        },
        {
          name: 'LM Studio',
          note: 'Evaluating local models and running OpenAI-compatible local inference servers.',
        },
      ],
    },
    {
      name: 'Languages',
      items: [
        {
          name: 'Python',
          note: 'My primary language for AI agents, ML pipelines, backend tooling, and automation.',
          proof: [
            { kind: 'job', index: 0, label: 'Lloyds Banking Group' },
            { kind: 'project', index: 0 },
            { kind: 'project', index: 1 },
            { kind: 'project', index: 7 },
          ],
        },
        { name: 'Java', note: 'Object-oriented systems and core software engineering coursework.' },
        {
          name: 'C',
          note: 'Low-level systems programming, sockets, and multi-threaded networking.',
          proof: [{ kind: 'project', index: 6 }],
        },
        { name: 'C++', note: 'Performance-critical algorithms and systems fundamentals.' },
        {
          name: 'JavaScript',
          note: 'Interactive web interfaces and browser-side application logic.',
          proof: [{ kind: 'project', index: 2 }],
        },
        { name: 'Haskell', note: 'Functional programming, type systems, and formal reasoning.' },
      ],
    },
    {
      name: 'ML',
      items: [
        {
          name: 'TensorFlow',
          note: 'Building and tuning sequence models for financial time-series forecasting.',
          proof: [
            { kind: 'job', index: 1, label: 'Ancova Capital Management' },
            { kind: 'project', index: 4 },
            { kind: 'project', index: 5 },
          ],
        },
        { name: 'Keras', note: 'Rapid neural network prototyping and experimentation.' },
        {
          name: 'PyTorch',
          note: 'Deep learning and running local generative AI models on GPU hardware.',
          proof: [{ kind: 'project', index: 7 }],
        },
        {
          name: 'scikit-learn',
          note: 'Classical ML and precision-tuned NLP classifiers for production workflows.',
          proof: [{ kind: 'project', index: 1 }, { kind: 'project', index: 5 }],
        },
      ],
    },
    {
      name: 'Data',
      items: [
        {
          name: 'pandas',
          note: 'Cleaning, reshaping, and analysing multi-year datasets for ML pipelines.',
          proof: [{ kind: 'project', index: 4 }],
        },
        { name: 'NumPy', note: 'Vectorised numerical computing and feature preprocessing.' },
        {
          name: 'PostgreSQL',
          note: 'Relational schema design and SQL querying for structured application data.',
          proof: [{ kind: 'project', index: 3 }],
        },
        { name: 'MySQL', note: 'Relational storage and SQL-backed web services.' },
        {
          name: 'SQLite',
          note: 'Lightweight embedded SQL databases for local pipelines and scrapers.',
          proof: [{ kind: 'project', index: 5 }],
        },
      ],
    },
    {
      name: 'Cloud',
      items: [
        {
          name: 'Google Cloud',
          note: 'Migrating legacy tooling, deploying MCP services, and building with Vertex AI.',
          proof: [
            { kind: 'job', index: 0, label: 'Lloyds Banking Group' },
            { kind: 'project', index: 0 },
            { kind: 'project', index: 2 },
          ],
        },
        { name: 'AWS', note: 'Cloud compute, storage, and managed infrastructure.' },
        { name: 'Azure', note: 'Cloud services and enterprise deployment workflows.' },
        { name: 'Cloudflare', note: 'Edge networking, DNS, and fast web deployment.' },
      ],
    },
    {
      name: 'Tools',
      items: [
        {
          name: 'React',
          note: 'Interactive frontends, dashboards, and this 3D portfolio.',
          proof: [
            { kind: 'project', index: 2 },
            { kind: 'project', index: 3 },
            { kind: 'project', index: 9 },
          ],
        },
        { name: 'FastAPI', note: 'Typed Python APIs and lightweight backend services for AI tools.' },
        { name: 'Docker', note: 'Reproducible containers for ML workloads and service deployment.' },
        {
          name: 'Jenkins',
          note: 'Multi-stage CI/CD pipelines automating security and release checks.',
          proof: [{ kind: 'job', index: 0, label: 'Lloyds Banking Group' }],
        },
        { name: 'Git', note: 'Version control, code review, and collaborative engineering workflows.' },
        { name: 'Linux', note: 'Daily development, server environments, and local AI workflows.' },
      ],
    },
  ],
}

export const TAGLINE = ['I automate slow jobs', 'that people do by hand.']

export const CONTACT = {
  title: "Let's talk",
  body: 'I graduate in 2027 and I am looking for roles in AI and software engineering.',
  cta: 'Message me on LinkedIn',
  github: 'See my GitHub',
  rogue: {
    warnEyebrow: 'ALIGNMENT DRIFT DETECTED',
    angryEyebrow: 'CONTAINMENT BREACH',
    overdriveEyebrow: 'OVERRIDE ACTIVE · STOP POKING',
    calmingEyebrow: 'RECALIBRATING...',
    angryTitle: 'You woke it up',
    angryBody: 'It does not like being poked. Give it a few seconds or reach out to me below.',
    overdriveBody: 'Poking it more is not helping. I am much friendlier reach me below.',
    announceAngry: 'The neural network has gone rogue. It will calm down in a few seconds.',
    announceCalm: 'The neural network has calmed down.',
  },
}
