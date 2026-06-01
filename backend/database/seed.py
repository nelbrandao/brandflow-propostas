"""Dados iniciais do BrandFlow Propostas — N.H. Brandão Advocacia."""
import logging
from sqlalchemy.orm import Session
from auth.users import hash_senha
from models.usuario import Usuario, PerfilAcesso
from models.responsavel import Responsavel
from models.catalogo import CatalogoServico

logger = logging.getLogger(__name__)

RESPONSAVEIS_INICIAIS = [
    {
        "nome": "Dr. Nelson Henrique Silva Brandão",
        "nome_curto": "Dr. Nelson",
        "oab": "OAB/PR 93.834",
        "email": "nelson@nhbadvocacia.com.br",
    },
    {
        "nome": "Dr. João Alexandre da Cruz Junior",
        "nome_curto": "Dr. João",
        "oab": "OAB/PR 116.597",
        "email": "joao@nhbadvocacia.com.br",
    },
    {
        "nome": "Dr. Diego Carneiro Bastos",
        "nome_curto": "Dr. Diego",
        "oab": "OAB/PR 117.897",
        "email": "diego@nhbadvocacia.com.br",
    },
    {
        "nome": "Dra. Amanda Rodrigues dos Anjos",
        "nome_curto": "Dra. Amanda",
        "oab": "OAB/PR 98.505",
        "email": "amanda@nhbadvocacia.com.br",
    },
]

CATALOGO_INICIAL = [
    # ── PLANO DE SAÚDE ──────────────────────────────────────────────────────────
    {
        "nome": "Revisão de Reajuste de Plano de Saúde",
        "area_juridica": "Saúde",
        "tipo_servico": "especifico",
        "descricao_cliente": (
            "Análise jurídica de reajustes aplicados em plano de saúde empresarial ou coletivo, "
            "com verificação de irregularidades e, quando cabível, ingresso de ação judicial para "
            "revisão dos percentuais e eventual devolução de valores pagos a mais."
        ),
        "escopo_incluido": (
            "Análise do contrato e histórico de reajustes. "
            "Verificação da aplicabilidade da tese de falso coletivo. "
            "Elaboração e ingresso da ação judicial, quando viável. "
            "Acompanhamento processual até decisão final. "
            "Cumprimento de sentença."
        ),
        "itens_nao_incluidos": (
            "Custas judiciais e despesas processuais (reembolsáveis em caso de êxito). "
            "Honorários periciais, se necessários."
        ),
        "documentos_necessarios": (
            "Contrato do plano de saúde. "
            "Boletos pagos dos últimos 5 anos. "
            "Comunicados de reajuste. "
            "Carteirinha do plano. "
            "Documentos pessoais (RG, CPF). "
            "Comprovante de vínculo com empresa ou associação."
        ),
        "percentual_exito_padrao": 30,
        "tags": "plano de saúde,falso coletivo,reajuste,consumidor",
        "ordem": 10,
    },
    # ── CONDOMÍNIOS ─────────────────────────────────────────────────────────────
    {
        "nome": "Assessoria Jurídica para Condomínios",
        "area_juridica": "Empresarial",
        "tipo_servico": "recorrente",
        "descricao_cliente": (
            "Assessoria jurídica mensal completa para condomínios residenciais e comerciais, "
            "abrangendo consultoria preventiva, revisão de documentos, orientação ao síndico "
            "e representação em demandas extrajudiciais e judiciais."
        ),
        "escopo_incluido": (
            "Consultoria jurídica mensal ilimitada por WhatsApp e e-mail. "
            "Revisão e elaboração de atas, convenções e regimentos internos. "
            "Elaboração de notificações extrajudiciais. "
            "Orientação jurídica ao síndico em assembleias. "
            "Análise de contratos com prestadores de serviços. "
            "Ações de cobrança de inadimplentes (honorários apartados)."
        ),
        "itens_nao_incluidos": (
            "Ações judiciais (cotadas individualmente). "
            "Honorários periciais. "
            "Custas processuais."
        ),
        "documentos_necessarios": (
            "Convenção do condomínio. "
            "Regimento interno. "
            "Ata da última assembleia. "
            "CNPJ do condomínio. "
            "Dados do síndico responsável."
        ),
        "percentual_exito_padrao": 20,
        "tags": "condomínio,síndico,assessoria,mensal",
        "ordem": 20,
    },
    # ── HOLDINGS ────────────────────────────────────────────────────────────────
    {
        "nome": "Holding Familiar e Patrimonial",
        "area_juridica": "Empresarial",
        "tipo_servico": "especifico",
        "descricao_cliente": (
            "Estruturação de holding familiar para proteção patrimonial, planejamento sucessório "
            "e eficiência tributária, com constituição da pessoa jurídica, transferência de bens "
            "e elaboração de acordo de sócios."
        ),
        "escopo_incluido": (
            "Diagnóstico patrimonial e tributário. "
            "Elaboração do plano de estruturação. "
            "Constituição da holding (contrato social, registro, CNPJ). "
            "Transferência de imóveis e participações societárias. "
            "Acordo de sócios com cláusulas de proteção. "
            "Orientação sobre planejamento sucessório integrado."
        ),
        "itens_nao_incluidos": (
            "Custas cartoriais e registros imobiliários. "
            "Honorários contábeis. "
            "ITBI (imposto de transmissão de bens imóveis)."
        ),
        "documentos_necessarios": (
            "Documentos pessoais de todos os sócios. "
            "Certidão de matrícula dos imóveis. "
            "Contratos sociais de empresas existentes. "
            "Declaração de imposto de renda (últimos 2 anos). "
            "Certidões negativas."
        ),
        "percentual_exito_padrao": 0,
        "tags": "holding,patrimônio,sucessão,tributário,empresarial",
        "ordem": 30,
    },
    # ── PLANEJAMENTO SUCESSÓRIO ──────────────────────────────────────────────────
    {
        "nome": "Planejamento Sucessório",
        "area_juridica": "Sucessões",
        "tipo_servico": "especifico",
        "descricao_cliente": (
            "Estruturação jurídica para transmissão segura e eficiente do patrimônio familiar, "
            "minimizando conflitos, reduzindo custos de inventário e preservando a vontade do titular."
        ),
        "escopo_incluido": (
            "Diagnóstico patrimonial e familiar. "
            "Elaboração de testamento. "
            "Planejamento de doações com cláusulas protetivas. "
            "Orientação sobre usufruto e reserva de domínio. "
            "Estruturação via holding ou fundos, quando aplicável. "
            "Acordos pré-nupciais e pactos antenupciais."
        ),
        "itens_nao_incluidos": (
            "Custas cartoriais e tabelionato. "
            "ITCMD (imposto sobre herança). "
            "Honorários contábeis."
        ),
        "documentos_necessarios": (
            "Documentos pessoais do titular e herdeiros. "
            "Certidões de matrícula dos imóveis. "
            "Extratos de investimentos e contas bancárias. "
            "Declaração de IR."
        ),
        "percentual_exito_padrao": 0,
        "tags": "sucessão,herança,testamento,família,patrimônio",
        "ordem": 40,
    },
    # ── EQUIPARAÇÃO HOSPITALAR ───────────────────────────────────────────────────
    {
        "nome": "Equiparação Hospitalar — Redução de IRPJ e CSLL",
        "area_juridica": "Tributária",
        "tipo_servico": "especifico",
        "descricao_cliente": (
            "Tese jurídica que permite às clínicas e serviços médicos equiparados a hospital "
            "reduzirem a base de cálculo do IRPJ e CSLL de 32% para 8%, com recuperação dos "
            "valores pagos a mais nos últimos 5 anos."
        ),
        "escopo_incluido": (
            "Diagnóstico de elegibilidade. "
            "Levantamento dos valores a recuperar. "
            "Elaboração e ingresso do pedido administrativo ou judicial. "
            "Acompanhamento até a conclusão. "
            "Assessoria na compensação tributária."
        ),
        "itens_nao_incluidos": (
            "Honorários contábeis para compensação. "
            "Custas judiciais, se necessário."
        ),
        "documentos_necessarios": (
            "CNPJ e contrato social. "
            "DARFs dos últimos 5 anos. "
            "Notas fiscais de serviços. "
            "Declarações de IR (IRPJ/CSLL). "
            "Alvará sanitário ou licença de funcionamento."
        ),
        "percentual_exito_padrao": 30,
        "tags": "tributário,equiparação,clínica,IRPJ,CSLL,recuperação",
        "ordem": 50,
    },
    # ── ADICIONAL 10% ───────────────────────────────────────────────────────────
    {
        "nome": "Suspensão do Adicional de 10% — IRPJ/CSLL (LC 224/2025)",
        "area_juridica": "Tributária",
        "tipo_servico": "especifico",
        "descricao_cliente": (
            "Ação para suspender judicialmente o adicional de 10% nos coeficientes de presunção "
            "do Lucro Presumido criado pela LC 224/2025, com base em tese de inconstitucionalidade "
            "que já obteve decisões favoráveis na Justiça Federal."
        ),
        "escopo_incluido": (
            "Análise de elegibilidade. "
            "Elaboração e ingresso de Mandado de Segurança. "
            "Obtenção de liminar para suspensão imediata do pagamento. "
            "Acompanhamento processual até decisão final."
        ),
        "itens_nao_incluidos": (
            "Custas judiciais (reembolsáveis em caso de êxito). "
            "Ajustes contábeis decorrentes da decisão."
        ),
        "documentos_necessarios": (
            "CNPJ e contrato social. "
            "DARFs dos últimos meses. "
            "Declaração de enquadramento no Lucro Presumido. "
            "Dados do representante legal."
        ),
        "percentual_exito_padrao": 25,
        "tags": "tributário,mandado de segurança,LC 224,lucro presumido,IRPJ",
        "ordem": 60,
    },
    # ── MERCADO INTERNACIONAL ────────────────────────────────────────────────────
    {
        "nome": "Assessoria Jurídica — Mercado Internacional (Paraguai)",
        "area_juridica": "Empresarial",
        "tipo_servico": "especifico",
        "descricao_cliente": (
            "Assessoria completa para brasileiros que desejam investir, constituir empresa "
            "ou adquirir imóveis no Paraguai, com suporte jurídico em todas as etapas."
        ),
        "escopo_incluido": (
            "Orientação sobre legislação paraguaia aplicável. "
            "Constituição de empresa no Paraguai. "
            "Análise e revisão de contratos internacionais. "
            "Assessoria em aquisição de imóveis. "
            "Planejamento tributário binacional. "
            "Suporte em câmbio e remessa de recursos."
        ),
        "itens_nao_incluidos": (
            "Honorários de advogados locais paraguaios (parceiros). "
            "Custas de registro e notarização no Paraguai. "
            "Traduções juramentadas."
        ),
        "documentos_necessarios": (
            "Documentos pessoais (RG, CPF, passaporte). "
            "Comprovante de residência. "
            "Declaração de IR. "
            "Documentação do investimento pretendido."
        ),
        "percentual_exito_padrao": 0,
        "tags": "paraguai,internacional,investimento,empresa,imóvel",
        "ordem": 70,
    },
    # ── CONSULTORIA MENSAL ───────────────────────────────────────────────────────
    {
        "nome": "Consultoria Jurídica Mensal — Empresas",
        "area_juridica": "Empresarial",
        "tipo_servico": "recorrente",
        "descricao_cliente": (
            "Assessoria jurídica preventiva mensal para empresas, com atendimento ilimitado, "
            "revisão de contratos, orientação trabalhista, tributária e empresarial."
        ),
        "escopo_incluido": (
            "Consultas jurídicas ilimitadas por WhatsApp e e-mail. "
            "Revisão de contratos (até 3 por mês). "
            "Orientação trabalhista preventiva. "
            "Pareceres jurídicos simples (até 2 por mês). "
            "Notificações extrajudiciais (até 2 por mês). "
            "Reunião mensal de alinhamento estratégico."
        ),
        "itens_nao_incluidos": (
            "Ações judiciais (cotadas individualmente). "
            "Elaboração de contratos complexos (cotados à parte). "
            "Honorários periciais e custas processuais."
        ),
        "documentos_necessarios": (
            "Contrato social ou estatuto. "
            "CNPJ. "
            "Dados do responsável legal."
        ),
        "percentual_exito_padrao": 0,
        "tags": "consultoria,mensal,empresas,preventivo,assessoria",
        "ordem": 80,
    },
]


def seed_database(db: Session):
    """Popula o banco com dados iniciais se ainda não existirem."""
    _seed_usuarios(db)
    _seed_responsaveis(db)
    _seed_catalogo(db)


def _seed_usuarios(db: Session):
    if db.query(Usuario).count() > 0:
        return
    usuarios = [
        Usuario(
            nome="Nelson Henrique Silva Brandão",
            email="nelson@nhbadvocacia.com.br",
            senha_hash=hash_senha("NHB@2026!"),
            perfil=PerfilAcesso.admin,
            ativo=True,
        ),
        Usuario(
            nome="João Alexandre da Cruz Junior",
            email="joao@nhbadvocacia.com.br",
            senha_hash=hash_senha("NHB@2026!"),
            perfil=PerfilAcesso.adv_senior,
            ativo=True,
        ),
        Usuario(
            nome="Diego Carneiro Bastos",
            email="diego@nhbadvocacia.com.br",
            senha_hash=hash_senha("NHB@2026!"),
            perfil=PerfilAcesso.advogado,
            ativo=True,
        ),
        Usuario(
            nome="Amanda Rodrigues dos Anjos",
            email="amanda@nhbadvocacia.com.br",
            senha_hash=hash_senha("NHB@2026!"),
            perfil=PerfilAcesso.advogado,
            ativo=True,
        ),
    ]
    db.add_all(usuarios)
    db.commit()
    logger.info(f"Seed: {len(usuarios)} usuários criados.")


def _seed_responsaveis(db: Session):
    if db.query(Responsavel).count() > 0:
        return
    responsaveis = [Responsavel(**r) for r in RESPONSAVEIS_INICIAIS]
    db.add_all(responsaveis)
    db.commit()
    logger.info(f"Seed: {len(responsaveis)} responsáveis criados.")


def _seed_catalogo(db: Session):
    if db.query(CatalogoServico).count() > 0:
        return
    servicos = [CatalogoServico(**s) for s in CATALOGO_INICIAL]
    db.add_all(servicos)
    db.commit()
    logger.info(f"Seed: {len(servicos)} serviços no catálogo criados.")
