import { Injectable } from '@nestjs/common';
import {
  AnovaRegressionResult,
  CompleteEcologicalAnalysis,
  CorrelationPairCell,
  CriticalStageRankingItem,
  FaseCenarioModel,
  KMatrixResult,
  KStageSummaryStat,
  MeanLifeRow,
  MeanLifeTableResult,
  PlotLifeTableResult,
  StageLifeRow,
  TalhaoModel,
} from '../models/DomainModels.js';

@Injectable()
export class LifeTableMathEngine {
  /**
   * RF010: Calcula a Tabela de Vida Ecológica de um Talhão individual (Natural e Padronizada Base 1.000 Ovos).
   */
  public computeLifeTableForPlot(
    plot: TalhaoModel,
    stages: FaseCenarioModel[],
    useSpreadsheet100rx = false,
    plot1InitialEggs?: number,
  ): PlotLifeTableResult {
    const numStages = stages.length;
    const rowSums: number[] = stages.map((_, idx) => {
      const row = plot.counts[idx] ?? [];
      return row.reduce(
        (acc, v) => acc + (Number.isFinite(v) && v > 0 ? Number(v) : 0),
        0,
      );
    });

    const totalInitialL0 = rowSums.reduce((acc, v) => acc + v, 0);
    const baseL0ForSpreadsheet =
      useSpreadsheet100rx && plot1InitialEggs && plot1InitialEggs > 0
        ? plot1InitialEggs
        : totalInitialL0;

    const rows: StageLifeRow[] = [];
    let currentLx = totalInitialL0;

    for (let i = 0; i < numStages; i++) {
      const stage = stages[i];
      const isAdult = i === numStages - 1;
      const soma = rowSums[i] ?? 0;
      const lx = Math.max(0, currentLx);
      const dx = isAdult ? 0 : soma;
      const nextLx = isAdult ? lx : Math.max(0, lx - dx);

      const lxPct = totalInitialL0 > 0 ? (lx / totalInitialL0) * 100 : 0;
      const qx100 = !isAdult && lx > 0 ? (dx / lx) * 100 : 0;
      const rx100 =
        !isAdult && baseL0ForSpreadsheet > 0
          ? (dx / baseL0ForSpreadsheet) * 100
          : 0;
      const sx = !isAdult && lx > 0 ? nextLx / lx : isAdult ? 1 : 0;
      const mmPct = qx100;
      const kx =
        !isAdult && lx > 0 && nextLx > 0
          ? Math.log10(lx) - Math.log10(nextLx)
          : 0;

      const lxStd = totalInitialL0 > 0 ? (lx / totalInitialL0) * 1000 : 0;
      const dxStd =
        !isAdult && totalInitialL0 > 0 ? (dx / totalInitialL0) * 1000 : 0;
      const qx100Std = !isAdult && lxStd > 0 ? (dxStd / lxStd) * 100 : 0;
      const rx100Std = !isAdult ? dxStd / 10 : 0;
      const mmPctStd = qx100Std;
      const kxStd = kx;

      rows.push({
        stageIndex: i,
        code: stage.codigo,
        stageName: stage.nome,
        soma,
        lx,
        dx,
        lxPct,
        qx100,
        rx100,
        sx,
        mmPct,
        kx,
        lxStd,
        dxStd,
        qx100Std,
        rx100Std,
        mmPctStd,
        kxStd,
        isMaxK: false,
        isAdult,
      });

      currentLx = nextLx;
    }

    let maxK = -1;
    let maxKIdx = 0;
    for (let i = 0; i < rows.length - 1; i++) {
      if (rows[i].kx > maxK) {
        maxK = rows[i].kx;
        maxKIdx = i;
      }
    }
    if (rows.length > 1 && maxK > 0) {
      rows[maxKIdx].isMaxK = true;
    }

    const survivingAdults = rows.length > 0 ? rows[rows.length - 1].lx : 0;
    const totalDeaths = totalInitialL0 - survivingAdults;
    const totalMortalityPct =
      totalInitialL0 > 0 ? (totalDeaths / totalInitialL0) * 100 : 0;
    const kTotal = rows
      .filter((r) => !r.isAdult)
      .reduce((acc, r) => acc + r.kx, 0);

    return {
      plotNumber: plot.numero,
      plotName: plot.nome,
      rows,
      initialEggs: totalInitialL0,
      survivingAdults,
      totalDeaths,
      totalMortalityPct,
      kTotal,
      maxKStageCode: rows[maxKIdx]?.code ?? '-',
      maxKStageName: rows[maxKIdx]?.stageName ?? '-',
    };
  }

  /**
   * RF011: Calcula a Tabela de Vida Média consolidada entre os n talhões e a Mortalidade Indispensável (MI_x e %MI_x).
   */
  public computeMeanLifeTable(
    plotTables: PlotLifeTableResult[],
    stages: FaseCenarioModel[],
  ): MeanLifeTableResult {
    const n = plotTables.length;
    const numStages = stages.length;

    if (n === 0 || numStages === 0) {
      return {
        rows: [],
        totalMortalityMeanPct: 0,
        totalMortalitySePct: 0,
        kTotalMean: 0,
        survivalAdultPct: 0,
        maxKStageName: '-',
        maxMiStageName: '-',
      };
    }

    const lxStats = stages.map((_, idx) => {
      const vals = plotTables.map((p) => p.rows[idx]?.lxStd ?? 0);
      return this.meanSdSe(vals);
    });

    const dxStats = stages.map((_, idx) => {
      const vals = plotTables.map((p) => p.rows[idx]?.dxStd ?? 0);
      return this.meanSdSe(vals);
    });

    const l0Mean = lxStats[0]?.mean ?? 1000;
    const lFinalMean = lxStats[numStages - 1]?.mean ?? 0;

    const rows: MeanLifeRow[] = [];
    for (let i = 0; i < numStages; i++) {
      const isAdult = i === numStages - 1;
      const lxMean = lxStats[i].mean;
      const dxMean = isAdult ? 0 : dxStats[i].mean;
      const nextLxMean = isAdult
        ? lxMean
        : (lxStats[i + 1]?.mean ?? Math.max(0, lxMean - dxMean));

      const lxPct = l0Mean > 0 ? (lxMean / l0Mean) * 100 : 0;
      const qx100 = !isAdult && lxMean > 0 ? (dxMean / lxMean) * 100 : 0;
      const rx100 = !isAdult && l0Mean > 0 ? (dxMean / l0Mean) * 100 : 0;
      const mmPct = qx100;
      const sx = !isAdult && lxMean > 0 ? nextLxMean / lxMean : 1;
      const kxMean =
        !isAdult && lxMean > 0 && nextLxMean > 0
          ? Math.log10(lxMean) - Math.log10(nextLxMean)
          : 0;

      const mix =
        !isAdult && qx100 < 100 && qx100 > 0
          ? lFinalMean * (qx100 / (100 - qx100))
          : 0;
      const mixPct = !isAdult && l0Mean > 0 ? (mix / l0Mean) * 100 : 0;
      const potentialIncreasePct =
        !isAdult && qx100 < 100 && qx100 > 0
          ? (qx100 / (100 - qx100)) * 100
          : 0;
      const potentialFactor = !isAdult && sx > 0 ? 1 / sx : 1;

      rows.push({
        stageIndex: i,
        code: stages[i].codigo,
        stageName: stages[i].nome,
        lxMean,
        lxSd: lxStats[i].sd,
        lxSe: lxStats[i].se,
        dxMean,
        dxSd: isAdult ? 0 : dxStats[i].sd,
        dxSe: isAdult ? 0 : dxStats[i].se,
        lxPct,
        qx100,
        rx100,
        mmPct,
        sx,
        kxMean,
        mix,
        mixPct,
        potentialIncreasePct,
        potentialFactor,
        isAdult,
      });
    }

    const mortPcts = plotTables.map((p) => p.totalMortalityPct);
    const mortStats = this.meanSdSe(mortPcts);
    const kTotalMean = rows
      .filter((r) => !r.isAdult)
      .reduce((acc, r) => acc + r.kxMean, 0);
    const survivalAdultPct = 100 - mortStats.mean;

    const immatureRows = rows.filter((r) => !r.isAdult);
    const maxKRow = [...immatureRows].sort((a, b) => b.kxMean - a.kxMean)[0];
    const maxMiRow = [...immatureRows].sort((a, b) => b.mixPct - a.mixPct)[0];

    return {
      rows,
      totalMortalityMeanPct: mortStats.mean,
      totalMortalitySePct: mortStats.se,
      kTotalMean,
      survivalAdultPct,
      maxKStageName: maxKRow?.stageName ?? '-',
      maxMiStageName: maxMiRow?.stageName ?? '-',
    };
  }

  /**
   * RF012: Calcula a Matriz de k_x e K_total por Talhão com Soma, Média, DP, EP e % de K_total.
   */
  public computeKSummaryStats(
    plotTables: PlotLifeTableResult[],
    stages: FaseCenarioModel[],
  ): KMatrixResult {
    const immatureStages = stages.slice(0, Math.max(0, stages.length - 1));
    const plotRows = plotTables.map((pt) => {
      const kValues = immatureStages.map((_, idx) => pt.rows[idx]?.kx ?? 0);
      let maxVal = -1;
      let maxIdx = -1;
      kValues.forEach((v, idx) => {
        if (v > maxVal && v > 0) {
          maxVal = v;
          maxIdx = idx;
        }
      });
      return {
        plotNumber: pt.plotNumber,
        plotName: pt.plotName,
        kValues,
        maxStageIndex: maxIdx,
        kTotal: pt.kTotal,
        mortalityPct: pt.totalMortalityPct,
      };
    });

    const kTotals = plotRows.map((r) => r.kTotal);
    const kTotalStats = this.meanSdSe(kTotals);

    const stageStats: KStageSummaryStat[] = immatureStages.map((st, idx) => {
      const valuesByPlot = plotRows.map((r) => r.kValues[idx] ?? 0);
      const stStats = this.meanSdSe(valuesByPlot);
      const pctOfKTotal =
        kTotalStats.sum > 0 ? (stStats.sum / kTotalStats.sum) * 100 : 0;
      return {
        stageIndex: idx,
        code: st.codigo,
        stageName: st.nome,
        valuesByPlot,
        sum: stStats.sum,
        mean: stStats.mean,
        sd: stStats.sd,
        se: stStats.se,
        pctOfKTotal,
      };
    });

    const sortedByMortality = [...plotRows].sort(
      (a, b) => a.mortalityPct - b.mortalityPct,
    );
    const minPlot = sortedByMortality[0] ?? {
      plotName: '-',
      mortalityPct: 0,
      kTotal: 0,
    };
    const maxPlot = sortedByMortality[sortedByMortality.length - 1] ?? {
      plotName: '-',
      mortalityPct: 0,
      kTotal: 0,
    };

    return {
      plotRows,
      stageStats,
      kTotalSum: kTotalStats.sum,
      kTotalMean: kTotalStats.mean,
      kTotalSd: kTotalStats.sd,
      kTotalSe: kTotalStats.se,
      minMortalityPlot: {
        plotName: minPlot.plotName,
        mortalityPct: minPlot.mortalityPct,
        kTotal: minPlot.kTotal,
      },
      maxMortalityPlot: {
        plotName: maxPlot.plotName,
        mortalityPct: maxPlot.mortalityPct,
        kTotal: maxPlot.kTotal,
      },
    };
  }

  /**
   * RF013: Calcula a Matriz Triangular de Correlação de Pearson (r) com Teste t de Student e p-valor exato.
   */
  public computeCorrelationMatrix(
    kMatrix: KMatrixResult,
    stages: FaseCenarioModel[],
  ): {
    labels: string[];
    matrix: CorrelationPairCell[][];
    kTotalCorrelations: CorrelationPairCell[];
  } {
    const immatureStages = stages.slice(0, Math.max(0, stages.length - 1));
    const labels = [...immatureStages.map((s) => s.codigo), 'K total'];
    const seriesList: number[][] = [
      ...immatureStages.map((_, idx) =>
        kMatrix.plotRows.map((p) => p.kValues[idx] ?? 0),
      ),
      kMatrix.plotRows.map((p) => p.kTotal),
    ];

    const n = kMatrix.plotRows.length;
    const df = Math.max(1, n - 2);

    const matrix: CorrelationPairCell[][] = [];
    for (let i = 0; i < labels.length; i++) {
      const row: CorrelationPairCell[] = [];
      for (let j = 0; j < labels.length; j++) {
        if (i === j) {
          row.push({
            rowLabel: labels[i],
            colLabel: labels[j],
            r: 1,
            tStat: 0,
            df,
            pValue: 0,
            significance: '**',
          });
        } else {
          const { r, tStat, pValue, significance } =
            this.pearsonCorrelationTest(seriesList[i], seriesList[j]);
          row.push({
            rowLabel: labels[i],
            colLabel: labels[j],
            r,
            tStat,
            df,
            pValue,
            significance,
          });
        }
      }
      matrix.push(row);
    }

    const kTotalRowIndex = labels.length - 1;
    const kTotalCorrelations = immatureStages.map(
      (_, idx) => matrix[kTotalRowIndex][idx],
    );

    return { labels, matrix, kTotalCorrelations };
  }

  /**
   * RF014: Regressão Linear Simples e Quadro Completo de ANOVA (Podoler & Rogers, 1975: Y = k_x vs X = K_total).
   */
  public linearRegressionAnova(
    xValues: number[],
    yValues: number[],
    stageIndex: number,
    code: string,
    stageName: string,
    plotRows: { plotNumber: number; plotName: string }[],
  ): AnovaRegressionResult {
    const n = Math.min(xValues.length, yValues.length);
    if (n < 3) {
      return this.emptyAnovaResult(stageIndex, code, stageName, n);
    }

    const xMean = xValues.reduce((a, b) => a + b, 0) / n;
    const yMean = yValues.reduce((a, b) => a + b, 0) / n;

    let sxx = 0;
    let syy = 0;
    let sxy = 0;
    for (let i = 0; i < n; i++) {
      const dx = xValues[i] - xMean;
      const dy = yValues[i] - yMean;
      sxx += dx * dx;
      syy += dy * dy;
      sxy += dx * dy;
    }

    const slopeB = sxx > 1e-12 ? sxy / sxx : 0;
    const interceptA = yMean - slopeB * xMean;

    const points = xValues.map((x, idx) => {
      const y = yValues[idx];
      const yHat = interceptA + slopeB * x;
      return {
        plotNumber: plotRows[idx]?.plotNumber ?? idx + 1,
        plotName: plotRows[idx]?.plotName ?? `Talhão ${idx + 1}`,
        xKTotal: x,
        yKx: y,
        yHat,
      };
    });

    let ssRegression = 0;
    let ssResidual = 0;
    for (const pt of points) {
      ssRegression += (pt.yHat - yMean) ** 2;
      ssResidual += (pt.yKx - pt.yHat) ** 2;
    }
    const ssTotal = syy;

    const dfRegression = 1;
    const dfResidual = Math.max(1, n - 2);
    const dfTotal = n - 1;

    const msRegression = ssRegression / dfRegression;
    const msResidual = ssResidual / dfResidual;

    const rSquared =
      ssTotal > 1e-12 ? Math.min(1, Math.max(0, ssRegression / ssTotal)) : 0;
    const multipleR = Math.sqrt(rSquared);
    const r = sxx > 1e-12 && syy > 1e-12 ? sxy / Math.sqrt(sxx * syy) : 0;
    const adjRSquared =
      syy > 1e-12 ? 1 - (1 - rSquared) * ((n - 1) / dfResidual) : 0;
    const standardError = Math.sqrt(Math.max(0, msResidual));

    const fStat = msResidual > 1e-12 ? msRegression / msResidual : 0;
    const slopeSe = sxx > 1e-12 ? Math.sqrt(Math.max(0, msResidual / sxx)) : 0;
    const interceptSe =
      sxx > 1e-12
        ? Math.sqrt(Math.max(0, msResidual * (1 / n + (xMean * xMean) / sxx)))
        : 0;

    const slopeT = slopeSe > 1e-12 ? slopeB / slopeSe : 0;
    const interceptT = interceptSe > 1e-12 ? interceptA / interceptSe : 0;

    const pValue =
      syy > 1e-12 ? this.twoTailedStudentPValue(slopeT, dfResidual) : 1;
    const interceptP =
      syy > 1e-12 ? this.twoTailedStudentPValue(interceptT, dfResidual) : 1;

    const tCrit95 = this.studentTCritical95(dfResidual);
    const slopeCiLow = slopeB - tCrit95 * slopeSe;
    const slopeCiHigh = slopeB + tCrit95 * slopeSe;
    const interceptCiLow = interceptA - tCrit95 * interceptSe;
    const interceptCiHigh = interceptA + tCrit95 * interceptSe;

    const significance: '**' | '*' | 'ns' =
      pValue < 0.01 ? '**' : pValue < 0.05 ? '*' : 'ns';

    return {
      stageIndex,
      code,
      stageName,
      n,
      multipleR,
      r,
      rSquared,
      adjRSquared,
      standardError,
      dfRegression,
      dfResidual,
      dfTotal,
      ssRegression,
      ssResidual,
      ssTotal,
      msRegression,
      msResidual,
      fStat,
      pValue,
      significance,
      intercept: {
        coef: interceptA,
        se: interceptSe,
        tStat: interceptT,
        pValue: interceptP,
        ci95Low: interceptCiLow,
        ci95High: interceptCiHigh,
      },
      slope: {
        coef: slopeB,
        se: slopeSe,
        tStat: slopeT,
        pValue,
        ci95Low: slopeCiLow,
        ci95High: slopeCiHigh,
      },
      points,
    };
  }

  /**
   * Executa toda a marcha analítica completa (RF010 a RF018).
   */
  public computeCompleteAnalysis(
    plots: TalhaoModel[],
    stages: FaseCenarioModel[],
    useSpreadsheet100rx = false,
  ): CompleteEcologicalAnalysis {
    if (!plots.length || stages.length < 2) {
      return {
        plotLifeTables: [],
        meanLifeTable: {
          rows: [],
          totalMortalityMeanPct: 0,
          totalMortalitySePct: 0,
          kTotalMean: 0,
          survivalAdultPct: 0,
          maxKStageName: '-',
          maxMiStageName: '-',
        },
        kMatrix: {
          plotRows: [],
          stageStats: [],
          kTotalSum: 0,
          kTotalMean: 0,
          kTotalSd: 0,
          kTotalSe: 0,
          minMortalityPlot: { plotName: '-', mortalityPct: 0, kTotal: 0 },
          maxMortalityPlot: { plotName: '-', mortalityPct: 0, kTotal: 0 },
        },
        correlationLabels: [],
        correlationMatrix: [],
        kTotalCorrelations: [],
        anovaByStage: [],
        criticalStage: null,
        stageRankings: [],
      };
    }

    const firstPlotTable = this.computeLifeTableForPlot(
      plots[0],
      stages,
      false,
    );
    const plot1L0 = firstPlotTable.initialEggs;

    const plotLifeTables = plots.map((p) =>
      this.computeLifeTableForPlot(p, stages, useSpreadsheet100rx, plot1L0),
    );
    const meanLifeTable = this.computeMeanLifeTable(plotLifeTables, stages);
    const kMatrix = this.computeKSummaryStats(plotLifeTables, stages);
    const corr = this.computeCorrelationMatrix(kMatrix, stages);

    const immatureStages = stages.slice(0, stages.length - 1);
    const xKTotal = kMatrix.plotRows.map((r) => r.kTotal);
    const plotMeta = kMatrix.plotRows.map((r) => ({
      plotNumber: r.plotNumber,
      plotName: r.plotName,
    }));

    const anovaByStage = immatureStages.map((st, idx) => {
      const yKx = kMatrix.plotRows.map((r) => r.kValues[idx] ?? 0);
      return this.linearRegressionAnova(
        xKTotal,
        yKx,
        idx,
        st.codigo,
        st.nome,
        plotMeta,
      );
    });

    const stageRankings: CriticalStageRankingItem[] = immatureStages.map(
      (st, idx) => {
        const anova = anovaByStage[idx];
        const kStat = kMatrix.stageStats[idx];
        const meanRow = meanLifeTable.rows[idx];
        return {
          stageIndex: idx,
          code: st.codigo,
          stageName: st.nome,
          slopeB: anova.slope.coef,
          slopeSe: anova.slope.se,
          slopeCiLow: anova.slope.ci95Low,
          slopeCiHigh: anova.slope.ci95High,
          interceptA: anova.intercept.coef,
          r: anova.r,
          rSquared: anova.rSquared,
          fStat: anova.fStat,
          pValue: anova.pValue,
          significance: anova.significance,
          kxMean: kStat?.mean ?? 0,
          kxSe: kStat?.se ?? 0,
          qx100Mean: meanRow?.qx100 ?? 0,
          mixPct: meanRow?.mixPct ?? 0,
          mixAbs: meanRow?.mix ?? 0,
          potentialIncreasePct: meanRow?.potentialIncreasePct ?? 0,
          potentialFactor: meanRow?.potentialFactor ?? 1,
          isKeyFactor: false,
        };
      },
    );

    const sortedByPodoler = [...stageRankings].sort((a, b) => {
      const aSig = a.pValue < 0.05 && a.slopeB > 0 ? 1 : 0;
      const bSig = b.pValue < 0.05 && b.slopeB > 0 ? 1 : 0;
      if (bSig !== aSig) return bSig - aSig;
      return b.slopeB - a.slopeB;
    });

    const criticalStage = sortedByPodoler[0] ?? null;
    if (criticalStage) {
      const target = stageRankings.find(
        (s) => s.stageIndex === criticalStage.stageIndex,
      );
      if (target) target.isKeyFactor = true;
    }

    return {
      plotLifeTables,
      meanLifeTable,
      kMatrix,
      correlationLabels: corr.labels,
      correlationMatrix: corr.matrix,
      kTotalCorrelations: corr.kTotalCorrelations,
      anovaByStage,
      criticalStage,
      stageRankings,
    };
  }

  private meanSdSe(values: number[]): {
    sum: number;
    mean: number;
    sd: number;
    se: number;
  } {
    const n = values.length;
    if (n === 0) return { sum: 0, mean: 0, sd: 0, se: 0 };
    const sum = values.reduce((a, b) => a + b, 0);
    const mean = sum / n;
    if (n < 2) return { sum, mean, sd: 0, se: 0 };
    const variance =
      values.reduce((acc, v) => acc + (v - mean) ** 2, 0) / (n - 1);
    const sd = Math.sqrt(Math.max(0, variance));
    const se = sd / Math.sqrt(n);
    return { sum, mean, sd, se };
  }

  private pearsonCorrelationTest(
    x: number[],
    y: number[],
  ): {
    r: number;
    tStat: number;
    pValue: number;
    significance: '**' | '*' | 'ns';
  } {
    const n = Math.min(x.length, y.length);
    if (n < 3) {
      return { r: 0, tStat: 0, pValue: 1, significance: 'ns' };
    }
    const xMean = x.reduce((a, b) => a + b, 0) / n;
    const yMean = y.reduce((a, b) => a + b, 0) / n;
    let sxx = 0;
    let syy = 0;
    let sxy = 0;
    for (let i = 0; i < n; i++) {
      const dx = x[i] - xMean;
      const dy = y[i] - yMean;
      sxx += dx * dx;
      syy += dy * dy;
      sxy += dx * dy;
    }
    if (sxx <= 1e-12 || syy <= 1e-12) {
      return { r: 0, tStat: 0, pValue: 1, significance: 'ns' };
    }
    const r = Math.max(-1, Math.min(1, sxy / Math.sqrt(sxx * syy)));
    const df = n - 2;
    const denom = Math.max(1e-12, 1 - r * r);
    const tStat = r * Math.sqrt(df / denom);
    const pValue = this.twoTailedStudentPValue(tStat, df);
    const significance: '**' | '*' | 'ns' =
      pValue < 0.01 ? '**' : pValue < 0.05 ? '*' : 'ns';
    return { r, tStat, pValue, significance };
  }

  private twoTailedStudentPValue(t: number, df: number): number {
    if (!Number.isFinite(t) || df <= 0) return 1;
    const absT = Math.abs(t);
    if (absT < 1e-12) return 1;
    const x = df / (df + absT * absT);
    const p = this.regularizedIncompleteBeta(x, df / 2, 0.5);
    return Math.max(0, Math.min(1, p));
  }

  private studentTCritical95(df: number): number {
    const table: Record<number, number> = {
      1: 12.7062,
      2: 4.3027,
      3: 3.1824,
      4: 2.7764,
      5: 2.5706,
      6: 2.4469,
      7: 2.3646,
      8: 2.306,
      9: 2.2622,
      10: 2.2281,
      11: 2.201,
      12: 2.1788,
      13: 2.1604,
      14: 2.1448,
      15: 2.1314,
      16: 2.1199,
      17: 2.1098,
      18: 2.1009,
      19: 2.093,
      20: 2.086,
      25: 2.0595,
      30: 2.0423,
    };
    if (table[df]) return table[df];
    if (df > 30) return 1.96 + 2.4 / df;
    return 2.306;
  }

  private regularizedIncompleteBeta(x: number, a: number, b: number): number {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    const lnBeta = this.logGamma(a) + this.logGamma(b) - this.logGamma(a + b);
    const front = Math.exp(Math.log(x) * a + Math.log(1 - x) * b - lnBeta);
    if (x < (a + 1) / (a + b + 2)) {
      return (front * this.betaContinuedFraction(x, a, b)) / a;
    }
    return 1 - (front * this.betaContinuedFraction(1 - x, b, a)) / b;
  }

  private betaContinuedFraction(x: number, a: number, b: number): number {
    const maxIter = 200;
    const eps = 3e-12;
    const fpMin = 1e-30;
    const qab = a + b;
    const qap = a + 1;
    const qam = a - 1;
    let c = 1;
    let d = 1 - (qab * x) / qap;
    if (Math.abs(d) < fpMin) d = fpMin;
    d = 1 / d;
    let h = d;
    for (let m = 1; m <= maxIter; m++) {
      const m2 = 2 * m;
      let aa = (m * (b - m) * x) / ((qam + m2) * (a + m2));
      d = 1 + aa * d;
      if (Math.abs(d) < fpMin) d = fpMin;
      c = 1 + aa / c;
      if (Math.abs(c) < fpMin) c = fpMin;
      d = 1 / d;
      h *= d * c;
      aa = (-(a + m) * (qab + m) * x) / ((a + m2) * (qap + m2));
      d = 1 + aa * d;
      if (Math.abs(d) < fpMin) d = fpMin;
      c = 1 + aa / c;
      if (Math.abs(c) < fpMin) c = fpMin;
      d = 1 / d;
      const del = d * c;
      h *= del;
      if (Math.abs(del - 1) < eps) break;
    }
    return h;
  }

  private logGamma(z: number): number {
    const coef = [
      76.18009172947146, -86.50532032941677, 24.01409824083091,
      -1.231739572450155, 0.001208650973866179, -0.000005395239384953,
    ];
    let x = z;
    let y = z;
    let tmp = x + 5.5;
    tmp -= (x + 0.5) * Math.log(tmp);
    let ser = 1.000000000190015;
    for (let j = 0; j < coef.length; j++) {
      y += 1;
      ser += coef[j] / y;
    }
    return -tmp + Math.log((2.5066282746310005 * ser) / x);
  }

  private emptyAnovaResult(
    stageIndex: number,
    code: string,
    stageName: string,
    n: number,
  ): AnovaRegressionResult {
    return {
      stageIndex,
      code,
      stageName,
      n,
      multipleR: 0,
      r: 0,
      rSquared: 0,
      adjRSquared: 0,
      standardError: 0,
      dfRegression: 1,
      dfResidual: Math.max(1, n - 2),
      dfTotal: Math.max(1, n - 1),
      ssRegression: 0,
      ssResidual: 0,
      ssTotal: 0,
      msRegression: 0,
      msResidual: 0,
      fStat: 0,
      pValue: 1,
      significance: 'ns',
      intercept: {
        coef: 0,
        se: 0,
        tStat: 0,
        pValue: 1,
        ci95Low: 0,
        ci95High: 0,
      },
      slope: { coef: 0, se: 0, tStat: 0, pValue: 1, ci95Low: 0, ci95High: 0 },
      points: [],
    };
  }
}
