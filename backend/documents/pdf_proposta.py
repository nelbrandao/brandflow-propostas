"""
BrandFlow Propostas — Gerador de PDF
N.H. Brandão Advocacia
Layout institucional premium: capa full-navy, seções estruturadas, tipografia elegante.
"""
import io
from datetime import date
from decimal import Decimal
from reportlab.lib.pagesizes import A4
from reportlab.lib.units import mm, cm
from reportlab.lib import colors
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.enums import TA_CENTER, TA_LEFT, TA_JUSTIFY, TA_RIGHT
from reportlab.platypus import (
    SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle,
    HRFlowable, KeepTogether, Image, PageBreak, FrameBreak,
)
from reportlab.pdfgen.canvas import Canvas
from documents.brand_config import BRAND, get_logo_path, FORMA_PAGAMENTO_LABELS, BASE_CALCULO_LABELS

W, H = A4
ML, MR, MT, MB = 2.2 * cm, 2.2 * cm, 2.5 * cm, 2.2 * cm
CW = W - ML - MR          # content width

# ── Cores ─────────────────────────────────────────────────────────────────────
NAVY     = colors.Color(0.122, 0.220, 0.392)    # #1F3864
NAVY_DK  = colors.Color(0.059, 0.094, 0.188)    # #0F1830 (capa)
BLUE     = colors.Color(0.180, 0.459, 0.714)    # #2E75B6
BLUE_LT  = colors.Color(0.741, 0.843, 0.933)    # #BDD7EE
BG       = colors.Color(0.922, 0.953, 0.984)    # #EBF3FB
GOLD     = colors.Color(0.788, 0.659, 0.298)    # #C9A84C
WHITE    = colors.white
GRAY     = colors.Color(0.42, 0.45, 0.50)
GRAY_LT  = colors.Color(0.93, 0.94, 0.95)
BLACK    = colors.black
GREEN    = colors.Color(0.04, 0.49, 0.31)

# ── Formatação ────────────────────────────────────────────────────────────────
brl = lambda v: "R$ {:,.2f}".format(float(v or 0)).replace(",", "X").replace(".", ",").replace("X", ".")
fmt_data = lambda d: (d.strftime("%d/%m/%Y") if hasattr(d, "strftime") else
                      (str(d)[:10].replace("-", "/")[::-1].replace("/",".",2)[::-1] if d else "—"))


# ── Estilos ───────────────────────────────────────────────────────────────────
def estilos():
    return {
        # Capa
        "capa_escritorio": ParagraphStyle("capa_escritorio",
            fontName="Helvetica", fontSize=9, leading=13,
            textColor=colors.Color(0.60, 0.73, 0.87), alignment=TA_CENTER,
            spaceAfter=2, spaceBefore=0, letterSpacing=2),
        "capa_titulo": ParagraphStyle("capa_titulo",
            fontName="Helvetica-Bold", fontSize=22, leading=28,
            textColor=WHITE, alignment=TA_CENTER, spaceAfter=4),
        "capa_subtitulo": ParagraphStyle("capa_subtitulo",
            fontName="Helvetica", fontSize=12, leading=17,
            textColor=colors.Color(0.75, 0.87, 0.96), alignment=TA_CENTER, spaceAfter=6),
        "capa_label": ParagraphStyle("capa_label",
            fontName="Helvetica", fontSize=7.5, leading=11,
            textColor=colors.Color(0.50, 0.68, 0.82), alignment=TA_CENTER,
            spaceAfter=2, spaceBefore=5, letterSpacing=1.5),
        "capa_valor": ParagraphStyle("capa_valor",
            fontName="Helvetica-Bold", fontSize=13, leading=17,
            textColor=WHITE, alignment=TA_CENTER, spaceAfter=3),
        # Seção
        "sec_titulo": ParagraphStyle("sec_titulo",
            fontName="Helvetica-Bold", fontSize=8.5, leading=13,
            textColor=WHITE, letterSpacing=1.2),
        # Corpo
        "corpo": ParagraphStyle("corpo",
            fontName="Helvetica", fontSize=9.5, leading=15,
            textColor=colors.Color(0.12, 0.15, 0.22), alignment=TA_JUSTIFY,
            spaceAfter=5),
        "corpo_bold": ParagraphStyle("corpo_bold",
            fontName="Helvetica-Bold", fontSize=9.5, leading=14,
            textColor=NAVY, spaceAfter=4),
        "item": ParagraphStyle("item",
            fontName="Helvetica", fontSize=9, leading=14,
            textColor=colors.Color(0.18, 0.22, 0.30),
            leftIndent=10, spaceAfter=2),
        "nota": ParagraphStyle("nota",
            fontName="Helvetica-Oblique", fontSize=8.5, leading=13,
            textColor=GRAY, alignment=TA_JUSTIFY, spaceAfter=4),
        "th": ParagraphStyle("th",
            fontName="Helvetica-Bold", fontSize=8.5, leading=12,
            textColor=WHITE, alignment=TA_CENTER),
        "td": ParagraphStyle("td",
            fontName="Helvetica", fontSize=8.5, leading=12,
            textColor=colors.Color(0.12, 0.15, 0.22), alignment=TA_CENTER),
        "td_left": ParagraphStyle("td_left",
            fontName="Helvetica", fontSize=8.5, leading=12,
            textColor=colors.Color(0.12, 0.15, 0.22), alignment=TA_LEFT),
        "abertura": ParagraphStyle("abertura",
            fontName="Helvetica-Oblique", fontSize=10, leading=17,
            textColor=colors.Color(0.15, 0.20, 0.30), alignment=TA_JUSTIFY,
            spaceAfter=8, spaceBefore=2, leftIndent=12, rightIndent=12),
        "rodape": ParagraphStyle("rodape",
            fontName="Helvetica", fontSize=7, leading=10,
            textColor=GRAY, alignment=TA_CENTER),
    }


# ── Canvas com rodapé e numeração ─────────────────────────────────────────────
class _Canvas(Canvas):
    def __init__(self, *args, **kwargs):
        Canvas.__init__(self, *args, **kwargs)
        self._saved = []

    def showPage(self):
        self._saved.append(dict(self.__dict__))
        self._startPage()

    def save(self):
        total = len(self._saved)
        for i, state in enumerate(self._saved, 1):
            self.__dict__.update(state)
            self._draw_footer(i, total)
            Canvas.showPage(self)
        Canvas.save(self)

    def _draw_footer(self, pg: int, total: int):
        if pg == 1:
            return   # capa sem rodapé
        self.saveState()
        self.setStrokeColor(BLUE_LT)
        self.setLineWidth(0.4)
        self.line(ML, MB - 2 * mm, W - MR, MB - 2 * mm)
        self.setFont("Helvetica", 6.5)
        self.setFillColor(GRAY)
        self.drawString(ML, MB - 6 * mm,
            f"{BRAND['nome']}  ·  {BRAND['homepage']}  ·  {BRAND['email']}")
        self.drawRightString(W - MR, MB - 6 * mm, f"Página {pg} de {total}")
        self.restoreState()


# ── Helpers ───────────────────────────────────────────────────────────────────
def _hr(cor=BLUE_LT, esp=6):
    return HRFlowable(width="100%", thickness=0.5, color=cor,
                      spaceAfter=esp * mm, spaceBefore=0)


def _sec(titulo: str, st: dict):
    t = Table([[Paragraph(titulo.upper(), st["sec_titulo"])]],
              colWidths=[CW])
    t.setStyle(TableStyle([
        ("BACKGROUND",   (0, 0), (-1, -1), NAVY),
        ("TOPPADDING",   (0, 0), (-1, -1), 5.5),
        ("BOTTOMPADDING",(0, 0), (-1, -1), 5.5),
        ("LEFTPADDING",  (0, 0), (-1, -1), 10),
        ("RIGHTPADDING", (0, 0), (-1, -1), 10),
        ("ROUNDEDCORNERS", (0, 0), (-1, -1), [3, 3, 3, 3]),
    ]))
    return t


def _sp(n=4):
    return Spacer(1, n * mm)


# ── CAPA ─────────────────────────────────────────────────────────────────────
def _capa(data: dict, st: dict) -> Table:
    els = []

    logo = get_logo_path()
    if logo:
        try:
            img = Image(logo, width=5.5 * cm, height=2.2 * cm)
            img.hAlign = "CENTER"
            els.append(img)
        except Exception:
            pass
    els.append(_sp(8))

    # Nome do escritório
    els.append(Paragraph(
        BRAND["nome"].upper(),
        st["capa_escritorio"]
    ))
    els.append(_sp(10))

    # Linha dourada
    els.append(HRFlowable(width="55%", thickness=1.5, color=GOLD,
                          hAlign="CENTER", spaceAfter=0))
    els.append(_sp(8))

    # Título
    els.append(Paragraph("PROPOSTA DE HONORÁRIOS", st["capa_titulo"]))
    els.append(Paragraph("e Prestação de Serviços Jurídicos", st["capa_subtitulo"]))
    els.append(_sp(8))
    els.append(HRFlowable(width="55%", thickness=1.5, color=GOLD,
                          hAlign="CENTER", spaceAfter=0))
    els.append(_sp(16))

    # Grid de metadados
    numero   = data.get("numero", "—")
    versao   = data.get("versao_atual", 1)
    cliente  = data.get("cliente", {})
    area     = data.get("area_juridica") or "—"
    validade = fmt_data(data.get("data_validade"))
    hoje_str = date.today().strftime("%d/%m/%Y")

    def cel(lbl, val):
        return [
            Paragraph(lbl.upper(), st["capa_label"]),
            Paragraph(val or "—", st["capa_valor"]),
        ]

    grid = Table([
        [cel("Proposta", f"{numero}"), cel("Versão", str(versao))],
        [cel("Cliente", cliente.get("nome_display", "—")),
         cel("Área", area)],
        [cel("Documento", cliente.get("documento_display", "—")),
         cel("Válida até", validade)],
        [cel("Data de emissão", hoje_str),
         cel("Escritório", BRAND["nome"])],
    ], colWidths=[CW / 2] * 2)
    grid.setStyle(TableStyle([
        ("BACKGROUND",   (0, 0), (-1, -1), colors.Color(0.09, 0.16, 0.28)),
        ("TOPPADDING",   (0, 0), (-1, -1), 8),
        ("BOTTOMPADDING",(0, 0), (-1, -1), 8),
        ("LEFTPADDING",  (0, 0), (-1, -1), 16),
        ("RIGHTPADDING", (0, 0), (-1, -1), 16),
        ("LINEBELOW",    (0, 0), (-1, -2), 0.3, colors.Color(0.22, 0.38, 0.60)),
        ("LINEBETWEEN",  (0, 0), (0, -1),  0.3, colors.Color(0.22, 0.38, 0.60)),
    ]))
    els.append(grid)

    capa = Table([[els]], colWidths=[CW])
    capa.setStyle(TableStyle([
        ("BACKGROUND",   (0, 0), (-1, -1), NAVY_DK),
        ("TOPPADDING",   (0, 0), (-1, -1), 36),
        ("BOTTOMPADDING",(0, 0), (-1, -1), 36),
        ("LEFTPADDING",  (0, 0), (-1, -1), 18),
        ("RIGHTPADDING", (0, 0), (-1, -1), 18),
    ]))
    return capa


# ── BLOCOS DE CONTEÚDO ────────────────────────────────────────────────────────
def _abertura(st):
    return [
        _sp(6),
        Paragraph(
            "Conforme reunião realizada e após análise preliminar das informações "
            "apresentadas, encaminhamos a presente <b>Proposta de Honorários e "
            "Prestação de Serviços Jurídicos</b>, com a descrição do escopo de "
            "atuação, condições de pagamento e etapas iniciais do trabalho.",
            st["abertura"]
        ),
        Paragraph(
            "A presente proposta tem por finalidade apresentar, de forma objetiva, "
            "as condições para atuação jurídica do escritório, considerando as "
            "informações inicialmente fornecidas. A contratação definitiva dependerá "
            "do aceite da proposta e da assinatura dos instrumentos correspondentes.",
            st["abertura"]
        ),
        _sp(4),
    ]


def _bloco_cliente(data: dict, st: dict):
    c = data.get("cliente", {})
    rows = [r for r in [
        ("Nome / Razão Social", c.get("nome_display")),
        ("CPF / CNPJ",         c.get("documento_display")),
        ("E-mail",             c.get("email")),
        ("WhatsApp",           c.get("whatsapp")),
        ("Localidade",         ", ".join(filter(None, [c.get("cidade"), c.get("estado")]))),
    ] if r[1]]
    if not rows:
        return []

    t_data = [[Paragraph(f"<b>{k}</b>", st["corpo_bold"]),
               Paragraph(v, st["corpo"])] for k, v in rows]
    t = Table(t_data, colWidths=[CW * 0.30, CW * 0.70])
    t.setStyle(TableStyle([
        ("ROWBACKGROUNDS", (0, 0), (-1, -1), [BG, WHITE]),
        ("TOPPADDING",    (0, 0), (-1, -1), 5),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
        ("LEFTPADDING",   (0, 0), (-1, -1), 8),
        ("RIGHTPADDING",  (0, 0), (-1, -1), 8),
        ("LINEBELOW",     (0, 0), (-1, -2), 0.3, BLUE_LT),
        ("BOX",           (0, 0), (-1, -1), 0.5, BLUE_LT),
    ]))
    return [_sec("Identificação do Cliente", st), _sp(3), t, _sp(6)]


def _bloco_responsaveis(data: dict, st: dict):
    resp = data.get("responsaveis", [])
    if not resp:
        return []
    linhas = []
    for r in sorted(resp, key=lambda x: not x.get("eh_principal")):
        sufixo = "  —  <font color='#2E75B6'><i>Responsável Principal</i></font>" if r.get("eh_principal") else ""
        linhas.append(Paragraph(
            f"<b>{r.get('nome', '')}</b>  ·  {r.get('oab', '')}{sufixo}",
            st["corpo"]
        ))
    return [_sec("Responsáveis pela Proposta", st), _sp(3), *linhas, _sp(6)]


def _bloco_servicos(data: dict, st: dict):
    servicos = data.get("servicos", [])
    story = [_sec("Serviços Jurídicos Propostos", st), _sp(3)]

    if data.get("resumo_demanda"):
        story += [
            Paragraph("<b>Contexto da Demanda</b>", st["corpo_bold"]),
            Paragraph(data["resumo_demanda"], st["corpo"]),
            _sp(4),
        ]

    for i, s in enumerate(servicos, 1):
        nome  = s.get("nome_servico", "")
        desc  = s.get("descricao", "")
        area  = s.get("area_juridica", "")
        bloco = []

        # Cabeçalho do serviço
        header = f"<b>{i}. {nome}</b>"
        if area:
            header += f"  <font color='#2E75B6' size='8'>[{area}]</font>"
        bloco.append(Paragraph(header, st["corpo_bold"]))
        if desc:
            bloco.append(Paragraph(desc, st["corpo"]))
        bloco.append(_sp(2))
        story.append(KeepTogether(bloco))

    if data.get("escopo_servicos"):
        story += [
            _sp(2),
            Paragraph("<b>Escopo da Atuação</b>", st["corpo_bold"]),
        ]
        for linha in data["escopo_servicos"].splitlines():
            if linha.strip():
                story.append(Paragraph(f"<bullet>•</bullet> {linha.strip()}", st["item"]))

    story.append(_sp(6))
    return story


def _bloco_honorarios(data: dict, st: dict):
    pags = data.get("pagamentos", [])
    if not pags:
        return []

    total = sum(Decimal(str(p.get("valor", 0))) for p in pags)

    headers = [st["th"]] * 5
    h_row = [Paragraph(t, st["th"]) for t in ["Nº", "Descrição", "Valor", "Vencimento", "Pagamento"]]
    rows = [h_row]
    for p in pags:
        val = Decimal(str(p.get("valor", 0)))
        venc = fmt_data(p.get("data_vencimento"))
        forma = FORMA_PAGAMENTO_LABELS.get(p.get("forma_pagamento", ""), p.get("forma_pagamento", "—"))
        rows.append([
            Paragraph(str(p.get("numero_parcela", "")), st["td"]),
            Paragraph(p.get("descricao") or "—", st["td_left"]),
            Paragraph(brl(val), st["td"]),
            Paragraph(venc, st["td"]),
            Paragraph(forma, st["td"]),
        ])
    rows.append([
        Paragraph("", st["td"]),
        Paragraph("<b>TOTAL DOS HONORÁRIOS</b>", st["th"]),
        Paragraph(f"<b>{brl(total)}</b>", st["th"]),
        Paragraph("", st["td"]),
        Paragraph("", st["td"]),
    ])

    t = Table(rows, colWidths=[CW * .07, CW * .32, CW * .18, CW * .21, CW * .22])
    t.setStyle(TableStyle([
        ("BACKGROUND",    (0, 0), (-1, 0),   NAVY),
        ("BACKGROUND",    (0, -1),(-1, -1),  colors.Color(0.08, 0.18, 0.32)),
        ("ROWBACKGROUNDS",(0, 1), (-1, -2),  [BG, WHITE]),
        ("TOPPADDING",    (0, 0), (-1, -1),  5),
        ("BOTTOMPADDING", (0, 0), (-1, -1),  5),
        ("LEFTPADDING",   (0, 0), (-1, -1),  6),
        ("RIGHTPADDING",  (0, 0), (-1, -1),  6),
        ("GRID",          (0, 0), (-1, -1),  0.3, BLUE_LT),
        ("VALIGN",        (0, 0), (-1, -1),  "MIDDLE"),
        ("ROUNDEDCORNERS",(0, 0), (-1, -1),  [2, 2, 2, 2]),
    ]))
    return [_sec("Condições de Honorários Iniciais", st), _sp(3), t, _sp(6)]


def _bloco_exito(exito: dict, st: dict):
    if not exito or not exito.get("tem_exito"):
        return []
    pct = float(exito.get("percentual", 30))
    base_key = exito.get("base_calculo", "proveito_economico")
    base_label = BASE_CALCULO_LABELS.get(base_key, base_key)
    base_desc = exito.get("base_calculo_descricao") or base_label

    texto = exito.get("texto_personalizado") or (
        f"Além dos honorários iniciais, serão devidos honorários de êxito "
        f"correspondentes a <b>{pct:.0f}%</b> (por cento) sobre o {base_desc}, "
        "assim entendido o benefício econômico efetivamente obtido pelo cliente "
        "em razão da atuação jurídica contratada."
    )
    nota = (
        "Os honorários de êxito somente serão exigíveis após a efetiva obtenção "
        "do resultado previsto, mediante comprovação documental. Não há garantia "
        "de resultado, sendo os honorários iniciais devidos independentemente do "
        "desfecho da demanda."
    )

    # Card destacado
    card = Table([[
        Paragraph(f"<b>{pct:.0f}%</b>", ParagraphStyle("pct",
            fontName="Helvetica-Bold", fontSize=28, textColor=NAVY,
            alignment=TA_CENTER, leading=34)),
        [
            Paragraph("<b>Honorários de Êxito</b>", st["corpo_bold"]),
            Paragraph(f"Incidência: {base_desc}", st["corpo"]),
        ]
    ]], colWidths=[CW * 0.18, CW * 0.82])
    card.setStyle(TableStyle([
        ("BACKGROUND",    (0, 0), (0, 0), BG),
        ("BACKGROUND",    (1, 0), (1, 0), WHITE),
        ("TOPPADDING",    (0, 0), (-1, -1), 10),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 10),
        ("LEFTPADDING",   (0, 0), (-1, -1), 12),
        ("RIGHTPADDING",  (0, 0), (-1, -1), 12),
        ("BOX",           (0, 0), (-1, -1), 0.5, BLUE_LT),
        ("VALIGN",        (0, 0), (-1, -1), "MIDDLE"),
    ]))
    return [
        _sec("Honorários de Êxito", st), _sp(3),
        card, _sp(4),
        Paragraph(texto, st["corpo"]),
        Paragraph(nota, st["nota"]),
        _sp(6),
    ]


def _bloco_documentos(data: dict, st: dict):
    docs = data.get("documentos_necessarios", "")
    if not docs:
        return []
    linhas = [l.strip() for l in docs.splitlines() if l.strip()]
    story = [_sec("Documentos Necessários para Contratação", st), _sp(3)]
    for l in linhas:
        story.append(Paragraph(f"<bullet>•</bullet> {l}", st["item"]))
    return story + [_sp(6)]


def _bloco_exclusoes(data: dict, st: dict):
    exc = data.get("itens_nao_incluidos", "")
    if not exc:
        return []
    linhas = [l.strip() for l in exc.splitlines() if l.strip()]
    story = [_sec("Itens Não Incluídos nesta Proposta", st), _sp(3)]
    for l in linhas:
        story.append(Paragraph(f"<bullet>•</bullet> {l}", st["item"]))
    return story + [_sp(6)]


def _bloco_validade(data: dict, st: dict):
    numero  = data.get("numero", "—")
    versao  = data.get("versao_atual", 1)
    val_str = fmt_data(data.get("data_validade"))
    obs     = data.get("observacoes_cliente", "")
    story = [
        _sec("Validade e Condições Gerais", st), _sp(3),
        Paragraph(
            f"Esta proposta (<b>{numero} — Versão {versao}</b>) é válida até "
            f"<b>{val_str}</b>. Após esse prazo, os valores e condições poderão "
            "ser revisados, sendo necessário novo encaminhamento formal.",
            st["corpo"]
        ),
    ]
    if obs:
        story += [_sp(3), Paragraph("<b>Observações</b>", st["corpo_bold"]),
                  Paragraph(obs, st["corpo"])]
    return story + [_sp(6)]


def _bloco_encerramento(st: dict):
    return [
        _sec("N.H. Brandão Advocacia", st), _sp(4),
        Paragraph(
            "Permanecemos à disposição para eventuais esclarecimentos e ajustes "
            "necessários à formalização da contratação.",
            st["corpo"]
        ),
        _sp(3),
        Paragraph(
            f"<b>{BRAND['nome']}</b><br/>"
            f"Site: <font color='#2E75B6'>{BRAND['homepage']}</font><br/>"
            f"E-mail: {BRAND['email']}<br/>"
            f"WhatsApp: {BRAND['whatsapp']}<br/>"
            f"Instagram: {BRAND['instagram']}<br/>"
            f"Londrina — PR",
            st["corpo"]
        ),
        _sp(8),
        Paragraph(
            "Documento elaborado eletronicamente pelo BrandFlow Propostas — "
            "N.H. Brandão Advocacia. Todas as condições aqui estabelecidas "
            "estão sujeitas à assinatura dos instrumentos correspondentes.",
            st["nota"]
        ),
    ]


# ── FUNÇÃO PRINCIPAL ──────────────────────────────────────────────────────────
def gerar_pdf_proposta(data: dict) -> bytes:
    buf = io.BytesIO()
    doc = SimpleDocTemplate(
        buf, pagesize=A4,
        leftMargin=ML, rightMargin=MR,
        topMargin=MT, bottomMargin=MB,
    )
    st = estilos()
    story = []

    # Capa
    story.append(_capa(data, st))
    story.append(PageBreak())

    # Abertura
    story += _abertura(st)

    # Seções de conteúdo
    story += _bloco_cliente(data, st)
    story += _bloco_responsaveis(data, st)
    story += _bloco_servicos(data, st)
    story += _bloco_honorarios(data, st)

    exito = data.get("honorario_exito")
    if exito and exito.get("tem_exito"):
        story += _bloco_exito(exito, st)

    story += _bloco_documentos(data, st)
    story += _bloco_exclusoes(data, st)
    story += _bloco_validade(data, st)
    story += _bloco_encerramento(st)

    doc.build(story, canvasmaker=_Canvas)
    return buf.getvalue()
