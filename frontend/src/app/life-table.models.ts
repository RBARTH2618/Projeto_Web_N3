export interface StageDefinition {
  ordem: number;
  codigo: string;
  nome: string;
}

export interface SamplePoint {
  id: number;
  code: string;
  lat: number;
  lng: number;
}

export interface PlotData {
  id?: number;
  numero: number;
  nome: string;
  areaExperimentalId: string;
  latCentro: number;
  lngCentro: number;
  samples: SamplePoint[];
  counts: number[][];
}

export interface CenarioAnalitico {
  id: string;
  nome: string;
  criadoPor: string;
  usuarioId?: string | null;
  culturaId: string;
  culturaNome: string;
  culturaCientifico: string;
  pragaId: string;
  pragaNome: string;
  pragaCientifico: string;
  usar100rxPlanilha: boolean;
  observacoes: string;
  criadoEm: string;
  stages: StageDefinition[];
  plots: PlotData[];
  analysisSummary?: {
    criticalStageName: string;
    criticalStageCode?: string;
    slopeB?: number;
    kTotalMean: number;
    mortalityMeanPct: number;
  };
}

export interface StageLifeRow {
  stageIndex: number;
  code: string;
  stageName: string;
  soma: number;
  lx: number;
  dx: number;
  lxPct: number;
  qx100: number;
  rx100: number;
  sx: number;
  mmPct: number;
  kx: number;
  lxStd: number;
  dxStd: number;
  qx100Std: number;
  rx100Std: number;
  mmPctStd: number;
  kxStd: number;
  isMaxK: boolean;
  isAdult: boolean;
}

export interface PlotLifeTableResult {
  plotNumber: number;
  plotName: string;
  rows: StageLifeRow[];
  initialEggs: number;
  survivingAdults: number;
  totalDeaths: number;
  totalMortalityPct: number;
  kTotal: number;
  maxKStageCode: string;
  maxKStageName: string;
}

export interface MeanLifeRow {
  stageIndex: number;
  code: string;
  stageName: string;
  lxMean: number;
  lxSd: number;
  lxSe: number;
  dxMean: number;
  dxSd: number;
  dxSe: number;
  lxPct: number;
  qx100: number;
  rx100: number;
  mmPct: number;
  sx: number;
  kxMean: number;
  mix: number;
  mixPct: number;
  potentialIncreasePct: number;
  potentialFactor: number;
  isAdult: boolean;
}

export interface MeanLifeTableResult {
  rows: MeanLifeRow[];
  totalMortalityMeanPct: number;
  totalMortalitySePct: number;
  kTotalMean: number;
  survivalAdultPct: number;
  maxKStageName: string;
  maxMiStageName: string;
}

export interface KStageSummaryStat {
  stageIndex: number;
  code: string;
  stageName: string;
  valuesByPlot: number[];
  sum: number;
  mean: number;
  sd: number;
  se: number;
  pctOfKTotal: number;
}

export interface KMatrixResult {
  plotRows: {
    plotNumber: number;
    plotName: string;
    kValues: number[];
    maxStageIndex: number;
    kTotal: number;
    mortalityPct: number;
  }[];
  stageStats: KStageSummaryStat[];
  kTotalSum: number;
  kTotalMean: number;
  kTotalSd: number;
  kTotalSe: number;
  minMortalityPlot: { plotName: string; mortalityPct: number; kTotal: number };
  maxMortalityPlot: { plotName: string; mortalityPct: number; kTotal: number };
}

export interface CorrelationPairCell {
  rowLabel: string;
  colLabel: string;
  r: number;
  tStat: number;
  df: number;
  pValue: number;
  significance: '**' | '*' | 'ns';
}

export interface AnovaRegressionResult {
  stageIndex: number;
  code: string;
  stageName: string;
  n: number;
  multipleR: number;
  r: number;
  rSquared: number;
  adjRSquared: number;
  standardError: number;
  dfRegression: number;
  dfResidual: number;
  dfTotal: number;
  ssRegression: number;
  ssResidual: number;
  ssTotal: number;
  msRegression: number;
  msResidual: number;
  fStat: number;
  pValue: number;
  significance: '**' | '*' | 'ns';
  intercept: {
    coef: number;
    se: number;
    tStat: number;
    pValue: number;
    ci95Low: number;
    ci95High: number;
  };
  slope: {
    coef: number;
    se: number;
    tStat: number;
    pValue: number;
    ci95Low: number;
    ci95High: number;
  };
  points: {
    plotNumber: number;
    plotName: string;
    xKTotal: number;
    yKx: number;
    yHat: number;
  }[];
}

export interface CriticalStageComparison {
  stageIndex: number;
  code: string;
  stageName: string;
  slopeB: number;
  slopeSe: number;
  slopeCiLow: number;
  slopeCiHigh: number;
  interceptA: number;
  r: number;
  rSquared: number;
  fStat: number;
  pValue: number;
  significance: '**' | '*' | 'ns';
  kxMean: number;
  kxSe: number;
  qx100Mean: number;
  mixPct: number;
  mixAbs: number;
  potentialIncreasePct: number;
  potentialFactor: number;
  isKeyFactor: boolean;
}

export type RankingCriterion = 'podoler' | 'mi' | 'potencial' | 'r2';
