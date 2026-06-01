from pathlib import Path

LOGO_PATH = Path(__file__).parent / "logo-nhb-transparent.png"
LOGO_FALLBACK = Path(__file__).parent / "logo-nhb.png"

# Paleta institucional NHB (idêntica ao sistema BrandFlow)
BRAND = {
    "nome":      "N.H. Brandão Advocacia",
    "homepage":  "www.nhbadvocacia.com.br",
    "email":     "contato@nhbadvocacia.com.br",
    "whatsapp":  "+55 43 99103-2372",
    "instagram": "@nhbadvocacia",
    "endereco":  "Londrina - PR",
    "rodape":    "N.H. Brandão Advocacia  |  www.nhbadvocacia.com.br  |  contato@nhbadvocacia.com.br",

    # Cores (RGB 0-1 para ReportLab)
    "navy":        (0.122, 0.220, 0.392),   # #1F3864
    "navy_dark":   (0.059, 0.094, 0.188),   # #0F1830
    "blue":        (0.180, 0.459, 0.714),   # #2E75B6
    "blue_light":  (0.741, 0.843, 0.933),   # #BDD7EE
    "bg_light":    (0.922, 0.953, 0.984),   # #EBF3FB
    "gold":        (0.788, 0.659, 0.298),   # #C9A84C
    "white":       (1.0, 1.0, 1.0),
    "black":       (0.0, 0.0, 0.0),
    "gray":        (0.42, 0.45, 0.50),
    "gray_light":  (0.93, 0.94, 0.95),
    "green":       (0.04, 0.49, 0.31),      # #0A7D4F
    "red":         (0.75, 0.22, 0.17),      # #C0392B
}


def get_logo_path() -> str | None:
    if LOGO_PATH.exists():
        return str(LOGO_PATH)
    if LOGO_FALLBACK.exists():
        return str(LOGO_FALLBACK)
    return None


STATUS_LABELS = {
    "rascunho":             "Rascunho",
    "em_revisao":           "Em Revisão",
    "aprovada":             "Aprovada",
    "enviada_cliente":      "Enviada ao Cliente",
    "visualizada":          "Visualizada",
    "aceita":               "Aceita",
    "adequacao_solicitada": "Adequação Solicitada",
    "adequada_reenviada":   "Adequada e Reenviada",
    "recusada":             "Recusada",
    "cancelada":            "Cancelada",
    "arquivada":            "Arquivada",
}

AREA_JURIDICA_LABELS = {
    "Saúde":      "Direito à Saúde",
    "Empresarial": "Direito Empresarial",
    "Tributária":  "Direito Tributário",
    "Sucessões":   "Direito Sucessório",
    "Cível":       "Direito Cível",
    "Trabalhista": "Direito Trabalhista",
    "Contratual":  "Direito Contratual",
    "Familiar":    "Direito de Família",
    "Previdenciário": "Direito Previdenciário",
    "Administrativo": "Direito Administrativo",
    "Criminal":    "Direito Criminal",
}

FORMA_PAGAMENTO_LABELS = {
    "pix":          "PIX",
    "boleto":       "Boleto Bancário",
    "cartao":       "Cartão",
    "transferencia": "Transferência Bancária",
    "outro":        "Outra forma",
}

BASE_CALCULO_LABELS = {
    "valor_recebido":    "valor efetivamente recebido pelo cliente",
    "economia_obtida":   "economia tributária ou financeira obtida",
    "reducao_divida":    "valor da dívida reduzida ou negociada",
    "proveito_economico": "proveito econômico efetivamente obtido",
    "valor_compensado":  "valor compensado administrativamente",
    "valor_recuperado":  "valor recuperado ou restituído",
    "valor_condenacao":  "valor da condenação obtida",
    "valor_acordo":      "valor do acordo celebrado",
    "outro":             "critério definido nas condições da proposta",
}
