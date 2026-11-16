import { createFileRoute } from "@tanstack/react-router";
import { LegalPage } from "@/components/app/LegalPage";
import { t } from "@/i18n/pt-BR";

export const Route = createFileRoute("/privacidade")({
  head: () => ({
    meta: [
      { title: `${t.legal.privacyTitle} — Órbita` },
      { name: "description", content: t.legal.privacyMeta },
      { property: "og:title", content: `${t.legal.privacyTitle} — Órbita` },
      { property: "og:description", content: t.legal.privacyMeta },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => (
    <LegalPage title={t.legal.privacyTitle}>
      <section>
        <h2>Quais dados guardamos</h2>
        <p>Nome, e-mail, nome de usuário e as informações que você mesmo registra (rotina, tarefas, anotações, projetos, treinos e finanças).</p>
      </section>
      <section>
        <h2>Como protegemos</h2>
        <ul>
          <li>Cada registro pertence a uma única conta. O banco de dados bloqueia o acesso de qualquer outra conta.</li>
          <li>Senhas nunca são armazenadas em texto puro e são verificadas contra vazamentos conhecidos.</li>
          <li>Dados financeiros são sempre privados e nunca entram em espaços compartilhados.</li>
          <li>Registramos apenas ações sensíveis (como login), sem conteúdo pessoal.</li>
        </ul>
      </section>
      <section>
        <h2>Compartilhamento</h2>
        <p>Nada é compartilhado por padrão. Um espaço compartilhado só existe quando as duas pessoas aceitam o convite, e cada uma pode sair a qualquer momento.</p>
      </section>
      <section>
        <h2>Seus direitos (LGPD)</h2>
        <p>Você pode acessar, corrigir, exportar e excluir seus dados. A exclusão da conta remove todas as suas informações.</p>
      </section>
    </LegalPage>
  ),
});
