"""
Gerador de Contrato de Prestação de Serviços e Honorários Advocatícios
N.H. Brandão Advocacia — Nelson Henrique Silva Brandão · OAB/PR 93.834
Baseado no modelo de contrato utilizado pelo escritório.
"""
import io
from datetime import date
from decimal import Decimal
from reportlab.lib.pagesizes import A4
from reportlab.lib.units import mm, cm
from reportlab.lib import colors
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.enums import TA_CENTER, TA_LEFT, TA_JUSTIFY
from reportlab.platypus import (
    SimpleDocTemplate, Paragraph, Spacer, HRFlowable, Table, TableStyle, PageBreak,
)
from reportlab.pdfgen.canvas import Canvas
from documents.brand_config import BRAND

W, H = A4
ML, MR, MT, MB = 3.0 * cm, 2.5 * cm, 2.5 * cm, 2.5 * cm
CW = W - ML - MR

# ── DADOS FIXOS DO ADVOGADO ───────────────────────────────────────────────────
ADVOGADO = {
    "nome":         "Nelson Henrique Silva Brandão",
    "qualificacao": "brasileiro, casado, advogado",
    "cpf":          "029.086.619-77",
    "oab":          "OAB/PR nº 93.834",
    "endereco":     "Rua Juvenal Borges de Macedo, nº 99, Mediterrâneo, Londrina – PR",
    "email":        "contato@nhbrandao.adv.br",
    "cep":          "86047-125",
}

# ── CORES ─────────────────────────────────────────────────────────────────────
NAVY = colors.Color(0.059, 0.122, 0.239)
GRAY = colors.Color(0.42, 0.45, 0.50)
TEXT = colors.Color(0.10, 0.13, 0.20)

# ── FORMATAÇÃO ────────────────────────────────────────────────────────────────
brl = lambda v: "R$ {:,.2f}".format(float(v or 0)).replace(",","X").replace(".",",").replace("X",".")
_dt = lambda d: (d.strftime("%d/%m/%Y") if hasattr(d, "strftime")
                 else (str(d)[:10].replace("-","/")[::-1].replace("/",".",2)[::-1] if d else "—"))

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
        self.drawString(ML, MB - 5.5 * mm,
            f"{ADVOGADO['nome']} · {ADVOGADO['oab']} · {ADVOGADO['email']}")
        self.drawRightString(W - MR, MB - 5.5 * mm, f"Página {pg} de {total}")
        self.restoreState()


# ── ESTILOS ───────────────────────────────────────────────────────────────────
def _st():
    return {
        "titulo": ParagraphStyle("titulo",
            fontName="Helvetica-Bold", fontSize=12, leading=16,
            textColor=NAVY, alignment=TA_CENTER, spaceAfter=4),
        "sub": ParagraphStyle("sub",
            fontName="Helvetica", fontSize=10, leading=14,
            textColor=NAVY, alignment=TA_CENTER, spaceAfter=16),
        "secao": ParagraphStyle("secao",
            fontName="Helvetica-Bold", fontSize=9.5, leading=13,
            textColor=NAVY, alignment=TA_CENTER, spaceBefore=14, spaceAfter=6),
        "clausula": ParagraphStyle("clausula",
            fontName="Helvetica-Bold", fontSize=9.5, leading=13,
            textColor=TEXT, spaceBefore=8, spaceAfter=4),
        "body": ParagraphStyle("body",
            fontName="Helvetica", fontSize=10, leading=16,
            textColor=TEXT, alignment=TA_JUSTIFY, spaceAfter=6),
        "par": ParagraphStyle("par",
            fontName="Helvetica", fontSize=10, leading=16,
            textColor=TEXT, alignment=TA_JUSTIFY,
            leftIndent=20, spaceAfter=4),
        "alínea": ParagraphStyle("alinea",
            fontName="Helvetica", fontSize=10, leading=16,
            textColor=TEXT, alignment=TA_JUSTIFY,
            leftIndent=30, spaceAfter=3),
        "ass_label": ParagraphStyle("ass_label",
            fontName="Helvetica", fontSize=9, textColor=GRAY,
            alignment=TA_CENTER),
        "ass_nome": ParagraphStyle("ass_nome",
            fontName="Helvetica-Bold", fontSize=9.5, textColor=TEXT,
            alignment=TA_CENTER),
        "rodape_campo": ParagraphStyle("rodape_campo",
            fontName="Helvetica", fontSize=9, textColor=GRAY,
            alignment=TA_CENTER),
    }

def _sp(n=4): return Spacer(1, n * mm)
def _linha(): return HRFlowable(width="100%", thickness=0.5, color=GRAY, spaceAfter=4*mm)


# ── QUALIFICAÇÃO DO CONTRATANTE ───────────────────────────────────────────────
def _qualificar_contratante(cliente: dict) -> str:
    """Monta a qualificação completa do contratante (PF ou PJ)."""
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

        partes = [nome]
        if nac: partes.append(nac)
        if ec:  partes.append(ec)
        if prof: partes.append(prof)
        docs = []
        if rg:  docs.append(f"RG nº {rg}")
        if cpf: docs.append(f"CPF nº {cpf}")
        if docs: partes.append("portador(a) do " + " e ".join(docs))
        end_completo = ", ".join(filter(None, [end, cid, uf, f"CEP {cep}" if cep else ""]))
        if end_completo: partes.append(f"residente e domiciliado(a) à {end_completo}")
        return ", ".join(partes)

    else:  # PJ
        razao  = cliente.get("razao_social") or cliente.get("nome_display", "")
        cnpj   = cliente.get("cnpj", "")
        end    = cliente.get("endereco", "")
        cid    = cliente.get("cidade", "")
        uf     = cliente.get("estado", "")
        cep    = cliente.get("cep", "")
        rep    = cliente.get("representante_legal", "")
        cpf_rep = cliente.get("cpf_representante", "")
        cargo  = cliente.get("cargo_representante", "representante legal")
        fantasy = cliente.get("nome_fantasia", "")

        nome_exib = razao
        if fantasy: nome_exib += f" ({fantasy})"
        partes = [nome_exib, "pessoa jurídica de direito privado"]
        if cnpj: partes.append(f"inscrita no CNPJ/MF sob nº {cnpj}")
        end_completo = ", ".join(filter(None, [end, cid, uf, f"CEP {cep}" if cep else ""]))
        if end_completo: partes.append(f"com sede à {end_completo}")
        if rep:
            rep_str = f"neste ato representada por seu(sua) {cargo}, {rep}"
            if cpf_rep: rep_str += f", CPF nº {cpf_rep}"
            partes.append(rep_str)
        return ", ".join(partes)


# ── GERADOR PRINCIPAL ─────────────────────────────────────────────────────────
def gerar_contrato_pdf(proposta: dict, servicos_ids: list = None) -> bytes:
    """
    Gera o contrato de honorários em PDF.
    proposta: dict serializado da proposta (resultado de _ser_proposta)
    servicos_ids: lista de IDs de serviços a incluir (None = todos)
    """
    buf = io.BytesIO()
    doc = SimpleDocTemplate(buf, pagesize=A4,
        leftMargin=ML, rightMargin=MR, topMargin=MT, bottomMargin=MB)
    st    = _st()
    story = []
    hoje  = date.today()

    cliente = proposta.get("cliente", {})
    pagamentos = proposta.get("pagamentos", [])
    exito = proposta.get("honorario_exito")
    rec   = proposta.get("honorario_recorrente")

    # Filtrar serviços se especificado
    todos_servicos = proposta.get("servicos", [])
    if servicos_ids:
        servicos = [s for s in todos_servicos if s.get("catalogo_servico_id") in servicos_ids]
    else:
        servicos = todos_servicos

    # ── CABEÇALHO COM LOGO ───────────────────────────────────────────────────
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
    story.append(Paragraph("CONTRATO DE PRESTAÇÃO DE SERVIÇOS", st["titulo"]))
    story.append(Paragraph("E HONORÁRIOS ADVOCATÍCIOS", st["titulo"]))
    story.append(_sp(8))
    story.append(_linha())

    # ── QUALIFICAÇÃO DAS PARTES ───────────────────────────────────────────────
    story.append(Paragraph("Pelo presente instrumento particular de contrato de prestação de "
        "serviços advocatícios, de um lado:", st["body"]))
    story.append(_sp(2))

    # Advogado
    adv_texto = (
        f"<b>{ADVOGADO['nome']}</b>, {ADVOGADO['qualificacao']}, "
        f"inscrito na {ADVOGADO['oab']}, com endereço profissional na "
        f"{ADVOGADO['endereco']}, onde recebe avisos e intimações, "
        f"e-mail: {ADVOGADO['email']}, doravante denominado <b>ADVOGADO</b>,"
    )
    story.append(Paragraph(adv_texto, st["body"]))
    story.append(_sp(3))
    story.append(Paragraph("e de outro lado:", st["body"]))
    story.append(_sp(2))

    # Contratante
    cont_texto = (
        f"<b>{_qualificar_contratante(cliente)}</b>, "
        f"doravante denominado(a) <b>CONTRATANTE</b>."
    )
    story.append(Paragraph(cont_texto, st["body"]))
    story.append(_sp(3))
    story.append(Paragraph("Têm entre si justo e acordado o seguinte:", st["body"]))

    # ── I – DO OBJETO ────────────────────────────────────────────────────────
    story.append(Paragraph("I – DO OBJETO", st["secao"]))

    # Montar descrição dos serviços
    if servicos:
        if len(servicos) == 1:
            s = servicos[0]
            objeto_desc = s.get("descricao") or s.get("nome_servico", "")
            objeto_desc = objeto_desc or "prestação de serviços advocatícios conforme acordado entre as partes"
        else:
            nomes = "; ".join(s.get("nome_servico", "") for s in servicos)
            objeto_desc = f"prestação de serviços advocatícios compreendendo: {nomes}"
    else:
        objeto_desc = proposta.get("resumo_demanda") or "prestação de serviços advocatícios conforme acordado entre as partes"

    story.append(Paragraph("CLÁUSULA PRIMEIRA:", st["clausula"]))
    story.append(Paragraph(
        f"O presente contrato tem por objeto a {objeto_desc}.",
        st["body"]
    ))

    if proposta.get("escopo_servicos"):
        story.append(Paragraph(
            "Parágrafo Primeiro: Estão incluídos no escopo dos serviços:",
            st["par"]
        ))
        for linha in proposta["escopo_servicos"].splitlines():
            if linha.strip():
                story.append(Paragraph(f"a) {linha.strip()}", st["alínea"]))

    story.append(Paragraph(
        "Parágrafo Único: O presente contrato é de meio, não garantindo o ADVOGADO resultado "
        "específico, mas comprometendo-se a atuar com zelo, técnica e observância da legislação "
        "vigente e do Código de Ética e Disciplina da OAB.",
        st["par"]
    ))

    # ── II – DOS HONORÁRIOS ──────────────────────────────────────────────────
    if pagamentos:
        story.append(Paragraph("II – DOS HONORÁRIOS", st["secao"]))
        story.append(Paragraph("CLÁUSULA SEGUNDA:", st["clausula"]))

        total = sum(Decimal(str(p.get("valor", 0))) for p in pagamentos)

        if len(pagamentos) == 1:
            p = pagamentos[0]
            valor_txt = (f"honorários no valor de <b>{brl(Decimal(str(p.get('valor',0))))}</b> "
                         f"({_valor_extenso(float(p.get('valor',0)))}).")
            if p.get("data_vencimento"):
                valor_txt = valor_txt.rstrip(".") + f", com vencimento em <b>{_dt(p['data_vencimento'])}</b>."
        else:
            valor_txt = (f"honorários no valor total de <b>{brl(total)}</b> "
                         f"({_valor_extenso(float(total))}), da seguinte forma:")

        story.append(Paragraph(
            f"Pelos serviços descritos na cláusula anterior, o CONTRATANTE pagará ao ADVOGADO {valor_txt}",
            st["body"]
        ))

        if len(pagamentos) > 1:
            letras = "abcdefghijklmnopqrstuvwxyz"
            for i, p in enumerate(pagamentos):
                val = Decimal(str(p.get("valor", 0)))
                letra = letras[i] if i < len(letras) else str(i+1)
                venc = f", em {_dt(p['data_vencimento'])}" if p.get("data_vencimento") else ""
                desc = p.get("descricao") or f"Parcela {p.get('numero_parcela', i+1)}"
                forma = p.get("forma_pagamento", "")
                forma_txt = f" — via {forma.upper()}" if forma and forma != "outro" else ""
                story.append(Paragraph(
                    f"{letra}) {desc}: <b>{brl(val)}</b>{venc}{forma_txt};",
                    st["alínea"]
                ))

        story.append(Paragraph(
            "Parágrafo Primeiro: Os honorários acima referem-se aos serviços descritos "
            "na Cláusula Primeira, incluindo todos os atos necessários ao seu desenvolvimento.",
            st["par"]
        ))
        story.append(Paragraph(
            "Parágrafo Segundo: Não estão incluídas as despesas eventuais necessárias ao "
            "desenvolvimento do trabalho (custas, emolumentos, diligências, deslocamentos), "
            "as quais serão previamente comunicadas e autorizadas pelo CONTRATANTE.",
            st["par"]
        ))

    # Honorários recorrentes
    if rec and rec.get("tem_recorrente") and rec.get("valor_mensal"):
        num_sec = "III" if pagamentos else "II"
        story.append(Paragraph(f"{num_sec} – HONORÁRIOS MENSAIS", st["secao"]))
        story.append(Paragraph(f"CLÁUSULA {'TERCEIRA' if pagamentos else 'SEGUNDA'}:", st["clausula"]))
        val_m = float(rec.get("valor_mensal", 0))
        dia   = rec.get("dia_vencimento", "")
        venc_txt = f" todo dia {dia} de cada mês" if dia else ""
        story.append(Paragraph(
            f"Pelos serviços de assessoria contínua, o CONTRATANTE pagará ao ADVOGADO "
            f"honorários mensais no valor de <b>{brl(val_m)}</b>{venc_txt}.",
            st["body"]
        ))

    # ── HONORÁRIOS DE ÊXITO ──────────────────────────────────────────────────
    if exito and exito.get("tem_exito"):
        secs = []
        if pagamentos: secs.append("II")
        if rec and rec.get("tem_recorrente"): secs.append("III")
        num = _proximo_romano(len(secs) + 2)
        story.append(Paragraph(f"{num} – HONORÁRIOS DE ÊXITO", st["secao"]))
        story.append(Paragraph(f"CLÁUSULA {_ordinal_clausula(len(secs) + 2)}:", st["clausula"]))
        pct  = float(exito.get("percentual", 30))
        base = exito.get("base_calculo_descricao") or "proveito econômico obtido"
        story.append(Paragraph(
            f"Além dos honorários iniciais, são devidos honorários de êxito correspondentes "
            f"a <b>{pct:.0f}%</b> ({_pct_extenso(pct)}) sobre o {base}, devidos "
            "exclusivamente após a efetiva obtenção do resultado.",
            st["body"]
        ))
        story.append(Paragraph(
            "Parágrafo Primeiro: Os honorários de êxito serão apurados e cobrados após a "
            "comprovação documentada do proveito econômico obtido pelo CONTRATANTE.",
            st["par"]
        ))
        story.append(Paragraph(
            "Parágrafo Segundo: Os honorários iniciais são devidos independentemente do "
            "desfecho da demanda.",
            st["par"]
        ))

    # ── CLÁUSULAS GERAIS ─────────────────────────────────────────────────────
    prox = _proximo_romano(2 + (1 if pagamentos else 0)
                             + (1 if rec and rec.get("tem_recorrente") else 0)
                             + (1 if exito and exito.get("tem_exito") else 0))

    story.append(Paragraph(f"{prox} – DAS OBRIGAÇÕES DO CONTRATANTE", st["secao"]))
    story.append(Paragraph(
        "São obrigações do CONTRATANTE: (a) fornecer ao ADVOGADO todos os documentos e "
        "informações necessárias à execução dos serviços; (b) efetuar o pagamento dos "
        "honorários nas datas avençadas; (c) comunicar qualquer fato relevante que possa "
        "interferir nos serviços contratados.",
        st["body"]
    ))

    prox2 = _proximo_romano_str(prox)
    story.append(Paragraph(f"{prox2} – DA RESCISÃO", st["secao"]))
    story.append(Paragraph(
        "O presente contrato poderá ser rescindido por qualquer das partes, mediante "
        "comunicação escrita com antecedência mínima de 15 (quinze) dias. Em caso de "
        "rescisão pelo CONTRATANTE, serão devidos os honorários proporcionais aos "
        "serviços já prestados. Em caso de rescisão pelo ADVOGADO, serão restituídos "
        "os valores recebidos proporcionalmente aos serviços não executados.",
        st["body"]
    ))

    prox3 = _proximo_romano_str(prox2)
    story.append(Paragraph(f"{prox3} – DO FORO", st["secao"]))
    story.append(Paragraph(
        "As partes elegem o Foro da Comarca de Londrina – PR para dirimir quaisquer "
        "dúvidas ou controvérsias oriundas deste instrumento, com renúncia expressa de "
        "qualquer outro, por mais privilegiado que seja.",
        st["body"]
    ))

    # ── LOCAL, DATA E ASSINATURAS ─────────────────────────────────────────────
    story.append(_sp(10))
    story.append(Paragraph(
        f"Londrina – PR, {_data_extenso(hoje)}.",
        ParagraphStyle("local", fontName="Helvetica", fontSize=10,
                       textColor=TEXT, alignment=TA_CENTER, spaceAfter=16)
    ))

    # Tabela de assinaturas
    linha_ass = "_" * 38
    nome_cliente = (cliente.get("nome_completo") or cliente.get("razao_social")
                    or cliente.get("nome_display", "CONTRATANTE"))
    rep_cliente  = cliente.get("representante_legal", "")
    label_cliente = f"{nome_cliente}"
    if rep_cliente: label_cliente += f"\n{rep_cliente}"

    ass_data = [[
        [Paragraph(linha_ass, st["ass_label"]),
         Paragraph(label_cliente, st["ass_nome"]),
         Paragraph("CONTRATANTE", st["ass_label"])],
        [Paragraph(linha_ass, st["ass_label"]),
         Paragraph(ADVOGADO["nome"], st["ass_nome"]),
         Paragraph(f"{ADVOGADO['oab']}\nADVOGADO", st["ass_label"])],
    ]]

    # Renderizar como tabela
    t = Table([[
        "\n".join([linha_ass, label_cliente, "CONTRATANTE"]),
        "\n".join([linha_ass, ADVOGADO["nome"], f"{ADVOGADO['oab']} · ADVOGADO"]),
    ]], colWidths=[CW/2, CW/2])
    t.setStyle(TableStyle([
        ("ALIGN",       (0,0),(-1,-1), "CENTER"),
        ("VALIGN",      (0,0),(-1,-1), "BOTTOM"),
        ("FONTNAME",    (0,0),(-1,-1), "Helvetica"),
        ("FONTSIZE",    (0,0),(-1,-1), 9),
        ("TEXTCOLOR",   (0,0),(-1,-1), TEXT),
        ("TOPPADDING",  (0,0),(-1,-1), 20),
        ("BOTTOMPADDING",(0,0),(-1,-1), 4),
    ]))
    story.append(t)

    doc.build(story, canvasmaker=_Canvas)
    return buf.getvalue()


# ── UTILITÁRIOS ───────────────────────────────────────────────────────────────
_ROMANOS = ["I","II","III","IV","V","VI","VII","VIII","IX","X",
            "XI","XII","XIII","XIV","XV","XVI","XVII","XVIII","XIX","XX"]
_ORDINAIS = ["PRIMEIRA","SEGUNDA","TERCEIRA","QUARTA","QUINTA","SEXTA",
             "SÉTIMA","OITAVA","NONA","DÉCIMA","DÉCIMA PRIMEIRA","DÉCIMA SEGUNDA"]

def _proximo_romano(n: int) -> str:
    return _ROMANOS[n-1] if 0 < n <= len(_ROMANOS) else str(n)

def _proximo_romano_str(atual: str) -> str:
    if atual in _ROMANOS:
        idx = _ROMANOS.index(atual)
        return _ROMANOS[idx+1] if idx+1 < len(_ROMANOS) else str(idx+2)
    return atual

def _ordinal_clausula(n: int) -> str:
    return _ORDINAIS[n-1] if 0 < n <= len(_ORDINAIS) else str(n) + "ª"

def _valor_extenso(v: float) -> str:
    """Converte valor para extenso simplificado."""
    try:
        reais = int(v)
        centavos = round((v - reais) * 100)
        if reais == 0:
            return f"{centavos} centavos"
        partes = []
        if reais >= 1000000:
            m = reais // 1000000
            partes.append(f"{m} milhão{'ões' if m > 1 else ''}")
            reais %= 1000000
        if reais >= 1000:
            k = reais // 1000
            partes.append(f"{k} mil")
            reais %= 1000
        if reais > 0:
            partes.append(str(reais))
        resultado = " e ".join(partes) + " reais"
        if centavos > 0:
            resultado += f" e {centavos} centavos"
        return resultado
    except Exception:
        return ""

def _pct_extenso(pct: float) -> str:
    mapa = {10:"dez",15:"quinze",20:"vinte",25:"vinte e cinco",
            30:"trinta",35:"trinta e cinco",40:"quarenta",
            45:"quarenta e cinco",50:"cinquenta"}
    n = int(pct)
    return mapa.get(n, str(n)) + " por cento"
