"""
BrandFlow Propostas — Gerador de PDF Premium
N.H. Brandão Advocacia · Londrina — PR

Identidade visual: Navy #0f1f3d + Dourado #c9a84c
Filosofia: clareza, elegância, sobriedade institucional.
O foco é o cliente e a solução — não o preço.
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
ML  = 2.2 * cm   # margem esquerda
MR  = 2.0 * cm   # margem direita
MT  = 3.2 * cm   # margem topo (reserva para header nas páginas de conteúdo)
MB  = 2.2 * cm   # margem base
CW  = W - ML - MR   # largura do conteúdo

# ── PALETA ────────────────────────────────────────────────────────────────────
NAVY     = colors.Color(0.059, 0.122, 0.239)   # #0f1f3d
NAVY_MD  = colors.Color(0.100, 0.180, 0.330)   # variante média
GOLD     = colors.Color(0.788, 0.659, 0.298)   # #c9a84c
GOLD_LT  = colors.Color(0.918, 0.847, 0.612)   # ouro claro
WHITE    = colors.white
OFF_WHITE= colors.Color(0.975, 0.975, 0.975)
GRAY_DK  = colors.Color(0.35, 0.38, 0.42)
GRAY     = colors.Color(0.52, 0.55, 0.59)
GRAY_LT  = colors.Color(0.93, 0.94, 0.95)
TEXT     = colors.Color(0.10, 0.13, 0.20)
NAVY_LT  = colors.Color(0.82, 0.87, 0.94)      # azul claro para linhas

# ── FORMATAÇÃO ────────────────────────────────────────────────────────────────
brl = lambda v: "R$ {:,.2f}".format(float(v or 0)).replace(",","X").replace(".",",").replace("X",".")
_dt = lambda d: (d.strftime("%d/%m/%Y") if hasattr(d,"strftime")
                 else (str(d)[:10].replace("-","/")[::-1].replace("/",".",2)[::-1] if d else "—"))


# ── ESTILOS ───────────────────────────────────────────────────────────────────
def _st():
    """Dicionário de estilos tipográficos."""
    base = {
        # ── CAPA
        "capa_pre": ParagraphStyle("capa_pre",
            fontName="Helvetica", fontSize=8, textColor=GOLD_LT,
            alignment=TA_CENTER, letterSpacing=3, spaceAfter=0),
        "capa_titulo": ParagraphStyle("capa_titulo",
            fontName="Helvetica-Bold", fontSize=22, leading=28,
            textColor=WHITE, alignment=TA_CENTER, spaceAfter=6),
        "capa_sub": ParagraphStyle("capa_sub",
            fontName="Helvetica", fontSize=10, leading=15,
            textColor=colors.Color(0.78,0.87,0.96), alignment=TA_CENTER),
        "capa_label": ParagraphStyle("capa_label",
            fontName="Helvetica", fontSize=7, textColor=colors.Color(0.50,0.65,0.82),
            alignment=TA_LEFT, letterSpacing=1.5, spaceBefore=8, spaceAfter=1),
        "capa_valor": ParagraphStyle("capa_valor",
            fontName="Helvetica-Bold", fontSize=11, leading=15,
            textColor=WHITE, alignment=TA_LEFT, spaceAfter=0),
        # ── ABERTURA
        "abertura": ParagraphStyle("abertura",
            fontName="Helvetica-Oblique", fontSize=10, leading=17,
            textColor=GRAY_DK, alignment=TA_JUSTIFY,
            leftIndent=8, rightIndent=8, spaceAfter=4),
        # ── SEÇÕES
        "sec_label": ParagraphStyle("sec_label",
            fontName="Helvetica-Bold", fontSize=7, textColor=GRAY,
            letterSpacing=2, spaceAfter=4, spaceBefore=2),
        # ── CORPO
        "h3": ParagraphStyle("h3",
            fontName="Helvetica-Bold", fontSize=10.5, leading=14,
            textColor=NAVY, spaceAfter=3),
        "body": ParagraphStyle("body",
            fontName="Helvetica", fontSize=9.5, leading=15,
            textColor=TEXT, alignment=TA_JUSTIFY, spaceAfter=5),
        "body_l": ParagraphStyle("body_l",
            fontName="Helvetica", fontSize=9.5, leading=15,
            textColor=TEXT, alignment=TA_LEFT, spaceAfter=5),
        "item": ParagraphStyle("item",
            fontName="Helvetica", fontSize=9.2, leading=14,
            textColor=TEXT, leftIndent=10, spaceAfter=2.5),
        "nota": ParagraphStyle("nota",
            fontName="Helvetica-Oblique", fontSize=8.5, leading=13,
            textColor=GRAY, alignment=TA_JUSTIFY, spaceAfter=3),
        "destaque": ParagraphStyle("destaque",
            fontName="Helvetica-Bold", fontSize=9.5, leading=14,
            textColor=NAVY, spaceAfter=3),
        # ── TABELAS
        "th": ParagraphStyle("th", fontName="Helvetica-Bold", fontSize=8,
            textColor=WHITE, alignment=TA_CENTER),
        "td": ParagraphStyle("td", fontName="Helvetica", fontSize=8.5,
            textColor=TEXT, alignment=TA_CENTER),
        "td_l": ParagraphStyle("td_l", fontName="Helvetica", fontSize=8.5,
            textColor=TEXT, alignment=TA_LEFT),
        "td_bold": ParagraphStyle("td_bold", fontName="Helvetica-Bold", fontSize=8.5,
            textColor=TEXT, alignment=TA_CENTER),
        # ── METADADOS CLIENTE
        "meta_label": ParagraphStyle("meta_label",
            fontName="Helvetica", fontSize=7.5, textColor=GRAY,
            letterSpacing=0.5),
        "meta_valor": ParagraphStyle("meta_valor",
            fontName="Helvetica-Bold", fontSize=9.5,
            textColor=TEXT, spaceAfter=2),
    }
    return base


# ── CANVAS COM HEADER/FOOTER ──────────────────────────────────────────────────
class _Canvas(Canvas):
    def __init__(self, *args, **kw):
        Canvas.__init__(self, *args, **kw)
        self._saved = []

    def showPage(self):
        self._saved.append(dict(self.__dict__))
        self._startPage()

    def save(self):
        total = len(self._saved)
        for pg, state in enumerate(self._saved, 1):
            self.__dict__.update(state)
            if pg > 1:
                self._header()
                self._footer(pg, total)
            Canvas.showPage(self)
        Canvas.save(self)

    def _header(self):
        """Header nas páginas de conteúdo: linha dourada + logo + escritório."""
        self.saveState()
        # Linha dourada fina no topo
        self.setStrokeColor(GOLD)
        self.setLineWidth(1.2)
        self.line(0, H - 1.2 * cm, W, H - 1.2 * cm)
        # Faixa navy topo
        self.setFillColor(NAVY)
        self.rect(0, H - 2.8 * cm, W, 1.6 * cm, fill=1, stroke=0)
        # Logo
        logo = get_logo_path()
        if logo:
            try:
                from reportlab.lib.utils import ImageReader
                ir = ImageReader(logo)
                iw, ih = ir.getSize()
                max_h = 1.0 * cm
                max_w = 3.0 * cm
                r = min(max_w / iw, max_h / ih)
                dw, dh = iw * r, ih * r
                y0 = H - 2.8 * cm + (1.6 * cm - dh) / 2
                self.drawImage(logo, ML, y0, width=dw, height=dh, mask="auto")
                x_text = ML + dw + 0.4 * cm
            except Exception:
                x_text = ML
        else:
            x_text = ML
        # Nome do escritório
        y_mid = H - 2.8 * cm + 0.55 * cm
        self.setFont("Helvetica-Bold", 8)
        self.setFillColor(WHITE)
        self.drawString(x_text, y_mid + 0.18 * cm, BRAND["nome"])
        self.setFont("Helvetica", 7)
        self.setFillColor(GOLD_LT)
        self.drawString(x_text, y_mid - 0.25 * cm,
                        "Proposta de Honorários e Prestação de Serviços Jurídicos")
        self.restoreState()

    def _footer(self, pg, total):
        """Rodapé com linha ouro + dados + numeração."""
        self.saveState()
        self.setStrokeColor(GOLD)
        self.setLineWidth(0.5)
        self.line(ML, MB - 1.2 * mm, W - MR, MB - 1.2 * mm)
        self.setFont("Helvetica", 6.5)
        self.setFillColor(GRAY)
        rodape = (f"{BRAND['nome']}  ·  {BRAND['email']}  ·  "
                  f"{BRAND['whatsapp']}  ·  {BRAND['homepage']}")
        self.drawString(ML, MB - 5.5 * mm, rodape)
        self.setFont("Helvetica-Bold", 6.5)
        self.setFillColor(NAVY)
        self.drawRightString(W - MR, MB - 5.5 * mm, f"{pg} / {total}")
        self.restoreState()


# ── HELPERS ───────────────────────────────────────────────────────────────────
def _sp(n=4):
    return Spacer(1, n * mm)

def _ouro(w="100%", thick=0.8, before=0, after=5):
    return HRFlowable(width=w, thickness=thick, color=GOLD,
                      spaceBefore=before * mm, spaceAfter=after * mm)

def _leve(w="100%", after=5):
    return HRFlowable(width=w, thickness=0.3, color=NAVY_LT,
                      spaceBefore=0, spaceAfter=after * mm)

def _secao(titulo: str, st: dict):
    """Cabeçalho de seção minimalista: linha ouro + label em cinza maiúsculo."""
    return KeepTogether([
        _ouro(thick=1.0, before=4, after=2),
        Paragraph(titulo.upper(), st["sec_label"]),
    ])


# ── CAPA ──────────────────────────────────────────────────────────────────────
def _capa(data: dict, st: dict) -> Table:
    els = []
    # Logo
    logo = get_logo_path()
    if logo:
        try:
            from reportlab.lib.utils import ImageReader
            ir = ImageReader(logo)
            iw, ih = ir.getSize()
            r = min((5.5 * cm) / iw, (2.2 * cm) / ih)
            img = Image(logo, width=iw * r, height=ih * r)
            img.hAlign = "CENTER"
            els.append(img)
        except Exception:
            pass
    els.append(_sp(10))
    # Linha dourada
    els.append(HRFlowable(width="45%", thickness=1.5, color=GOLD,
                           hAlign="CENTER", spaceAfter=0, spaceBefore=0))
    els.append(_sp(9))
    # Título
    els.append(Paragraph("PROPOSTA DE HONORÁRIOS", st["capa_titulo"]))
    els.append(Paragraph("Prestação de Serviços Jurídicos", st["capa_sub"]))
    els.append(_sp(9))
    els.append(HRFlowable(width="45%", thickness=1.5, color=GOLD,
                           hAlign="CENTER", spaceAfter=0, spaceBefore=0))
    els.append(_sp(18))
    # Grid de metadados — 2 colunas
    numero   = data.get("numero", "—")
    versao   = data.get("versao_atual", 1)
    cliente  = data.get("cliente", {})
    area     = data.get("area_juridica") or "—"
    validade = _dt(data.get("data_validade"))
    hoje     = date.today().strftime("%d/%m/%Y")

    def _cel(lab, val):
        return [Paragraph(lab.upper(), st["capa_label"]),
                Paragraph(str(val) if val else "—", st["capa_valor"])]

    grid_data = [
        [_cel("Proposta", f"{numero} · Versão {versao}"),
         _cel("Data de Emissão", hoje)],
        [_cel("Cliente", cliente.get("nome_display", "—")),
         _cel("Área Jurídica", area)],
        [_cel("Documento", cliente.get("documento_display", "—")),
         _cel("Válida até", validade)],
    ]
    g = Table(grid_data, colWidths=[CW * 0.60, CW * 0.40])
    g.setStyle(TableStyle([
        ("BACKGROUND",    (0,0),(-1,-1), colors.Color(0.06,0.12,0.25)),
        ("TOPPADDING",    (0,0),(-1,-1), 9),
        ("BOTTOMPADDING", (0,0),(-1,-1), 9),
        ("LEFTPADDING",   (0,0),(-1,-1), 14),
        ("RIGHTPADDING",  (0,0),(-1,-1), 14),
        ("LINEBELOW",     (0,0),(-1,-2), 0.3, colors.Color(0.18,0.32,0.52)),
        ("LINEBETWEEN",   (0,0),(0,-1),  0.3, colors.Color(0.18,0.32,0.52)),
    ]))
    els.append(g)
    # Capa com fundo navy
    capa = Table([[els]], colWidths=[CW])
    capa.setStyle(TableStyle([
        ("BACKGROUND",    (0,0),(-1,-1), NAVY),
        ("TOPPADDING",    (0,0),(-1,-1), 42),
        ("BOTTOMPADDING", (0,0),(-1,-1), 42),
        ("LEFTPADDING",   (0,0),(-1,-1), 20),
        ("RIGHTPADDING",  (0,0),(-1,-1), 20),
    ]))
    return capa


# ── ABERTURA ──────────────────────────────────────────────────────────────────
def _abertura(st: dict) -> list:
    return [
        _sp(6),
        Paragraph(
            "Conforme reunião realizada e após análise preliminar das informações apresentadas, "
            "apresentamos a presente <b>Proposta de Honorários e Prestação de Serviços Jurídicos</b>. "
            "Este documento descreve o escopo da atuação, as etapas do trabalho proposto e "
            "as condições para formalização da parceria.",
            st["abertura"]
        ),
        _sp(2),
    ]


# ── CLIENTE ───────────────────────────────────────────────────────────────────
def _cliente(data: dict, st: dict) -> list:
    c = data.get("cliente", {})
    campos = [
        ("Nome / Razão Social", c.get("nome_display")),
        ("Documento",           c.get("documento_display")),
        ("E-mail",              c.get("email")),
        ("WhatsApp / Telefone", c.get("whatsapp")),
        ("Localidade",          ", ".join(filter(None, [c.get("cidade"), c.get("estado")]))),
    ]
    campos = [(k, v) for k, v in campos if v]
    if not campos:
        return []
    # Grid 2 colunas
    rows = []
    for i in range(0, len(campos), 2):
        par = campos[i:i+2]
        row = []
        for k, v in par:
            row.append([Paragraph(k.upper(), st["meta_label"]),
                        Paragraph(v, st["meta_valor"])])
        if len(row) == 1:
            row.append(["", ""])
        rows.append(row[0] + row[1])
    t = Table(rows, colWidths=[CW * 0.22, CW * 0.28, CW * 0.22, CW * 0.28])
    t.setStyle(TableStyle([
        ("ROWBACKGROUNDS", (0,0),(-1,-1), [OFF_WHITE, WHITE]),
        ("TOPPADDING",    (0,0),(-1,-1), 5),
        ("BOTTOMPADDING", (0,0),(-1,-1), 4),
        ("LEFTPADDING",   (0,0),(-1,-1), 6),
        ("RIGHTPADDING",  (0,0),(-1,-1), 6),
        ("LINEBELOW",     (0,0),(-1,-2), 0.3, NAVY_LT),
        ("BOX",           (0,0),(-1,-1), 0.5, NAVY_LT),
    ]))
    return [_secao("Dados do Cliente", st), _sp(2), t, _sp(5)]


# ── RESPONSÁVEIS ──────────────────────────────────────────────────────────────
def _responsaveis(data: dict, st: dict) -> list:
    resp = data.get("responsaveis", [])
    if not resp:
        return []
    linhas = []
    for r in sorted(resp, key=lambda x: not x.get("eh_principal")):
        marca = "★ " if r.get("eh_principal") else "    "
        txt = f"{marca}<b>{r.get('nome','')}</b>  ·  <font color='#52596B'>{r.get('oab','')}</font>"
        linhas.append(Paragraph(txt, st["body_l"]))
    return [_secao("Equipe Responsável pela Proposta", st), _sp(2), *linhas, _sp(5)]


# ── SERVIÇOS ──────────────────────────────────────────────────────────────────
def _servicos(data: dict, st: dict) -> list:
    svcs = data.get("servicos", [])
    story = [_secao("Serviços e Escopo da Atuação", st), _sp(2)]
    if data.get("resumo_demanda"):
        story += [
            Paragraph("Contexto da Demanda", st["h3"]),
            Paragraph(data["resumo_demanda"], st["body"]),
            _sp(4),
        ]
    for i, s in enumerate(svcs, 1):
        nome = s.get("nome_servico", "")
        desc = s.get("descricao", "")
        area = s.get("area_juridica", "")
        tag  = f'  <font color="#52596B" size="8">[{area}]</font>' if area else ""
        story.append(KeepTogether([
            Paragraph(f"<b>{i}.</b>  {nome}{tag}", st["h3"]),
            *([ Paragraph(desc, st["body"]) ] if desc else []),
            _sp(2),
        ]))
    if data.get("escopo_servicos"):
        story += [Paragraph("O que está incluso:", st["destaque"])]
        for linha in data["escopo_servicos"].splitlines():
            if linha.strip():
                story.append(Paragraph(f"  ✓  {linha.strip()}", st["item"]))
    story.append(_sp(5))
    return story


# ── DOCUMENTOS NECESSÁRIOS ────────────────────────────────────────────────────
def _documentos(data: dict, st: dict) -> list:
    docs = data.get("documentos_necessarios", "")
    if not docs:
        return []
    linhas = [l.strip() for l in docs.splitlines() if l.strip()]
    story = [_secao("Documentos para Início dos Trabalhos", st), _sp(2)]
    for l in linhas:
        story.append(Paragraph(f"→  {l}", st["item"]))
    return story + [_sp(5)]


# ── ITENS NÃO INCLUÍDOS ───────────────────────────────────────────────────────
def _exclusoes(data: dict, st: dict) -> list:
    exc = data.get("itens_nao_incluidos", "")
    if not exc:
        return []
    linhas = [l.strip() for l in exc.splitlines() if l.strip()]
    story = [_secao("Não Está Incluído nesta Proposta", st), _sp(2)]
    for l in linhas:
        story.append(Paragraph(f"•  {l}", st["item"]))
    return story + [_sp(5)]


# ── CONDIÇÕES FINANCEIRAS ────────────────────────────────────────────────────
def _financeiro(data: dict, st: dict) -> list:
    pags = data.get("pagamentos", [])
    exito = data.get("honorario_exito")
    rec   = data.get("honorario_recorrente")
    if not pags and not (exito and exito.get("tem_exito")) and not (rec and rec.get("tem_recorrente")):
        return []

    story = [_secao("Condições de Contratação", st), _sp(3)]

    # Honorários iniciais
    if pags:
        story.append(Paragraph("Honorários Iniciais", st["h3"]))
        total = sum(Decimal(str(p.get("valor", 0))) for p in pags)
        hrows = [[Paragraph(t, st["th"]) for t in
                  ["Nº", "Descrição", "Valor", "Vencimento", "Forma de Pagamento"]]]
        for p in pags:
            val  = Decimal(str(p.get("valor", 0)))
            venc = _dt(p.get("data_vencimento"))
            forma = FORMA_PAGAMENTO_LABELS.get(p.get("forma_pagamento",""), p.get("forma_pagamento","—"))
            hrows.append([
                Paragraph(str(p.get("numero_parcela","")), st["td"]),
                Paragraph(p.get("descricao") or "—", st["td_l"]),
                Paragraph(brl(val), st["td_bold"]),
                Paragraph(venc, st["td"]),
                Paragraph(forma, st["td"]),
            ])
        hrows.append([
            Paragraph("", st["td"]),
            Paragraph("TOTAL", st["th"]),
            Paragraph(brl(total), st["th"]),
            Paragraph("", st["td"]),
            Paragraph("", st["td"]),
        ])
        t = Table(hrows, colWidths=[CW*.07, CW*.29, CW*.18, CW*.21, CW*.25])
        t.setStyle(TableStyle([
            ("BACKGROUND",    (0,0),(-1,0),   NAVY),
            ("BACKGROUND",    (0,-1),(-1,-1), NAVY_MD),
            ("ROWBACKGROUNDS",(0,1),(-1,-2),  [OFF_WHITE, WHITE]),
            ("TOPPADDING",    (0,0),(-1,-1),  5),
            ("BOTTOMPADDING", (0,0),(-1,-1),  5),
            ("LEFTPADDING",   (0,0),(-1,-1),  5),
            ("RIGHTPADDING",  (0,0),(-1,-1),  5),
            ("GRID",          (0,0),(-1,-1),  0.3, NAVY_LT),
            ("VALIGN",        (0,0),(-1,-1),  "MIDDLE"),
            ("ROUNDEDCORNERS",(0,0),(-1,-1),  [2,2,2,2]),
        ]))
        story += [t, _sp(5)]

    # Honorários recorrentes
    if rec and rec.get("tem_recorrente") and rec.get("valor_mensal"):
        story.append(Paragraph("Honorários Mensais (Assessoria Contínua)", st["h3"]))
        val_m = float(rec.get("valor_mensal", 0))
        dia   = rec.get("dia_vencimento", "")
        forma = FORMA_PAGAMENTO_LABELS.get(rec.get("forma_pagamento",""), "—")
        r_rows = [
            [Paragraph(t, st["th"]) for t in ["Valor Mensal", "Vencimento", "Forma de Pagamento"]],
            [Paragraph(brl(val_m), st["td_bold"]),
             Paragraph(f"Todo dia {dia}" if dia else "A definir", st["td"]),
             Paragraph(forma, st["td"])],
        ]
        tr = Table(r_rows, colWidths=[CW*.33, CW*.33, CW*.34])
        tr.setStyle(TableStyle([
            ("BACKGROUND",    (0,0),(-1,0), NAVY),
            ("BACKGROUND",    (0,1),(-1,1), OFF_WHITE),
            ("TOPPADDING",    (0,0),(-1,-1), 6),
            ("BOTTOMPADDING", (0,0),(-1,-1), 6),
            ("LEFTPADDING",   (0,0),(-1,-1), 8),
            ("BOX",           (0,0),(-1,-1), 0.5, NAVY_LT),
            ("LINEBELOW",     (0,0),(-1,0),  0.5, NAVY_LT),
            ("VALIGN",        (0,0),(-1,-1), "MIDDLE"),
        ]))
        story += [tr, _sp(5)]
        if rec.get("observacao"):
            story.append(Paragraph(rec["observacao"], st["nota"]))

    # Honorários de êxito — discreto, no final, sem destaque de percentual
    if exito and exito.get("tem_exito"):
        pct = float(exito.get("percentual", 30))
        base_key = exito.get("base_calculo", "proveito_economico")
        base_desc = exito.get("base_calculo_descricao") or BASE_CALCULO_LABELS.get(base_key, base_key)
        if exito.get("texto_personalizado"):
            txt = exito["texto_personalizado"]
        else:
            txt = (
                f"São ainda devidos honorários de êxito, correspondentes a {pct:.0f}% "
                f"sobre o {base_desc}, devidos exclusivamente após a efetiva obtenção "
                "do resultado. Os honorários iniciais são devidos independentemente do desfecho."
            )
        story += [
            Paragraph("Honorários de Êxito", st["h3"]),
            Paragraph(txt, st["nota"]),
            _sp(5),
        ]
    return story


# ── VALIDADE E PRÓXIMOS PASSOS ────────────────────────────────────────────────
def _validade(data: dict, st: dict) -> list:
    numero  = data.get("numero", "—")
    versao  = data.get("versao_atual", 1)
    val_str = _dt(data.get("data_validade"))
    obs     = data.get("observacoes_cliente", "")
    story = [
        _secao("Validade e Próximos Passos", st), _sp(2),
        Paragraph(
            f"Esta proposta (<b>{numero} · Versão {versao}</b>) é válida até <b>{val_str}</b>. "
            "Ao manifestar seu aceite, nossa equipe entrará em contato para formalizar "
            "o contrato de honorários e a procuração correspondente.",
            st["body"]
        ),
    ]
    if obs:
        story += [_sp(2), Paragraph("Observações:", st["destaque"]),
                  Paragraph(obs, st["body"])]
    return story + [_sp(5)]


# ── ENCERRAMENTO ──────────────────────────────────────────────────────────────
def _encerramento(st: dict) -> list:
    return [
        _ouro(thick=1.0, before=4, after=4),
        Paragraph(
            "Permanecemos à disposição para esclarecer dúvidas e, se necessário, "
            "adequar os termos desta proposta. É com satisfação que apresentamos "
            "as condições para iniciarmos esta parceria.",
            st["body"]
        ),
        _sp(5),
        Paragraph(
            f"<b>{BRAND['nome']}</b><br/>"
            f"{BRAND['homepage']}  ·  {BRAND['email']}  ·  {BRAND['whatsapp']}",
            st["body_l"]
        ),
        _sp(8),
        Paragraph(
            "Documento gerado eletronicamente pelo BrandFlow Propostas. "
            "Todas as condições estão sujeitas à assinatura dos instrumentos correspondentes.",
            st["nota"]
        ),
    ]


# ── FUNÇÃO PRINCIPAL ──────────────────────────────────────────────────────────
def gerar_pdf_proposta(data: dict) -> bytes:
    buf = io.BytesIO()
    doc = SimpleDocTemplate(buf, pagesize=A4,
        leftMargin=ML, rightMargin=MR, topMargin=MT, bottomMargin=MB)
    st    = _st()
    story = []

    story.append(_capa(data, st))
    story.append(PageBreak())
    story += _abertura(st)
    story += _cliente(data, st)
    story += _responsaveis(data, st)
    story += _servicos(data, st)
    story += _documentos(data, st)
    story += _exclusoes(data, st)
    story += _financeiro(data, st)
    story += _validade(data, st)
    story += _encerramento(st)

    doc.build(story, canvasmaker=_Canvas)
    return buf.getvalue()
