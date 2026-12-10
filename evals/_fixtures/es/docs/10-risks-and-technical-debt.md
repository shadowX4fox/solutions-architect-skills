# Riesgos y Deuda Técnica

<!-- EXPLORER_HEADER
key_concepts: registro de riesgos, dependencia de SMS, agenda externa, instancia única, deuda técnica
technologies: PostgreSQL 16, Go 1.23
scope: Riesgos abiertos de Agenda de Citas
-->

> Dos riesgos siguen abiertos: la pasarela de SMS y la base de datos de una sola instancia.

## 13. Riesgos y Deuda Técnica <!-- SECTION: Risks and Technical Debt -->

### 13.1 Registro de riesgos

| ID | Risk | Probability | Impact | Mitigation |
|----|------|-------------|--------|------------|
| R-01 | La pasarela de SMS no responde | Media | Alto | Reintento cada 5 minutos |
| R-02 | `Base de Citas` falla | Baja | Alto | Copia de seguridad diaria |
