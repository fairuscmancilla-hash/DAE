"""Build ENTREGABLE.docx from ENTREGABLE.md.

Run from the server virtual environment (python-docx is installed there):

    python tools/build_docx.py      (needs: pip install python-docx)
"""

import re
from pathlib import Path

from docx import Document
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Cm, Pt, RGBColor

ROOT = Path(__file__).resolve().parent.parent
SOURCE = ROOT / "ENTREGABLE.md"
TARGET = ROOT / "ENTREGABLE.docx"

INLINE = re.compile(r"(\*\*[^*]+\*\*|`[^`]+`)")
IMAGE = re.compile(r"^!\[([^\]]*)\]\(([^)]+)\)$")
CODE_FONT = "Consolas"


def shade(cell, fill):
    props = cell._tc.get_or_add_tcPr()
    shading = OxmlElement("w:shd")
    shading.set(qn("w:val"), "clear")
    shading.set(qn("w:color"), "auto")
    shading.set(qn("w:fill"), fill)
    props.append(shading)


def add_runs(paragraph, text):
    for part in INLINE.split(text):
        if not part:
            continue
        if part.startswith("**") and part.endswith("**"):
            paragraph.add_run(part[2:-2]).bold = True
        elif part.startswith("`") and part.endswith("`"):
            run = paragraph.add_run(part[1:-1])
            run.font.name = CODE_FONT
            run.font.size = Pt(9)
        else:
            paragraph.add_run(part)


def add_code(document, lines):
    table = document.add_table(rows=1, cols=1)
    table.style = "Table Grid"
    cell = table.rows[0].cells[0]
    shade(cell, "F3F4F6")
    cell.paragraphs[0].text = ""
    for index, line in enumerate(lines):
        paragraph = cell.paragraphs[0] if index == 0 else cell.add_paragraph()
        paragraph.paragraph_format.space_before = Pt(0)
        paragraph.paragraph_format.space_after = Pt(0)
        run = paragraph.add_run(line or " ")
        run.font.name = CODE_FONT
        run.font.size = Pt(8.5)
    document.add_paragraph()


def add_table(document, rows):
    columns = max(len(row) for row in rows)
    table = document.add_table(rows=0, cols=columns)
    table.style = "Table Grid"
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    for row_index, row in enumerate(rows):
        cells = table.add_row().cells
        for column, text in enumerate(row + [""] * (columns - len(row))):
            paragraph = cells[column].paragraphs[0]
            add_runs(paragraph, text)
            for run in paragraph.runs:
                run.font.size = Pt(9.5)
                if row_index == 0:
                    run.bold = True
            if row_index == 0:
                shade(cells[column], "DCE6F1")
    document.add_paragraph()


def add_image(document, caption, relative_path):
    path = ROOT / relative_path
    if not path.exists():
        raise FileNotFoundError(path)
    document.add_picture(str(path), width=Cm(15))
    document.paragraphs[-1].alignment = WD_ALIGN_PARAGRAPH.CENTER
    label = document.add_paragraph()
    label.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run = label.add_run(caption)
    run.italic = True
    run.font.size = Pt(9)
    run.font.color.rgb = RGBColor(0x55, 0x55, 0x55)


def add_page_footer(section):
    paragraph = section.footer.paragraphs[0]
    paragraph.alignment = WD_ALIGN_PARAGRAPH.CENTER
    paragraph.add_run("Laboratorio extra 14 - DAE    |    Página ")
    run = paragraph.add_run()
    for kind, text in (("begin", None), (None, "PAGE"), ("end", None)):
        if kind:
            field = OxmlElement("w:fldChar")
            field.set(qn("w:fldCharType"), kind)
        else:
            field = OxmlElement("w:instrText")
            field.set(qn("xml:space"), "preserve")
            field.text = text
        run._r.append(field)


def build():
    lines = SOURCE.read_text(encoding="utf-8-sig").splitlines()
    document = Document()
    document.styles["Normal"].font.name = "Calibri"
    document.styles["Normal"].font.size = Pt(11)
    section = document.sections[0]
    section.left_margin = section.right_margin = Cm(2.2)
    add_page_footer(section)

    index = 0
    while index < len(lines):
        line = lines[index]
        stripped = line.strip()

        if stripped.startswith("```"):
            index += 1
            code = []
            while index < len(lines) and not lines[index].strip().startswith("```"):
                code.append(lines[index].rstrip())
                index += 1
            add_code(document, code)
        elif stripped.startswith("|"):
            rows = []
            while index < len(lines) and lines[index].strip().startswith("|"):
                row = lines[index].strip()
                if not re.fullmatch(r"\|[\s:\-|]+\|", row):
                    # Split on unescaped pipes; "\|" inside a cell is a literal pipe.
                    cells = re.split(r"(?<!\\)\|", row)[1:-1]
                    rows.append([cell.strip().replace("\\|", "|") for cell in cells])
                index += 1
            add_table(document, rows)
            continue
        elif stripped.startswith("# "):
            document.add_heading(stripped[2:], level=0)
        elif stripped.startswith("## "):
            document.add_heading(stripped[3:], level=1)
        elif stripped.startswith("### "):
            document.add_heading(stripped[4:], level=2)
        elif IMAGE.match(stripped):
            caption, path = IMAGE.match(stripped).groups()
            add_image(document, caption, path)
        elif re.match(r"^[-*] ", stripped):
            add_runs(document.add_paragraph(style="List Bullet"), stripped[2:])
        elif re.match(r"^\d+\. ", stripped):
            # Plain prefix: Word's shared "List Number" would continue across lists.
            paragraph = document.add_paragraph()
            paragraph.paragraph_format.left_indent = Cm(0.9)
            paragraph.paragraph_format.first_line_indent = Cm(-0.5)
            add_runs(paragraph, stripped)
        elif stripped in ("", "---"):
            pass
        else:
            add_runs(document.add_paragraph(), stripped)
        index += 1

    document.save(TARGET)
    print(f"Wrote {TARGET}")


if __name__ == "__main__":
    build()
