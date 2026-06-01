"""
Gerador de Procuração — N.H. Brandão Advocacia
Nelson Henrique Silva Brandão · OAB/PR 93.834 · CPF 029.086.619-77
Baseado nos modelos do escritório.
"""
import io
from datetime import date
from reportlab.lib.pagesizes import A4
from reportlab.lib.units import mm, cm
from reportlab.lib import colors
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.enums import TA_CENTER, TA_LEFT, TA_JUSTIFY
from reportlab.platypus import (
    SimpleDocTemplate, Paragraph, Spacer, HRFlowable, Table, TableStyle,
)
from reportlab.pdfgen.canvas import Canvas

W, H = A4
ML, MR, MT, MB = 3.0 * cm, 2.5 * cm, 2.5 * cm, 2.5 * cm
CW = W - ML - MR

# ── ADVOGADOS DO ESCRITÓRIO ───────────────────────────────────────────────────
ADVOGADOS_NHB = {
    "nelson": {
        "nome": "Nelson Henrique Silva Brandão",
        "tratamento": "Dr.",
        "qualificacao": "brasileiro, casado, advogado",
        "oab": "OAB/PR 93.834",
        "cpf": "029.086.619-77",
    },
    "joao": {
        "nome": "João Alexandre da Cruz Junior",
        "tratamento": "Dr.",
        "qualificacao": "brasileiro, advogado",
        "oab": "OAB/PR 116.597",
    },
    "diego": {
        "nome": "Diego Carneiro Bastos",
        "tratamento": "Dr.",
        "qualificacao": "brasileiro, casado, advogado",
        "oab": "OAB/PR 117.897",
    },
    "amanda": {
        "nome": "Amanda Rodrigues dos Anjos",
        "tratamento": "Dra.",
        "qualificacao": "brasileira, advogada",
        "oab": "OAB/PR 98.505",
    },
}

# ── PODERES ESPECÍFICOS POR ÁREA ──────────────────────────────────────────────
PODERES_POR_AREA = {
    "Tributária": (
        "PROMOVER ANÁLISE TRIBUTÁRIA, PROCESSOS ADMINISTRATIVOS E JUDICIAIS TRIBUTÁRIOS, "
        "BEM COMO REPRESENTÁ-LO(A) JURÍDICA E ADMINISTRATIVAMENTE EM TODA A ESFERA TRIBUTÁRIA "
        "MUNICIPAL, ESTADUAL E FEDERAL, JUNTO A PREFEITURAS, RECEITA ESTADUAL — SECRETARIA DA FAZENDA, "
        "RECEITA FEDERAL DO BRASIL E DEMAIS ÓRGÃOS FAZENDÁRIOS."
    ),
    "Equiparação Hospitalar": (
        "PROMOVER ANÁLISE TRIBUTÁRIA, ESTRUTURAÇÃO JURÍDICA E CONDUÇÃO DE PROCEDIMENTOS "
        "ADMINISTRATIVOS E JUDICIAIS VISANDO À EQUIPARAÇÃO HOSPITALAR, "
        "BEM COMO REPRESENTÁ-LO(A) JUNTO À RECEITA FEDERAL DO BRASIL, RECEITA ESTADUAL, "
        "PREFEITURAS E DEMAIS ÓRGÃOS TRIBUTÁRIOS."
    ),
    "Previdenciário": (
        "PROMOVER E ACOMPANHAR PROCESSO DE CONCESSÃO, REVISÃO OU RECURSO DE BENEFÍCIO PREVIDENCIÁRIO, "
        "RETIRAR SENHAS E PRATICAR ATOS JUNTO À AGÊNCIA DA PREVIDÊNCIA SOCIAL — INSS, "
        "INTERPOR RECURSOS ADMINISTRATIVOS E JUDICIAIS EM TODAS AS INSTÂNCIAS."
    ),
    "Cível": (
        "REPRESENTAR O(A) OUTORGANTE EM TODAS AS INSTÂNCIAS DA JUSTIÇA COMUM ESTADUAL E FEDERAL, "
        "PROPOR AÇÕES, CONTESTAR, INTERPOR RECURSOS, PROMOVER EXECUÇÃO DE SENTENÇA, "
        "INTERVIR EM AUDIÊNCIAS DE CONCILIAÇÃO E MEDIAÇÃO, RECEBER E DAR QUITAÇÃO."
    ),
    "Trabalhista": (
        "REPRESENTAR O(A) OUTORGANTE PERANTE A JUSTIÇA DO TRABALHO EM TODAS AS INSTÂNCIAS, "
        "PROPOR RECLAMAÇÕES TRABALHISTAS, CONTESTAR, INTERPOR RECURSOS, "
        "FIRMAR ACORDOS, RECEBER E DAR QUITAÇÃO."
    ),
    "Empresarial": (
        "REPRESENTAR EM PROCESSOS ADMINISTRATIVOS E JUDICIAIS DE NATUREZA EMPRESARIAL, "
        "PROPOR E ACOMPANHAR AÇÕES JUNTO ÀS PREFEITURAS, CARTÓRIOS DE REGISTROS DE IMÓVEIS, "
        "JUNTA COMERCIAL E DEMAIS ÓRGÃOS, BEM COMO REPRESENTAR EM DISSOLUÇÕES, "
        "REESTRUTURAÇÕES SOCIETÁRIAS E DEMAIS ATOS EMPRESARIAIS."
    ),
    "Sucessões": (
        "REPRESENTAR NO INVENTÁRIO E PARTILHA, PROPOR E ACOMPANHAR AÇÕES RELATIVAS À SUCESSÃO, "
        "PRATICAR ATOS JUNTO AOS CARTÓRIOS DE NOTAS E REGISTRO DE IMÓVEIS, "
        "INTERPOR RECURSOS E FIRMAR ACORDOS EM FAVOR DO(A) OUTORGANTE."
    ),
    "Familiar": (
        "REPRESENTAR O(A) OUTORGANTE EM AÇÕES DE DIREITO DE FAMÍLIA, INCLUINDO DIVÓRCIO, "
        "GUARDA, ALIMENTOS, PARTILHA DE BENS E DEMAIS QUESTÕES FAMILIARES, "
        "PROPOR AÇÕES, INTERPOR RECURSOS E FIRMAR ACORDOS."
    ),
    "Saúde": (
        "REPRESENTAR EM AÇÃO JUDICIAL E/OU ADMINISTRATIVA JUNTO ÀS OPERADORAS DE PLANO DE SAÚDE, "
        "AGÊNCIA NACIONAL DE SAÚDE SUPLEMENTAR — ANS E DEMAIS ÓRGÃOS, "
        "VISANDO À REVISÃO DE REAJUSTES, COBERTURA DE PROCEDIMENTOS E DEMAIS DIREITOS DO CONSUMIDOR, "
        "RECEBER E DAR QUITAÇÃO, FIRMAR ACORDOS."
    ),
    "Contratual": (
        "REPRESENTAR EM LITÍGIOS CONTRATUAIS, PROPOR E ACOMPANHAR AÇÕES JUDICIAIS, "
        "INTERPOR RECURSOS EM TODAS AS INSTÂNCIAS, FIRMAR ACORDOS E RECEBER E DAR QUITAÇÃO."
    ),
    "Administrativo": (
        "REPRESENTAR JUNTO AOS ÓRGÃOS DA ADMINISTRAÇÃO PÚBLICA FEDERAL, ESTADUAL E MUNICIPAL, "
        "PROPOR E ACOMPANHAR PROCESSOS ADMINISTRATIVOS, INTERPOR RECURSOS, "
        "ASSINAR DOCUMENTOS E PRATICAR TODOS OS ATOS NECESSÁRIOS."
    ),
    "Multi-Serviços": (
        "REPRESENTAR EM TODAS AS ESFERAS JURÍDICAS — CÍVEL, TRIBUTÁRIA, EMPRESARIAL, "
        "ADMINISTRATIVA E DEMAIS — PROPOR E ACOMPANHAR PROCESSOS ADMINISTRATIVOS E JUDICIAIS, "
        "INTERPOR RECURSOS EM TODAS AS INSTÂNCIAS, FIRMAR ACORDOS E RECEBER E DAR QUITAÇÃO."
    ),
    "Geral": (
        "REPRESENTAR O(A) OUTORGANTE JUDICIAL E EXTRAJUDICIALMENTE EM TODAS AS ESFERAS, "
        "PROPOR E ACOMPANHAR PROCESSOS ADMINISTRATIVOS E JUDICIAIS, "
        "INTERPOR RECURSOS, FIRMAR ACORDOS E PRATICAR TODOS OS ATOS NECESSÁRIOS À DEFESA DE SEUS DIREITOS."
    ),
}

PODERES_GERAIS = (
    "Pelo presente instrumento, o(a) OUTORGANTE confere aos OUTORGADOS, em conjunto ou separadamente, "
    "poderes gerais para representá-lo(a) judicial e extrajudicialmente, com poderes para "
    "praticar todos os atos necessários ao fiel cumprimento deste mandato, inclusive confessar, "
    "desistir, transigir, firmar acordos, receber e dar quitação, podendo ainda substabelecer "
    "esta em outrem, com ou sem reserva de poderes, dando tudo por bom, firme e valioso, "
    "sempre em favor do(a) OUTORGANTE."
)

# ── FORMATAÇÃO ────────────────────────────────────────────────────────────────
NAVY = colors.Color(0.059, 0.122, 0.239)
GRAY = colors.Color(0.42, 0.45, 0.50)
TEXT = colors.Color(0.10, 0.13, 0.22)

MESES = ["janeiro","fevereiro","março","abril","maio","junho",
         "julho","agosto","setembro","outubro","novembro","dezembro"]

def _data_extenso(d: date) -> str:
    return f"{d.day} de {MESES[d.month-1]} de {d.year}"


# ── CANVAS COM RODAPÉ ─────────────────────────────────────────────────────────
class _Canvas(Canvas):
    def __init__(self, *a, **kw):
        Canvas.__init__(self, *a, **kw)
        self._saved = []

    def showPage(self):
        self._saved.append(dict(self.__dict__))
        self._startPage()

    def save(self):
        total = len(self._saved)
        for pg, state in enumerate(self._saved, 1):
            self.__dict__.update(state)
            self._footer(pg, total)
            Canvas.showPage(self)
        Canvas.save(self)

    def _footer(self, pg, total):
        self.saveState()
        self.setStrokeColor(GRAY)
        self.setLineWidth(0.3)
        self.line(ML, MB - 1.5 * mm, W - MR, MB - 1.5 * mm)
        self.setFont("Helvetica", 7)
        self.setFillColor(GRAY)
        nhb = ADVOGADOS_NHB["nelson"]
        self.drawString(ML, MB - 5.5 * mm,
            f"{nhb['nome']} · {nhb['oab']} · contato@nhbrandao.adv.br")
        self.drawRightString(W - MR, MB - 5.5 * mm, f"Página {pg} de {total}")
        self.restoreState()


# ── ESTILOS ───────────────────────────────────────────────────────────────────
def _st():
    return {
        "titulo": ParagraphStyle("titulo",
            fontName="Helvetica-Bold", fontSize=14, leading=18,
            textColor=NAVY, alignment=TA_CENTER, spaceAfter=20),
        "secao": ParagraphStyle("secao",
            fontName="Helvetica-Bold", fontSize=9.5, leading=13,
            textColor=NAVY, alignment=TA_CENTER, spaceBefore=12, spaceAfter=6),
        "body": ParagraphStyle("body",
            fontName="Helvetica", fontSize=10, leading=16,
            textColor=TEXT, alignment=TA_JUSTIFY, spaceAfter=6),
        "poderes": ParagraphStyle("poderes",
            fontName="Helvetica", fontSize=10, leading=16,
            textColor=TEXT, alignment=TA_JUSTIFY,
            leftIndent=10, spaceAfter=8),
        "ass_nome": ParagraphStyle("ass_nome",
            fontName="Helvetica-Bold", fontSize=9.5, textColor=TEXT,
            alignment=TA_CENTER),
        "ass_label": ParagraphStyle("ass_label",
            fontName="Helvetica", fontSize=9, textColor=GRAY,
            alignment=TA_CENTER),
    }

def _sp(n=4): return Spacer(1, n * mm)
def _linha(): return HRFlowable(width="100%", thickness=0.5, color=GRAY,
                                  spaceBefore=0, spaceAfter=4*mm)


# ── QUALIFICAÇÃO DO OUTORGANTE ────────────────────────────────────────────────
def _qualificar_outorgante(cliente: dict) -> str:
    tipo = cliente.get("tipo_pessoa", "pf")
    if tipo == "pf":
        nome = cliente.get("nome_completo") or cliente.get("nome_display", "")
        cpf  = cliente.get("cpf", "")
        rg   = cliente.get("rg", "")
        nac  = cliente.get("nacionalidade", "brasileiro(a)")
        ec   = cliente.get("estado_civil", "")
        prof = cliente.get("profissao", "")
        end  = cliente.get("endereco", "")
        cid  = cliente.get("cidade", "")
        uf   = cliente.get("estado", "")
        cep  = cliente.get("cep", "")

        partes = [nome, nac]
        if ec:   partes.append(ec)
        if prof: partes.append(prof)
        docs = []
        if rg:  docs.append(f"portador(a) do RG nº {rg}")
        if cpf: docs.append(f"inscrito(a) no CPF nº {cpf}")
        partes.extend(docs)
        loc = ", ".join(filter(None, [end, cid, uf, f"CEP {cep}" if cep else ""]))
        if loc: partes.append(f"residente e domiciliado(a) à {loc}")
        return ", ".join(partes)
    else:
        razao  = cliente.get("razao_social") or cliente.get("nome_display", "")
        cnpj   = cliente.get("cnpj", "")
        end    = cliente.get("endereco", "")
        cid    = cliente.get("cidade", "")
        uf     = cliente.get("estado", "")
        cep    = cliente.get("cep", "")
        rep    = cliente.get("representante_legal", "")
        cpf_rep = cliente.get("cpf_representante", "")
        cargo  = cliente.get("cargo_representante", "representante legal")

        partes = [razao, "pessoa jurídica de direito privado"]
        if cnpj: partes.append(f"inscrita sob o CNPJ nº {cnpj}")
        loc = ", ".join(filter(None, [end, cid, uf, f"CEP {cep}" if cep else ""]))
        if loc: partes.append(f"com sede à {loc}")
        if rep:
            rep_str = f"neste ato representada por {rep}"
            if cpf_rep: rep_str += f", CPF nº {cpf_rep}"
            rep_str += f", na qualidade de {cargo}"
            partes.append(rep_str)
        return ", ".join(partes)


# ── GERADOR PRINCIPAL ─────────────────────────────────────────────────────────
def gerar_procuracao_pdf(proposta: dict, advogados_ids: list = None) -> bytes:
    """
    proposta: dict serializado da proposta
    advogados_ids: lista com ids dos advogados (ex: ["nelson","joao"])
                   padrão: só nelson
    """
    buf = io.BytesIO()
    doc = SimpleDocTemplate(buf, pagesize=A4,
        leftMargin=ML, rightMargin=MR, topMargin=MT, bottomMargin=MB)
    st  = _st()
    story = []
    hoje = date.today()

    cliente    = proposta.get("cliente", {})
    area       = proposta.get("area_juridica", "Geral")

    # Selecionar advogados
    if not advogados_ids:
        advogados_ids = ["nelson"]
    advogados_sel = [ADVOGADOS_NHB[k] for k in advogados_ids if k in ADVOGADOS_NHB]

    # ── LOGO + TÍTULO ────────────────────────────────────────────────────────
    story.append(_sp(4))
    from documents.brand_config import get_logo_path
    logo = get_logo_path()
    if logo:
        try:
            from reportlab.lib.utils import ImageReader
            from reportlab.platypus import Image as RLImage
            ir = ImageReader(logo)
            iw, ih = ir.getSize()
            r = min((4.5 * cm) / iw, (1.8 * cm) / ih)
            img = RLImage(logo, width=iw*r, height=ih*r)
            img.hAlign = "CENTER"
            story.append(img)
            story.append(_sp(4))
        except Exception:
            pass
    story.append(Paragraph("PROCURAÇÃO", st["titulo"]))
    story.append(_linha())
    story.append(_sp(2))

    # ── OUTORGANTE ────────────────────────────────────────────────────────────
    story.append(Paragraph("OUTORGANTE", st["secao"]))
    outorgante_txt = _qualificar_outorgante(cliente)
    story.append(Paragraph(outorgante_txt + ".", st["body"]))
    story.append(_sp(4))

    # ── OUTORGADOS ────────────────────────────────────────────────────────────
    story.append(Paragraph("OUTORGADOS", st["secao"]))
    for i, adv in enumerate(advogados_sel):
        txt = (f"<b>{adv['tratamento']} {adv['nome']}</b>, {adv['qualificacao']}, "
               f"inscrito(a) na {adv['oab']}")
        if i < len(advogados_sel) - 1:
            txt += ";"
        else:
            txt += "."
        story.append(Paragraph(txt, st["body"]))
    story.append(_sp(4))

    # ── PODERES GERAIS ────────────────────────────────────────────────────────
    story.append(Paragraph("PODERES", st["secao"]))
    story.append(Paragraph(PODERES_GERAIS, st["poderes"]))
    story.append(_sp(2))

    # ── PODERES ESPECÍFICOS ───────────────────────────────────────────────────
    poderes_esp = PODERES_POR_AREA.get(area, PODERES_POR_AREA["Geral"])
    story.append(Paragraph("<b>PODERES ESPECÍFICOS</b>", st["secao"]))
    story.append(Paragraph(
        f"A presente procuração outorga aos advogados acima descritos, em especial, "
        f"poderes para: {poderes_esp}",
        st["poderes"]
    ))

    # ── LOCAL E DATA ──────────────────────────────────────────────────────────
    story.append(_sp(10))
    story.append(Paragraph(
        f"Londrina – PR, {_data_extenso(hoje)}.",
        ParagraphStyle("local", fontName="Helvetica", fontSize=10,
                       textColor=TEXT, alignment=TA_CENTER, spaceAfter=14)
    ))

    # ── ASSINATURAS ───────────────────────────────────────────────────────────
    linha_ass = "_" * 38
    nome_out = (cliente.get("nome_completo") or cliente.get("razao_social")
                or cliente.get("nome_display", "OUTORGANTE"))
    rep_out = cliente.get("representante_legal", "")

    col1 = [
        Paragraph(linha_ass, st["ass_label"]),
        Paragraph(nome_out, st["ass_nome"]),
        Paragraph(f"{rep_out + ' — ' if rep_out else ''}OUTORGANTE", st["ass_label"]),
    ]

    t = Table([[col1, ""]], colWidths=[CW * 0.6, CW * 0.4])
    t.setStyle(TableStyle([
        ("VALIGN",      (0,0),(-1,-1), "BOTTOM"),
        ("ALIGN",       (0,0),(-1,-1), "CENTER"),
        ("TOPPADDING",  (0,0),(-1,-1), 0),
        ("BOTTOMPADDING",(0,0),(-1,-1), 0),
    ]))
    story.append(t)

    doc.build(story, canvasmaker=_Canvas)
    return buf.getvalue()
