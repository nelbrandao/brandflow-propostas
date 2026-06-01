import axios from "axios";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

const api = axios.create({ baseURL: API_URL });

api.interceptors.request.use((config) => {
  if (typeof window !== "undefined") {
    const token = localStorage.getItem("nhb_token");
    if (token) config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (r) => r,
  (err) => {
    if (err.response?.status === 401 && typeof window !== "undefined") {
      localStorage.removeItem("nhb_token");
      localStorage.removeItem("nhb_user");
      window.location.href = "/login";
    }
    return Promise.reject(err);
  }
);

export default api;

// ── Auth ──────────────────────────────────────────────────────────────────────
export const login = (email: string, senha: string) =>
  api.post("/api/auth/login",
    new URLSearchParams({ username: email, password: senha }),
    { headers: { "Content-Type": "application/x-www-form-urlencoded" } }
  );

export const me = () => api.get("/api/auth/me");

// ── Responsáveis ──────────────────────────────────────────────────────────────
export const listarResponsaveis = () => api.get("/api/responsaveis");

// ── Clientes ──────────────────────────────────────────────────────────────────
export const listarClientes = (params?: Record<string, string>) =>
  api.get("/api/clientes", { params });
export const buscarClientes = (q: string) => api.get("/api/clientes/buscar", { params: { q } });
export const buscarClientePorId = (id: string) => api.get(`/api/clientes/${id}`);
export const criarCliente = (data: any) => api.post("/api/clientes", data);
export const atualizarCliente = (id: string, data: any) => api.put(`/api/clientes/${id}`, data);
export const propostasDoCliente = (id: string) => api.get(`/api/clientes/${id}/propostas`);

// ── Catálogo ──────────────────────────────────────────────────────────────────
export const listarCatalogo = (params?: Record<string, string>) =>
  api.get("/api/catalogo", { params });
export const buscarServico = (id: string) => api.get(`/api/catalogo/${id}`);
export const criarServico = (data: any) => api.post("/api/catalogo", data);
export const atualizarServico = (id: string, data: any) => api.put(`/api/catalogo/${id}`, data);
export const mudarStatusServico = (id: string, status: string) =>
  api.patch(`/api/catalogo/${id}/status`, null, { params: { status } });

// ── Propostas ─────────────────────────────────────────────────────────────────
export const listarPropostas = (params?: Record<string, string>) =>
  api.get("/api/propostas", { params });
export const buscarProposta = (id: string) => api.get(`/api/propostas/${id}`);
export const criarProposta = (data: any) => api.post("/api/propostas", data);
export const atualizarProposta = (id: string, data: any) => api.put(`/api/propostas/${id}`, data);
export const mudarStatusProposta = (id: string, status: string, observacao?: string) =>
  api.patch(`/api/propostas/${id}/status`, { status, observacao });
export const novaVersaoProposta = (id: string) => api.post(`/api/propostas/${id}/nova-versao`);
export const historicoProposta = (id: string) => api.get(`/api/propostas/${id}/historico`);
export const dashboardResumo = () => api.get("/api/propostas/dashboard");
export const gerarLinkAceite = (id: string) => api.post(`/api/propostas/${id}/gerar-link-aceite`);
export const pdfUrl = (id: string) => `${API_URL}/api/propostas/${id}/pdf`;

// ── Usuários ──────────────────────────────────────────────────────────────────
export const listarUsuarios = () => api.get("/api/usuarios");
export const criarUsuario = (data: any) => api.post("/api/usuarios", data);
export const atualizarUsuario = (id: string, data: any) => api.put(`/api/usuarios/${id}`, data);

// ── Mensagem WhatsApp/Email ───────────────────────────────────────────────────
export const mensagemWhatsApp = (id: string) =>
  api.get(`/api/propostas/${id}/mensagem-whatsapp`);

// ── IA ────────────────────────────────────────────────────────────────────────
export const gerarPropostaIA = (data: {
  area_juridica: string;
  servico_descricao: string;
  tipo_pessoa?: string;
  tipo_proposta?: string;
  contexto_extra?: string;
}) => api.post("/api/ia/gerar-proposta", data);

// ── Aceite (público) ──────────────────────────────────────────────────────────
export const consultarAceite = (token: string) =>
  axios.get(`${API_URL}/api/aceite/${token}`);
export const registrarAceite = (token: string, data: any) =>
  axios.post(`${API_URL}/api/aceite/${token}`, data);
