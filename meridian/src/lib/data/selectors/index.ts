/**
 * Every KPI in the app is derived here from the records in lib/data/workspace.ts (§13): never typed by hand. Pages
 * get these through the query hooks in lib/queries.
 */
export * from "@/lib/data/selectors/cash"
export * from "@/lib/data/selectors/insights"
export * from "@/lib/data/selectors/investments"
export * from "@/lib/data/selectors/invoicing"
export * from "@/lib/data/selectors/net-worth"
export * from "@/lib/data/selectors/obligations"
export * from "@/lib/data/selectors/spending"
