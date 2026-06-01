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
        .catch(() => router.replace("/login"));
      return;
    }

    router.replace(localStorage.getItem("nhb_token") ? "/dashboard" : "/login");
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
