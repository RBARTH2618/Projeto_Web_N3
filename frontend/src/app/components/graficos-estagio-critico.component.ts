import { CommonModule } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
import {
  AnovaRegressionResult,
  CriticalStageComparison,
} from '../life-table.models';
import { LifeTableService } from '../life-table.service';

interface SvgLinePoint {
  x: number;
  y: number;
  rawX: number;
  rawY: number;
  label: string;
}

interface ScatterPlotCardModel {
  stageIndex: number;
  code: string;
  stageName: string;
  color: string;
  isKeyFactor: boolean;
  slopeB: number;
  interceptA: number;
  r: number;
  rSquared: number;
  fStat: number;
  pValue: number;
  significance: '**' | '*' | 'ns';
  points: SvgLinePoint[];
  lineX1: number;
  lineY1: number;
  lineX2: number;
  lineY2: number;
  xTicks: { pos: number; label: string }[];
  yTicks: { pos: number; label: string }[];
}

@Component({
  selector: 'app-graficos-estagio-critico',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="space-y-5">
      <!-- Cabeçalho Geral Aba 6 -->
      <div class="bg-white border border-stone-200 rounded-xl p-5 shadow-xs space-y-4">
        <div>
          <h2 class="text-lg font-serif font-bold text-stone-900">
            6. Determinação do Estágio Crítico & Gráficos de Fator-Chave
          </h2>
          <p class="text-xs text-stone-500">
            Visualização vetorial (SVG responsivo) das regressões lineares (k da fase vs K total) conforme metodologia de Podoler & Rogers (1975), curvas de flutuação espacial de Varley & Gradwell (1960) e Pereira et al. (2018).
          </p>
        </div>

        <!-- PARTE A (RF015): BANNER DE CONCLUSÃO CIENTÍFICA DO ESTÁGIO CRÍTICO -->
        @if (criticalStage(); as cs) {
          <div class="critical-banner p-4 rounded-xl bg-[#faf6ec] border-2 border-amber-600/60 space-y-2.5">
            <div class="text-[10px] font-bold uppercase tracking-widest text-amber-800">
              Metodologia Varley & Gradwell (1960) • Podoler & Rogers (1975) • Pereira et al. (2018)
            </div>
            <div class="text-base sm:text-lg font-serif font-bold text-stone-900">
              Estágio Crítico Identificado: {{ cs.stageName }}
            </div>
            <p class="text-xs text-stone-700 leading-relaxed">
              A fase <strong>{{ cs.stageName }}</strong> apresentou o maior coeficiente angular positivo na regressão linear contra a mortalidade total
              (<strong>slope b = {{ cs.slopeB | number: '1.4-4' }}</strong>,
              <strong>r = {{ cs.r | number: '1.4-4' }}</strong>), atuando como o
              <strong>fator-chave regulador</strong> da dinâmica populacional nos {{ lifeTableService.plots().length }} talhões avaliados.
            </p>
            <div class="flex flex-wrap items-center gap-2 pt-1 text-[11px] font-mono">
              <span class="px-2.5 py-1 rounded-md bg-stone-900 text-amber-100 font-sans font-bold">
                Fator-Chave / Estágio Crítico
              </span>
              <span class="px-2.5 py-1 rounded-md bg-amber-100 text-amber-950 font-bold border border-amber-300">
                Slope b = {{ cs.slopeB | number: '1.3-3' }}
              </span>
              <span
                class="px-2.5 py-1 rounded-md font-bold border"
                [ngClass]="
                  cs.pValue < 0.05
                    ? 'bg-emerald-100 text-emerald-900 border-emerald-300'
                    : 'bg-stone-100 text-stone-700 border-stone-300'
                "
              >
                p = {{ cs.pValue | number: '1.4-4' }} {{ cs.pValue < 0.05 ? '(< 0.05)' : '(ns)' }}
              </span>
              <span class="px-2.5 py-1 rounded-md bg-sky-50 text-sky-900 font-bold border border-sky-200">
                R² = {{ cs.rSquared | number: '1.3-3' }}
              </span>
              <span class="px-2.5 py-1 rounded-md bg-white text-stone-700 border border-stone-300">
                IC 95% [{{ cs.slopeCiLow | number: '1.3-3' }} — {{ cs.slopeCiHigh | number: '1.3-3' }}]
              </span>
            </div>
          </div>
        }

        <!-- COMPARATIVO DE COEFICIENTES ANGULARES b_i (SlopeBarsChart - RF015) -->
        <div class="slope-bars p-4 rounded-xl bg-stone-50 border border-stone-200 space-y-3">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 class="text-xs font-bold text-stone-900">
                Comparativo de Coeficientes Angulares (bᵢ de Podoler & Rogers)
              </h3>
              <p class="text-[11px] text-stone-500">
                Contribuição proporcional de cada estágio para a variação de K total (Identidade algébrica: ∑ bᵢ = {{ sumSlopes() | number: '1.4-4' }}).
              </p>
            </div>
          </div>

          <div class="space-y-2">
            @for (item of criticalStages(); track item.stageIndex) {
              <div class="grid grid-cols-12 items-center gap-2 text-xs">
                <div class="col-span-3 sm:col-span-2 font-semibold text-stone-800 flex items-center gap-1.5 truncate">
                  <span
                    class="w-2.5 h-2.5 rounded-full shrink-0"
                    [style.backgroundColor]="getStageColor(item.stageIndex)"
                  ></span>
                  <span class="truncate">{{ item.stageName }}</span>
                </div>
                <div class="col-span-6 sm:col-span-7 h-5 bg-white rounded-md border border-stone-200 overflow-hidden p-0.5 flex items-center">
                  <div
                    class="h-full rounded transition-all"
                    [style.width.%]="getSlopeBarWidth(item.slopeB)"
                    [style.backgroundColor]="getStageColor(item.stageIndex)"
                  ></div>
                </div>
                <div class="col-span-3 text-right font-mono text-[11px] flex items-center justify-end gap-1.5">
                  <strong [ngClass]="item.isKeyFactor ? 'text-amber-900' : 'text-stone-700'">
                    b = {{ item.slopeB | number: '1.4-4' }}
                  </strong>
                  @if (item.isKeyFactor) {
                    <span class="hidden sm:inline-block px-1.5 py-0.5 text-[9px] font-sans font-bold rounded bg-amber-800 text-white">
                      CRÍTICO
                    </span>
                  }
                </div>
              </div>
            }
          </div>
        </div>
      </div>

      <!-- GRÁFICO SVG 1: REGRESSÕES SOBREPOSTAS DAS FASES VS K TOTAL (Figura 18) -->
      @if (combinedRegressionChart(); as comb) {
        <div class="bg-white border border-stone-200 rounded-xl p-5 shadow-xs space-y-4">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 class="text-sm font-serif font-bold text-stone-900">
                Regressões das Fases vs K total (Determinação do Estágio Crítico)
              </h3>
              <p class="text-xs text-stone-500">
                Retas ajustadas por mínimos quadrados (k̂ₓ = a + b · K total) comparando simultaneamente a inclinação bᵢ de todos os estágios.
              </p>
            </div>
            <button
              type="button"
              (click)="exportSvgAsPng('svg-combined-reg', 'porfase_regressoes_unirv.png')"
              class="px-3 py-1.5 text-xs font-semibold rounded-lg border border-stone-300 bg-stone-50 hover:bg-stone-100 text-stone-700"
            >
              Baixar PNG
            </button>
          </div>

          <div class="w-full overflow-x-auto">
            <svg
              id="svg-combined-reg"
              viewBox="0 0 760 320"
              class="w-full h-auto bg-[#fcfbf8] rounded-xl border border-stone-200"
            >
              <!-- Grade Horizontal -->
              @for (yt of comb.yTicks; track yt.label) {
                <line
                  x1="68"
                  [attr.y1]="yt.pos"
                  x2="730"
                  [attr.y2]="yt.pos"
                  stroke="#e7e5e4"
                  stroke-dasharray="3,3"
                />
                <text
                  x="60"
                  [attr.y]="yt.pos + 4"
                  text-anchor="end"
                  font-size="10"
                  fill="#78716c"
                  font-family="monospace"
                >
                  {{ yt.label }}
                </text>
              }

              <!-- Grade Vertical -->
              @for (xt of comb.xTicks; track xt.label) {
                <line
                  [attr.x1]="xt.pos"
                  y1="24"
                  [attr.x2]="xt.pos"
                  y2="270"
                  stroke="#f5f5f4"
                />
                <text
                  [attr.x]="xt.pos"
                  y="288"
                  text-anchor="middle"
                  font-size="10"
                  fill="#78716c"
                  font-family="monospace"
                >
                  {{ xt.label }}
                </text>
              }

              <!-- Eixos -->
              <line x1="68" y1="24" x2="68" y2="270" stroke="#57534e" stroke-width="1.2" />
              <line x1="68" y1="270" x2="730" y2="270" stroke="#57534e" stroke-width="1.2" />

              <text x="400" y="308" text-anchor="middle" font-size="11" font-weight="bold" fill="#44403c">
                K total (Mortalidade Logarítmica Acumulada)
              </text>
              <text
                x="18"
                y="147"
                text-anchor="middle"
                font-size="11"
                font-weight="bold"
                fill="#44403c"
                transform="rotate(-90 18 147)"
              >
                k da Fase (kₓ)
              </text>

              <!-- Retas e Pontos de Cada Fase -->
              @for (s of comb.series; track s.code) {
                <line
                  [attr.x1]="s.x1"
                  [attr.y1]="s.y1"
                  [attr.x2]="s.x2"
                  [attr.y2]="s.y2"
                  [attr.stroke]="s.color"
                  [attr.stroke-width]="s.isKey ? 3 : 1.8"
                  [attr.stroke-dasharray]="s.isKey ? 'none' : '5,3'"
                />
                @for (pt of s.pts; track $index) {
                  <circle
                    [attr.cx]="pt.x"
                    [attr.cy]="pt.y"
                    [attr.r]="s.isKey ? 4 : 3"
                    [attr.fill]="s.color"
                    fill-opacity="0.85"
                  >
                    <title>{{ s.stageName }} ({{ pt.label }}): K={{ pt.rawX | number: '1.4-4' }}, k={{ pt.rawY | number: '1.4-4' }}</title>
                  </circle>
                }
              }
            </svg>
          </div>

          <!-- Legenda das Fases e Inclinações -->
          <div class="flex flex-wrap items-center gap-2 pt-1">
            @for (item of criticalStages(); track item.stageIndex) {
              <div
                class="px-2.5 py-1 rounded-lg border text-[11px] font-mono flex items-center gap-1.5"
                [ngClass]="
                  item.isKeyFactor
                    ? 'bg-amber-50 border-amber-400 text-amber-950 font-bold'
                    : 'bg-stone-50 border-stone-200 text-stone-700'
                "
              >
                <span
                  class="w-2.5 h-2.5 rounded-full"
                  [style.backgroundColor]="getStageColor(item.stageIndex)"
                ></span>
                <span>{{ item.code }}: b = {{ item.slopeB | number: '1.3-3' }}</span>
                <span class="text-[10px] opacity-75">
                  (p={{ item.pValue | number: '1.3-3' }})
                </span>
                @if (item.isKeyFactor) {
                  <span class="px-1.5 py-0.5 text-[9px] font-sans font-bold rounded bg-amber-800 text-white">
                    ESTÁGIO CRÍTICO
                  </span>
                }
              </div>
            }
          </div>
        </div>
      }

      <!-- GRÁFICO SVG 2: FLUTUAÇÃO ESPACIAL DE VARLEY & GRADWELL (svg.fluctuation-svg - RF015) -->
      @if (svgSeries(); as fluct) {
        <div class="bg-white border border-stone-200 rounded-xl p-5 shadow-xs space-y-4">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 class="text-sm font-serif font-bold text-stone-900">
                Curvas de Flutuação Espacial de kₓ e K total ao longo dos Talhões (Varley & Gradwell, 1960)
              </h3>
              <p class="text-xs text-stone-500">
                Inspeção visual comparativa: o estágio crítico é aquele cuja curva parcial acompanha com maior fidelidade o contorno superior tracejado de K total.
              </p>
            </div>
            <button
              type="button"
              (click)="exportSvgAsPng('svg-varley-fluctuation', 'flutuacao_varley_gradwell.png')"
              class="px-3 py-1.5 text-xs font-semibold rounded-lg border border-stone-300 bg-stone-50 hover:bg-stone-100 text-stone-700"
            >
              Baixar PNG
            </button>
          </div>

          <div class="w-full overflow-x-auto">
            <svg
              id="svg-varley-fluctuation"
              class="fluctuation-svg w-full h-auto bg-[#fcfbf8] rounded-xl border border-stone-200"
              viewBox="0 0 760 300"
            >
              <!-- Linhas horizontais de grade -->
              @for (yt of fluct.yTicks; track yt.label) {
                <line
                  x1="65"
                  [attr.y1]="yt.pos"
                  x2="730"
                  [attr.y2]="yt.pos"
                  stroke="#e7e5e4"
                  stroke-dasharray="3,3"
                />
                <text
                  x="57"
                  [attr.y]="yt.pos + 4"
                  text-anchor="end"
                  font-size="10"
                  fill="#78716c"
                  font-family="monospace"
                >
                  {{ yt.label }}
                </text>
              }

              <!-- Rótulos dos Talhões no eixo X -->
              @for (xt of fluct.xTicks; track xt.label) {
                <line
                  [attr.x1]="xt.pos"
                  y1="20"
                  [attr.x2]="xt.pos"
                  y2="255"
                  stroke="#f5f5f4"
                />
                <text
                  [attr.x]="xt.pos"
                  y="274"
                  text-anchor="middle"
                  font-size="10"
                  fill="#57534e"
                  font-weight="600"
                >
                  {{ xt.label }}
                </text>
              }

              <line x1="65" y1="20" x2="65" y2="255" stroke="#57534e" stroke-width="1.2" />
              <line x1="65" y1="255" x2="730" y2="255" stroke="#57534e" stroke-width="1.2" />

              <!-- Curva Tracejada Preta de K total -->
              <polyline
                [attr.points]="fluct.kTotalPolyline"
                fill="none"
                stroke="#1c1917"
                stroke-width="2.6"
                stroke-dasharray="6,4"
              />
              @for (pt of fluct.kTotalPoints; track pt.label) {
                <circle [attr.cx]="pt.x" [attr.cy]="pt.y" r="4" fill="#1c1917">
                  <title>{{ pt.label }} — K total = {{ pt.rawY | number: '1.4-4' }}</title>
                </circle>
              }

              <!-- Polilinhas de cada k_x -->
              @for (st of fluct.stageLines; track st.code) {
                <polyline
                  [attr.points]="st.polyline"
                  fill="none"
                  [attr.stroke]="st.color"
                  [attr.stroke-width]="st.isKey ? 2.6 : 1.5"
                />
                @for (pt of st.points; track pt.label) {
                  <circle
                    [attr.cx]="pt.x"
                    [attr.cy]="pt.y"
                    [attr.r]="st.isKey ? 3.8 : 2.8"
                    [attr.fill]="st.color"
                  >
                    <title>{{ pt.label }} — {{ st.stageName }}: k = {{ pt.rawY | number: '1.4-4' }}</title>
                  </circle>
                }
              }
            </svg>
          </div>

          <div class="flex flex-wrap items-center gap-3 text-xs">
            <span class="inline-flex items-center gap-1.5 font-bold text-stone-900">
              <span class="w-5 border-t-2 border-dashed border-stone-900"></span>
              K total (Soma acumulada)
            </span>
            @for (st of fluct.stageLines; track st.code) {
              <span class="inline-flex items-center gap-1.5 text-stone-700 font-medium">
                <span class="w-3 h-3 rounded-full" [style.backgroundColor]="st.color"></span>
                {{ st.stageName }}
              </span>
            }
          </div>
        </div>
      }

      <!-- PARTE B (RF016): GRADE DE GRÁFICOS SVG INDIVIDUAIS DE DISPERSÃO E RETA AJUSTADA POR ESTÁGIO -->
      <div class="space-y-3">
        <div>
          <h3 class="text-base font-serif font-bold text-stone-900">
            Grade Individual de Dispersão e Regressão Linear por Estágio (kₓ vs K total)
          </h3>
          <p class="text-xs text-stone-500">
            Cada cartão plota os pontos observados (K total, kₓ) dos talhões e a reta de mínimos quadrados ajustada (k̂ₓ = a + b · K total).
          </p>
        </div>

        <div class="scatter-grid grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          @for (card of scatterPlots(); track card.stageIndex) {
            <div
              class="bg-white rounded-xl p-4 shadow-xs flex flex-col justify-between space-y-3 border transition"
              [ngClass]="
                card.isKeyFactor
                  ? 'border-2 border-amber-600 ring-2 ring-amber-500/20'
                  : 'border-stone-200'
              "
            >
              <!-- Topo do Card -->
              <div class="flex items-start justify-between gap-2">
                <div>
                  <div class="flex items-center gap-2">
                    <span
                      class="w-6 h-6 rounded text-white text-[10px] font-bold flex items-center justify-center"
                      [style.backgroundColor]="card.color"
                    >
                      {{ card.code }}
                    </span>
                    <h4 class="font-serif font-bold text-sm text-stone-900">
                      {{ card.stageName }}
                    </h4>
                  </div>
                  <div class="text-[11px] font-mono text-stone-500 mt-1">
                    k̂ = {{ card.interceptA | number: '1.3-3' }}
                    {{ card.slopeB >= 0 ? '+' : '−' }}
                    {{ absVal(card.slopeB) | number: '1.3-3' }} · K
                  </div>
                </div>

                @if (card.isKeyFactor) {
                  <span class="px-2 py-0.5 rounded bg-amber-800 text-white text-[9px] font-bold uppercase tracking-wider shrink-0">
                    ESTÁGIO CRÍTICO
                  </span>
                }
              </div>

              <!-- SVG Individual de Dispersão + Reta -->
              <svg
                viewBox="0 0 340 205"
                class="w-full h-auto bg-[#fcfbf8] rounded-lg border border-stone-200/80"
              >
                @for (yt of card.yTicks; track yt.label) {
                  <line
                    x1="46"
                    [attr.y1]="yt.pos"
                    x2="322"
                    [attr.y2]="yt.pos"
                    stroke="#e7e5e4"
                    stroke-dasharray="2,2"
                  />
                  <text
                    x="40"
                    [attr.y]="yt.pos + 3"
                    text-anchor="end"
                    font-size="9"
                    fill="#78716c"
                    font-family="monospace"
                  >
                    {{ yt.label }}
                  </text>
                }

                @for (xt of card.xTicks; track xt.label) {
                  <text
                    [attr.x]="xt.pos"
                    y="192"
                    text-anchor="middle"
                    font-size="9"
                    fill="#78716c"
                    font-family="monospace"
                  >
                    {{ xt.label }}
                  </text>
                }

                <line x1="46" y1="16" x2="46" y2="175" stroke="#78716c" stroke-width="1" />
                <line x1="46" y1="175" x2="322" y2="175" stroke="#78716c" stroke-width="1" />

                <!-- Reta Ajustada -->
                <line
                  [attr.x1]="card.lineX1"
                  [attr.y1]="card.lineY1"
                  [attr.x2]="card.lineX2"
                  [attr.y2]="card.lineY2"
                  [attr.stroke]="card.color"
                  stroke-width="2.2"
                />

                <!-- Pontos Observados dos Talhões -->
                @for (pt of card.points; track $index) {
                  <g>
                    <circle
                      [attr.cx]="pt.x"
                      [attr.cy]="pt.y"
                      r="4"
                      [attr.fill]="card.color"
                      stroke="#ffffff"
                      stroke-width="1"
                    >
                      <title>{{ pt.label }}: K={{ pt.rawX | number: '1.4-4' }}, k={{ pt.rawY | number: '1.4-4' }}</title>
                    </circle>
                    <text
                      [attr.x]="pt.x + 5"
                      [attr.y]="pt.y - 4"
                      font-size="8"
                      fill="#57534e"
                    >
                      T{{ $index + 1 }}
                    </text>
                  </g>
                }
              </svg>

              <!-- Indicadores Estatísticos do Card -->
              <div class="grid grid-cols-3 gap-1.5 pt-1 border-t border-stone-100 font-mono text-[11px]">
                <div class="bg-stone-50 px-2 py-1 rounded text-center">
                  <div class="text-[9px] font-sans text-stone-400 uppercase font-bold">Slope bᵢ</div>
                  <div class="font-bold text-stone-900">{{ card.slopeB | number: '1.4-4' }}</div>
                </div>
                <div class="bg-stone-50 px-2 py-1 rounded text-center">
                  <div class="text-[9px] font-sans text-stone-400 uppercase font-bold">R²</div>
                  <div class="font-bold text-amber-900">{{ card.rSquared | number: '1.4-4' }}</div>
                </div>
                <div class="bg-stone-50 px-2 py-1 rounded text-center">
                  <div class="text-[9px] font-sans text-stone-400 uppercase font-bold">Pearson r</div>
                  <div class="font-bold text-emerald-900">{{ card.r | number: '1.4-4' }}</div>
                </div>
              </div>
            </div>
          }
        </div>
      </div>

      <!-- TABELA COMPARATIVA CONSOLIDADA (ComparisonTable - RF016) -->
      <div class="bg-white border border-stone-200 rounded-xl p-5 shadow-xs space-y-3">
        <div>
          <h3 class="text-sm font-serif font-bold text-stone-900">
            Tabela Comparativa Consolidada — Parâmetros de Podoler & Rogers e Varley & Gradwell
          </h3>
          <p class="text-xs text-stone-500">
            Síntese lado a lado de inclinação (bᵢ), interseção (aᵢ), correlação (r), coeficiente de determinação (R²), estatística F e valor-p de cada estágio imaturo.
          </p>
        </div>

        <div class="overflow-x-auto border border-stone-200 rounded-xl">
          <table class="data-table w-full text-xs border-collapse">
            <thead>
              <tr class="bg-[#f5f2eb] border-b border-stone-200 text-[10px] font-bold uppercase tracking-wider text-stone-600">
                <th class="py-2.5 px-3 text-left">ESTÁGIO (x)</th>
                <th class="py-2.5 px-2.5 text-right">INCLINAÇÃO (bᵢ)</th>
                <th class="py-2.5 px-2.5 text-right">INTERSEÇÃO (aᵢ)</th>
                <th class="py-2.5 px-2.5 text-right">PEARSON (r)</th>
                <th class="py-2.5 px-2.5 text-right">DETERMINAÇÃO (R²)</th>
                <th class="py-2.5 px-2.5 text-right">ANOVA (F)</th>
                <th class="py-2.5 px-2.5 text-right">VALOR-P</th>
                <th class="py-2.5 px-3 text-center">DIAGNÓSTICO</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-stone-200/70 font-mono text-[11px]">
              @for (item of criticalStages(); track item.stageIndex) {
                <tr
                  [ngClass]="
                    item.isKeyFactor
                      ? 'bg-amber-50/70 font-bold'
                      : 'hover:bg-stone-50'
                  "
                >
                  <td class="py-2.5 px-3 font-sans font-bold text-stone-900 flex items-center gap-2">
                    <span
                      class="w-2.5 h-2.5 rounded-full"
                      [style.backgroundColor]="getStageColor(item.stageIndex)"
                    ></span>
                    <span>{{ item.stageName }}</span>
                  </td>
                  <td class="py-2.5 px-2.5 text-right text-amber-950 font-bold">
                    {{ item.slopeB | number: '1.4-4' }}
                  </td>
                  <td class="py-2.5 px-2.5 text-right text-stone-700">
                    {{ item.interceptA | number: '1.4-4' }}
                  </td>
                  <td class="py-2.5 px-2.5 text-right text-emerald-900">
                    {{ item.r | number: '1.4-4' }}
                  </td>
                  <td class="py-2.5 px-2.5 text-right text-stone-800">
                    {{ item.rSquared | number: '1.4-4' }}
                  </td>
                  <td class="py-2.5 px-2.5 text-right text-stone-800">
                    {{ item.fStat | number: '1.2-2' }}
                  </td>
                  <td class="py-2.5 px-2.5 text-right text-stone-800">
                    {{ item.pValue | number: '1.4-4' }}
                  </td>
                  <td class="py-2.5 px-3 text-center font-sans">
                    @if (item.isKeyFactor) {
                      <span class="px-2 py-0.5 rounded-full bg-amber-800 text-white text-[10px] font-bold">
                        ESTÁGIO CRÍTICO
                      </span>
                    } @else if (item.pValue < 0.05) {
                      <span class="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-900 text-[10px] font-bold">
                        Significativo ({{ item.significance }})
                      </span>
                    } @else {
                      <span class="px-2 py-0.5 rounded-full bg-stone-100 text-stone-500 text-[10px] font-semibold">
                        Não sig. (ns)
                      </span>
                    }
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
export class GraficosEstagioCriticoComponent {
  public readonly lifeTableService = inject(LifeTableService);

  private readonly palette = [
    '#b45309', // Ov - Amber/Terracotta
    '#15803d', // N1 - Emerald
    '#0369a1', // N2 - Sky Blue
    '#7c3aed', // N3 - Violet
    '#be123c', // N4 - Rose
    '#4d7c0f', // N5 - Olive
    '#0f766e', // Extra - Teal
  ];

  public readonly criticalStages = computed<CriticalStageComparison[]>(
    () => this.lifeTableService.criticalStageAnalysis().items,
  );

  public readonly criticalStage = computed<CriticalStageComparison | null>(
    () => this.lifeTableService.criticalStageAnalysis().criticalStage,
  );

  public readonly sumSlopes = computed<number>(() =>
    this.criticalStages().reduce((acc, s) => acc + s.slopeB, 0),
  );

  public getStageColor(idx: number): string {
    return this.palette[idx % this.palette.length];
  }

  public absVal(v: number): number {
    return Math.abs(v);
  }

  public getSlopeBarWidth(slopeB: number): number {
    const maxB = Math.max(
      0.01,
      ...this.criticalStages().map((s) => Math.max(0, s.slopeB)),
    );
    return Math.max(2, Math.min(100, (Math.max(0, slopeB) / maxB) * 100));
  }

  /**
   * Gráfico SVG Sobreposto de todas as retas de regressão vs K total (Figura 18).
   */
  public readonly combinedRegressionChart = computed(() => {
    const anovas = this.lifeTableService.anovaResults();
    const crit = this.criticalStage();
    if (!anovas.length || !anovas[0]?.points.length) return null;

    const allX = anovas[0].points.map((p) => p.xKTotal);
    const allY = anovas.flatMap((a) => a.points.map((p) => p.yKx));

    const minX = Math.max(0, Math.min(...allX) * 0.9);
    const maxX = Math.max(...allX, 0.1) * 1.06;
    const minY = 0;
    const maxY = Math.max(...allY, 0.1) * 1.12;

    const left = 68;
    const right = 730;
    const top = 24;
    const bottom = 270;

    const scaleX = (v: number) =>
      left + ((v - minX) / Math.max(1e-6, maxX - minX)) * (right - left);
    const scaleY = (v: number) =>
      bottom - ((v - minY) / Math.max(1e-6, maxY - minY)) * (bottom - top);

    const series = anovas.map((a, idx) => {
      const y1Val = Math.max(0, a.intercept.coef + a.slope.coef * minX);
      const y2Val = Math.max(0, a.intercept.coef + a.slope.coef * maxX);
      return {
        code: a.code,
        stageName: a.stageName,
        color: this.getStageColor(idx),
        isKey: crit?.stageIndex === idx,
        x1: scaleX(minX),
        y1: scaleY(y1Val),
        x2: scaleX(maxX),
        y2: scaleY(y2Val),
        pts: a.points.map((pt) => ({
          x: scaleX(pt.xKTotal),
          y: scaleY(pt.yKx),
          rawX: pt.xKTotal,
          rawY: pt.yKx,
          label: pt.plotName,
        })),
      };
    });

    const xTicks = Array.from({ length: 5 }, (_, i) => {
      const val = minX + ((maxX - minX) * i) / 4;
      return { pos: scaleX(val), label: val.toFixed(2) };
    });

    const yTicks = Array.from({ length: 5 }, (_, i) => {
      const val = minY + ((maxY - minY) * i) / 4;
      return { pos: scaleY(val), label: val.toFixed(2) };
    });

    return { series, xTicks, yTicks };
  });

  /**
   * Gráfico SVG de Flutuação Espacial de Varley & Gradwell (k_x e K_total ao longo dos talhões 1..T).
   */
  public readonly svgSeries = computed(() => {
    const kMat = this.lifeTableService.kSummaryStats();
    const crit = this.criticalStage();
    const n = kMat.plotRows.length;
    if (n === 0) return null;

    const left = 65;
    const right = 730;
    const top = 20;
    const bottom = 255;

    const maxK = Math.max(
      0.1,
      ...kMat.plotRows.map((r) => r.kTotal),
    ) * 1.1;

    const scaleX = (idx: number) =>
      n === 1 ? (left + right) / 2 : left + (idx / (n - 1)) * (right - left);
    const scaleY = (val: number) =>
      bottom - (Math.max(0, val) / maxK) * (bottom - top);

    const kTotalPoints: SvgLinePoint[] = kMat.plotRows.map((r, idx) => ({
      x: scaleX(idx),
      y: scaleY(r.kTotal),
      rawX: idx + 1,
      rawY: r.kTotal,
      label: r.plotName,
    }));

    const kTotalPolyline = kTotalPoints
      .map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`)
      .join(' ');

    const stageLines = kMat.stageStats.map((st, sIdx) => {
      const points: SvgLinePoint[] = kMat.plotRows.map((r, pIdx) => ({
        x: scaleX(pIdx),
        y: scaleY(r.kValues[sIdx] ?? 0),
        rawX: pIdx + 1,
        rawY: r.kValues[sIdx] ?? 0,
        label: r.plotName,
      }));
      return {
        code: st.code,
        stageName: st.stageName,
        color: this.getStageColor(sIdx),
        isKey: crit?.stageIndex === sIdx,
        points,
        polyline: points
          .map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`)
          .join(' '),
      };
    });

    const xTicks = kMat.plotRows.map((r, idx) => ({
      pos: scaleX(idx),
      label: `T${r.plotNumber}`,
    }));

    const yTicks = Array.from({ length: 5 }, (_, i) => {
      const val = (maxK * i) / 4;
      return { pos: scaleY(val), label: val.toFixed(2) };
    });

    return { kTotalPoints, kTotalPolyline, stageLines, xTicks, yTicks };
  });

  /**
   * Grade Individual de Gráficos SVG de Dispersão + Reta Ajustada (RF016).
   */
  public readonly scatterPlots = computed<ScatterPlotCardModel[]>(() => {
    const anovas: AnovaRegressionResult[] = this.lifeTableService.anovaResults();
    const crit = this.criticalStage();
    if (!anovas.length) return [];

    const left = 46;
    const right = 322;
    const top = 16;
    const bottom = 175;

    return anovas.map((a, idx) => {
      const xs = a.points.map((p) => p.xKTotal);
      const ys = a.points.map((p) => p.yKx);

      const minX = xs.length ? Math.max(0, Math.min(...xs) * 0.9) : 0;
      const maxX = xs.length ? Math.max(...xs, 0.1) * 1.08 : 1;
      const minY = 0;
      const maxY = ys.length ? Math.max(...ys, 0.05) * 1.18 : 0.5;

      const scaleX = (v: number) =>
        left + ((v - minX) / Math.max(1e-6, maxX - minX)) * (right - left);
      const scaleY = (v: number) =>
        bottom - ((v - minY) / Math.max(1e-6, maxY - minY)) * (bottom - top);

      const y1Raw = Math.max(0, a.intercept.coef + a.slope.coef * minX);
      const y2Raw = Math.max(0, a.intercept.coef + a.slope.coef * maxX);

      return {
        stageIndex: idx,
        code: a.code,
        stageName: a.stageName,
        color: this.getStageColor(idx),
        isKeyFactor: crit?.stageIndex === idx,
        slopeB: a.slope.coef,
        interceptA: a.intercept.coef,
        r: a.r,
        rSquared: a.rSquared,
        fStat: a.fStat,
        pValue: a.pValue,
        significance: a.significance,
        points: a.points.map((pt) => ({
          x: scaleX(pt.xKTotal),
          y: scaleY(pt.yKx),
          rawX: pt.xKTotal,
          rawY: pt.yKx,
          label: pt.plotName,
        })),
        lineX1: scaleX(minX),
        lineY1: scaleY(y1Raw),
        lineX2: scaleX(maxX),
        lineY2: scaleY(y2Raw),
        xTicks: [0, 0.5, 1].map((f) => {
          const val = minX + (maxX - minX) * f;
          return { pos: scaleX(val), label: val.toFixed(2) };
        }),
        yTicks: [0, 0.5, 1].map((f) => {
          const val = minY + (maxY - minY) * f;
          return { pos: scaleY(val), label: val.toFixed(2) };
        }),
      };
    });
  });

  public exportSvgAsPng(svgElementId: string, filename: string): void {
    const svgEl = document.getElementById(svgElementId) as SVGSVGElement | null;
    if (!svgEl) return;
    const serializer = new XMLSerializer();
    const svgStr = serializer.serializeToString(svgEl);
    const svgBlob = new Blob([svgStr], {
      type: 'image/svg+xml;charset=utf-8',
    });
    const url = URL.createObjectURL(svgBlob);
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = 1520;
      canvas.height = 640;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.fillStyle = '#fcfbf8';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const pngUrl = canvas.toDataURL('image/png');
        const link = document.createElement('a');
        link.href = pngUrl;
        link.download = filename;
        link.click();
      }
      URL.revokeObjectURL(url);
    };
    img.src = url;
  }
}
