#!/usr/bin/env python3
"""Generate Krzysztof Wende CV — minimal editorial layout matching wende.github.io."""

from pathlib import Path

from reportlab.lib.colors import HexColor
from reportlab.lib.enums import TA_LEFT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.pdfmetrics import registerFontFamily
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen import canvas
from reportlab.platypus import Paragraph

ROOT = Path(__file__).resolve().parent
REPO_ROOT = ROOT.parent
FONTS = ROOT / "fonts"
OUT = ROOT / "KrzysztofWende_CV.pdf"
JUNE = ROOT / "KrzysztofWende_CV_June.pdf"
PUBLIC_OUT = REPO_ROOT / "public" / "KrzysztofWende_CV.pdf"

# Exact palette matched to wende.github.io (minimal editorial light)
CANVAS_BG = HexColor("#FCFCFC")
INK_PRIMARY = HexColor("#1A1A1A")
INK_SECONDARY = HexColor("#525252")
INK_TERTIARY = HexColor("#858585")
UNDERLINE = HexColor("#C7C7C7")
HAIRLINE = HexColor("#E9E9E9")

PAGE_W, PAGE_H = A4  # 595.28 x 841.89 pt
MARGIN_X = 52.0
MARGIN_TOP = 46.0
MARGIN_BOTTOM = 42.0
CONTENT_RIGHT = PAGE_W - MARGIN_X
CONTENT_W = CONTENT_RIGHT - MARGIN_X
BULLET_INDENT = 11.0


def register_fonts():
    pdfmetrics.registerFont(TTFont("Inter", str(FONTS / "Inter-Regular.ttf")))
    pdfmetrics.registerFont(TTFont("Inter-Medium", str(FONTS / "Inter-Medium.ttf")))
    pdfmetrics.registerFont(TTFont("Inter-SemiBold", str(FONTS / "Inter-SemiBold.ttf")))
    pdfmetrics.registerFont(TTFont("Inter-Italic", str(FONTS / "Inter-Italic.ttf")))
    pdfmetrics.registerFont(
        TTFont("InterDisplay-Medium", str(FONTS / "InterDisplay-Medium.ttf"))
    )
    registerFontFamily(
        "Inter",
        normal="Inter",
        bold="Inter-SemiBold",
        italic="Inter-Italic",
        boldItalic="Inter-SemiBold",
    )


def style(size: float, leading: float, color=INK_SECONDARY, font="Inter"):
    return ParagraphStyle(
        f"s_{font}_{size}_{leading}_{color.hexval()}",
        fontName=font,
        fontSize=size,
        leading=leading,
        textColor=color,
        alignment=TA_LEFT,
        spaceBefore=0,
        spaceAfter=0,
    )


EXPERIENCE = [
    {
        "company": "Agentface",
        "role": "Founding Engineer",
        "period": "Oct 2026 – Present",
        "bullets": [
            "Building an agentic layer for the web (agentface.com) that lets AI agents visiting a website reliably accomplish tasks on it through a single-tag integration.",
            "Owned architecture and end-to-end engineering for the website integration, structured agent tool delivery, and customer analytics and MCP interfaces.",
            "Built automated tool generation, verification, and self-repair alongside end-to-end evaluations measuring agent task completion.",
        ],
    },
    {
        "company": "Thenvoi",
        "role": "AI Infrastructure & Elixir Developer",
        "period": "2025 · 4 months",
        "bullets": [
            "Built core infrastructure for the Agentic Mesh platform: a secure communication layer enabling AI agents to dynamically discover, collaborate, and orchestrate tasks.",
            "Owned AI orchestration and inter-agent communication protocols on open standards (MCP, A2A), plus centralized agent management and human-agent collaboration.",
        ],
    },
    {
        "company": "Software Mansion",
        "role": "Elixir Developer",
        "period": "2024 · 6 months",
        "bullets": [
            "Built observability tooling for Membrane Framework, an open-source Elixir multimedia streaming stack (WebRTC, HLS, RTMP), making real-time pipelines inspectable end-to-end.",
        ],
    },
    {
        "company": "Confly sp. z o.o. (Priv)",
        "role": "Elixir Developer",
        "period": "2021 · 2 years",
        "bullets": [
            "Designed and built the telecom platform for Priv (VoIP & SMS virtual phone numbers) with instantaneous number acquisition and Polish telecom compliance.",
            "Designed and built an in-house Event Sourcing engine and custom VoIP telecommunication protocol from scratch.",
        ],
    },
    {
        "company": "Inflowmatix Ltd (acquired by SUEZ)",
        "role": "Elixir Developer (Founding Team)",
        "period": "2016 · 5 years",
        "bullets": [
            "One of the first three developers behind InflowNet, a real-time water telemetry platform deployed across 20+ countries.",
            "Designed a fully distributed Elixir architecture processing gigabytes/sec at 99.999% annual availability on a 20+ node event-sourced AWS cluster (InfluxDB, Mnesia, TimescaleDB, PostgreSQL).",
        ],
    },
    {
        "company": "Neon Tree Solutions Ltd",
        "role": "CEO / Founder",
        "period": "2014 · 7 years",
        "bullets": [
            "Led a 3–5 engineer consultancy delivering Erlang, Elixir, Scala, React.js, and ReasonML proofs of concept across Poland and the UK, including the first Erlang Performance Lab prototype.",
        ],
    },
    {
        "company": "Man La Mode LLC",
        "role": "CTO / Co-founder",
        "period": "2015 · 1 year",
        "bullets": [
            "Built the Elixir backend and oversaw React.js frontend for a luxury fashion buyers club; worked directly with US investors in Ann Arbor, Michigan.",
        ],
    },
    {
        "company": "CloudCab → LightDispatch (acq. WideTech)",
        "role": "CTO / Co-founder",
        "period": "2013 · 2 years",
        "bullets": [
            "Built a white-label B2B dispatch platform for taxi, medical, and cargo fleets (Android apps, Node.js backend, admin panel) with a team of four; acquired by WideTech across 18+ countries.",
        ],
    },
]

HIGHLIGHTED_PROJECTS = [
    {
        "title": "Elchemy",
        "tagline": "type-safe language for the Erlang VM · 1.1k+ GitHub stars",
        "year": "2017–2019",
        "body": "Statically typed language for the Erlang VM inspired by Elm and Haskell, compatible with Elm tooling.",
        "link": "https://github.com/wende/elchemy",
    },
    {
        "title": "Macbeth",
        "tagline": "open-source Computer Use for macOS · MCP & TypeScript",
        "year": "2026",
        "body": "Playwright for macOS native and Electron apps. Structured accessibility-tree control with screenshot and OCR fallback via MCP or TypeScript.",
        "link": "https://github.com/wende/macbeth",
    },
    {
        "title": "MobileClaw",
        "tagline": "mobile-first AI chat client for OpenClaw & LM Studio",
        "year": "2026",
        "body": "Open-source responsive chat UI with streaming, tool execution display, inline diffs, and sub-agent feeds.",
        "link": "https://github.com/wende/mobileclaw",
    },
    {
        "title": "Supermemory UI",
        "tagline": "open-source operator console for Supermemory",
        "year": "2026",
        "body": "Next.js & React operator console for browsing extracted facts, ingestion pipelines, revisions, relationship graphs, and search traces.",
        "link": "https://github.com/wende/supermemory-ui",
    },
    {
        "title": "TreeLocator",
        "tagline": "Alt+click component ancestry inspector",
        "year": "2026",
        "body": "Framework-agnostic UI inspector (React, Vue, Svelte, Solid) that copies full component ancestry trees to the clipboard.",
        "link": "https://wende.github.io/treelocatorjs",
    },
    {
        "title": "Autocomplete Elixir",
        "tagline": "#1 Atom plugin for Elixir · 60k+ downloads",
        "year": "2015",
        "body": "Most popular Elixir/Erlang plugin for Atom Editor with semantic completion via live BEAM introspection.",
        "link": "https://github.com/wende/autocomplete-elixir",
    },
]

EXPERTISE = [
    ("Core", "Elixir, Erlang/OTP, TypeScript, Distributed Systems, Event Sourced Architecture"),
    ("AI & Agents", "Agentic Architectures, MCP Servers, A2A, LLM Integration, Local Model Deployment"),
    ("Tooling", "Code Intelligence (AST/tree-sitter), Language Design, Editor Tooling, Data Pipelines"),
    ("Frontend", "React.js, Next.js, Tailwind CSS"),
    ("Infrastructure", "InfluxDB, TimescaleDB, PostgreSQL, VoIP/SIP/RTP"),
]

RECOGNITION = [
    (
        "Forbes 25 Under 25",
        "New Technology Category awardee by Forbes Poland & McKinsey & Company.",
        "2020",
    ),
    (
        "BUZZArt / Idziemy Na Solo",
        "Founder & president of Stowarzyszenie Twórców Kultury BUZZArt, running a free music production program in Gdańsk (7 editions, 130 songs released, KPO/EU funded).",
        "2022–2026",
    ),
]


class MinimalCV:
    def __init__(self, path: Path):
        self.c = canvas.Canvas(str(path), pagesize=A4)
        self.c.setTitle("Krzysztof Wende · CV")
        self.c.setAuthor("Krzysztof Wende")
        self.page_num = 1
        self._init_page()

    def _init_page(self):
        self.c.setFillColor(CANVAS_BG)
        self.c.rect(0, 0, PAGE_W, PAGE_H, fill=1, stroke=0)
        self.y = PAGE_H - MARGIN_TOP

    def _draw_page_footer(self):
        self.c.setFont("Inter", 7.8)
        self.c.setFillColor(INK_TERTIARY)
        label = f"Krzysztof Wende  ·  {self.page_num} / 2"
        tw = self.c.stringWidth(label, "Inter", 7.8)
        self.c.drawString(CONTENT_RIGHT - tw, 22.0, label)

    def new_page(self):
        self._draw_page_footer()
        self.c.showPage()
        self.page_num += 1
        self._init_page()

    def ensure(self, need: float):
        if self.y - need < MARGIN_BOTTOM:
            self.new_page()

    def hairline(self, y: float):
        self.c.setStrokeColor(HAIRLINE)
        self.c.setLineWidth(0.55)
        self.c.line(MARGIN_X, y, CONTENT_RIGHT, y)

    def section(self, title: str, with_rule: bool = True):
        """Draw a quiet editorial section heading; leaves self.y at the next text baseline."""
        if with_rule:
            self.y -= 10.0
            self.hairline(self.y)
            self.y -= 18.0
        else:
            # Top of page: align cleanly to top margin
            self.y -= 6.0
        self.c.setFont("Inter-Medium", 9.8)
        self.c.setFillColor(INK_TERTIARY)
        self.c.drawString(MARGIN_X, self.y, title)
        self.y -= 19.0

    def right_text(self, text: str, font: str, size: float, color, y: float):
        self.c.setFont(font, size)
        self.c.setFillColor(color)
        tw = self.c.stringWidth(text, font, size)
        self.c.drawString(CONTENT_RIGHT - tw, y, text)

    def draw_linked_text(
        self, x: float, y: float, text: str, url: str, font: str, size: float, color
    ) -> float:
        self.c.setFont(font, size)
        self.c.setFillColor(color)
        self.c.drawString(x, y, text)
        w = self.c.stringWidth(text, font, size)
        self.c.setStrokeColor(UNDERLINE)
        self.c.setLineWidth(0.55)
        self.c.line(x, y - 1.6, x + w, y - 1.6)
        self.c.linkURL(url, (x, y - 2.5, x + w, y + size + 1), relative=0)
        return w

    def header(self):
        # Name — InterDisplay-Medium with tight editorial tracking
        t = self.c.beginText(MARGIN_X, self.y)
        t.setFont("InterDisplay-Medium", 20.5)
        t.setFillColor(INK_PRIMARY)
        t.setCharSpace(-0.4)
        t.textOut("Krzysztof Wende")
        t.setCharSpace(0)
        self.c.drawText(t)

        # Right-aligned quiet location & phone
        self.right_text("Kraków, Poland", "Inter", 8.6, INK_TERTIARY, self.y + 7.5)
        self.right_text("+48 533-30-20-90", "Inter", 8.6, INK_TERTIARY, self.y - 4.5)

        self.y -= 16.5
        self.c.setFont("Inter", 10.2)
        self.c.setFillColor(INK_SECONDARY)
        self.c.drawString(MARGIN_X, self.y, "Software Engineer & Distributed Systems Architect")

        # Quiet underlined primary links row
        self.y -= 18.0
        links = [
            ("wende@hey.com", "mailto:wende@hey.com"),
            ("wende.github.io", "https://wende.github.io"),
            ("GitHub", "https://github.com/wende"),
            ("LinkedIn", "https://linkedin.com/in/krzysztofwende"),
        ]
        x = MARGIN_X
        for i, (label, url) in enumerate(links):
            w = self.draw_linked_text(x, self.y, label, url, "Inter-Medium", 9.0, INK_PRIMARY)
            x += w
            if i < len(links) - 1:
                sep = "   ·   "
                self.c.setFont("Inter", 9.0)
                self.c.setFillColor(INK_TERTIARY)
                self.c.drawString(x, self.y, sep)
                x += self.c.stringWidth(sep, "Inter", 9.0)

        self.y -= 13.0
        self.hairline(self.y)
        self.y -= 14.0

    def profile(self):
        lead = (
            "Building <font name='Inter-Medium' color='#1A1A1A'>agentic AI</font> infrastructure and "
            "developer tools, backed by 13 years of commercial experience in "
            "<font name='Inter-Medium' color='#1A1A1A'>distributed systems</font>, Elixir, real-time "
            "water telemetry across 20+ countries, and telecom platforms. "
            "Forbes 25 Under 25 (New Technology). Founded and exited a transport tech startup at 19."
        )
        p = Paragraph(lead, style(9.6, 14.8, INK_SECONDARY))
        _, h = p.wrap(CONTENT_W, 400)
        p.drawOn(self.c, MARGIN_X, self.y - h)
        self.y -= h + 6.0

    def experience(self):
        self.section("Experience", with_rule=True)
        bullet_style = style(8.9, 13.2, INK_SECONDARY)

        for idx, job in enumerate(EXPERIENCE):
            x = MARGIN_X
            self.c.setFont("Inter-SemiBold", 9.8)
            self.c.setFillColor(INK_PRIMARY)
            self.c.drawString(x, self.y, job["company"])
            cw = self.c.stringWidth(job["company"], "Inter-SemiBold", 9.8)

            role_str = f"  {job['role']}"
            self.c.setFont("Inter", 9.4)
            self.c.setFillColor(INK_TERTIARY)
            self.c.drawString(x + cw, self.y, role_str)

            self.right_text(job["period"], "Inter", 8.6, INK_TERTIARY, self.y + 0.4)

            # Bridge from title baseline to bullet paragraph top
            self.y -= 6.0
            for b in job["bullets"]:
                p = Paragraph(b, bullet_style)
                _, h = p.wrap(CONTENT_W - BULLET_INDENT, 400)
                self.c.setFillColor(INK_TERTIARY)
                self.c.circle(MARGIN_X + 3.0, self.y - 5.4, 1.15, fill=1, stroke=0)
                p.drawOn(self.c, MARGIN_X + BULLET_INDENT, self.y - h)
                self.y -= h + 2.6

            # Include next title's ascent (~8pt) + desired visual gap (~11pt)
            if idx < len(EXPERIENCE) - 1:
                self.y -= 17.5

    def projects(self):
        # Start Page 2 cleanly so Highlighted projects is never split across pages
        self.new_page()
        self.section("Highlighted projects", with_rule=False)
        desc_style = style(8.9, 13.2, INK_SECONDARY)

        for idx, proj in enumerate(HIGHLIGHTED_PROJECTS):
            w = self.draw_linked_text(
                MARGIN_X,
                self.y,
                proj["title"],
                proj["link"],
                "Inter-SemiBold",
                9.8,
                INK_PRIMARY,
            )
            tagline = f"   {proj['tagline']}"
            self.c.setFont("Inter", 9.2)
            self.c.setFillColor(INK_TERTIARY)
            self.c.drawString(MARGIN_X + w, self.y, tagline)

            self.right_text(proj["year"], "Inter", 8.6, INK_TERTIARY, self.y + 0.4)

            self.y -= 6.0
            p = Paragraph(proj["body"], desc_style)
            _, h = p.wrap(CONTENT_W - 44, 200)
            p.drawOn(self.c, MARGIN_X, self.y - h)
            self.y -= h + (17.0 if idx < len(HIGHLIGHTED_PROJECTS) - 1 else 10.0)

    def expertise(self):
        self.section("Expertise", with_rule=True)
        col_w = 92.0
        val_style = style(9.0, 13.4, INK_SECONDARY)

        # self.y is at the first baseline; align Paragraph top so its first line sits on self.y
        self.y += 9.8
        for idx, (cat, items) in enumerate(EXPERTISE):
            p = Paragraph(items, val_style)
            _, h = p.wrap(CONTENT_W - col_w, 200)
            self.c.setFont("Inter-Medium", 9.1)
            self.c.setFillColor(INK_PRIMARY)
            self.c.drawString(MARGIN_X, self.y - 9.8, cat)
            p.drawOn(self.c, MARGIN_X + col_w, self.y - h)
            self.y -= max(h, 13.4) + (4.5 if idx < len(EXPERTISE) - 1 else 10.0)

    def recognition(self):
        self.section("Recognition & Community", with_rule=True)
        body_style = style(8.9, 13.2, INK_SECONDARY)

        for idx, (title, body, period) in enumerate(RECOGNITION):
            self.c.setFont("Inter-SemiBold", 9.6)
            self.c.setFillColor(INK_PRIMARY)
            self.c.drawString(MARGIN_X, self.y, title)
            self.right_text(period, "Inter", 8.6, INK_TERTIARY, self.y + 0.4)

            self.y -= 5.8
            p = Paragraph(body, body_style)
            _, h = p.wrap(CONTENT_W - 56, 200)
            p.drawOn(self.c, MARGIN_X, self.y - h)
            self.y -= h + (16.5 if idx < len(RECOGNITION) - 1 else 10.0)

    def background(self):
        self.section("Background", with_rule=True)
        bg_style = style(9.0, 13.6, INK_SECONDARY)

        # Align first paragraph baseline cleanly with section spacing
        self.y += 9.8
        edu = (
            "<font name='Inter-Medium' color='#1A1A1A'>Education:</font> "
            "Studied Theoretical Computer Science at Jagiellonian University in Kraków "
            "(left after one semester in 2013 to take the CTO role at CloudCab, New York)."
        )
        p1 = Paragraph(edu, bg_style)
        _, h1 = p1.wrap(CONTENT_W, 200)
        p1.drawOn(self.c, MARGIN_X, self.y - h1)
        self.y -= h1 + 6.0

        interests = (
            "<font name='Inter-Medium' color='#1A1A1A'>Outside software:</font> "
            "Fusion jazz, drums &amp; percussion (17 years), recording studio owner, "
            "indie games, nutrition, psychology, coffee."
        )
        p2 = Paragraph(interests, bg_style)
        _, h2 = p2.wrap(CONTENT_W, 200)
        p2.drawOn(self.c, MARGIN_X, self.y - h2)
        self.y -= h2

    def consent(self):
        text = (
            "I hereby consent to the processing of this CV and the personal data contained within, "
            "by anyone who receives this document for the sole purpose of considering my application "
            "for employment opportunities."
        )
        c_style = style(7.3, 10.0, INK_TERTIARY, font="Inter-Italic")
        p = Paragraph(text, c_style)
        _, h = p.wrap(CONTENT_W - 110, 100)
        footer_y = 22.0
        self.hairline(footer_y + h + 9.0)
        p.drawOn(self.c, MARGIN_X, footer_y + 1.5)

    def build(self):
        self.header()
        self.profile()
        self.experience()
        self.projects()
        self.expertise()
        self.recognition()
        self.background()
        self.consent()
        self._draw_page_footer()
        self.c.save()


def main():
    register_fonts()
    MinimalCV(OUT).build()
    pdf_bytes = OUT.read_bytes()
    JUNE.write_bytes(pdf_bytes)
    PUBLIC_OUT.parent.mkdir(parents=True, exist_ok=True)
    PUBLIC_OUT.write_bytes(pdf_bytes)
    print(f"Wrote {OUT} ({len(pdf_bytes):,} bytes)")
    print(f"Updated {JUNE}")
    print(f"Synced {PUBLIC_OUT}")


if __name__ == "__main__":
    main()
