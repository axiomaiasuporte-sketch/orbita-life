import { createFileRoute } from "@tanstack/react-router";
import { LegalPage } from "@/components/app/LegalPage";
import { t } from "@/i18n/pt-BR";

export const Route = createFileRoute("/termos")({
  head: () => ({
    meta: [
      { title: `${t.legal.termsTitle} — Órbita` },
      { name: "description", content: t.legal.termsMeta },
      { property: "og:title", content: `${t.legal.termsTitle} — Órbita` },
      { property: "og:description", content: t.legal.termsMeta },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => (
    <LegalPage title={t.legal.termsTitle}>
      <section>
        <h2>Uso da plataforma</h2>
        <p>O Órbita é um organizador pessoal. Cada pessoa cria sua própria conta e é responsável pelas informações que registra.</p>
      </section>
      <section>
        <h2>Conta e segurança</h2>
        <ul>
          <li>Mantenha sua senha em sigilo e não compartilhe sua conta.</li>
          <li>Você pode encerrar sessões em todos os aparelhos a qualquer momento nas configurações.</li>
        </ul>
      </section>
      <section>
        <h2>Conteúdo</h2>
        <p>Seu conteúdo é seu. Não o utilizamos para outras finalidades além de fazer o organizador funcionar para você.</p>
      </section>
    </LegalPage>
  ),
});
