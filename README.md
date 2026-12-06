# Sistema Web de Tabela de Vida Ecológica e Análise de Fator-Chave (UniRV)

**Trabalho Prático em Dupla — Desenvolvimento de Software para Web (6º Período — UniRV):**
- **Integrantes da Dupla:** Arthur Borges Rodrigues & João Lucas Tavares Silva
- **Professor:** Prof. Me. Sergio Souza Novak

Plataforma agronômica e ecológica Full-Stack desenvolvida para a disciplina de **Desenvolvimento de Software para Web** (Universidade de Rio Verde — **UniRV**), utilizando **Backend NestJS (Node.js + TypeScript Estrito OO)**, **Frontend Angular 19 (Standalone Components + Angular Signals + Leaflet + SVG Vetorial)** e **Banco de Dados Relacional PostgreSQL (`script.sql`)** — **100% integrada via API REST e zero dados mocados**.

---

## Estrutura do Repositório

```text
Projeto_Web_N3/
├── README.md              # Guia de execução e checklist completo de requisitos
├── script.sql             # Script DDL + DML (9 tabelas, 2 views, 8 culturas, 30 pragas, 4 áreas UniRV e 3 cenários)
├── start-backend.sh       # Script de inicialização do Backend (http://localhost:3000/api)
├── start-frontend.sh      # Script de inicialização do Frontend (http://localhost:4200)
├── backend/               # Servidor REST NestJS + TypeScript (modularizado em classes + LifeTableMathEngine)
└── frontend/              # Aplicação SPA Angular 19 (Standalone + Signals + Leaflet + Gráficos SVG)
```

---

## Requisitos Funcionais Implementados (`RF001` a `RF018`)

- **RF001 a RF003 — Assistente de Configuração em 3 Etapas (`TelaInicialSelecaoComponent`):**
  1. Catálogo das 8 culturas agrícolas hospedeiras.
  2. Seleção da praga-alvo vinculada à cultura (30 pragas catalogadas com fases sugeridas).
  3. Identificação da marcha analítica e dimensionamento de Talhões ($T$) e Amostras ($A$), com opção de dados experimentais gerados ou matriz zerada.
- **RF004 e RF005 — Central de Cenários (`CenariosAnaliticosComponent` — Aba 0):**
  - Acordeões minimalistas de linha única, busca textual instantânea, edição inline de metadados, duplicação transacional completa, exclusão em cascata (preservando mínimo de 1 cenário ativo) e botão **Abrir Coleta →**.
- **RF006 a RF009 — Coleta, Georreferenciamento Leaflet UniRV e Importador TSV (Aba 1):**
  - Grade editável em tempo real (`ColetaDadosComponent`), mapa interativo Satélite/Ruas nas 4 Estações Experimentais da UniRV com realocação espacial por clique (`MapaColetaComponent`) e importador de planilhas Excel/TSV (`ImportarModalComponent`).
- **RF010 — Tabela de Vida Ecológica por Talhão (`TabelaVidaComponent` — Aba 2):**
  - Cálculo demográfico completo ($L_x, d_x, l_x, 100q_x, 100r_x, S_x, k_x$), tabela natural + padronizada (base 1.000 ovos) e alternância da convenção `100rx`.
- **RF011 — Tabela de Vida Média & Mortalidade Indispensável (`TabelaMediaComponent` — Aba 3):**
  - Médias $\pm \text{EP}$ consolidadas entre os talhões, Mortalidade Indispensável ($MI_x$ e $\%MI_x$) e aumento populacional esperado.
- **RF012 — Matriz de $k_x$ e $K_{\text{total}}$ por Talhão (`MatrizKComponent` — Aba 4):**
  - Matriz transposta com destaque dourado da fase de maior $k_x$ por talhão e rodapé estatístico com **Soma ($\sum$)**, **Média ($\bar{k}_x$)**, **Desvio Padrão ($s$)**, **Erro Padrão ($EP = s/\sqrt{n}$)** e **Participação ($\% K_{\text{total}}$)**.
- **RF013 e RF014 — Correlação de Pearson & ANOVA Completa (`CorrelacaoRegressaoComponent` — Aba 5):**
  - **Parte A (`RF013`):** Matriz triangular inferior de Pearson ($r$) + teste $t$ de Student ($gl = n - 2$) com valor-$p$ bilateral exato e diagnóstico de significância (`1% **`, `5% *`, `ns`).
  - **Parte B (`RF014`):** Estatísticas da regressão, Quadro Completo de ANOVA (`Regressão`, `Resíduo`, `Total` com $GL, SQ, MQ, F, p\text{-valor}$) e Tabela de Coeficientes ($a$ e $b$) com **IC a 95%**.
- **RF015 e RF016 — Gráficos SVG & Determinação do Estágio Crítico (`GraficosEstagioCriticoComponent` — Aba 6):**
  - **Parte A (`RF015`):** Banner científico de diagnóstico do Fator-Chave, barras horizontais de inclinação $b_i$ ($\sum b_i = 1.0000$), retas sobrepostas vs $K_{\text{total}}$ e curvas SVG de flutuação espacial de Varley & Gradwell ($k_x$ vs $K_{\text{total}}$ tracejado) com exportação PNG.
  - **Parte B (`RF016`):** Grade responsiva de gráficos SVG individuais de dispersão e reta ajustada ($\hat{k}_x = a + b K_{\text{total}}$) para todos os estágios + tabela comparativa consolidada.
- **RF017 e RF018 — Ranking Multi-Critério de Criticidade (`RankingCriticidadeComponent` — Aba 7):**
  - Pódio visual ($1^\circ, 2^\circ, 3^\circ$), recomendação dinâmica de MIP, tabela hierárquica com justificativa automática e alternância reativa entre os **4 critérios científicos** (`Podoler & Rogers bᵢ`, `MIₓ`, `1/Sₓ` e `R²/F`).

---

## Como Executar

### Opção 1 — Via Scripts Shell (Linux / macOS / Git Bash / WSL)
```bash
./start-backend.sh
# Em outro terminal:
./start-frontend.sh
```

### Opção 2 — Manual (Windows PowerShell / Terminal)
1. **Backend (NestJS — porta 3000):**
   ```powershell
   cd backend
   npm install
   npm run start
   ```
   > **Nota sobre o PostgreSQL:** O servidor conecta-se automaticamente ao banco configurado em `.env` (consulte `backend/.env.example`) e executa `script.sql` caso o esquema ainda não esteja inicializado. Se não houver instância PostgreSQL ativa na porta `5432`, um motor PostgreSQL compatível em memória (`pg-mem`) é ativado automaticamente com a carga integral do `script.sql`.

2. **Frontend (Angular 19 — porta 4200):**
   ```powershell
   cd frontend
   npm install
   npx ng serve --port 4200
   ```
3. Acesse no navegador: **http://localhost:4200**
