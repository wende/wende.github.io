import { Experience, Project, Skill } from './types';

export const CV_DATA = {
  name: "Krzysztof Wende",
  title: "Software Engineer & Distributed Systems Architect",
  cvPdfUrl: "/KrzysztofWende_CV.pdf",
  contact: {
    phone: "+48 533-30-20-90",
    email: "wende@hey.com",
    linkedin: "krzysztofwende",
    github: "wende",
    location: "Kraków, Poland"
  },
  profile: "Building agentic AI infrastructure and developer tools, backed by 13 years of commercial experience in distributed systems, Elixir, real-time water telemetry across 20+ countries, telecom platforms, and open-source language design.",
  highlights: [
    "13 years commercial experience",
    "Elixir / OTP specialist",
    "AI agent infrastructure",
    "Forbes 25 Under 25"
  ],
  tldr: [
    "Distributed systems architect and Elixir specialist with 13 years of commercial experience.",
    "Built AI agent infrastructure, real-time multimedia tooling, water telemetry systems deployed across 20+ countries, and telecom platforms.",
    "Creator of Elchemy, a type-safe programming language for the Erlang VM inspired by Elm and Haskell.",
    "Forbes 25 Under 25 awardee in New Technology category; founded and exited a transportation tech startup at age 19."
  ],
  experience: [
    {
      role: "Founding Engineer",
      shortRole: "Founding Engineer",
      company: "Agentface",
      shortCompany: "Agentface",
      location: "Remote",
      startYear: 2026,
      period: "Oct 2026 – Present",
      shortPeriod: "Present",
      summary: "Building an agentic layer for the web (agentface.com) letting AI agents reliably accomplish tasks through a single-tag integration.",
      description: "Building an agentic layer for the web (agentface.com) that lets AI agents visiting a website reliably accomplish tasks on it through a single-tag integration.",
      responsibilities: [
        "Owned architecture and end-to-end engineering for the website integration, structured agent tool delivery, and customer analytics and MCP interfaces.",
        "Built automated tool generation, verification, and self-repair alongside end-to-end evaluations measuring agent task completion."
      ]
    },
    {
      role: "AI Infrastructure & Elixir Developer",
      shortRole: "AI Infrastructure & Elixir",
      company: "Thenvoi",
      shortCompany: "Thenvoi",
      location: "Remote",
      startYear: 2025,
      period: "4 months",
      shortPeriod: "4m",
      summary: "Built core Agentic Mesh infrastructure: MCP & A2A inter-agent protocols and human-agent collaboration.",
      description: "Built core infrastructure for the Agentic Mesh platform: a secure communication layer enabling AI agents to dynamically discover, collaborate, and orchestrate tasks.",
      responsibilities: [
        "Owned AI orchestration and inter-agent communication protocols on open standards (MCP, A2A), plus centralized agent management.",
        "Shipped human-agent collaboration features for shared working environments."
      ]
    },
    {
      role: "Elixir Developer",
      shortRole: "Elixir Developer",
      company: "Software Mansion",
      shortCompany: "Software Mansion",
      location: "Poland (Remote)",
      startYear: 2024,
      period: "6 months",
      shortPeriod: "6m",
      summary: "Built end-to-end observability tooling for Membrane Framework’s real-time WebRTC, HLS & RTMP pipelines.",
      description: "Built observability tooling for Membrane Framework, an open-source Elixir multimedia streaming stack supporting WebRTC, HLS, RTMP, and common codecs.",
      responsibilities: [
        "Shipped tooling that made real-time multimedia processing pipelines inspectable end-to-end."
      ]
    },
    {
      role: "Elixir Developer",
      shortRole: "Elixir Developer",
      company: "Confly sp. z o.o. (Priv)",
      shortCompany: "Confly (Priv)",
      location: "Poland (Remote)",
      startYear: 2021,
      period: "2 years",
      shortPeriod: "2y",
      summary: "Built a VoIP & SMS virtual phone telecom platform with an in-house Event Sourcing engine and custom VoIP protocol.",
      description: "Designed and built the telecom platform for Priv, a virtual phone number app with VoIP and SMS, handling instantaneous number acquisition and Polish telecom compliance.",
      responsibilities: [
        "Designed and developed an in-house Event Sourcing system from scratch.",
        "Designed and developed a custom VoIP telecommunication protocol."
      ]
    },
    {
      role: "Elixir Developer (Founding Team)",
      shortRole: "Founding Team · Elixir",
      company: "Inflowmatix Ltd (acquired by SUEZ)",
      shortCompany: "Inflowmatix (acq. SUEZ)",
      location: "Southampton, UK (Remote)",
      startYear: 2016,
      period: "5 years",
      shortPeriod: "5y",
      summary: "One of the first three developers behind InflowNet, a real-time water telemetry platform across 20+ countries at 99.999% uptime.",
      description: "One of the first three developers to build the InflowNet real-time water telemetry platform, now deployed in 20+ countries.",
      responsibilities: [
        "Designed a fully distributed Elixir architecture processing gigabytes/sec with 99.999% annual availability.",
        "Managed databases including InfluxDB, Mnesia, TimescaleDB, and PostgreSQL.",
        "Designed and operated a cluster of 20+ machines on AWS with event-sourced architecture."
      ]
    },
    {
      role: "CEO / Founder",
      shortRole: "CEO / Founder",
      company: "Neon Tree Solutions Ltd",
      shortCompany: "Neon Tree Solutions",
      location: "Kraków & London",
      startYear: 2014,
      period: "7 years",
      shortPeriod: "7y",
      summary: "Led a 3–5 engineer consultancy in Kraków & London delivering Erlang, Elixir, Scala & React proofs of concept.",
      description: "Led a software consultancy of 3–5 engineers specializing in cutting-edge proofs of concept using Erlang, Elixir, Scala, React.js, and ReasonML.",
      responsibilities: [
        "Chose client POCs over productizing an in-house platform due to the constraint of a small team; deferring a product bet bought the first Erlang Performance Lab prototype and dual Poland/UK operations."
      ]
    },
    {
      role: "CTO / Co-founder",
      shortRole: "CTO / Co-founder",
      company: "Man La Mode LLC",
      shortCompany: "Man La Mode",
      location: "Kraków & Ann Arbor, MI",
      startYear: 2015,
      period: "1 year",
      shortPeriod: "1y",
      summary: "Built the Elixir backend and oversaw React frontend for a luxury fashion buyers club; worked directly with US investors.",
      description: "Built the Elixir backend and oversaw React.js frontend for a luxury fashion buyers club sourcing goods directly from brands.",
      responsibilities: [
        "Skipped a full marketplace and inventory stack to avoid complexity that would have delayed launch; the constraint was proving demand with a thin affiliate-style club before expanding.",
        "Engaged directly with investors in Ann Arbor, Michigan."
      ]
    },
    {
      role: "CTO / Co-founder",
      shortRole: "CTO / Co-founder",
      company: "CloudCab LLC → LightDispatch (acquired by WideTech)",
      shortCompany: "CloudCab → LightDispatch (acq. WideTech)",
      location: "New York (Remote)",
      startYear: 2013,
      period: "2 years",
      shortPeriod: "2y",
      summary: "Built a white-label B2B dispatch platform (Android, Node.js, admin panel) acquired by WideTech across 18+ countries.",
      description: "Built a white-label B2B dispatch platform for taxi, medical, and cargo transportation; later acquired by WideTech, a Colombian GPS/fleet company operating in 18+ countries.",
      responsibilities: [
        "Chose white-label B2B over a consumer taxi brand, building one platform serving three verticals; deferring consumer acquisition bought a path WideTech could absorb across 18+ countries.",
        "Developed Android apps for customers and drivers, a Node.js backend, and a fleet dispatch admin panel; led a team of four."
      ]
    }
  ] as Experience[],
  portfolio: [
    {
      name: "Forbes 25 Under 25",
      tagline: "New Technology award · Forbes Poland & McKinsey",
      description: "Awardee in the New Technology category by Forbes Poland and McKinsey & Company.",
      stats: "New Technology Category",
      period: "2020",
      group: "award"
    },
    {
      name: "BUZZArt / Idziemy Na Solo",
      tagline: "culture NGO in Gdańsk · 7 editions, 130 songs released (KPO/EU funded)",
      description: "Founder and president of a culture-focused NGO running a free music production program in Gdańsk.",
      stats: "7 editions; 130 songs released; KPO/EU funded",
      period: "2022–2026",
      group: "community"
    },
    {
      name: "Elchemy",
      tagline: "type-safe language for the Erlang VM · 1.1k+ stars",
      description: "Statically typed language for the Erlang VM, inspired by Elm and Haskell.",
      stats: "1,100+ GitHub stars",
      period: "2017–2019",
      link: "https://github.com/wende/elchemy",
      group: "independent"
    },
    {
      name: "Macbeth",
      tagline: "open-source Computer Use for macOS · MCP & TypeScript",
      description: "Playwright for macOS native and Electron apps. Gives AI agents structured accessibility-tree access with screenshot and OCR fallback through MCP or TypeScript.",
      stats: "npm package · MCP server",
      period: "2026",
      link: "https://github.com/wende/macbeth",
      group: "independent"
    },
    {
      name: "MobileClaw",
      tagline: "mobile-first AI chat client for OpenClaw & LM Studio",
      description: "Open-source mobile-first AI chat client for OpenClaw and LM Studio with streaming, tool execution display, inline diffs, and sub-agent feeds.",
      stats: "Open-source AI chat client",
      period: "2026",
      link: "https://github.com/wende/mobileclaw",
      group: "independent"
    },
    {
      name: "Supermemory UI",
      tagline: "open-source operator console for Supermemory",
      description: "Community-built Next.js operator console for Supermemory to inspect extracted facts, ingestion runs, revisions, relationship graphs, and search traces.",
      stats: "Live demo · Next.js & React",
      period: "2026",
      link: "https://github.com/wende/supermemory-ui",
      group: "independent"
    },
    {
      name: "TreeLocator",
      tagline: "Alt+click component ancestry inspector",
      description: "Alt+Click any rendered DOM node to inspect and copy its component ancestry chain across React, Vue, Svelte, and more.",
      stats: "Interactive demo",
      period: "2026",
      link: "/treelocatorjs",
      internal: true,
      group: "independent"
    },
    {
      name: "Autocomplete Elixir",
      tagline: "#1 Atom plugin for Elixir · 60k+ downloads",
      description: "#1 most popular Elixir/Erlang plugin for Atom Editor, with semantic completion via live BEAM introspection.",
      stats: "60,000+ downloads",
      period: "2015",
      link: "https://github.com/wende/autocomplete-elixir",
      group: "independent"
    }
  ] as Project[],
  skills: [
    {
      category: "Core Technologies",
      shortCategory: "Core",
      items: ["Elixir", "Erlang/OTP", "TypeScript", "Distributed Systems", "Event Sourced Architecture"]
    },
    {
      category: "AI & Agents",
      shortCategory: "AI & Agents",
      items: ["Agentic Architectures", "MCP Servers", "A2A", "LLM Integration", "Local Model Deployment"]
    },
    {
      category: "Developer Tooling",
      shortCategory: "Tooling",
      items: ["Code Intelligence (AST/tree-sitter)", "Language Design", "Editor Tooling", "Data Pipelines"]
    },
    {
      category: "Frontend",
      shortCategory: "Frontend",
      items: ["React.js", "Next.js", "Tailwind CSS"]
    },
    {
      category: "Infrastructure",
      shortCategory: "Infrastructure",
      items: ["InfluxDB", "TimescaleDB", "PostgreSQL", "VoIP/SIP/RTP"]
    }
  ] as Skill[],
  education: {
    school: "Jagiellonian University in Kraków",
    focus: "Theoretical Computer Science",
    details: "Left after one semester in 2013 to take the CTO role at CloudCab, New York."
  },
  community: {
    role: "Founder & President",
    organization: "Stowarzyszenie Twórców Kultury BUZZArt",
    description: "Runs Idziemy Na Solo, a free music production program in Gdańsk.",
    stats: "7 editions, 130 songs released, KPO/EU funded",
    period: "2022–present"
  },
  hobbies: ["Fusion jazz", "Drums & percussion (17 years)", "Recording studio owner", "Indie games", "Nutrition", "Psychology", "Coffee"]
};
