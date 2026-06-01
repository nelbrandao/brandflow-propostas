"use client";
import { Suspense, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import api from "@/lib/api";

function SSOHandler() {
  const router = useRouter();
  const params = useSearchParams();

  useEffect(() => {
    const ssoToken = params.get("sso");

    if (ssoToken) {
      api.get("/api/auth/me", {
        headers: { Authorization: `Bearer ${ssoToken}` },
      })
        .then((r) => {
          const labels: Record<string, string> = {
            admin: "Administrador", adv_senior: "Adv. Sênior",
            advogado: "Advogado", atendimento: "Atendimento",
            financeiro: "Financeiro", leitura: "Leitura",
          };
          localStorage.setItem("nhb_token", ssoToken);
          localStorage.setItem("nhb_user", JSON.stringify({
            ...r.data,
            perfil_label: labels[r.data.perfil] ?? r.data.perfil,
          }));
          router.replace("/dashboard");
        })
        .catch(() => {
          // SSO falhou (token expirado) → volta ao portal para fazer login novamente
          window.location.href = "https://sistema.nhbadvocacia.com.br/login";
        });
      return;
    }

    // Sem SSO: token local válido → dashboard; senão → portal
    if (localStorage.getItem("nhb_token")) {
      router.replace("/dashboard");
    } else {
      window.location.href = "https://sistema.nhbadvocacia.com.br/login";
    }
  }, [router, params]);

  return null;
}

export default function Home() {
  return (
    <Suspense>
      <SSOHandler />
    </Suspense>
  );
}
