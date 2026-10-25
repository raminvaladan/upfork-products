export const REPORT_TABS = [
  { id: "delivery", label: "Delivery performance", description: "Are we keeping our promises? On-time rate, volume, failures and when deliveries happen." },
  { id: "revenue", label: "Revenue", description: "Delivered revenue, order flow and which clients and service levels drive it." },
  { id: "inventory", label: "Inventory", description: "What the stock is worth, how fast it turns and where it's running short." },
  { id: "fleet", label: "Fleet efficiency", description: "How hard the fleet works: vehicle-hours, productivity, distance and utilisation." },
  { id: "warehouse", label: "Warehouse operations", description: "Capacity, stock movements, today's docks and how inbound carriers perform." },
  { id: "service", label: "Customer service", description: "Failed attempts, why they fail and how quickly we recover them." },
  { id: "custom", label: "My reports", description: "Cards you built yourself and the reports you send on a schedule." },
] as const

export type ReportTab = (typeof REPORT_TABS)[number]["id"]

export const tabLabel = (id: string) => REPORT_TABS.find((t) => t.id === id)?.label ?? "Reports"
