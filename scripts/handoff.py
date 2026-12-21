from pathlib import Path
from html import escape
import re

from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.pdfgen.canvas import Canvas
from reportlab.platypus import Paragraph

root = Path(__file__).resolve().parents[1]
read = lambda file: (root / file).read_text(encoding="utf8")
intro, design = read("README.md").split("## Architecture and trade-offs")
design, demo = design.split("## Seven-minute demo")
ops, tests = read("docs/operations.md").split("## Regenerate")[0].split("## Regression order")
architecture, walk = ops.split("## Fresh clone")
spec = read("docs/spec.md").split("## Main workflows")[1].split("## Challenge")[0]
pages = [
    ("Local setup", intro.split("## Fresh clone")[1]),
    ("Manager walkthrough", "## Main workflows" + spec + "## Seven-minute demo" + demo),
    ("Architecture", "## Trade-offs" + design.split("## API")[0] + architecture.split("\n", 1)[1].replace("(demo-seed.md)", "(docs/demo-seed.md)") + "## Diagnosis" + tests.split("## Diagnosis")[1]),
    ("HTTP reference", read("docs/api.md").split("\n", 1)[1]),
    ("Verification", "## Browser setup" + design.split("## Verification")[1] + "## Regression order" + tests.split("## Diagnosis")[0]),
    ("Isolated walkthrough", "## Fresh clone" + walk + "## Demo accounts" + intro.split("### Demo accounts")[1].split("`pnpm db:setup`")[0]),
]
pdf = Canvas(str(root / "docs/handoff.pdf"), pagesize=A4, invariant=True)
pdf.setTitle("Inventory Action Dashboard | Engineering handoff")
for number, (title, body) in enumerate(pages, 1):
    pdf.setFillColorRGB(.04, .32, .51)
    pdf.setFont("Helvetica-Bold", 10)
    pdf.drawString(44, 797, "INVENTORY ACTION DASHBOARD    /    SCENARIO B")
    pdf.setFont("Helvetica-Bold", 26)
    pdf.drawString(44, 746, title)
    pdf.setFont("Helvetica", 10)
    pdf.drawString(44, 32, "Engineering handoff     /     README, product spec, API and operations")
    pdf.drawRightString(550, 32, f"{number}    /    {len(pages)}")
    y = 720
    code = False
    for line in body.splitlines():
        if line.startswith("```"):
            if code:
                y -= 8
            code = not code
            continue
        if not line:
            continue
        heading = line.startswith("#")
        line = re.sub(r"\[([^]]+)\]\(([^)]+)\)", r"\1 (\2)", line.lstrip("# "))
        line = escape(line.replace("**", "").replace("`", ""))
        size = 14 if heading else 9 if code else 10.2
        style = ParagraphStyle("line", fontName="Helvetica-Bold" if heading else "Courier" if code else "Helvetica",
                               fontSize=size, leading=size*1.34, textColor="#075985" if heading else "#172b40")
        paragraph = Paragraph(line, style)
        y -= paragraph.wrap(506, 700)[1]
        paragraph.drawOn(pdf, 44, y)
        y -= 2 if code else 9
    if y < 42:
        raise ValueError(f"Overflow on page {number}: {y}")
    pdf.showPage()
pdf.save()
