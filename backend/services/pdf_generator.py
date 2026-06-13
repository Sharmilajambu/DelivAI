import io
import re
from reportlab.lib.pagesizes import letter
from reportlab.lib import colors
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer
from reportlab.pdfgen import canvas

class NumberedCanvas(canvas.Canvas):
    """Canvas that computes total pages dynamically to show 'Page X of Y' in the footer."""
    def __init__(self, *args, **kwargs):
        super(NumberedCanvas, self).__init__(*args, **kwargs)
        self._saved_page_states = []

    def showPage(self):
        self._saved_page_states.append(dict(self.__dict__))
        self._startPage()

    def save(self):
        num_pages = len(self._saved_page_states)
        for state in self._saved_page_states:
            self.__dict__.update(state)
            self.draw_page_decorations(num_pages)
            super(NumberedCanvas, self).showPage()
        super(NumberedCanvas, self).save()

    def draw_page_decorations(self, page_count):
        self.saveState()
        
        # Color definition tokens
        primary_color = colors.HexColor("#0f172a") # Deep Slate Navy
        accent_color = colors.HexColor("#10b981")  # Emerald Green
        gray_color = colors.HexColor("#64748b")    # Slate Gray
        
        # Top Header line & Title on Page 2+
        if self._pageNumber > 1:
            self.setFont("Helvetica-Bold", 8)
            self.setFillColor(primary_color)
            self.drawString(54, 750, "DELIVAI EXECUTIVE status report".upper())
            self.setStrokeColor(colors.HexColor("#cbd5e1"))
            self.setLineWidth(0.5)
            self.line(54, 742, 558, 742)
            
        # Bottom Footer line & Page counter
        self.setStrokeColor(colors.HexColor("#cbd5e1"))
        self.setLineWidth(0.5)
        self.line(54, 52, 558, 52)
        
        self.setFont("Helvetica", 8)
        self.setFillColor(gray_color)
        self.drawString(54, 36, "DelivAI v3.0 — AI Delivery Intelligence Audit Engine")
        
        page_str = f"Page {self._pageNumber} of {page_count}"
        self.drawRightString(558, 36, page_str)
        
        self.restoreState()


def markdown_to_pdf_bytes(md_text: str, title: str = "Delivery Intelligence Report") -> bytes:
    """Converts a basic markdown string into raw PDF bytes using ReportLab platypus flowables."""
    buffer = io.BytesIO()
    
    # 0.75 in margins (54 points)
    doc = SimpleDocTemplate(
        buffer,
        pagesize=letter,
        leftMargin=54,
        rightMargin=54,
        topMargin=72,  # Give room for header on page 2+
        bottomMargin=72
    )
    
    styles = getSampleStyleSheet()
    
    # Custom styling
    title_style = ParagraphStyle(
        'DocTitle',
        parent=styles['Heading1'],
        fontName='Helvetica-Bold',
        fontSize=20,
        leading=24,
        textColor=colors.HexColor("#0f172a"),
        spaceAfter=15,
        keepWithNext=True
    )
    
    h1_style = ParagraphStyle(
        'DocH1',
        parent=styles['Heading2'],
        fontName='Helvetica-Bold',
        fontSize=13,
        leading=16,
        textColor=colors.HexColor("#0f172a"),
        spaceBefore=14,
        spaceAfter=6,
        keepWithNext=True
    )
    
    h2_style = ParagraphStyle(
        'DocH2',
        parent=styles['Heading3'],
        fontName='Helvetica-Bold',
        fontSize=10,
        leading=13,
        textColor=colors.HexColor("#1e293b"),
        spaceBefore=10,
        spaceAfter=4,
        keepWithNext=True
    )
    
    body_style = ParagraphStyle(
        'DocBody',
        parent=styles['BodyText'],
        fontName='Helvetica',
        fontSize=9,
        leading=13,
        textColor=colors.HexColor("#334155"),
        spaceAfter=5
    )
    
    bullet_style = ParagraphStyle(
        'DocBullet',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=9,
        leading=13,
        textColor=colors.HexColor("#334155"),
        leftIndent=15,
        firstLineIndent=-10,
        spaceAfter=3
    )
    
    story = []
    
    # Add Document title
    story.append(Paragraph(title, title_style))
    story.append(Spacer(1, 8))
    
    # Parse Markdown lines
    lines = md_text.split("\n")
    
    def format_text(text: str) -> str:
        # First escape XML special characters
        escaped = text.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")
        # Apply markdown replacements
        escaped = re.sub(r'\*\*(.*?)\*\*', r'<b>\1</b>', escaped)
        escaped = re.sub(r'\*(.*?)\*', r'<i>\1</i>', escaped)
        escaped = re.sub(r'`(.*?)`', r'<font face="Courier" color="#b45309">\1</font>', escaped)
        return escaped

    for line in lines:
        line_str = line.strip()
        if not line_str:
            story.append(Spacer(1, 4))
            continue
            
        # Parse MD headings and formats
        if line_str.startswith("# "):
            content = format_text(line_str[2:])
            story.append(Paragraph(content, title_style))
        elif line_str.startswith("## "):
            content = format_text(line_str[3:])
            story.append(Paragraph(content, h1_style))
        elif line_str.startswith("### "):
            content = format_text(line_str[4:])
            story.append(Paragraph(content, h2_style))
        # Bullet list items
        elif line_str.startswith("- ") or line_str.startswith("* ") or line_str.startswith("• "):
            content = format_text(line_str[2:])
            story.append(Paragraph(f"&bull; {content}", bullet_style))
        # Numbered list items
        elif re.match(r'^\d+\.\s', line_str):
            num_content = re.sub(r'^\d+\.\s', '', line_str)
            num_prefix = re.match(r'^\d+\.\s', line_str).group(0)
            content = format_text(num_content)
            story.append(Paragraph(f"<b>{num_prefix}</b>{content}", bullet_style))
        # Default block text
        else:
            content = format_text(line_str)
            story.append(Paragraph(content, body_style))
            
    doc.build(story, canvasmaker=NumberedCanvas)
    pdf_bytes = buffer.getvalue()
    buffer.close()
    return pdf_bytes
