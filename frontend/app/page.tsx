"use client";
import { useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import api from "@/lib/api";

export default function Home() {
  const router = useRouter();
  const params = useSearchParams();

  useEffect(() => {
    const ssoToken = params.get("sso");

    // SSO: token vindo do Portal BrandFlow
    if (ssoToken) {
      // Valida o token com o backend e armazena localmente
      api.get("/api/auth/me", {
        headers: { Authorization: `Bearer ${ssoToken}` },
      })
        .then((r) => {
          localStorage.setItem("nhb_token", ssoToken);
          localStorage.setItem("nhb_user", JSON.stringify({
            ...r.data,
            perfil_label: (({ admin: "Administrador", adv_senior: "Adv. Sênior", advogado: "Advogado", atendimento: "Atendimento", financeiro: "Financeiro", leitura: "Leitura" } as Record<string, string>)[r.data.perfil]) ?? r.data.perfil,
          }));
          router.replace("/dashboard");
        })
        .catch(() => {
          // Token inválido — vai para login normal
          router.replace("/login");
        });
      return;
    }

    // Acesso normal: verificar token local
    router.replace(localStorage.getItem("nhb_token") ? "/dashboard" : "/login");
  }, [router, params]);

  return null;
}
