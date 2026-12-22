from html import escape
from io import BytesIO
from pathlib import Path
import re

from reportlab.lib.colors import HexColor
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.pdfgen.canvas import Canvas
from reportlab.platypus import Paragraph

root = Path(__file__).resolve().parents[1]
ink, blue, teal, pale = map(HexColor, ("#172F46", "#15568D", "#086D69", "#EDF4F9"))


def read(file):
    return (root / file).read_text(encoding="utf8")


def section(source, heading):
    return source.split(f"## {heading}\n", 1)[1].split("\n## ", 1)[0]


def label(x, y, text, size=10, color=ink, align="left", bold=True):
    pdf.setFillColor(color)
    pdf.setFont("Helvetica-Bold" if bold else "Helvetica", size)
    {"left": pdf.drawString, "right": pdf.drawRightString,
     "center": pdf.drawCentredString}[align](x, y, text)


def panel(x, y, width, height, color=pale):
    pdf.setFillColor(color)
    pdf.roundRect(x, y, width, height, 5, fill=1, stroke=0)


def inline(text):
    text = re.sub(r"\*\*(.+?)\*\*", r"<b>\1</b>", escape(text))
    text = re.sub(r"`([^`]+)`", r'<font name="Courier" size="11" color="#134975">\1</font>', text)

    def link(match):
        name, target = match.groups()
        if name in ("Mailpit", "Swagger UI"):
            name += " (" + target + ")"
        if target.startswith("http"):
            return f'<a href="{target}" color="#086D69"><u>{name}</u></a>'
        return f"{name} ({target})"

    return re.sub(r"\[([^]]+)\]\(([^)]+)\)", link, text)


def flow(body, y=716, x=44, width=507, size=12):
    for block in body.strip().split("\n\n"):
        if block.startswith("```"):
            lines = block.splitlines()[1:-1]
            height = len(lines) * 15 + 16
            panel(x, y - height, width, height)
            pdf.setFillColor(ink)
            pdf.setFont("Courier", 10)
            for i, line in enumerate(lines):
                if pdf.stringWidth(line, "Courier", 10) > width - 20:
                    raise ValueError(f"Command too long: {line}")
                pdf.drawString(x + 10, y - 17 - i * 15, line)
            y -= height + 13
            continue
        for line in block.splitlines():
            if not line.strip():
                continue
            heading = line.startswith("#")
            marker = re.match(r"^(\d+\.|-)\s+", line)
            bullet = bool(marker)
            if heading:
                y -= 4
            style = ParagraphStyle(
                "body", fontName="Helvetica-Bold" if heading else "Helvetica",
                fontSize=16 if heading else size, leading=20 if heading else size * 1.32,
                textColor=blue if heading else ink, leftIndent=18 if bullet else 0,
                bulletColor=teal, bulletFontSize=9,
            )
            para = Paragraph(inline(line[marker.end():] if marker else line.lstrip("# ")), style,
                             bulletText=("•" if marker[1] == "-" else marker[1]) if marker else None)
            y -= para.wrap(width, 720)[1]
            para.drawOn(pdf, x, y)
            y -= 7 if heading or bullet else 11
    if y < 47:
        raise ValueError(f"Overflow on page {pdf.getPageNumber()}: {y}")
    return y


def architecture():
    # Labels describe the request direction. Authentication and inventory share one DB.
    for x, y, title, role in [
        (44, 659, "React / Swagger UI", "Browser client"),
        (235, 659, "TanStack Start", "HTTP routing"),
        (410, 659, "Better Auth", "OTP and sessions"),
        (44, 553, "Local files / R2", "Vehicle images"),
        (235, 553, "API + services", "oRPC and photo reads"),
        (410, 553, "PostgreSQL", "Business and auth data"),
        (410, 468, "Mailpit", "Local inbox"),
    ]:
        panel(x, y, 125, 47)
        label(x + 62.5, y + 27, title, 11, blue, "center")
        label(x + 62.5, y + 11, role, 9.8, ink, "center", bold=False)
    pdf.setStrokeColor(teal)
    pdf.setLineWidth(1.2)
    for x, y, end, bottom, text in [
        (169, 682, 235, 682, "HTTP"), (360, 682, 410, 682, "Auth"),
        (297, 659, 297, 600, "REST"), (235, 576, 169, 576, "Photo"),
        (360, 576, 410, 576, "Kysely"), (472, 659, 472, 600, "SQL"),
        (550, 491, 535, 491, ""),
    ]:
        pdf.line(x, y, end, bottom)
        dx = (x > end) - (x < end)
        dy = int(y > bottom)
        for sign in (-1, 1):
            pdf.line(end, bottom, end + 5*dx + sign*3*dy, bottom + 5*dy + sign*3*dx)
        if dy:
            label(x + 7, bottom + 26, text, 10, teal)
        elif text:
            label((x + end) / 2, y + 6, text, 10, teal, "center")
    pdf.lines([(535, 682, 550, 682), (550, 682, 550, 491)])
    label(536, 524, "SMTP", 10, teal, "right")
    y = flow(section(design, "Scope and assumptions"), 524, width=355)
    flow("## How a request moves through the system\n\n" + section(design, "Data flow"), y - 8)


def dashboard():
    assets = root / "docs/assets/handoff"
    # End the viewport below the second complete row.
    pdf.saveState()
    crop = pdf.beginPath()
    crop.rect(44, 408, 507, 309)
    pdf.clipPath(crop, stroke=0)
    pdf.drawImage(str(assets / "desktop-dashboard.png"), 44, 716 - 507 * 800 / 1024, 507, 507 * 800 / 1024)
    pdf.restoreState()
    pdf.drawImage(str(assets / "mobile-history.png"), 44, 65, 146, 146 * 844 / 390)
    pdf.setLineWidth(0.5)
    pdf.rect(44, 408, 507, 309)
    pdf.rect(44, 65, 146, 146 * 844 / 390)
    flow("""## Desktop · Find aging stock

Can Tho holds 60 of 500 demo Vehicles. Nine are aging. Filter by Kia and K3, then enable Aging only. Totals still cover the whole Dealership.

## Mobile · Record a decision

In a separate browser test, the Manager adds “Photographer confirmed” to a Camry. The latest decision appears above “Review photos” with the author and time. The price and stock status stay unchanged.

## Verify the result

Reload, select the same Dealership and reopen the Vehicle’s history. The standard setup uses three Vehicles. For the larger dataset, see `docs/demo-seed.md`.""", 382, 207, 344)


def verification():
    y = flow(section(intro, "Build and test").replace("pnpm build\n", ""))
    for i, (title, detail) in enumerate([
        ("01   Seed", "inventory_demo_test"),
        ("02   Integration", "inventory_test"),
        ("03   Browser", "Chromium + Mailpit"),
    ]):
        x = 44 + 172 * i
        panel(x, y - 50, 163, 50)
        label(x + 11, y - 20, title, 11, teal)
        label(x + 11, y - 36, detail, 10, bold=False)
    flow("## Regression order\n\n" + section(ops, "Regression order")
         + "\n## What the tests prove\n\n"
         "Tests cover days 89, 90 and 91 in local time, access after membership revocation, "
         "cross-Dealership isolation and append-only history. Chromium follows a Manager "
         "from email sign-in through validation and a saved decision.", y - 64)


def isolated():
    y = flow("## When development ports are occupied\n\n"
             + section(ops, "Fresh clone with occupied development ports"))
    for i, (name, normal, isolated_port) in enumerate([
        ("Local service", "Development", "Isolated walkthrough"),
        ("PostgreSQL", "55432", "55433"),
        ("Mailpit SMTP / inbox", "1025 / 8025", "1026 / 8026"),
        ("Dashboard", "3000", "3000"),
    ]):
        if i % 2 == 0:
            panel(44, y - 29, 507, 29)
        for x, value in zip((54, 235, 383), (name, normal, isolated_port)):
            label(x, y - 18, value, 11, blue if i == 0 else ink, bold=i == 0)
        y -= 29
    flow("## Confirm access boundaries\n\n" + section(ops, "Confirm access boundaries")
         + "\n## Stop before verification\n\n" + section(ops, "Stop before verification"), y - 14)


intro = read("README.md")
design = read("docs/system-design.md")
ops = read("docs/operations.md")
decisions = ("## Technology choices\n\n" + section(design, "Technology choices")
             + "\n## Security boundaries\n\n" + section(design, "Security boundaries")
             + "\n## GenAI in design\n\n" + section(design, "GenAI in design"))
for name in ("database-design.md", "adr/", "testing-strategy.md"):
    decisions = decisions.replace(f"]({name})", f"](docs/{name})")

reference, writes = read("docs/api.md").split("\n", 1)[1].split("## Proposed Actions\n")


def action_reference():
    y = flow(writes.replace(" Read history before retrying a timed-out POST.", ""))
    panel(44, y - 78, 507, 78)
    flow("## Read before retrying\n\nA timeout can hide a successful write. Check the latest entry first. Sending the same POST twice creates two decisions.",
         y - 4, 56, 483)


def data_model():
    # Both references on an action include the same Dealership ID.
    for x, y, title, key in [
        (44, 654, "Manager", "Session identity"),
        (227, 654, "Dealership", "Local timezone"),
        (410, 654, "Vehicle", "Stock number"),
        (44, 547, "Membership", "Manager + Dealership"),
        (227, 450, "Proposed Action", "Author, Vehicle, time"),
    ]:
        panel(x, y, 141, 52)
        label(x + 70.5, y + 31, title, 12, blue, "center")
        label(x + 70.5, y + 12, key, 10, ink, "center", bold=False)
    pdf.setStrokeColor(teal)
    pdf.setLineWidth(1.5)
    pdf.lines([(114, 654, 114, 599), (297, 654, 297, 573), (297, 573, 185, 573),
               (368, 680, 410, 680), (114, 547, 114, 476), (114, 476, 227, 476),
               (480, 654, 480, 476), (480, 476, 368, 476)])
    for x, y, text in [(127, 624, "1 : N"), (242, 582, "1 : N"), (389, 690, "1 : N"),
                       (170, 486, "1 : N"), (420, 486, "1 : N")]:
        label(x, y, text, 10, teal, "center")
    flow(section(design, "Data integrity") + "\n## Protecting action history\n\n"
         + section(design, "Protecting action history"), 422)


def growth():
    flow("## Implemented today\n\n" + section(design, "Operations and growth")
         + "\n## Observability plan\n\n" + section(design, "Observability plan")
         + "\n## Build for the future\n\n"
         + section(design, "Build for the future")
         + "\n## Diagnosis\n\n" + section(ops, "Diagnosis"))


def setup():
    flow(section(intro, "Run locally").split(" For port conflicts")[0] + """

## Startup checks

- Run `docker info` and `docker compose config --quiet` from the repository root. Wait for the Linux engine before starting Compose.
- On Windows, use `pnpm.cmd` if PowerShell blocks the script shim. If pnpm is missing, run `npm.cmd install -g pnpm@9.10.0`.
- Check `docker compose ps` for healthy PostgreSQL and Mailpit containers. Compose starts the services. The application runs separately on port 3000.
- For an isolated walkthrough, follow the final page instead of starting a second development stack.""")


pages = [
    ("System design", architecture),
    ("From aging stock to action", dashboard),
    ("Data model and integrity", data_model),
    ("Engineering decisions", lambda: flow(decisions)),
    ("Operations and growth", growth),
    ("Local setup", setup),
    ("HTTP reference", lambda: flow(reference)),
    ("Proposed Actions", action_reference),
    ("Verification", verification),
    ("Isolated walkthrough", isolated),
]

# Build in memory so layout failures leave the previous PDF intact.
output = BytesIO()
pdf = Canvas(output, pagesize=A4, invariant=True)
pdf.setTitle("Inventory Action Dashboard | Engineering handoff")
pdf.setAuthor("Inventory Action Dashboard")
for number, (title, render) in enumerate(pages, 1):
    key = f"page-{number}"
    pdf.bookmarkPage(key)
    pdf.addOutlineEntry(title, key)
    label(44, 797, "INVENTORY ACTION DASHBOARD", 10, teal)
    label(551, 797, "SCENARIO B   /   BACKEND", 9, blue, "right")
    label(44, 747, title, 26)
    pdf.setStrokeColor(HexColor("#C8D8E5"))
    pdf.line(44, 781, 551, 781)
    pdf.line(44, 51, 551, 51)
    label(44, 32, "Engineering handoff", 10, blue)
    for x, destination, caption in [(206, 1, "Design"), (274, 6, "Setup"), (337, 7, "API"), (383, 9, "Verification")]:
        label(x, 32, caption, 10, teal)
        pdf.linkRect("", f"page-{destination}",
                     (x, 28, x + pdf.stringWidth(caption, "Helvetica-Bold", 10), 44),
                     relative=0, thickness=0)
    label(551, 32, f"{number:02}   /   {len(pages):02}", 9, teal, "right")
    render()
    pdf.showPage()
pdf.save()
(root / "docs/handoff.pdf").write_bytes(output.getvalue())
