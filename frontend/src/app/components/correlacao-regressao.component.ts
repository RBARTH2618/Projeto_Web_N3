import { CommonModule } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import {
  AnovaRegressionResult,
  CorrelationPairCell,
} from '../life-table.models';
import { LifeTableService } from '../life-table.service';

@Component({
  selector: 'app-correlacao-regressao',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="space-y-5">
      <!-- PARTE A (RF013): MATRIZ DE CORRELAÇÃO DE PEARSON (r) E TESTE t DE STUDENT -->
      <div class="bg-white border border-stone-200 rounded-xl p-5 shadow-xs space-y-4">
        <div>
          <h2 class="text-lg font-serif font-bold text-stone-900">
            1. Matriz de Correlação de Pearson (k vs K total)
          </h2>
          <p class="text-xs text-stone-500">
            Coeficiente de correlação linear amostral (r) entre a mortalidade parcial de cada estágio (kₓ) e a mortalidade total acumulada (K total), acompanhado do teste t de Student bilateral (gl = n − 2).
          </p>
        </div>

        @if (lifeTableService.correlationMatrix(); as corr) {
          <div class="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
            <!-- Matriz Triangular Inferior de Pearson (CorrelationMatrix) -->
            <div class="xl:col-span-7 overflow-x-auto border border-stone-200 rounded-xl">
              <table class="corr-table w-full text-xs border-collapse">
                <thead>
                  <tr class="bg-[#f5f2eb] border-b border-stone-200 text-[10px] font-bold uppercase tracking-wider text-stone-600">
                    <th class="py-2.5 px-3 text-left">FASE</th>
                    @for (lbl of corr.labels; track lbl) {
                      <th class="py-2.5 px-2.5 text-right min-w-[72px]">
                        {{ lbl }}
                      </th>
                    }
                  </tr>
                </thead>
                <tbody class="divide-y divide-stone-200/70 font-mono text-[11px]">
                  @for (row of corr.matrix; track $index; let rIdx = $index) {
                    <tr
                      [ngClass]="
                        rIdx === corr.labels.length - 1
                          ? 'bg-amber-50/40 font-bold border-t-2 border-stone-300'
                          : 'hover:bg-stone-50/70'
                      "
                    >
                      <td class="py-2.5 px-3 font-sans font-bold text-stone-800">
                        {{ corr.labels[rIdx] }}
                      </td>
                      @for (cell of row; track $index; let cIdx = $index) {
                        <td
                          class="py-2.5 px-2.5 text-right transition"
                          [ngClass]="getCellClass(cell, rIdx, cIdx)"
                          [title]="
                            rIdx >= cIdx
                              ? cell.rowLabel +
                                ' × ' +
                                cell.colLabel +
                                ': r = ' +
                                (cell.r | number: '1.4-4') +
                                (rIdx !== cIdx
                                  ? ' | t = ' +
                                    (cell.tStat | number: '1.3-3') +
                                    ' | p = ' +
                                    (cell.pValue | number: '1.4-4')
                                  : '')
                              : ''
                          "
                        >
                          @if (rIdx >= cIdx) {
                            {{ cell.r | number: '1.4-4' }}
                          } @else {
                            <span class="text-stone-300">—</span>
                          }
                        </td>
                      }
                    </tr>
                  }
                </tbody>
              </table>
            </div>

            <!-- Tabela Resumo do Teste t de Student vs K total (TTestSummaryTable) -->
            <div class="xl:col-span-5 overflow-x-auto border border-stone-200 rounded-xl">
              <table class="data-table w-full text-xs border-collapse">
                <thead>
                  <tr class="bg-[#f5f2eb] border-b border-stone-200 text-[10px] font-bold uppercase tracking-wider text-stone-600">
                    <th class="py-2.5 px-3 text-left">FASE × K TOTAL</th>
                    <th class="py-2.5 px-2 text-right">r</th>
                    <th class="py-2.5 px-2 text-right">R²</th>
                    <th class="py-2.5 px-2 text-right">t CALC</th>
                    <th class="py-2.5 px-2 text-right">GL</th>
                    <th class="py-2.5 px-2 text-right">P-VALOR</th>
                    <th class="py-2.5 px-2.5 text-center">SIG.</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-stone-200/70 font-mono text-[11px]">
                  @for (c of corr.kTotalCorrelations; track c.colLabel; let idx = $index) {
                    <tr
                      class="hover:bg-stone-50 transition cursor-pointer"
                      (click)="selectStage(idx)"
                    >
                      <td class="py-2.5 px-3 font-sans font-bold text-stone-800">
                        {{ c.colLabel }}
                      </td>
                      <td
                        class="py-2.5 px-2 text-right font-bold"
                        [ngClass]="
                          c.r >= 0.5
                            ? 'text-emerald-800'
                            : c.r < 0
                              ? 'text-red-700'
                              : 'text-stone-700'
                        "
                      >
                        {{ c.r | number: '1.4-4' }}
                      </td>
                      <td class="py-2.5 px-2 text-right text-stone-700">
                        {{ c.r * c.r | number: '1.4-4' }}
                      </td>
                      <td class="py-2.5 px-2 text-right text-stone-700">
                        {{ c.tStat | number: '1.3-3' }}
                      </td>
                      <td class="py-2.5 px-2 text-right text-stone-500">
                        {{ c.df }}
                      </td>
                      <td class="py-2.5 px-2 text-right text-stone-800 font-semibold">
                        {{ c.pValue | number: '1.4-4' }}
                      </td>
                      <td class="py-2.5 px-2.5 text-center font-sans">
                        <span
                          class="px-2 py-0.5 rounded-full text-[10px] font-bold"
                          [ngClass]="getSigBadgeClass(c.significance)"
                        >
                          {{ getSigLabel(c.significance) }}
                        </span>
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          </div>
        }
      </div>

      <!-- PARTE B (RF014): ANOVA COMPLETA DA REGRESSÃO LINEAR SIMPLES POR ESTÁGIO -->
      <div class="bg-white border border-stone-200 rounded-xl p-5 shadow-xs space-y-5">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 class="text-lg font-serif font-bold text-stone-900">
              Resumo das Regressões Lineares (Formato Excel ANOVA)
            </h2>
            <p class="text-xs text-stone-500">
              Equação: k(Fase) = Interseção (a) + Inclinação (b) × K total — Método de Podoler & Rogers (1975)
            </p>
          </div>

          <!-- Abas Seletoras de Estágio Imaturo (StageAnovaTabs - Figura 17) -->
          <div class="flex flex-wrap items-center gap-1.5">
            <span class="text-xs font-semibold text-stone-500 mr-1">Fase detalhada:</span>
            @for (item of lifeTableService.anovaResults(); track item.stageIndex) {
              <button
                type="button"
                (click)="selectStage(item.stageIndex)"
                class="plot-tab px-3 py-1.5 text-xs font-bold rounded-lg border transition"
                [ngClass]="
                  activeStageIdx() === item.stageIndex
                    ? 'bg-stone-900 text-white border-stone-900 shadow-xs'
                    : 'bg-stone-50 text-stone-700 border-stone-200 hover:bg-stone-100'
                "
              >
                {{ item.code }}
              </button>
            }
          </div>
        </div>

        @if (selectedAnova(); as anova) {
          <!-- Grid Superior: Estatísticas da Regressão + Quadro de ANOVA -->
          <div class="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <!-- 1. Estatísticas da Regressão -->
            <div class="lg:col-span-5 bg-[#faf8f4] border border-stone-200 rounded-xl p-4 space-y-3">
              <div class="flex items-center justify-between border-b border-stone-200 pb-2">
                <h3 class="text-xs font-bold text-stone-900">
                  Estatística de Regressão — {{ anova.stageName }}
                </h3>
                <span
                  class="px-2 py-0.5 rounded-full text-[10px] font-bold"
                  [ngClass]="getSigBadgeClass(anova.significance)"
                >
                  {{ getSigFullText(anova.significance) }}
                </span>
              </div>

              <div class="divide-y divide-stone-200/80 text-xs">
                <div class="py-2 flex items-center justify-between">
                  <span class="text-stone-600">R múltiplo</span>
                  <strong class="font-mono text-stone-900">{{ anova.multipleR | number: '1.4-4' }}</strong>
                </div>
                <div class="py-2 flex items-center justify-between">
                  <span class="text-stone-600">R-Quadrado (R²)</span>
                  <strong class="font-mono text-amber-900">{{ anova.rSquared | number: '1.4-4' }}</strong>
                </div>
                <div class="py-2 flex items-center justify-between">
                  <span class="text-stone-600">R-quadrado ajustado</span>
                  <strong class="font-mono text-stone-900">{{ anova.adjRSquared | number: '1.4-4' }}</strong>
                </div>
                <div class="py-2 flex items-center justify-between">
                  <span class="text-stone-600">Erro padrão da estimativa</span>
                  <strong class="font-mono text-stone-900">{{ anova.standardError | number: '1.4-4' }}</strong>
                </div>
                <div class="py-2 flex items-center justify-between">
                  <span class="text-stone-600">Observações (n talhões)</span>
                  <strong class="font-mono text-stone-900">{{ anova.n }}</strong>
                </div>
              </div>

              <div class="pt-2 border-t border-stone-200 text-[11px] font-mono text-emerald-900 bg-white p-2.5 rounded-lg border border-stone-200/80">
                Equação ajustada: k̂({{ anova.code }}) =
                {{ anova.intercept.coef | number: '1.4-4' }}
                {{ anova.slope.coef >= 0 ? '+' : '−' }}
                {{ absVal(anova.slope.coef) | number: '1.4-4' }} · K_total
              </div>
            </div>

            <!-- 2. Quadro de Análise de Variância (AnovaTable) -->
            <div class="lg:col-span-7 bg-[#faf8f4] border border-stone-200 rounded-xl p-4 space-y-3">
              <div class="border-b border-stone-200 pb-2">
                <h3 class="text-xs font-bold text-stone-900">ANOVA</h3>
              </div>

              <div class="overflow-x-auto bg-white border border-stone-200 rounded-lg">
                <table class="data-table w-full text-xs border-collapse">
                  <thead>
                    <tr class="bg-stone-100/90 border-b border-stone-200 text-[10px] font-bold uppercase tracking-wider text-stone-500">
                      <th class="py-2.5 px-3 text-left">FONTE</th>
                      <th class="py-2.5 px-2.5 text-right">GL</th>
                      <th class="py-2.5 px-2.5 text-right">SQ</th>
                      <th class="py-2.5 px-2.5 text-right">MQ</th>
                      <th class="py-2.5 px-2.5 text-right">F</th>
                      <th class="py-2.5 px-3 text-right">P-VALOR</th>
                    </tr>
                  </thead>
                  <tbody class="divide-y divide-stone-200/70 font-mono text-[11px]">
                    <tr class="hover:bg-stone-50">
                      <td class="py-2.5 px-3 font-sans font-semibold text-stone-800">
                        Regressão
                      </td>
                      <td class="py-2.5 px-2.5 text-right text-stone-700">
                        {{ anova.dfRegression }}
                      </td>
                      <td class="py-2.5 px-2.5 text-right text-stone-800">
                        {{ anova.ssRegression | number: '1.4-4' }}
                      </td>
                      <td class="py-2.5 px-2.5 text-right text-stone-800">
                        {{ anova.msRegression | number: '1.4-4' }}
                      </td>
                      <td class="py-2.5 px-2.5 text-right font-bold text-amber-900">
                        {{ anova.fStat | number: '1.2-2' }}
                      </td>
                      <td
                        class="py-2.5 px-3 text-right font-bold"
                        [ngClass]="
                          anova.pValue < 0.05 ? 'text-emerald-800' : 'text-stone-600'
                        "
                      >
                        {{ anova.pValue | number: '1.4-4' }}
                      </td>
                    </tr>

                    <tr class="hover:bg-stone-50">
                      <td class="py-2.5 px-3 font-sans font-semibold text-stone-800">
                        Resíduo
                      </td>
                      <td class="py-2.5 px-2.5 text-right text-stone-700">
                        {{ anova.dfResidual }}
                      </td>
                      <td class="py-2.5 px-2.5 text-right text-stone-800">
                        {{ anova.ssResidual | number: '1.4-4' }}
                      </td>
                      <td class="py-2.5 px-2.5 text-right text-stone-800">
                        {{ anova.msResidual | number: '1.4-4' }}
                      </td>
                      <td class="py-2.5 px-2.5 text-right text-stone-400">—</td>
                      <td class="py-2.5 px-3 text-right text-stone-400">—</td>
                    </tr>

                    <tr class="bg-stone-50 font-bold">
                      <td class="py-2.5 px-3 font-sans text-stone-900">Total</td>
                      <td class="py-2.5 px-2.5 text-right text-stone-900">
                        {{ anova.dfTotal }}
                      </td>
                      <td class="py-2.5 px-2.5 text-right text-stone-900">
                        {{ anova.ssTotal | number: '1.4-4' }}
                      </td>
                      <td class="py-2.5 px-2.5 text-right text-stone-400">—</td>
                      <td class="py-2.5 px-2.5 text-right text-stone-400">—</td>
                      <td class="py-2.5 px-3 text-right text-stone-400">—</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          <!-- 3. Tabela de Coeficientes da Reta de Regressão com IC a 95% (CoefficientsTable) -->
          <div class="bg-[#faf8f4] border border-stone-200 rounded-xl p-4 space-y-3">
            <h3 class="text-xs font-bold text-stone-900">
              Coeficientes da Reta de Regressão (Intervalo de Confiança a 95%)
            </h3>

            <div class="overflow-x-auto bg-white border border-stone-200 rounded-lg">
              <table class="data-table w-full text-xs border-collapse">
                <thead>
                  <tr class="bg-stone-100/90 border-b border-stone-200 text-[10px] font-bold uppercase tracking-wider text-stone-500">
                    <th class="py-2.5 px-3 text-left">VARIÁVEL</th>
                    <th class="py-2.5 px-2.5 text-right">COEFICIENTE (B)</th>
                    <th class="py-2.5 px-2.5 text-right">ERRO PADRÃO</th>
                    <th class="py-2.5 px-2.5 text-right">STAT T</th>
                    <th class="py-2.5 px-2.5 text-right">VALOR-P</th>
                    <th class="py-2.5 px-2.5 text-right">IC 95% INFERIOR</th>
                    <th class="py-2.5 px-3 text-right">IC 95% SUPERIOR</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-stone-200/70 font-mono text-[11px]">
                  <tr class="hover:bg-stone-50">
                    <td class="py-2.5 px-3 font-sans font-semibold text-stone-800">
                      Interseção (a)
                    </td>
                    <td class="py-2.5 px-2.5 text-right font-semibold text-stone-800">
                      {{ anova.intercept.coef | number: '1.4-4' }}
                    </td>
                    <td class="py-2.5 px-2.5 text-right text-stone-600">
                      {{ anova.intercept.se | number: '1.4-4' }}
                    </td>
                    <td class="py-2.5 px-2.5 text-right text-stone-700">
                      {{ anova.intercept.tStat | number: '1.2-2' }}
                    </td>
                    <td class="py-2.5 px-2.5 text-right text-stone-700">
                      {{ anova.intercept.pValue | number: '1.4-4' }}
                    </td>
                    <td class="py-2.5 px-2.5 text-right text-stone-600">
                      {{ anova.intercept.ci95Low | number: '1.4-4' }}
                    </td>
                    <td class="py-2.5 px-3 text-right text-stone-600">
                      {{ anova.intercept.ci95High | number: '1.4-4' }}
                    </td>
                  </tr>

                  <tr class="bg-amber-50/40 hover:bg-amber-50/70 font-bold">
                    <td class="py-2.5 px-3 font-sans text-stone-900">
                      K total (Slope b)
                    </td>
                    <td class="py-2.5 px-2.5 text-right text-amber-900">
                      {{ anova.slope.coef | number: '1.4-4' }}
                    </td>
                    <td class="py-2.5 px-2.5 text-right text-stone-700">
                      {{ anova.slope.se | number: '1.4-4' }}
                    </td>
                    <td class="py-2.5 px-2.5 text-right text-stone-900">
                      {{ anova.slope.tStat | number: '1.2-2' }}
                    </td>
                    <td
                      class="py-2.5 px-2.5 text-right"
                      [ngClass]="
                        anova.slope.pValue < 0.05 ? 'text-emerald-800' : 'text-stone-700'
                      "
                    >
                      {{ anova.slope.pValue | number: '1.4-4' }}
                    </td>
                    <td class="py-2.5 px-2.5 text-right text-amber-950">
                      {{ anova.slope.ci95Low | number: '1.4-4' }}
                    </td>
                    <td class="py-2.5 px-3 text-right text-amber-950">
                      {{ anova.slope.ci95High | number: '1.4-4' }}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        }
      </div>
    </div>
  `,
})
export class CorrelacaoRegressaoComponent {
  public readonly lifeTableService = inject(LifeTableService);
  public readonly selectedStageIndex = signal<number>(0);

  public readonly activeStageIdx = computed<number>(() => {
    const list = this.lifeTableService.anovaResults();
    const idx = this.selectedStageIndex();
    return idx >= 0 && idx < list.length ? idx : 0;
  });

  public readonly selectedAnova = computed<AnovaRegressionResult | null>(() => {
    const list = this.lifeTableService.anovaResults();
    return list[this.activeStageIdx()] ?? list[0] ?? null;
  });

  public selectStage(idx: number): void {
    this.selectedStageIndex.set(idx);
  }

  public absVal(v: number): number {
    return Math.abs(v);
  }

  public getCellClass(
    cell: CorrelationPairCell,
    rIdx: number,
    cIdx: number,
  ): string {
    if (rIdx < cIdx) return 'bg-stone-50/40';
    if (rIdx === cIdx) return 'bg-sky-50/70 text-sky-900 font-bold';
    if (cell.r >= 0.6) return 'bg-emerald-50/80 text-emerald-900 font-bold';
    if (cell.r >= 0.3) return 'bg-emerald-50/40 text-emerald-800 font-semibold';
    if (cell.r <= -0.3) return 'bg-red-50/70 text-red-800 font-semibold';
    return 'text-stone-600';
  }

  public getSigBadgeClass(sig: '**' | '*' | 'ns'): string {
    if (sig === '**') return 'bg-emerald-800 text-white';
    if (sig === '*') return 'bg-amber-700 text-white';
    return 'bg-stone-200 text-stone-600';
  }

  public getSigLabel(sig: '**' | '*' | 'ns'): string {
    if (sig === '**') return '1% **';
    if (sig === '*') return '5% *';
    return 'ns';
  }

  public getSigFullText(sig: '**' | '*' | 'ns'): string {
    if (sig === '**') return 'Significativo 1% (**)';
    if (sig === '*') return 'Significativo 5% (*)';
    return 'Não significativo (ns)';
  }
}
