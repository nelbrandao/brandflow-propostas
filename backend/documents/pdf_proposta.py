"""
BrandFlow Propostas — Gerador de PDF Premium
N.H. Brandão Advocacia
Design institucional: Navy #0f1f3d + Gold #c9a84c
Foco: qualidade do serviço, solução e parceria — honorários em segundo plano.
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
    HRFlowable, KeepTogether, Image, PageBreak,
)
from reportlab.pdfgen.canvas import Canvas
from documents.brand_config import BRAND, get_logo_path, FORMA_PAGAMENTO_LABELS, BASE_CALCULO_LABELS

W, H = A4
ML, MR, MT, MB = 2.0 * cm, 2.0 * cm, 3.5 * cm, 2.0 * cm  # MT maior para o header
CW = W - ML - MR

# ── PALETA NHB ────────────────────────────────────────────────────────────────
NAVY    = colors.Color(0.059, 0.122, 0.239)   # #0f1f3d — cor oficial NHB
NAVY2   = colors.Color(0.090, 0.165, 0.318)   # #17294f — navy médio
GOLD    = colors.Color(0.788, 0.659, 0.298)   # #c9a84c — dourado NHB
GOLD_LT = colors.Color(0.910, 0.820, 0.565)   # versão clara do ouro
WHITE   = colors.white
GRAY    = colors.Color(0.42, 0.45, 0.50)
GRAY_LT = colors.Color(0.94, 0.95, 0.96)
TEXT    = colors.Color(0.12, 0.15, 0.22)
BLUE_LT = colors.Color(0.85, 0.89, 0.95)

# ── FORMATAÇÃO ────────────────────────────────────────────────────────────────
brl = lambda v: "R$ {:,.2f}".format(float(v or 0)).replace(",", "X").replace(".", ",").replace("X", ".")
fmt_data = lambda d: (d.strftime("%d/%m/%Y") if hasattr(d, "strftime") else
                      (str(d)[:10].replace("-", "/")[::-1].replace("/",".",2)[::-1] if d else "—"))


# ── ESTILOS ───────────────────────────────────────────────────────────────────
def estilos():
    return {
        # Capa
        "capa_escritorio": ParagraphStyle("capa_escritorio",
            fontName="Helvetica", fontSize=9, textColor=GOLD_LT,
            alignment=TA_CENTER, spaceAfter=2, letterSpacing=2),
        "capa_titulo": ParagraphStyle("capa_titulo",
            fontName="Helvetica-Bold", fontSize=24, leading=30,
            textColor=WHITE, alignment=TA_CENTER, spaceAfter=4),
        "capa_subtitulo": ParagraphStyle("capa_subtitulo",
            fontName="Helvetica", fontSize=11, leading=16,
            textColor=colors.Color(0.80, 0.88, 0.96), alignment=TA_CENTER),
        "capa_label": ParagraphStyle("capa_label",
            fontName="Helvetica", fontSize=7.5, textColor=colors.Color(0.55, 0.68, 0.82),
            alignment=TA_CENTER, spaceAfter=1, spaceBefore=5, letterSpacing=1.5),
        "capa_valor": ParagraphStyle("capa_valor",
            fontName="Helvetica-Bold", fontSize=13, leading=17,
            textColor=WHITE, alignment=TA_CENTER, spaceAfter=3),
        # Seções
        "sec": ParagraphStyle("sec",
            fontName="Helvetica-Bold", fontSize=8.5,
            textColor=WHITE, letterSpacing=1.0),
        # Corpo
        "corpo": ParagraphStyle("corpo",
            fontName="Helvetica", fontSize=9.5, leading=15,
            textColor=TEXT, alignment=TA_JUSTIFY, spaceAfter=5),
        "corpo_bold": ParagraphStyle("corpo_bold",
            fontName="Helvetica-Bold", fontSize=9.5, leading=14,
            textColor=NAVY, spaceAfter=4),
        "item": ParagraphStyle("item",
            fontName="Helvetica", fontSize=9.2, leading=14.5,
            textColor=TEXT, leftIndent=8, spaceAfter=3),
        "nota": ParagraphStyle("nota",
            fontName="Helvetica-Oblique", fontSize=8.5, leading=13,
            textColor=GRAY, alignment=TA_JUSTIFY, spaceAfter=4),
        "abertura": ParagraphStyle("abertura",
            fontName="Helvetica-Oblique", fontSize=10.5, leading=18,
            textColor=TEXT, alignment=TA_JUSTIFY,
            spaceAfter=6, leftIndent=10, rightIndent=10),
        "destaque": ParagraphStyle("destaque",
            fontName="Helvetica-Bold", fontSize=10.5, leading=16,
            textColor=NAVY, spaceAfter=4),
        # Tabela
        "th": ParagraphStyle("th", fontName="Helvetica-Bold", fontSize=8.5,
            textColor=WHITE, alignment=TA_CENTER),
        "td": ParagraphStyle("td", fontName="Helvetica", fontSize=8.5,
            textColor=TEXT, alignment=TA_CENTER),
        "td_l": ParagraphStyle("td_l", fontName="Helvetica", fontSize=8.5,
            textColor=TEXT, alignment=TA_LEFT),
        "rodape": ParagraphStyle("rodape",
            fontName="Helvetica", fontSize=7, textColor=GRAY, alignment=TA_CENTER),
        "ouro_label": ParagraphStyle("ouro_label",
            fontName="Helvetica-Bold", fontSize=8, textColor=NAVY,
            alignment=TA_CENTER, letterSpacing=1),
        "honorario_nota": ParagraphStyle("honorario_nota",
            fontName="Helvetica-Oblique", fontSize=9, leading=14,
            textColor=GRAY, alignment=TA_JUSTIFY, spaceAfter=3),
    }


# ── CANVAS COM RODAPÉ ─────────────────────────────────────────────────────────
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
            if i > 1:  # capa não tem header/footer
                self._draw_header()
                self._draw_footer(i, total)
            Canvas.showPage(self)
        Canvas.save(self)

    def _draw_header(self):
        """Cabeçalho discreto com nome e linha dourada em todas as páginas de conteúdo."""
        self.saveState()
        # Fundo navy no topo
        self.setFillColor(NAVY)
        self.rect(0, H - 12 * mm, W, 12 * mm, fill=1, stroke=0)
        # Linha dourada abaixo do header
        self.setStrokeColor(GOLD)
        self.setLineWidth(0.6)
        self.line(0, H - 12 * mm, W, H - 12 * mm)

        # Logo no header — tamanho controlado para não distorcer
        logo = get_logo_path()
        logo_x = ML
        if logo:
            try:
                # Calcular tamanho mantendo proporção dentro de uma área fixa
                from reportlab.lib.utils import ImageReader
                img_reader = ImageReader(logo)
                iw, ih = img_reader.getSize()
                max_h = 8 * mm
                max_w = 3.5 * cm
                ratio = min(max_w / iw, max_h / ih)
                draw_w = iw * ratio
                draw_h = ih * ratio
                y_pos = H - 12 * mm + (12 * mm - draw_h) / 2
                self.drawImage(logo, logo_x, y_pos,
                               width=draw_w, height=draw_h, mask='auto')
                logo_x = ML + draw_w + 4 * mm
            except Exception:
                pass

        # Nome do escritório no header
        y_center = H - 6.5 * mm
        self.setFont("Helvetica-Bold", 8.5)
        self.setFillColor(WHITE)
        self.drawString(logo_x, y_center + 1 * mm, BRAND["nome"])
        self.setFont("Helvetica", 7)
        self.setFillColor(GOLD_LT)
        self.drawString(logo_x, y_center - 3 * mm, "Proposta de Honorários · Prestação de Serviços Jurídicos")
        self.restoreState()

    def _draw_footer(self, pg, total):
        self.saveState()
        # Linha dourada fina
        self.setStrokeColor(GOLD)
        self.setLineWidth(0.5)
        self.line(ML, MB - 1.5 * mm, W - MR, MB - 1.5 * mm)
        self.setFont("Helvetica", 6.8)
        self.setFillColor(GRAY)
        rodape = f"{BRAND['nome']}  ·  {BRAND['homepage']}  ·  {BRAND['email']}"
        self.drawString(ML, MB - 6 * mm, rodape)
        self.drawRightString(W - MR, MB - 6 * mm, f"Página {pg} de {total}")
        self.restoreState()


# ── HELPERS ───────────────────────────────────────────────────────────────────
def _sp(n=4): return Spacer(1, n * mm)

def _linha_ouro(espaco=6):
    return HRFlowable(width="100%", thickness=0.8, color=GOLD,
                      spaceAfter=espaco * mm, spaceBefore=0)

def _linha_leve():
    return HRFlowable(width="100%", thickness=0.3, color=BLUE_LT,
                      spaceAfter=5 * mm, spaceBefore=0)

def _secao(titulo: str, st: dict):
    t = Table([[Paragraph(titulo.upper(), st["sec"])]], colWidths=[CW])
    t.setStyle(TableStyle([
        ("BACKGROUND",    (0,0),(-1,-1), NAVY),
        ("TOPPADDING",    (0,0),(-1,-1), 5.5),
        ("BOTTOMPADDING", (0,0),(-1,-1), 5.5),
        ("LEFTPADDING",   (0,0),(-1,-1), 10),
        ("RIGHTPADDING",  (0,0),(-1,-1), 10),
    ]))
    return t


# ── CAPA ──────────────────────────────────────────────────────────────────────
def _capa(data: dict, st: dict) -> Table:
    els = []
    logo = get_logo_path()
    if logo:
        try:
            from reportlab.lib.utils import ImageReader
            img_reader = ImageReader(logo)
            iw, ih = img_reader.getSize()
            # Manter proporção dentro de 6cm x 2.5cm
            max_w = 6 * cm
            max_h = 2.5 * cm
            ratio = min(max_w / iw, max_h / ih)
            img = Image(logo, width=iw * ratio, height=ih * ratio)
            img.hAlign = "CENTER"
            els.append(img)
        except Exception:
            els.append(Paragraph("<b>NHB</b>", ParagraphStyle("logo_txt",
                fontName="Helvetica-Bold", fontSize=42, textColor=GOLD,
                alignment=TA_CENTER)))
    els.append(_sp(8))
    els.append(Paragraph(BRAND["nome"].upper(), st["capa_escritorio"]))
    els.append(_sp(10))
    els.append(HRFlowable(width="50%", thickness=1.5, color=GOLD, hAlign="CENTER", spaceAfter=0))
    els.append(_sp(8))
    els.append(Paragraph("PROPOSTA DE HONORÁRIOS", st["capa_titulo"]))
    els.append(Paragraph("e Prestação de Serviços Jurídicos", st["capa_subtitulo"]))
    els.append(_sp(8))
    els.append(HRFlowable(width="50%", thickness=1.5, color=GOLD, hAlign="CENTER", spaceAfter=0))
    els.append(_sp(16))

    # Grid de metadados
    numero   = data.get("numero", "—")
    versao   = data.get("versao_atual", 1)
    cliente  = data.get("cliente", {})
    validade = fmt_data(data.get("data_validade"))
    hoje_str = date.today().strftime("%d/%m/%Y")
    area     = data.get("area_juridica") or "—"

    def cel(lbl, val):
        return [Paragraph(lbl.upper(), st["capa_label"]),
                Paragraph(str(val) or "—", st["capa_valor"])]

    grid = Table([
        [cel("Proposta", f"{numero}  ·  V{versao}"),   cel("Data", hoje_str)],
        [cel("Cliente",  cliente.get("nome_display","—")), cel("Área", area)],
        [cel("Documento", cliente.get("documento_display","—")), cel("Válida até", validade)],
    ], colWidths=[CW*0.62, CW*0.38])
    grid.setStyle(TableStyle([
        ("BACKGROUND",    (0,0),(-1,-1), colors.Color(0.07,0.14,0.26)),
        ("TOPPADDING",    (0,0),(-1,-1), 8),
        ("BOTTOMPADDING", (0,0),(-1,-1), 8),
        ("LEFTPADDING",   (0,0),(-1,-1), 14),
        ("RIGHTPADDING",  (0,0),(-1,-1), 14),
        ("LINEBELOW",     (0,0),(-1,-2), 0.3, colors.Color(0.20,0.35,0.55)),
        ("LINEBETWEEN",   (0,0),(0,-1),  0.3, colors.Color(0.20,0.35,0.55)),
    ]))
    els.append(grid)

    capa = Table([[els]], colWidths=[CW])
    capa.setStyle(TableStyle([
        ("BACKGROUND",    (0,0),(-1,-1), NAVY),
        ("TOPPADDING",    (0,0),(-1,-1), 40),
        ("BOTTOMPADDING", (0,0),(-1,-1), 40),
        ("LEFTPADDING",   (0,0),(-1,-1), 20),
        ("RIGHTPADDING",  (0,0),(-1,-1), 20),
    ]))
    return capa


# ── ABERTURA ──────────────────────────────────────────────────────────────────
def _abertura(st):
    return [
        _sp(5),
        Paragraph(
            "Conforme reunião realizada e após análise preliminar das informações apresentadas, "
            "encaminhamos a presente <b>Proposta de Honorários e Prestação de Serviços Jurídicos</b>. "
            "Este documento apresenta o escopo completo da nossa atuação, as etapas do trabalho "
            "e as condições para formalização da parceria.",
            st["abertura"]
        ),
        _sp(3),
    ]


# ── CLIENTE ───────────────────────────────────────────────────────────────────
def _bloco_cliente(data: dict, st: dict):
    c = data.get("cliente", {})
    rows = [r for r in [
        ("Nome / Razão Social", c.get("nome_display")),
        ("CPF / CNPJ",         c.get("documento_display")),
        ("E-mail",             c.get("email")),
        ("WhatsApp",           c.get("whatsapp")),
        ("Localidade", ", ".join(filter(None,[c.get("cidade"),c.get("estado")]))),
    ] if r[1]]
    if not rows: return []

    t = Table([[Paragraph(f"<b>{k}</b>", st["corpo_bold"]),
                Paragraph(v, st["corpo"])] for k,v in rows],
              colWidths=[CW*0.30, CW*0.70])
    t.setStyle(TableStyle([
        ("ROWBACKGROUNDS", (0,0),(-1,-1), [GRAY_LT, WHITE]),
        ("TOPPADDING",    (0,0),(-1,-1), 5),
        ("BOTTOMPADDING", (0,0),(-1,-1), 5),
        ("LEFTPADDING",   (0,0),(-1,-1), 8),
        ("RIGHTPADDING",  (0,0),(-1,-1), 8),
        ("LINEBELOW",     (0,0),(-1,-2), 0.3, BLUE_LT),
        ("BOX",           (0,0),(-1,-1), 0.5, BLUE_LT),
    ]))
    return [_secao("Dados do Cliente", st), _sp(3), t, _sp(6)]


# ── RESPONSÁVEIS ──────────────────────────────────────────────────────────────
def _bloco_responsaveis(data: dict, st: dict):
    resp = data.get("responsaveis", [])
    if not resp: return []
    linhas = []
    for r in sorted(resp, key=lambda x: not x.get("eh_principal")):
        marcador = "★" if r.get("eh_principal") else "•"
        linhas.append(Paragraph(
            f"{marcador}  <b>{r.get('nome','')}</b>  ·  {r.get('oab','')}",
            st["corpo"]
        ))
    return [_secao("Equipe Responsável", st), _sp(3), *linhas, _sp(6)]


# ── SERVIÇOS ──────────────────────────────────────────────────────────────────
def _bloco_servicos(data: dict, st: dict):
    servicos = data.get("servicos", [])
    story = [_secao("Serviços e Escopo da Atuação", st), _sp(3)]

    if data.get("resumo_demanda"):
        story += [
            Paragraph("<b>Contexto da Demanda</b>", st["corpo_bold"]),
            Paragraph(data["resumo_demanda"], st["corpo"]),
            _sp(4),
        ]

    for i, s in enumerate(servicos, 1):
        nome = s.get("nome_servico", "")
        desc = s.get("descricao", "")
        area = s.get("area_juridica", "")

        header = f"<b>{i}. {nome}</b>"
        if area:
            header += f"  <font color='#1a4080' size='8'>[{area}]</font>"

        bloco = [Paragraph(header, st["corpo_bold"])]
        if desc:
            bloco.append(Paragraph(desc, st["corpo"]))
        bloco.append(_sp(2))
        story.append(KeepTogether(bloco))

    if data.get("escopo_servicos"):
        story += [
            _sp(2),
            Paragraph("<b>O que está incluído</b>", st["corpo_bold"]),
        ]
        for linha in data["escopo_servicos"].splitlines():
            if linha.strip():
                story.append(Paragraph(f"✓  {linha.strip()}", st["item"]))

    story.append(_sp(6))
    return story


# ── ETAPAS / PROCESSO ────────────────────────────────────────────────────────
def _bloco_processo(data: dict, st: dict):
    """Bloco opcional que transmite profissionalismo: como trabalhamos."""
    return [
        _secao("Como Trabalhamos", st), _sp(3),
        Paragraph(
            "Nossa atuação é estruturada em etapas claras, com comunicação constante "
            "e foco total nos seus objetivos. Cada caso recebe atenção personalizada "
            "da equipe responsável, garantindo transparência em todas as fases do trabalho.",
            st["corpo"]
        ),
        _sp(6),
    ]


# ── DOCUMENTOS NECESSÁRIOS ────────────────────────────────────────────────────
def _bloco_documentos(data: dict, st: dict):
    docs = data.get("documentos_necessarios", "")
    if not docs: return []
    linhas = [l.strip() for l in docs.splitlines() if l.strip()]
    story = [_secao("Documentos Necessários para Início", st), _sp(3)]
    for l in linhas:
        story.append(Paragraph(f"→  {l}", st["item"]))
    return story + [_sp(6)]


# ── ITENS NÃO INCLUÍDOS ───────────────────────────────────────────────────────
def _bloco_exclusoes(data: dict, st: dict):
    exc = data.get("itens_nao_incluidos", "")
    if not exc: return []
    linhas = [l.strip() for l in exc.splitlines() if l.strip()]
    story = [_secao("Itens Não Incluídos", st), _sp(3)]
    for l in linhas:
        story.append(Paragraph(f"•  {l}", st["item"]))
    return story + [_sp(6)]


# ── CONDIÇÕES FINANCEIRAS (discreto, no final) ────────────────────────────────
def _bloco_condicoes(data: dict, st: dict):
    pags = data.get("pagamentos", [])
    exito = data.get("honorario_exito")
    honorario_recorrente = data.get("honorario_recorrente")

    if not pags and not exito and not honorario_recorrente:
        return []

    story = [_secao("Condições de Contratação", st), _sp(4)]

    # --- Honorários iniciais ---
    if pags:
        story.append(Paragraph("<b>Honorários Iniciais</b>", st["corpo_bold"]))
        total = sum(Decimal(str(p.get("valor", 0))) for p in pags)

        headers = [Paragraph(t, st["th"]) for t in ["Nº", "Descrição", "Valor", "Vencimento", "Forma"]]
        rows = [headers]
        for p in pags:
            val = Decimal(str(p.get("valor", 0)))
            venc = fmt_data(p.get("data_vencimento"))
            forma = FORMA_PAGAMENTO_LABELS.get(p.get("forma_pagamento",""), p.get("forma_pagamento","—"))
            rows.append([
                Paragraph(str(p.get("numero_parcela","")), st["td"]),
                Paragraph(p.get("descricao") or "—", st["td_l"]),
                Paragraph(brl(val), st["td"]),
                Paragraph(venc, st["td"]),
                Paragraph(forma, st["td"]),
            ])
        rows.append([
            Paragraph("", st["td"]),
            Paragraph("<b>TOTAL</b>", st["th"]),
            Paragraph(f"<b>{brl(total)}</b>", st["th"]),
            Paragraph("", st["td"]),
            Paragraph("", st["td"]),
        ])
        t = Table(rows, colWidths=[CW*.07, CW*.30, CW*.18, CW*.22, CW*.23])
        t.setStyle(TableStyle([
            ("BACKGROUND",    (0,0),(-1,0),  NAVY),
            ("BACKGROUND",    (0,-1),(-1,-1),NAVY2),
            ("ROWBACKGROUNDS",(0,1),(-1,-2), [GRAY_LT,WHITE]),
            ("TOPPADDING",    (0,0),(-1,-1), 5),
            ("BOTTOMPADDING", (0,0),(-1,-1), 5),
            ("LEFTPADDING",   (0,0),(-1,-1), 5),
            ("RIGHTPADDING",  (0,0),(-1,-1), 5),
            ("GRID",          (0,0),(-1,-1), 0.3, BLUE_LT),
            ("VALIGN",        (0,0),(-1,-1), "MIDDLE"),
        ]))
        story.append(t)
        story.append(_sp(5))

    # --- Honorários recorrentes ---
    if honorario_recorrente and honorario_recorrente.get("tem_recorrente"):
        story.append(Paragraph("<b>Honorários Mensais</b>", st["corpo_bold"]))
        valor_m = honorario_recorrente.get("valor_mensal", 0)
        dia = honorario_recorrente.get("dia_vencimento", "")
        forma = honorario_recorrente.get("forma_pagamento", "")
        forma_label = FORMA_PAGAMENTO_LABELS.get(forma, forma)
        obs = honorario_recorrente.get("observacao", "")

        t_rec = Table([
            [Paragraph("<b>Valor Mensal</b>", st["corpo_bold"]),
             Paragraph("<b>Vencimento</b>", st["corpo_bold"]),
             Paragraph("<b>Forma de Pagamento</b>", st["corpo_bold"])],
            [Paragraph(brl(valor_m), st["corpo"]),
             Paragraph(f"Dia {dia}" if dia else "A definir", st["corpo"]),
             Paragraph(forma_label or "—", st["corpo"])],
        ], colWidths=[CW*0.33, CW*0.33, CW*0.34])
        t_rec.setStyle(TableStyle([
            ("BACKGROUND",    (0,0),(-1,0), GRAY_LT),
            ("TOPPADDING",    (0,0),(-1,-1), 5),
            ("BOTTOMPADDING", (0,0),(-1,-1), 5),
            ("LEFTPADDING",   (0,0),(-1,-1), 8),
            ("BOX",           (0,0),(-1,-1), 0.5, BLUE_LT),
            ("LINEBELOW",     (0,0),(-1,0),  0.5, BLUE_LT),
        ]))
        story.append(t_rec)
        if obs:
            story.append(_sp(2))
            story.append(Paragraph(obs, st["nota"]))
        story.append(_sp(5))

    # --- Honorários de êxito (discreto, no final) ---
    if exito and exito.get("tem_exito"):
        pct = float(exito.get("percentual", 30))
        base_key = exito.get("base_calculo", "proveito_economico")
        base_label = BASE_CALCULO_LABELS.get(base_key, base_key)
        base_desc = exito.get("base_calculo_descricao") or base_label

        if exito.get("texto_personalizado"):
            texto = exito["texto_personalizado"]
        else:
            texto = (
                f"Adicionalmente, serão devidos honorários de êxito de <b>{pct:.0f}%</b> "
                f"incidentes sobre o {base_desc}, somente após a efetiva obtenção do resultado. "
                "Não há garantia de resultado — os honorários de êxito são condicionados ao sucesso da atuação."
            )

        story += [
            Paragraph("<b>Honorários de Êxito</b>", st["corpo_bold"]),
            Paragraph(texto, st["honorario_nota"]),
            _sp(4),
        ]

    return story


# ── VALIDADE E PRÓXIMOS PASSOS ────────────────────────────────────────────────
def _bloco_validade(data: dict, st: dict):
    numero  = data.get("numero", "—")
    versao  = data.get("versao_atual", 1)
    val_str = fmt_data(data.get("data_validade"))
    obs     = data.get("observacoes_cliente", "")

    story = [
        _secao("Validade e Próximos Passos", st), _sp(3),
        Paragraph(
            f"Esta proposta (<b>{numero} — Versão {versao}</b>) é válida até <b>{val_str}</b>. "
            "Para iniciar a parceria, basta manifestar seu aceite e nos enviar os documentos listados acima. "
            "Nossa equipe entrará em contato para formalizar o contrato e a procuração correspondentes.",
            st["corpo"]
        ),
    ]
    if obs:
        story += [_sp(3), Paragraph("<b>Observações</b>", st["corpo_bold"]),
                  Paragraph(obs, st["corpo"])]
    return story + [_sp(6)]


# ── ENCERRAMENTO ──────────────────────────────────────────────────────────────
def _bloco_encerramento(st: dict):
    return [
        _secao("N.H. Brandão Advocacia", st), _sp(4),
        Paragraph(
            "Estamos à disposição para esclarecer quaisquer dúvidas e adaptar esta proposta "
            "às suas necessidades. Nossa prioridade é construir uma parceria sólida e eficiente.",
            st["corpo"]
        ),
        _sp(3),
        Paragraph(
            f"<b>{BRAND['nome']}</b><br/>"
            f"Site: {BRAND['homepage']}<br/>"
            f"E-mail: {BRAND['email']}<br/>"
            f"WhatsApp: {BRAND['whatsapp']}<br/>"
            f"Instagram: {BRAND['instagram']}",
            st["corpo"]
        ),
        _sp(8),
        Paragraph(
            "Documento gerado eletronicamente pelo sistema interno BrandFlow Propostas.",
            st["nota"]
        ),
    ]


# ── FUNÇÃO PRINCIPAL ──────────────────────────────────────────────────────────
def gerar_pdf_proposta(data: dict) -> bytes:
    buf = io.BytesIO()
    doc = SimpleDocTemplate(buf, pagesize=A4,
        leftMargin=ML, rightMargin=MR, topMargin=MT, bottomMargin=MB)
    st = estilos()
    story = []

    story.append(_capa(data, st))
    story.append(PageBreak())
    story += _abertura(st)
    story += _bloco_cliente(data, st)
    story += _bloco_responsaveis(data, st)
    story += _bloco_servicos(data, st)
    story += _bloco_documentos(data, st)

    # Processo de trabalho — transmite profissionalismo
    if not data.get("escopo_servicos"):
        story += _bloco_processo(data, st)

    story += _bloco_exclusoes(data, st)
    story += _bloco_condicoes(data, st)   # financeiro discreto, no final
    story += _bloco_validade(data, st)
    story += _bloco_encerramento(st)

    doc.build(story, canvasmaker=_Canvas)
    return buf.getvalue()
