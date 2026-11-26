/* Fixed content from the project papers.
   Rain stations: Paper 4 (Table 1 coordinates; Table 4 pooled return levels;
   Section 3.8 near-term probabilities; Fig. 7 season shares; Section 3.5 days >= 30 mm). */
const STATIONS = [
  { id: "DD", key: "st_DD", lat: 9.61, lon: 41.90, rl10: 88, rl25: 115, p100: 16, d30: 4.5, belg: 77, kiremt: 23, rec: "Dire Dawa" },
  { id: "HR", key: "st_HR", lat: 9.31, lon: 42.09, rl10: 91, rl25: 119, p100: 22, d30: 4.6, belg: 42, kiremt: 58, rec: "Harar", note: "st_harar_note" },
  { id: "JJ", key: "st_JJ", lat: 9.37, lon: 42.72, rl10: 88, rl25: 115, p100: 20, d30: 2.9, belg: 62, kiremt: 31, rec: "Jijiga" },
  { id: "MY", key: "st_MY", lat: 9.42, lon: 42.04, rl10: 76, rl25: 99, p100: 4, d30: 4.8, belg: 17, kiremt: 83, rec: "Haramaya" },
  { id: "BS", key: "st_BS", lat: 9.20, lon: 42.20, rl10: 90, rl25: 118, p100: 24, d30: 3.5, belg: 55, kiremt: 27, rec: "Bisidimo" }
];

/* Flood tiers: same thresholds and colours as the dashboard (share of High + Very High). */
const TIERS = [
  { id: "critical", min: 60, color: "#74142d" },
  { id: "high", min: 35, color: "#c52d1f" },
  { id: "moderate", min: 15, color: "#b4520c" },
  { id: "low", min: 0, color: "#5c7482" }
];
const TIER_ACTIONS = {
  critical: ["act_route", "act_build", "act_cross", "act_drain", "act_raise", "act_warn", "act_report"],
  high: ["act_route", "act_build", "act_drain", "act_cross", "act_raise", "act_crops", "act_report"],
  moderate: ["act_drain", "act_cross", "act_crops", "act_slopes", "act_report"],
  low: ["act_slopes", "act_drain", "act_cross", "act_report"]
};

/* Flood classes in the dashboard's current.png palette. */
const FLOOD_CLASSES = [
  ["very_low", "#fef7c9"], ["low", "#fcb452"], ["moderate", "#ed6e12"], ["high", "#c52d1f"], ["very_high", "#74142d"]
];
const RAIN_RAMP = ["#f5f5f5", "#c7eae5", "#80cdc1", "#35978f", "#01665e", "#003c30"];

/* Map layers: PNG overlays from the dashboard's data folder. */
const LAYERS = [
  { id: "flood", key: "lyr_flood", file: () => "current", bounds: "current" },
  { id: "rain", key: "lyr_rain", file: (s) => "rain_" + s.scen + "_" + s.period, bounds: "rain_ssp245_2060" },
  { id: "gwp", key: "lyr_gwp", file: () => "gw_potential", bounds: "gw_potential",
    legend: [["#eff3ff", "very_low"], ["#bdd7e7", "low"], ["#6baed6", "moderate"], ["#3182bd", "high"], ["#08519c", "very_high"], ["hatch", "gw_outside"]] },
  { id: "wf", key: "lyr_wf", file: () => "gw_waterflood", bounds: "gw_waterflood",
    legend: [["#1a9641", "wf_safe"], ["#d7191c", "wf_flood"], ["#e6e6e6", "other_land"]] },
  { id: "suit", key: "lyr_suit", file: () => "gw_suitability", bounds: "gw_suitability",
    legend: [["#ffffcc", "very_low"], ["#c2e699", "low"], ["#78c679", "moderate"], ["#31a354", "high"], ["#006837", "very_high"]] },
  { id: "dec", key: "lyr_dec", file: () => "gw_decision", bounds: "gw_decision",
    legend: [["#00441b", "dc_per"], ["#74c476", "dc_con"], ["#fd8d3c", "dc_fra"], ["#4292c6", "dc_eme"], ["#e6e6e6", "dc_rare"]] }
];
const ALL_PNGS = ["current", "rain_ssp245_2040", "rain_ssp245_2060", "rain_ssp585_2040", "rain_ssp585_2060",
  "gw_potential", "gw_waterflood", "gw_suitability", "gw_decision"];

const REGION_KEY = { "Dire Dawa": "reg_DD", "Harari": "reg_HR", "Oromia": "reg_OR", "Somali": "reg_SM" };
const DASHBOARD_URL = "https://east-ethiopia-flood-dashboard.netlify.app/";
