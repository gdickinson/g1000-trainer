// g1000-trainer/charts — FAA d-TPP chart plates (public domain),
// KCDW/KTEB/KHPN subset. Pass this module to registerCharts().
export const CHART_META: { cycle: string; [key: string]: unknown };
export const CHARTS: Record<string, Array<Record<string, unknown>>>;
export const CHART_IMGS: Record<string, string>;
declare const charts: {
  CHART_META: typeof CHART_META;
  CHARTS: typeof CHARTS;
  CHART_IMGS: typeof CHART_IMGS;
};
export default charts;
