"""
Gerador de proposta com IA — N.H. Brandão Advocacia
Usa Claude para criar textos jurídicos profissionais e personalizados.
"""
import json
import logging
from anthropic import Anthropic
from app.config import get_settings

logger = logging.getLogger(__name__)

SYSTEM_PROMPT = """Você é um especialista em redação jurídica do escritório N.H. Brandão Advocacia & Associados, sediado em Londrina - PR.

O escritório atua nas seguintes áreas:
- Tributário: Equiparação Hospitalar (clínicas e serviços médicos, redução de IRPJ/CSLL de 32% para 8%), Adicional de 10% IRPJ/CSLL inconstitucional (LC 224/2025), planejamento tributário empresarial.
- Empresarial: Holdings Familiares e Patrimoniais, constituição e reestruturação de empresas, acordos societários.
- Sucessório: Planejamento sucessório, testamentos, doações com reserva de usufruto, proteção patrimonial intergeracional.
- Saúde/Consumidor: Revisão de reajuste de plano de saúde, falso coletivo empresarial, devolução de valores.
- Condomínios: Assessoria jurídica mensal, cobranças, revisão de convenção, orientação ao síndico.
- Internacional: Mercado imobiliário e empresarial no Paraguai, contratos internacionais.
- Cível geral, Trabalhista preventivo, Contratual, Previdenciário.

REGRAS DE LINGUAGEM OBRIGATÓRIAS:
- Linguagem jurídica, sóbria, institucional e clara. NUNCA comercial ou agressiva.
- NUNCA usar: oferta, promoção, venda, captação, cliente quente, garantia de resultado, causa ganha, sucesso garantido, oportunidade única, desconto.
- SEMPRE usar: proposta de honorários, prestação de serviços jurídicos, escopo dos serviços, condições de contratação, honorários iniciais, honorários de êxito, proveito econômico, análise preliminar, atuação jurídica.
- A proposta NUNCA pode prometer resultado. Apenas apresentar escopo, condições e etapas.
- Vantagens do escritório: experiência técnica, atuação estratégica, equipe especializada, atendimento personalizado.

EQUIPE RESPONSÁVEL:
- Dr. Nelson Henrique Silva Brandão — OAB/PR 93.834 (sócio-fundador, tributário e empresarial)
- Dr. João Alexandre da Cruz Junior — OAB/PR 116.597 (sócio, empresarial e cível)
- Dr. Diego Carneiro Bastos — OAB/PR 117.897 (advogado, tributário)
- Dra. Amanda Rodrigues dos Anjos — OAB/PR 98.505 (advogada, família e sucessões)

FRASE PADRÃO DE ABERTURA (SEMPRE USAR):
"Conforme reunião realizada e após análise preliminar das informações apresentadas, encaminhamos a presente Proposta de Honorários e Prestação de Serviços Jurídicos, com a descrição do escopo de atuação, condições de pagamento e etapas iniciais do trabalho."

Sua missão é gerar textos profissionais, tecnicamente sólidos e institucionais para propostas de honorários advocatícios.
"""

USER_PROMPT_TEMPLATE = """Com base nas informações abaixo, gere os textos completos para a proposta de honorários advocatícios.

DADOS DA PROPOSTA:
- Área jurídica: {area_juridica}
- Tipo de cliente: {tipo_pessoa}
- Tipo de proposta: {tipo_proposta}
- Serviço / demanda descrita: {servico_descricao}
- Contexto adicional da reunião: {contexto_extra}

Gere um JSON válido com exatamente as seguintes chaves:

{{
  "resumo_demanda": "Contextualização técnica e jurídica do caso, escrita com precisão e sobriedade. Deve explicar a situação do cliente e o que está em jogo juridicamente. 2-4 parágrafos.",

  "descricao_servico": "Descrição do serviço proposto em linguagem acessível ao cliente, mas com vocabulário jurídico adequado. 1-2 parágrafos.",

  "escopo_servicos": "Lista detalhada das entregas e atividades incluídas no escopo, em formato de itens separados por \\n. Ex:\\nAnálise preliminar do caso e documentação apresentada.\\nElaboração e ingresso da petição inicial.\\nAcompanhamento processual em todas as instâncias.\\netc.",

  "itens_nao_incluidos": "O que NÃO está incluído no escopo desta proposta, para clareza e prevenção de conflitos. Lista em formato de itens separados por \\n.",

  "documentos_necessarios": "Lista dos documentos que o cliente deve apresentar para formalizar a contratação e dar início ao trabalho. Lista em formato de itens separados por \\n.",

  "vantagens_escritorio": "2-3 parágrafos institucionais sobre a qualificação e diferenciais do escritório N.H. Brandão Advocacia para este tipo de caso específico. Técnico e factual, sem exageros.",

  "observacoes_cliente": "Nota final para o cliente: prazo de validade da proposta, próximos passos após aceite, contatos do escritório. Tom formal e receptivo.",

  "texto_exito": "Redação para a cláusula de honorários de êxito (se aplicável à área jurídica). Deve esclarecer o que se entende como resultado, quando é devido e que não há promessa de resultado. Se a área normalmente não tem êxito (ex: assessoria mensal, holding), retornar string vazia."
}}

IMPORTANTE: Retorne APENAS o JSON, sem texto antes ou depois. O JSON deve ser válido e completo.
"""


def gerar_textos_proposta(
    area_juridica: str,
    servico_descricao: str,
    tipo_pessoa: str = "pj",
    tipo_proposta: str = "especifico",
    contexto_extra: str = "",
) -> dict:
    """
    Gera textos profissionais para proposta usando Claude.
    Retorna dict com todos os campos de texto da proposta.
    """
    settings = get_settings()
    if not settings.anthropic_api_key:
        raise ValueError("ANTHROPIC_API_KEY não configurada.")

    tipo_pessoa_label = "Pessoa Física" if tipo_pessoa == "pf" else "Pessoa Jurídica"
    tipo_proposta_label = "Assessoria Empresarial / Múltiplos Serviços" if tipo_proposta == "empresarial" else "Serviço Específico"

    prompt_usuario = USER_PROMPT_TEMPLATE.format(
        area_juridica=area_juridica or "Geral",
        tipo_pessoa=tipo_pessoa_label,
        tipo_proposta=tipo_proposta_label,
        servico_descricao=servico_descricao or "Não informado",
        contexto_extra=contexto_extra or "Sem contexto adicional.",
    )

    client = Anthropic(api_key=settings.anthropic_api_key)
    logger.info(f"Gerando proposta com IA — Área: {area_juridica}")

    response = client.messages.create(
        model="claude-sonnet-4-6",
        max_tokens=4096,
        system=SYSTEM_PROMPT,
        messages=[{"role": "user", "content": prompt_usuario}],
    )

    texto_resposta = response.content[0].text.strip()

    # Remover possíveis blocos de código markdown
    if texto_resposta.startswith("```"):
        linhas = texto_resposta.splitlines()
        texto_resposta = "\n".join(
            l for l in linhas
            if not l.startswith("```")
        ).strip()

    try:
        dados = json.loads(texto_resposta)
    except json.JSONDecodeError as e:
        logger.error(f"Resposta da IA não é JSON válido: {e}\nResposta: {texto_resposta[:500]}")
        raise ValueError("A IA retornou um formato inesperado. Tente novamente.")

    # Garantir todas as chaves
    campos_esperados = [
        "resumo_demanda", "descricao_servico", "escopo_servicos",
        "itens_nao_incluidos", "documentos_necessarios",
        "vantagens_escritorio", "observacoes_cliente", "texto_exito",
    ]
    for campo in campos_esperados:
        if campo not in dados:
            dados[campo] = ""

    logger.info("Proposta gerada com sucesso pela IA.")
    return dados
