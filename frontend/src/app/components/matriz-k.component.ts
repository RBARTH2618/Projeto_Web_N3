import { CommonModule } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
import { KStageSummaryStat } from '../life-table.models';
import { LifeTableService } from '../life-table.service';

@Component({
  selector: 'app-matriz-k',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="space-y-5">
      <div class="bg-white border border-stone-200 rounded-xl p-5 shadow-xs space-y-4">
        <!-- Cabeçalho da Aba 4 (RF012 - Figura 15) -->
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 class="text-lg font-serif font-bold text-stone-900">
              4. Valores de k por Fase e K total (Aba FASE DE MORTALIDADE)
            </h2>
            <p class="text-xs text-stone-500">
              Mortalidade parcial logarítmica (kₓ = log₁₀ Lₓ − log₁₀ Lₓ₊₁) de cada estágio e mortalidade acumulada (K total = ∑ kₓ) para cada um dos talhões.
            </p>
          </div>
          <span class="px-3 py-1 rounded-full text-[11px] font-bold bg-amber-50 text-amber-900 border border-amber-200">
            Tabela Padronizada
          </span>
        </div>

        @if (lifeTableService.kSummaryStats(); as kMat) {
          <!-- MATRIZ DE K E K TOTAL POR TALHÃO (KMatrixTable) -->
          <div class="overflow-x-auto border border-stone-200 rounded-xl">
            <table class="data-table w-full text-xs border-collapse">
              <thead>
                <tr class="bg-[#f5f2eb] border-b border-stone-200 text-[10px] font-bold uppercase tracking-wider text-stone-600">
                  <th class="py-2.5 px-3 text-left min-w-[130px]">TALHÃO</th>
                  @for (st of kMat.stageStats; track st.stageIndex) {
                    <th class="py-2.5 px-2.5 text-right min-w-[92px]" [title]="st.stageName">
                      {{ st.code }}
                    </th>
                  }
                  <th class="py-2.5 px-3 text-right bg-amber-50/70 text-amber-950 min-w-[105px]">
                    K TOTAL
                  </th>
                  <th class="py-2.5 px-3 text-right bg-stone-100/80 text-stone-700 min-w-[135px]">
                    MORTALIDADE TOTAL (%)
                  </th>
                </tr>
              </thead>

              <tbody class="divide-y divide-stone-200/70 font-mono text-[11px]">
                @for (row of kMat.plotRows; track row.plotNumber) {
                  <tr class="hover:bg-stone-50/80 transition">
                    <td class="py-2.5 px-3 font-sans font-bold text-stone-800">
                      {{ row.plotName }}
                    </td>

                    @for (val of row.kValues; track $index; let cIdx = $index) {
                      <td
                        class="py-2.5 px-2.5 text-right transition"
                        [ngClass]="
                          row.maxStageIndex === cIdx
                            ? 'bg-amber-100/70 text-amber-950 font-bold'
                            : 'text-stone-700'
                        "
                        [title]="
                          row.maxStageIndex === cIdx
                            ? 'Maior k parcial do ' + row.plotName
                            : ''
                        "
                      >
                        {{ val | number: '1.4-4' }}
                      </td>
                    }

                    <td class="py-2.5 px-3 text-right font-bold text-amber-900 bg-amber-50/40">
                      {{ row.kTotal | number: '1.4-4' }}
                    </td>
                    <td class="py-2.5 px-3 text-right font-semibold text-stone-700 bg-stone-50/40">
                      {{ row.mortalityPct | number: '1.2-2' }}%
                    </td>
                  </tr>
                }
              </tbody>

              <!-- RODAPÉ ESTATÍSTICO COM 5 LINHAS (StatsFooterRows: Soma, Média, DP, EP e % K_total) -->
              <tfoot class="border-t-2 border-stone-300 font-mono text-[11px]">
                <!-- 1. Soma -->
                <tr class="summary-row bg-[#faf8f4] border-b border-stone-200">
                  <td class="py-2 px-3 font-sans font-bold text-stone-700">
                    Soma (∑)
                  </td>
                  @for (st of kMat.stageStats; track st.stageIndex) {
                    <td class="py-2 px-2.5 text-right font-semibold text-stone-800">
                      {{ st.sum | number: '1.4-4' }}
                    </td>
                  }
                  <td class="py-2 px-3 text-right font-bold text-amber-900 bg-amber-50/50">
                    {{ kMat.kTotalSum | number: '1.4-4' }}
                  </td>
                  <td class="py-2 px-3 text-right text-stone-400">—</td>
                </tr>

                <!-- 2. Média -->
                <tr class="summary-row bg-[#f5f2eb] border-b border-stone-200">
                  <td class="py-2 px-3 font-sans font-bold text-stone-900">
                    Média (k̄ₓ)
                  </td>
                  @for (st of kMat.stageStats; track st.stageIndex) {
                    <td class="py-2 px-2.5 text-right font-bold text-stone-900">
                      {{ st.mean | number: '1.4-4' }}
                    </td>
                  }
                  <td class="py-2 px-3 text-right font-bold text-amber-950 bg-amber-100/60">
                    {{ kMat.kTotalMean | number: '1.4-4' }}
                  </td>
                  <td class="py-2 px-3 text-right font-bold text-stone-800">
                    {{ lifeTableService.meanLifeTable().totalMortalityMeanPct | number: '1.2-2' }}%
                  </td>
                </tr>

                <!-- 3. Desvio Padrão Amostral (s) -->
                <tr class="summary-row bg-white border-b border-stone-200">
                  <td class="py-2 px-3 font-sans font-semibold text-stone-600">
                    Desvio Padrão (s)
                  </td>
                  @for (st of kMat.stageStats; track st.stageIndex) {
                    <td class="py-2 px-2.5 text-right text-stone-600">
                      {{ st.sd | number: '1.4-4' }}
                    </td>
                  }
                  <td class="py-2 px-3 text-right text-amber-900 bg-amber-50/30">
                    {{ kMat.kTotalSd | number: '1.4-4' }}
                  </td>
                  <td class="py-2 px-3 text-right text-stone-400">—</td>
                </tr>

                <!-- 4. Erro Padrão da Média (EP = s / sqrt(n)) -->
                <tr class="summary-row bg-[#faf8f4] border-b border-stone-200">
                  <td class="py-2 px-3 font-sans font-semibold text-stone-700">
                    Erro Padrão (EP = s/√n)
                  </td>
                  @for (st of kMat.stageStats; track st.stageIndex) {
                    <td class="py-2 px-2.5 text-right text-stone-700">
                      {{ st.se | number: '1.4-4' }}
                    </td>
                  }
                  <td class="py-2 px-3 text-right font-semibold text-amber-900 bg-amber-50/40">
                    {{ kMat.kTotalSe | number: '1.4-4' }}
                  </td>
                  <td class="py-2 px-3 text-right text-stone-600">
                    ± {{ lifeTableService.meanLifeTable().totalMortalitySePct | number: '1.2-2' }}%
                  </td>
                </tr>

                <!-- 5. Participação Percentual (% de K_total) -->
                <tr class="summary-row bg-emerald-50/40">
                  <td class="py-2.5 px-3 font-sans font-bold text-emerald-950">
                    Participação (% de K total)
                  </td>
                  @for (st of kMat.stageStats; track st.stageIndex) {
                    <td class="py-2.5 px-2.5 text-right font-bold text-emerald-900">
                      {{ st.pctOfKTotal | number: '1.2-2' }}%
                    </td>
                  }
                  <td class="py-2.5 px-3 text-right font-bold text-emerald-950 bg-emerald-100/50">
                    100.00%
                  </td>
                  <td class="py-2.5 px-3 text-right text-stone-400">—</td>
                </tr>
              </tfoot>
            </table>
          </div>

          <!-- Cartões de Síntese na Base (Menor e Maior Mortalidade Total no Cenário) -->
          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2">
            <div class="p-3.5 rounded-xl bg-emerald-50/50 border border-emerald-200">
              <div class="text-[10px] font-bold uppercase text-emerald-900">
                MENOR MORTALIDADE TOTAL NO CENÁRIO
              </div>
              <div class="text-base font-serif font-bold text-emerald-950 mt-1">
                {{ kMat.minMortalityPlot.plotName }}
              </div>
              <div class="text-[11px] text-emerald-800 font-semibold mt-0.5">
                {{ kMat.minMortalityPlot.mortalityPct | number: '1.2-2' }}% (K = {{ kMat.minMortalityPlot.kTotal | number: '1.4-4' }})
              </div>
            </div>

            <div class="p-3.5 rounded-xl bg-red-50/50 border border-red-200">
              <div class="text-[10px] font-bold uppercase text-red-900">
                MAIOR MORTALIDADE TOTAL NO CENÁRIO
              </div>
              <div class="text-base font-serif font-bold text-red-950 mt-1">
                {{ kMat.maxMortalityPlot.plotName }}
              </div>
              <div class="text-[11px] text-red-800 font-semibold mt-0.5">
                {{ kMat.maxMortalityPlot.mortalityPct | number: '1.2-2' }}% (K = {{ kMat.maxMortalityPlot.kTotal | number: '1.4-4' }})
              </div>
            </div>

            <div class="p-3.5 rounded-xl bg-amber-50/60 border border-amber-200/80">
              <div class="text-[10px] font-bold uppercase text-stone-500">
                K TOTAL MÉDIO (± EP)
              </div>
              <div class="text-lg font-serif font-bold text-amber-900 mt-1">
                {{ kMat.kTotalMean | number: '1.4-4' }} ± {{ kMat.kTotalSe | number: '1.4-4' }}
              </div>
              <div class="text-[11px] text-stone-500 mt-0.5">
                Soma global ∑ K = {{ kMat.kTotalSum | number: '1.4-4' }}
              </div>
            </div>

            <div class="p-3.5 rounded-xl bg-stone-50 border border-stone-200">
              <div class="text-[10px] font-bold uppercase text-stone-500">
                MAIOR CONTRIBUIÇÃO EM % DE K TOTAL
              </div>
              @if (topStageStat(); as top) {
                <div class="text-base font-serif font-bold text-stone-900 mt-1">
                  {{ top.stageName }}
                </div>
                <div class="text-[11px] text-amber-800 font-semibold mt-0.5">
                  {{ top.pctOfKTotal | number: '1.2-2' }}% de K total (k̄ = {{ top.mean | number: '1.4-4' }})
                </div>
              }
            </div>
          </div>
        }
      </div>
    </div>
  `,
})
export class MatrizKComponent {
  public readonly lifeTableService = inject(LifeTableService);

  public readonly topStageStat = computed<KStageSummaryStat | null>(() => {
    const stats = [...this.lifeTableService.kSummaryStats().stageStats];
    stats.sort((a, b) => b.pctOfKTotal - a.pctOfKTotal);
    return stats[0] ?? null;
  });
}
