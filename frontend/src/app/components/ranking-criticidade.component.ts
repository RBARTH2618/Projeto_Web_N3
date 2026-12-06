import { CommonModule } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import {
  CriticalStageComparison,
  RankingCriterion,
} from '../life-table.models';
import { LifeTableService } from '../life-table.service';

export interface RankedStageView extends CriticalStageComparison {
  rank: number;
  relativeScorePct: number;
  roleBadge: string;
  justification: string;
}

@Component({
  selector: 'app-ranking-criticidade',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="space-y-5">
      <div class="bg-white border border-stone-200 rounded-xl p-5 shadow-xs space-y-5">
        <!-- Cabeçalho + Selo do Fator-Chave Populacional (Figura 20) -->
        <div class="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 class="text-lg font-serif font-bold text-stone-900">
              7. Ranking de Criticidade dos Estágios de Desenvolvimento
            </h2>
            <p class="text-xs text-stone-500 max-w-2xl">
              Hierarquização formal de todas as fases ontogenéticas de acordo com sua contribuição para a regulação da mortalidade total da população (Podoler & Rogers, 1975; Pereira et al., 2018; Naranjo & Ellsworth, 2005).
            </p>
          </div>

          @if (podolerWinner(); as keyStage) {
            <div class="px-4 py-2.5 rounded-xl bg-amber-50 border border-amber-300 text-right">
              <div class="text-[9px] font-bold uppercase tracking-widest text-amber-800">
                FATOR-CHAVE POPULACIONAL
              </div>
              <div class="text-sm font-serif font-bold text-stone-900">
                {{ keyStage.stageName }}
              </div>
              <div class="text-[11px] font-mono font-bold text-amber-900">
                b = {{ keyStage.slopeB | number: '1.3-3' }} (p = {{ keyStage.pValue | number: '1.3-3' }})
              </div>
            </div>
          }
        </div>

        <!-- SELETOR MULTI-CRITÉRIO DE ORDENAÇÃO CIENTÍFICA (CriteriaSelector - RF018) -->
        <div class="space-y-2.5">
          <div class="text-[11px] font-bold uppercase tracking-wider text-stone-500">
            Critério de ordenação científica (4 metodologias):
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            @for (crit of criteriaOptions; track crit.id) {
              <button
                type="button"
                (click)="selectCriterion(crit.id)"
                class="criterion-card p-3 rounded-xl border text-left transition flex flex-col justify-between"
                [ngClass]="
                  selectedCriterion() === crit.id
                    ? 'bg-stone-900 text-white border-stone-900 shadow-sm'
                    : 'bg-stone-50 text-stone-700 border-stone-200 hover:bg-stone-100'
                "
              >
                <div class="text-xs font-bold leading-snug">
                  {{ crit.title }}
                </div>
                <div
                  class="text-[10px] mt-1"
                  [ngClass]="
                    selectedCriterion() === crit.id
                      ? 'text-amber-300'
                      : 'text-stone-500'
                  "
                >
                  {{ crit.subtitle }}
                </div>
              </button>
            }
          </div>

          <!-- Nota Metodológica + Recomendação Dinâmica de MIP (MipRecommendation - RF018) -->
          <div class="recommendation-box p-3.5 rounded-xl bg-[#faf6ec] border border-amber-200/90 text-xs text-stone-700 space-y-1">
            <div class="font-bold text-amber-950">
              {{ activeCriterionDescription() }}
            </div>
            <p class="text-[11px] text-stone-600 leading-relaxed">
              <strong>Recomendação Técnica de MIP:</strong> {{ mipRecommendationText() }}
            </p>
          </div>
        </div>

        <!-- PÓDIO VISUAL DOS ESTÁGIOS MAIS CRÍTICOS (PodiumCards - RF017, Figura 20 e 21) -->
        <div class="podium-grid grid grid-cols-1 md:grid-cols-3 gap-4">
          @for (st of rankedStages(); track st.stageIndex) {
            <div
              class="rounded-xl p-4 border transition flex flex-col justify-between space-y-3"
              [ngClass]="
                st.rank === 1
                  ? 'bg-[#fffdf7] border-2 border-amber-500 shadow-sm'
                  : st.rank <= 3
                    ? 'bg-white border-stone-300 shadow-2xs'
                    : 'bg-stone-50/60 border-stone-200'
              "
            >
              <!-- Cabeçalho do Card de Ranking -->
              <div class="space-y-2">
                <div class="flex items-start justify-between gap-2">
                  <div class="flex items-center gap-2.5">
                    <div
                      class="px-2.5 py-1 rounded-lg text-center font-mono font-bold text-xs"
                      [ngClass]="
                        st.rank === 1
                          ? 'bg-amber-600 text-white'
                          : st.rank === 2
                            ? 'bg-stone-700 text-white'
                            : st.rank === 3
                              ? 'bg-amber-900/80 text-amber-50'
                              : 'bg-stone-200 text-stone-700'
                      "
                    >
                      {{ st.rank | number: '2.0-0' }}º LUGAR
                    </div>
                    <div>
                      <div class="font-serif font-bold text-sm text-stone-900">
                        {{ st.stageName }}
                      </div>
                      <div class="text-[10px] font-semibold text-stone-500">
                        {{ st.roleBadge }}
                      </div>
                    </div>
                  </div>
                </div>

                <!-- Barra de Impacto Relativo (0 a 100%) -->
                <div class="space-y-1 pt-1">
                  <div class="flex items-center justify-between text-[10px] font-bold text-stone-500">
                    <span>Impacto Relativo</span>
                    <span class="font-mono text-stone-900">{{ st.relativeScorePct | number: '1.0-0' }}%</span>
                  </div>
                  <div class="w-full h-2 rounded-full bg-stone-200 overflow-hidden">
                    <div
                      class="h-full rounded-full transition-all"
                      [ngClass]="
                        st.rank === 1
                          ? 'bg-amber-600'
                          : st.rank <= 3
                            ? 'bg-emerald-700'
                            : 'bg-stone-400'
                      "
                      [style.width.%]="st.relativeScorePct"
                    ></div>
                  </div>
                </div>
              </div>

              <!-- Grade de 6 Indicadores Técnicos por Card (Figura 20) -->
              <div class="grid grid-cols-3 gap-2 pt-2 border-t border-stone-200/70 text-[10px]">
                <div>
                  <div class="uppercase text-stone-400 font-bold text-[9px]">INCLINAÇÃO (B)</div>
                  <div class="font-mono font-bold text-xs text-stone-900">
                    {{ st.slopeB | number: '1.3-3' }}
                  </div>
                  <div class="font-mono text-[9px] text-stone-400">
                    IC95%: {{ st.slopeCiLow | number: '1.2-2' }} a {{ st.slopeCiHigh | number: '1.2-2' }}
                  </div>
                </div>

                <div>
                  <div class="uppercase text-stone-400 font-bold text-[9px]">SIGNIFICÂNCIA (P)</div>
                  <div
                    class="font-mono font-bold text-xs"
                    [ngClass]="st.pValue < 0.05 ? 'text-emerald-800' : 'text-stone-600'"
                  >
                    {{ st.pValue | number: '1.4-4' }} ({{ st.significance }})
                  </div>
                  <div class="font-mono text-[9px] text-stone-400">
                    r = {{ st.r | number: '1.3-3' }}
                  </div>
                </div>

                <div>
                  <div class="uppercase text-stone-400 font-bold text-[9px]">R² (AJUSTE)</div>
                  <div class="font-mono font-bold text-xs text-stone-900">
                    {{ st.rSquared * 100 | number: '1.1-1' }}%
                  </div>
                  <div class="text-[9px] text-stone-400">
                    F = {{ st.fStat | number: '1.2-2' }}
                  </div>
                </div>

                <div>
                  <div class="uppercase text-stone-400 font-bold text-[9px]">MORT. INDISP.</div>
                  <div class="font-mono font-bold text-xs text-amber-900">
                    {{ st.mixPct | number: '1.2-2' }}%
                  </div>
                  <div class="text-[9px] text-stone-400">
                    MI = {{ st.mixAbs | number: '1.1-1' }}
                  </div>
                </div>

                <div>
                  <div class="uppercase text-stone-400 font-bold text-[9px]">AUMENTO POP.</div>
                  <div class="font-mono font-bold text-xs text-emerald-800">
                    +{{ st.potentialIncreasePct | number: '1.1-1' }}%
                  </div>
                  <div class="text-[9px] text-stone-400">
                    1/Sₓ = {{ st.potentialFactor | number: '1.2-2' }}×
                  </div>
                </div>

                <div>
                  <div class="uppercase text-stone-400 font-bold text-[9px]">K MÉDIO (± EP)</div>
                  <div class="font-mono font-bold text-xs text-stone-900">
                    {{ st.kxMean | number: '1.4-4' }}
                  </div>
                  <div class="font-mono text-[9px] text-stone-400">
                    ± {{ st.kxSe | number: '1.4-4' }}
                  </div>
                </div>
              </div>
            </div>
          }
        </div>
      </div>

      <!-- TABELA COMPLETA DE CLASSIFICAÇÃO HIERÁRQUICA COM JUSTIFICATIVA TÉCNICA (RankingTable - RF017) -->
      <div class="bg-white border border-stone-200 rounded-xl p-5 shadow-xs space-y-4">
        <div>
          <h3 class="text-sm font-serif font-bold text-stone-900">
            Tabela Completa de Classificação Hierárquica & Diagnóstico Agronômico
          </h3>
          <p class="text-xs text-stone-500">
            Visão executiva consolidada do estágio mais crítico (1º lugar) ao menos crítico, reunindo parâmetros demográficos, regressão e recomendação de manejo.
          </p>
        </div>

        <div class="overflow-x-auto border border-stone-200 rounded-xl">
          <table class="data-table w-full text-xs border-collapse">
            <thead>
              <tr class="bg-[#f5f2eb] border-b border-stone-200 text-[10px] font-bold uppercase tracking-wider text-stone-600">
                <th class="py-2.5 px-3 text-left">POS.</th>
                <th class="py-2.5 px-3 text-left">FASE FENOLÓGICA</th>
                <th class="py-2.5 px-2 text-right">SCORE</th>
                <th class="py-2.5 px-2 text-right">SLOPE bᵢ</th>
                <th class="py-2.5 px-2 text-right">PEARSON r</th>
                <th class="py-2.5 px-2 text-right">R²</th>
                <th class="py-2.5 px-2 text-right">MIₓ (%)</th>
                <th class="py-2.5 px-2 text-right">100qₓ (%)</th>
                <th class="py-2.5 px-2 text-right">1 / Sₓ</th>
                <th class="py-2.5 px-3 text-left min-w-[250px]">JUSTIFICATIVA TÉCNICA AUTOMÁTICA</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-stone-200/70 font-mono text-[11px]">
              @for (st of rankedStages(); track st.stageIndex) {
                <tr
                  [ngClass]="
                    st.rank === 1
                      ? 'bg-amber-50/70 hover:bg-amber-100/50'
                      : 'hover:bg-stone-50'
                  "
                >
                  <td class="py-2.5 px-3 font-sans font-bold text-stone-900">
                    {{ st.rank }}º
                  </td>
                  <td class="py-2.5 px-3 font-sans font-bold text-stone-900">
                    {{ st.stageName }}
                  </td>
                  <td class="py-2.5 px-2 text-right font-bold text-amber-900">
                    {{ st.relativeScorePct | number: '1.0-0' }}%
                  </td>
                  <td class="py-2.5 px-2 text-right font-semibold text-stone-800">
                    {{ st.slopeB | number: '1.4-4' }}
                  </td>
                  <td class="py-2.5 px-2 text-right text-stone-700">
                    {{ st.r | number: '1.4-4' }}
                  </td>
                  <td class="py-2.5 px-2 text-right text-stone-700">
                    {{ st.rSquared | number: '1.4-4' }}
                  </td>
                  <td class="py-2.5 px-2 text-right font-semibold text-amber-800">
                    {{ st.mixPct | number: '1.2-2' }}%
                  </td>
                  <td class="py-2.5 px-2 text-right text-emerald-800">
                    {{ st.qx100Mean | number: '1.2-2' }}%
                  </td>
                  <td class="py-2.5 px-2 text-right text-stone-700">
                    {{ st.potentialFactor | number: '1.2-2' }}×
                  </td>
                  <td class="py-2.5 px-3 font-sans text-[11px] text-stone-600 leading-snug">
                    {{ st.justification }}
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `,
})
export class RankingCriticidadeComponent {
  public readonly lifeTableService = inject(LifeTableService);
  public readonly selectedCriterion = signal<RankingCriterion>('podoler');

  public readonly criteriaOptions: {
    id: RankingCriterion;
    title: string;
    subtitle: string;
  }[] = [
    {
      id: 'podoler',
      title: '1. Podoler & Rogers (bᵢ) + Varley & Gradwell (r)',
      subtitle: 'Maior inclinação bᵢ significativa (p < 0.05)',
    },
    {
      id: 'mi',
      title: '2. Maior Mortalidade Indispensável (MIₓ)',
      subtitle: 'Mortalidade líquida insubstituível (%MIₓ)',
    },
    {
      id: 'potencial',
      title: '3. Potencial de Aumento Populacional (1/Sₓ)',
      subtitle: 'Multiplicador de sobrevivência e 100qₓ',
    },
    {
      id: 'r2',
      title: '4. Maior Coeficiente de Determinação (R² / F)',
      subtitle: 'Variância explicada na ANOVA da regressão',
    },
  ];

  public readonly podolerWinner = computed<CriticalStageComparison | null>(
    () => this.lifeTableService.criticalStageAnalysis().criticalStage,
  );

  public readonly rankedStages = computed<RankedStageView[]>(() => {
    const base = [...this.lifeTableService.criticalStageAnalysis().items];
    const crit = this.selectedCriterion();

    base.sort((a, b) => {
      if (crit === 'podoler') {
        const aSig = a.pValue < 0.05 && a.slopeB > 0 ? 1 : 0;
        const bSig = b.pValue < 0.05 && b.slopeB > 0 ? 1 : 0;
        if (bSig !== aSig) return bSig - aSig;
        if (Math.abs(b.slopeB - a.slopeB) > 1e-6) return b.slopeB - a.slopeB;
        return b.r - a.r;
      }
      if (crit === 'mi') {
        return b.mixPct - a.mixPct;
      }
      if (crit === 'potencial') {
        if (Math.abs(b.potentialFactor - a.potentialFactor) > 1e-6) {
          return b.potentialFactor - a.potentialFactor;
        }
        return b.qx100Mean - a.qx100Mean;
      }
      // crit === 'r2'
      if (Math.abs(b.rSquared - a.rSquared) > 1e-6) {
        return b.rSquared - a.rSquared;
      }
      return b.fStat - a.fStat;
    });

    const metricValues = base.map((item) => this.extractMetric(item, crit));
    const maxMetric = Math.max(1e-6, ...metricValues);

    return base.map((item, idx) => {
      const rank = idx + 1;
      const val = Math.max(0, this.extractMetric(item, crit));
      const relativeScorePct =
        maxMetric > 1e-6 ? Math.min(100, Math.round((val / maxMetric) * 100)) : 0;

      const roleBadge =
        rank === 1
          ? 'Estágio Crítico Principal (Fator-Chave)'
          : item.pValue < 0.05 && item.slopeB > 0
            ? 'Fator Secundário Significativo'
            : 'Mortalidade Estável / Complementar';

      const justification = this.buildJustification(item, rank, crit);

      return {
        ...item,
        rank,
        relativeScorePct,
        roleBadge,
        justification,
      };
    });
  });

  public readonly activeCriterionDescription = computed<string>(() => {
    const c = this.selectedCriterion();
    if (c === 'podoler') {
      return 'Método Podoler & Rogers (1975) e Varley & Gradwell (1960): Prioriza estágios com regressão linear estatisticamente significativa (p < 0.05) e maior coeficiente angular positivo (bᵢ).';
    }
    if (c === 'mi') {
      return 'Método da Mortalidade Indispensável (Southwood, 1978; Pereira et al., 2018): Ordena os estágios pela fração líquida de mortalidade (%MIₓ) que não seria compensada pelas fases posteriores.';
    }
    if (c === 'potencial') {
      return 'Método do Potencial de Aumento Populacional (1/Sₓ e 100qₓ): Mede quantas vezes a população adulta final cresceria caso os agentes naturais de mortalidade da fase deixassem de atuar.';
    }
    return 'Método do Poder Explicativo (R² e Estatística F da ANOVA): Hierarquiza as fases pela proporção da variância total de K explicada linearmente pelo estágio.';
  });

  public readonly mipRecommendationText = computed<string>(() => {
    const list = this.rankedStages();
    const first = list[0];
    const second = list[1];
    if (!first) {
      return 'Adicione dados de coleta para gerar a recomendação fitossanitária.';
    }
    if (!second) {
      return `Priorizar monitoramento e controle seletivo em ${first.stageName}.`;
    }
    return `Direcionar o monitoramento amostral e priorizar controle biológico/seletivo sobre ${first.stageName} (1º colocado — b = ${first.slopeB.toFixed(3)}, MI = ${first.mixPct.toFixed(1)}%) e janela complementar em ${second.stageName} (2º colocado — b = ${second.slopeB.toFixed(3)}, MI = ${second.mixPct.toFixed(1)}%), preservando inimigos naturais.`;
  });

  public selectCriterion(c: RankingCriterion): void {
    this.selectedCriterion.set(c);
  }

  private extractMetric(
    item: CriticalStageComparison,
    crit: RankingCriterion,
  ): number {
    if (crit === 'podoler') return Math.max(0, item.slopeB);
    if (crit === 'mi') return Math.max(0, item.mixPct);
    if (crit === 'potencial') return Math.max(0, item.potentialIncreasePct);
    return Math.max(0, item.rSquared);
  }

  private buildJustification(
    item: CriticalStageComparison,
    rank: number,
    crit: RankingCriterion,
  ): string {
    if (crit === 'podoler') {
      if (rank === 1 && item.pValue < 0.05) {
        return `Fator-chave regulador: maior inclinação positiva significativa (b = ${item.slopeB.toFixed(3)}, p = ${item.pValue.toFixed(4)}).`;
      }
      if (item.pValue < 0.05) {
        return `Contribuição regulatória significativa para K total (b = ${item.slopeB.toFixed(3)}, r = ${item.r.toFixed(3)}).`;
      }
      return `Variação independente ou estável frente a K total (p = ${item.pValue.toFixed(4)} ns).`;
    }
    if (crit === 'mi') {
      return `Suprime ${item.mixPct.toFixed(2)}% da coorte inicial de forma insubstituível (${item.mixAbs.toFixed(1)} ind./1.000 ovos).`;
    }
    if (crit === 'potencial') {
      return `Sem mortalidade nesta fase (${item.qx100Mean.toFixed(1)}%), a população adulta subiria +${item.potentialIncreasePct.toFixed(1)}% (${item.potentialFactor.toFixed(2)}×).`;
    }
    return `Explica ${(item.rSquared * 100).toFixed(1)}% da variância de K total (ANOVA F = ${item.fStat.toFixed(2)}, p = ${item.pValue.toFixed(4)}).`;
  }
}
