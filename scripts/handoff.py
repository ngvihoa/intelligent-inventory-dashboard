from pathlib import Path
from html import escape
import re

from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.pdfgen.canvas import Canvas
from reportlab.platypus import Paragraph

root = Path(__file__).resolve().parents[1]


def read(file):
    return (root / file).read_text(encoding="utf8")


def section(source, heading):
    return source.split(f"## {heading}\n", 1)[1].split("\n## ", 1)[0]


intro = read("README.md")
design = read("docs/system-design.md")
ops = read("docs/operations.md")
pages = [
    ("System design", section(design, "Scope and assumptions") + "\n## Data flow\n" + section(design, "Data flow")),
    ("Engineering decisions", design[design.index("## Technology choices"):]),
    ("Local setup", section(intro, "Run locally") + "\n## Startup checks\n" + section(ops, "Startup checks")),
    ("HTTP reference", read("docs/api.md").split("\n", 1)[1]),
    ("Verification", section(intro, "Build and test") + "\n## Regression order\n" + section(ops, "Regression order") + "\n## Diagnosis\n" + section(ops, "Diagnosis")),
    ("Isolated walkthrough", "## Fresh clone" + ops.split("## Fresh clone")[1].split("## Regression order")[0] + "## AI Collaboration Narrative\n" + section(intro, "AI Collaboration Narrative")),
]


def architecture(canvas):
    canvas.saveState()
    canvas.setFont("Helvetica-Bold", 10)
    for x, y, width, label in [
        (44, 668, 130, "React / Swagger UI"),
        (224, 668, 146, "TanStack Start"),
        (420, 668, 130, "Better Auth"),
        (44, 593, 130, "Local files / R2"),
        (224, 593, 146, "Inventory / oRPC"),
        (420, 593, 130, "PostgreSQL"),
        (420, 518, 130, "Mailpit / SMTP"),
    ]:
        canvas.setFillColorRGB(.9, .95, .98)
        canvas.roundRect(x, y, width, 35, 6, fill=1, stroke=0)
        canvas.setFillColorRGB(.04, .25, .4)
        canvas.drawCentredString(x + width / 2, y + 14, label)
    canvas.setStrokeColorRGB(.08, .36, .55)
    for x, y, end, bottom in [
        (174, 685, 224, 685), (370, 685, 420, 685),
        (297, 668, 297, 628), (224, 610, 174, 610),
        (370, 610, 420, 610), (485, 668, 485, 628),
        (568, 535, 550, 535),
    ]:
        canvas.line(x, y, end, bottom)
        dx, dy = (x-end)/abs(x-end) if x != end else 0, int(y > bottom)
        for sign in (-1, 1):
            canvas.line(end, bottom, end + 5*dx + sign*3*dy, bottom + 5*dy + sign*3*dx)
    canvas.lines([(550,685,568,685), (568,685,568,535)])
    canvas.restoreState()


pdf = Canvas(str(root / "docs/handoff.pdf"), pagesize=A4, invariant=True)
pdf.setTitle("Inventory Action Dashboard | Engineering handoff")
for number, (title, body) in enumerate(pages, 1):
    pdf.setFillColorRGB(.04, .32, .51)
    pdf.setFont("Helvetica-Bold", 10)
    pdf.drawString(44, 797, "INVENTORY ACTION DASHBOARD    /    SCENARIO B")
    pdf.setFont("Helvetica-Bold", 26)
    pdf.drawString(44, 746, title)
    pdf.setFont("Helvetica", 10)
    pdf.drawString(44, 32, "Engineering handoff     /     System design and operations")
    pdf.drawRightString(550, 32, f"{number}    /    {len(pages)}")
    y = 720
    if number == 1:
        architecture(pdf)
        y = 495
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
