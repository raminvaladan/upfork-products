/**
 * The cast: fictional clients, suppliers, carriers, people and the product catalogue. No real company names
 * or carrier trademarks; addresses are real streets with invented tenants.
 */
import type { Category, RoleId, ServiceLevel, VehicleType, Fuel } from "@/lib/domain/types"
import type { WarehouseCode } from "@/lib/data/network"

export const COMPANY = {
  name: "Wayline Logistics",
  network: "NY/NJ Network",
  email: "ops@wayline.example",
  phone: "+1 (718) 555-0140",
  address: "1200 Oak Point Ave, Bronx, NY 10474",
}

export const CARRIERS = ["Northline Freight", "Parcelway", "Metro Courier", "Harbor Express", "Tri-State Linehaul"] as const

type UserRow = [id: string, name: string, role: RoleId, title: string, warehouses: WarehouseCode[] | "all", status: "active" | "invited" | "suspended", twoFactor: boolean]

export const USERS: UserRow[] = [
  ["USR-01", "Jordan Avery", "admin", "Head of Operations", "all", "active", true],
  ["USR-02", "Samira Khan", "ops_manager", "Operations Manager", "all", "active", true],
  ["USR-03", "Daniel Ortiz", "dispatcher", "Dispatcher · Brooklyn", ["WH-NY-K", "WH-NY-Q"], "active", true],
  ["USR-04", "Lena Fischer", "dispatcher", "Dispatcher · Newark", ["WH-NJ-N"], "active", false],
  ["USR-05", "Marcus Reed", "warehouse", "Warehouse Lead · Bronx", ["WH-NY-B"], "active", true],
  ["USR-06", "Ana Lima", "warehouse", "Warehouse Lead · Queens", ["WH-NY-Q"], "active", false],
  ["USR-07", "Peter Novak", "finance", "Finance Controller", "all", "active", true],
  ["USR-08", "Keisha Grant", "dispatcher", "Customer Service Lead", "all", "active", false],
  ["USR-09", "Hiro Sato", "viewer", "Operations Analyst", "all", "active", false],
  ["USR-10", "Claire Dubois", "warehouse", "Warehouse Supervisor · Newark", ["WH-NJ-N"], "invited", false],
]

export const ROLES: Record<RoleId, { label: string; description: string }> = {
  admin: { label: "Admin", description: "Everything, including settings, roles and billing." },
  ops_manager: { label: "Operations manager", description: "Runs the network: orders, fleet, routes, inventory and reports." },
  dispatcher: { label: "Dispatcher", description: "Plans and dispatches routes, manages shipments and drivers." },
  warehouse: { label: "Warehouse", description: "Receives, transfers and adjusts stock; manages docks." },
  finance: { label: "Finance", description: "Reads everything; approves adjustments and manages purchase orders." },
  viewer: { label: "Viewer", description: "Read-only access to operations and reports." },
}

export const PERMISSION_RESOURCES = [
  "Orders",
  "Shipments",
  "Routes",
  "Vehicles",
  "Drivers",
  "Products",
  "Stock ledger",
  "Purchase orders",
  "Transfers",
  "Adjustments",
  "Warehouses",
  "Clients & suppliers",
  "Reports",
  "Settings",
] as const

export type PermissionResource = (typeof PERMISSION_RESOURCES)[number]
export type Action = "read" | "write" | "create" | "delete"

const all = { read: true, write: true, create: true, delete: true }
const rwc = { read: true, write: true, create: true, delete: false }
const rw = { read: true, write: true, create: false, delete: false }
const r = { read: true, write: false, create: false, delete: false }
const none = { read: false, write: false, create: false, delete: false }

export const DEFAULT_PERMISSIONS: Record<RoleId, Record<PermissionResource, Record<Action, boolean>>> = {
  admin: Object.fromEntries(PERMISSION_RESOURCES.map((k) => [k, all])) as Record<PermissionResource, Record<Action, boolean>>,
  ops_manager: Object.fromEntries(PERMISSION_RESOURCES.map((k) => [k, k === "Settings" ? r : k === "Reports" ? rw : rwc])) as Record<PermissionResource, Record<Action, boolean>>,
  dispatcher: {
    Orders: rwc, Shipments: rwc, Routes: all, Vehicles: rw, Drivers: rw, Products: r, "Stock ledger": r, "Purchase orders": r,
    Transfers: r, Adjustments: r, Warehouses: r, "Clients & suppliers": r, Reports: r, Settings: none,
  },
  warehouse: {
    Orders: rw, Shipments: r, Routes: r, Vehicles: r, Drivers: r, Products: rwc, "Stock ledger": r, "Purchase orders": rwc,
    Transfers: all, Adjustments: rwc, Warehouses: rw, "Clients & suppliers": r, Reports: r, Settings: none,
  },
  finance: {
    Orders: r, Shipments: r, Routes: r, Vehicles: r, Drivers: r, Products: rw, "Stock ledger": r, "Purchase orders": all,
    Transfers: r, Adjustments: rw, Warehouses: r, "Clients & suppliers": rwc, Reports: rw, Settings: r,
  },
  viewer: Object.fromEntries(PERMISSION_RESOURCES.map((k) => [k, k === "Settings" ? none : r])) as Record<PermissionResource, Record<Action, boolean>>,
}

export const DRIVER_NAMES = [
  "Ethan Brooks", "Maria Santos", "Darnell Washington", "Priya Raman", "Kevin O'Connor", "Luis Herrera", "Aisha Bello",
  "Tommy Nguyen", "Rachel Goldberg", "Andre Jackson", "Sofia Moretti", "Jamal Carter", "Mei Lin", "Carlos Mendoza",
  "Grace Kim", "Malik Thompson", "Elena Petrova", "Omar Haddad", "Marcus Bell", "Yuki Tanaka", "Brianna Lewis",
  "Victor Alvarez", "Hannah Schmidt", "Dev Patel", "Nia Robinson", "Sean Murphy", "Fatima Diallo", "Jorge Ramirez",
  "Chloe Martin", "Isaac Cohen", "Tanya Ivanova", "Reggie Coleman", "Lucia Fernandez", "Kwame Mensah", "Olivia Park",
  "Ryan Walsh",
] as const

export const LANGUAGES = ["English", "Spanish", "Mandarin", "Russian", "Haitian Creole", "Bengali", "Arabic", "Korean", "Polish", "French"]

type VehicleRow = [id: string, type: VehicleType, model: string, fuel: Fuel, kg: number, m3: number, pallets: number, home: WarehouseCode, year: number]

export const VEHICLES: VehicleRow[] = [
  ["TRK-201", "truck", "26 ft box truck", "Diesel", 4500, 40, 12, "WH-NY-B", 2021],
  ["TRK-202", "truck", "26 ft box truck", "Diesel", 4500, 40, 12, "WH-NY-B", 2022],
  ["TRK-203", "truck", "24 ft box truck", "CNG", 4000, 36, 10, "WH-NY-B", 2023],
  ["VAN-011", "van", "High-roof cargo van", "Gasoline", 1600, 13, 3, "WH-NY-B", 2022],
  ["VAN-012", "van", "Electric cargo van", "Electric", 1300, 11, 3, "WH-NY-B", 2024],
  ["RFR-301", "reefer", "18 ft reefer truck", "Diesel", 3200, 26, 8, "WH-NY-B", 2022],
  ["RFR-302", "reefer", "18 ft reefer truck", "Diesel", 3200, 26, 8, "WH-NY-B", 2020],
  ["TRK-211", "truck", "26 ft box truck", "Diesel", 4500, 40, 12, "WH-NY-B", 2019],
  ["VAN-021", "van", "High-roof cargo van", "Gasoline", 1600, 13, 3, "WH-NY-B", 2021],
  ["TRK-204", "truck", "26 ft box truck", "Diesel", 4500, 40, 12, "WH-NJ-N", 2022],
  ["TRK-205", "truck", "24 ft box truck", "CNG", 4000, 36, 10, "WH-NJ-N", 2023],
  ["TRK-206", "truck", "26 ft box truck", "Diesel", 4500, 40, 12, "WH-NJ-N", 2021],
  ["VAN-013", "van", "High-roof cargo van", "Gasoline", 1600, 13, 3, "WH-NJ-N", 2023],
  ["VAN-014", "van", "Electric cargo van", "Electric", 1300, 11, 3, "WH-NJ-N", 2024],
  ["VAN-015", "van", "High-roof cargo van", "Gasoline", 1600, 13, 3, "WH-NJ-N", 2022],
  ["RFR-303", "reefer", "20 ft reefer truck", "Diesel", 3600, 30, 9, "WH-NJ-N", 2023],
  ["TRK-212", "truck", "24 ft box truck", "Diesel", 4000, 36, 10, "WH-NJ-N", 2020],
  ["TRK-207", "truck", "24 ft box truck", "CNG", 4000, 36, 10, "WH-NY-K", 2022],
  ["TRK-208", "truck", "26 ft box truck", "Diesel", 4500, 40, 12, "WH-NY-K", 2021],
  ["VAN-016", "van", "High-roof cargo van", "Gasoline", 1600, 13, 3, "WH-NY-K", 2021],
  ["VAN-017", "van", "Electric cargo van", "Electric", 1300, 11, 3, "WH-NY-K", 2024],
  ["BIKE-025", "bike", "Cargo e-bike", "Electric", 180, 1.2, 0, "WH-NY-K", 2024],
  ["BIKE-026", "bike", "Cargo e-bike", "Electric", 180, 1.2, 0, "WH-NY-K", 2024],
  ["BIKE-027", "bike", "Cargo e-trike", "Electric", 250, 1.6, 0, "WH-NY-K", 2023],
  ["BIKE-028", "bike", "Cargo e-bike", "Electric", 180, 1.2, 0, "WH-NY-K", 2024],
  ["VAN-022", "van", "High-roof cargo van", "Gasoline", 1600, 13, 3, "WH-NY-K", 2018],
  ["TRK-209", "truck", "26 ft box truck", "Diesel", 4500, 40, 12, "WH-NY-Q", 2023],
  ["TRK-210", "truck", "24 ft box truck", "CNG", 4000, 36, 10, "WH-NY-Q", 2022],
  ["VAN-018", "van", "High-roof cargo van", "Gasoline", 1600, 13, 3, "WH-NY-Q", 2022],
  ["VAN-019", "van", "Electric cargo van", "Electric", 1300, 11, 3, "WH-NY-Q", 2023],
  ["VAN-020", "van", "High-roof cargo van", "Gasoline", 1600, 13, 3, "WH-NY-Q", 2021],
  ["RFR-304", "reefer", "18 ft reefer truck", "Diesel", 3200, 26, 8, "WH-NY-Q", 2024],
  ["BIKE-029", "bike", "Cargo e-bike", "Electric", 180, 1.2, 0, "WH-NY-Q", 2023],
  ["BIKE-030", "bike", "Cargo e-trike", "Electric", 250, 1.6, 0, "WH-NY-Q", 2024],
]

type ClientRow = [id: string, name: string, industry: string, tier: "Enterprise" | "Growth" | "Standard", cats: Category[], service: ServiceLevel, contact: string]

export const CLIENTS: ClientRow[] = [
  ["CLI-1001", "Hudson Grocers", "Grocery retail", "Enterprise", ["Grocery", "Home & Kitchen"], "next_day", "Nadia Flores"],
  ["CLI-1002", "Brightline Pharmacy", "Pharmacy", "Enterprise", ["Health & Beauty", "Grocery"], "same_day", "Arjun Mehta"],
  ["CLI-1003", "Kestrel Outfitters", "Outdoor retail", "Growth", ["Sports & Outdoors", "Apparel"], "standard", "Becca Lowell"],
  ["CLI-1004", "Ironbound Bakery Co.", "Food service", "Standard", ["Grocery", "Home & Kitchen"], "next_day", "Paulo Duarte"],
  ["CLI-1005", "Northgate Apparel", "Fashion retail", "Growth", ["Apparel"], "standard", "Imani Wright"],
  ["CLI-1006", "Palisade Home Goods", "Home retail", "Enterprise", ["Home & Kitchen", "Tools & Hardware"], "next_day", "Gregory Hale"],
  ["CLI-1007", "Greenpoint Coffee Roasters", "Hospitality", "Standard", ["Grocery", "Home & Kitchen"], "scheduled", "Ola Nowak"],
  ["CLI-1008", "Meridian Medical Supply", "Healthcare", "Enterprise", ["Health & Beauty", "Office Supplies"], "same_day", "Dr. Lisa Chen"],
  ["CLI-1009", "Atlas Office Interiors", "Office supplies", "Growth", ["Office Supplies", "Electronics"], "standard", "Henry Vaughn"],
  ["CLI-1010", "Bluefin Seafood Market", "Grocery retail", "Standard", ["Grocery"], "scheduled", "Kenji Mori"],
  ["CLI-1011", "Canal Street Electronics", "Electronics retail", "Growth", ["Electronics"], "next_day", "Wei Zhang"],
  ["CLI-1012", "Sunset Park Textiles", "Wholesale", "Standard", ["Apparel", "Home & Kitchen"], "standard", "Rosa Delgado"],
  ["CLI-1013", "Harborview Wine & Spirits", "Beverage retail", "Growth", ["Grocery"], "scheduled", "Liam Gallagher"],
  ["CLI-1014", "Liberty Hardware", "Hardware retail", "Enterprise", ["Tools & Hardware", "Home & Kitchen"], "next_day", "Frank DeLuca"],
  ["CLI-1015", "Fulton Fresh Market", "Grocery retail", "Growth", ["Grocery", "Health & Beauty"], "next_day", "Amara Okafor"],
  ["CLI-1016", "Bayonne Auto Parts", "Automotive", "Standard", ["Tools & Hardware"], "standard", "Steve Kowalski"],
  ["CLI-1017", "Queensboro Florist Supply", "Wholesale", "Standard", ["Home & Kitchen", "Grocery"], "same_day", "Mina Park"],
  ["CLI-1018", "Riverside Books & Stationery", "Specialty retail", "Standard", ["Office Supplies"], "standard", "Theo Grant"],
  ["CLI-1019", "Westbrook Linens", "Hospitality", "Standard", ["Home & Kitchen", "Apparel"], "standard", "Carla Benedetti"],
  ["CLI-1020", "Empire Pet Supply", "Pet retail", "Growth", ["Home & Kitchen", "Grocery"], "next_day", "Jasmine Cole"],
  ["CLI-1021", "Union Square Optics", "Specialty retail", "Standard", ["Health & Beauty", "Apparel"], "scheduled", "David Levin"],
  ["CLI-1022", "Montclair Kitchenware", "Home retail", "Growth", ["Home & Kitchen"], "standard", "Sarah Whitfield"],
  ["CLI-1023", "Astoria Beverage Co.", "Beverage wholesale", "Enterprise", ["Grocery"], "next_day", "Nikos Papadakis"],
  ["CLI-1024", "Lenox Medical Labs", "Healthcare", "Growth", ["Health & Beauty", "Office Supplies"], "same_day", "Dr. Omar Aziz"],
]

/** The client that went quiet: its last order is 74 days old, so it's dormant everywhere. */
export const DORMANT_CLIENT = "CLI-1019"

type SupplierRow = [id: string, name: string, category: string, contact: string, lead: number, city: string, state: string]

export const SUPPLIERS: SupplierRow[] = [
  ["SUP-1001", "Coastal Packaging Co.", "Packaging & paper", "Diane Holt", 3, "Edison", "NJ"],
  ["SUP-1002", "Granite State Electronics", "Electronics", "Marco Bianchi", 5, "Nashua", "NH"],
  ["SUP-1003", "Pioneer Apparel Mills", "Apparel", "June Park", 7, "Charlotte", "NC"],
  ["SUP-1004", "Evergreen Home Supply", "Home & kitchen", "Rob Fenton", 4, "Allentown", "PA"],
  ["SUP-1005", "Summit Sporting Goods", "Sports & outdoors", "Kara Lindqvist", 6, "Burlington", "VT"],
  ["SUP-1006", "Lakeside Beauty Labs", "Health & beauty", "Priyanka Das", 4, "Stamford", "CT"],
  ["SUP-1007", "Blue Ridge Foods", "Grocery", "Wade Turner", 3, "Harrisburg", "PA"],
  ["SUP-1008", "Keystone Tools & Hardware", "Tools & hardware", "Bill Sorensen", 5, "Pittsburgh", "PA"],
  ["SUP-1009", "Silverline Audio", "Electronics", "Tess Morgan", 6, "Hartford", "CT"],
  ["SUP-1010", "Harvest Kitchen Imports", "Grocery", "Luca Romano", 6, "Newark", "NJ"],
  ["SUP-1011", "Redwood Office Works", "Office supplies", "Alan Ruiz", 4, "Albany", "NY"],
  ["SUP-1012", "Clearwater Wellness", "Health & beauty", "Monica Reyes", 5, "Providence", "RI"],
]

/** [name, icon, cost, price, kg, units per pallet, unit] */
type ProductRow = [string, string, number, number, number, number, string]

export const PRODUCT_CATALOG: Record<Category, { prefix: string; suppliers: string[]; rows: ProductRow[] }> = {
  Electronics: {
    prefix: "ELC",
    suppliers: ["SUP-1002", "SUP-1009"],
    rows: [
      ["Wireless Headphones Pro", "headphones", 62, 129, 0.45, 96, "each"],
      ["Smart Watch Ultra", "watch", 138, 279, 0.25, 240, "each"],
      ["4K Action Camera", "camera", 94, 199, 0.35, 160, "each"],
      ["Bluetooth Speaker Mini", "speaker", 17.5, 44.99, 0.4, 200, "each"],
      ["Noise-Cancelling Headset", "headset", 48, 99, 0.38, 120, "each"],
      ["USB-C Charging Hub", "usb", 14, 34.99, 0.18, 400, "each"],
      ["Mechanical Keyboard TKL", "keyboard", 41, 89, 0.9, 80, "each"],
      ["Wireless Mouse", "mouse", 9.5, 24.99, 0.12, 480, "each"],
      ["27-inch 4K Monitor", "monitor", 168, 329, 6.2, 18, "each"],
      ["Portable SSD 1 TB", "hard-drive", 54, 109, 0.1, 500, "each"],
      ["HD Webcam 1080p", "webcam", 22, 54.99, 0.2, 300, "each"],
      ["Smart Plug 4-pack", "plug", 15, 36.99, 0.5, 240, "pack"],
      ["Power Bank 20,000 mAh", "battery-charging", 16, 39.99, 0.42, 280, "each"],
      ["HDMI 2.1 Cable 2 m", "cable", 4.2, 14.99, 0.15, 900, "each"],
      ["Aluminium Tablet Stand", "tablet", 11, 29.99, 0.6, 220, "each"],
    ],
  },
  Apparel: {
    prefix: "APP",
    suppliers: ["SUP-1003"],
    rows: [
      ["Performance Running Jacket", "shirt", 31, 79, 0.4, 150, "each"],
      ["Merino Crew Socks 3-pack", "footprints", 8, 21.99, 0.2, 600, "pack"],
      ["Waterproof Hiking Boots", "footprints", 52, 129, 1.3, 60, "pair"],
      ["Organic Cotton Tee 5-pack", "shirt", 18, 44.99, 0.9, 200, "pack"],
      ["Fleece Quarter-Zip", "shirt", 21, 54, 0.55, 140, "each"],
      ["Packable Rain Shell", "umbrella", 26, 69, 0.3, 180, "each"],
      ["Commuter Backpack 20 L", "backpack", 24, 64, 0.8, 90, "each"],
      ["Polarized Sunglasses", "glasses", 12, 39, 0.05, 800, "each"],
      ["Leather Work Gloves", "hand", 7.5, 19.99, 0.25, 500, "pair"],
      ["Thermal Base Layer Set", "shirt", 19, 49, 0.45, 220, "set"],
      ["Canvas Tote Bag", "shopping-bag", 4, 14.99, 0.3, 700, "each"],
      ["Trail Running Shoes", "footprints", 47, 119, 0.9, 72, "pair"],
      ["Wool Knit Scarf", "ribbon", 9, 26, 0.2, 500, "each"],
      ["Slim Chino Trousers", "shirt", 17, 49, 0.5, 240, "each"],
      ["Insulated Parka", "snowflake", 64, 169, 1.4, 50, "each"],
    ],
  },
  "Home & Kitchen": {
    prefix: "HOM",
    suppliers: ["SUP-1004"],
    rows: [
      ["Cast Iron Skillet 12 in", "cooking-pot", 18, 44.99, 3.4, 90, "each"],
      ["Stainless Cookware Set", "cooking-pot", 92, 219, 8.5, 24, "set"],
      ["Chef's Knife 8 in", "utensils-crossed", 21, 59, 0.3, 400, "each"],
      ["Glass Food Containers 10-pc", "container", 13, 34.99, 2.1, 120, "set"],
      ["Drip Coffee Maker", "coffee", 28, 69, 2.6, 60, "each"],
      ["Electric Kettle 1.7 L", "cup-soda", 15, 39.99, 1.2, 120, "each"],
      ["LED Desk Lamp", "lamp-desk", 16, 42, 1.1, 140, "each"],
      ["Cotton Bath Towel Set", "bath", 19, 49, 2.2, 110, "set"],
      ["Queen Sheet Set", "bed-double", 27, 69, 1.8, 130, "set"],
      ["Memory Foam Pillow", "bed", 14, 39, 1.2, 80, "each"],
      ["Bamboo Cutting Board", "chef-hat", 7, 22, 1.1, 300, "each"],
      ["Ceramic Dinner Plates 6-pc", "utensils", 17, 44, 4.2, 70, "set"],
      ["Robot Vacuum S2", "fan", 118, 249, 3.8, 40, "each"],
      ["Scented Candle Trio", "flame", 9, 28, 1.2, 240, "set"],
      ["Linen Throw Blanket", "sofa", 23, 59, 1.1, 150, "each"],
    ],
  },
  "Health & Beauty": {
    prefix: "HLT",
    suppliers: ["SUP-1006", "SUP-1012"],
    rows: [
      ["Daily Moisturizer SPF 30", "droplet", 6.5, 18.99, 0.12, 900, "each"],
      ["Vitamin D3 Gummies", "pill", 5, 14.99, 0.18, 1200, "bottle"],
      ["Electric Toothbrush", "sparkles", 21, 59, 0.4, 300, "each"],
      ["Hand Sanitizer 500 ml", "spray-can", 2.8, 7.99, 0.55, 600, "bottle"],
      ["Nitrile Gloves 100-ct", "hand", 6, 16.99, 0.6, 500, "box"],
      ["Digital Thermometer", "thermometer", 7, 19.99, 0.08, 1500, "each"],
      ["First Aid Kit Pro", "briefcase-medical", 14, 39, 1.1, 160, "each"],
      ["Shampoo & Conditioner Duo", "bubbles", 7, 21, 1.1, 360, "set"],
      ["Reusable Face Masks 10-pk", "shield-plus", 5, 14, 0.2, 800, "pack"],
      ["Protein Powder 2 lb", "dumbbell", 16, 39.99, 1, 240, "tub"],
      ["Blood Pressure Monitor", "heart-pulse", 26, 64, 0.6, 180, "each"],
      ["Lip Balm 4-pack", "heart", 2.2, 7.49, 0.04, 3000, "pack"],
      ["Allergy Relief 60-ct", "pill-bottle", 6, 17.99, 0.1, 1400, "bottle"],
      ["Bamboo Toothbrush 4-pk", "leaf", 3, 9.99, 0.08, 2000, "pack"],
      ["Sunscreen Lotion SPF 50", "sun", 6, 16.49, 0.25, 900, "bottle"],
    ],
  },
  Grocery: {
    prefix: "GRC",
    suppliers: ["SUP-1007", "SUP-1010"],
    rows: [
      ["Arabica Coffee Beans 1 kg", "coffee", 11, 26, 1.05, 400, "bag"],
      ["Extra Virgin Olive Oil 1 L", "droplets", 7.5, 17.99, 1.0, 480, "bottle"],
      ["Sparkling Water 12-pack", "cup-soda", 4.2, 9.99, 4.5, 90, "case"],
      ["Organic Rolled Oats 2 kg", "wheat", 4.8, 11.49, 2.05, 300, "bag"],
      ["Basmati Rice 5 kg", "wheat", 9, 21.99, 5.1, 160, "bag"],
      ["Dark Chocolate Bars 12-ct", "candy", 10, 27, 1.2, 320, "case"],
      ["Green Tea 100 bags", "leaf", 4, 10.99, 0.3, 900, "box"],
      ["Marinara Sauce 6-pack", "soup", 8, 19.49, 4.3, 120, "case"],
      ["Almond Butter 16 oz", "nut", 5.5, 12.99, 0.5, 600, "jar"],
      ["Sea Salt Crackers 8-ct", "cookie", 6, 14.49, 1.6, 260, "case"],
      ["Cold Brew Concentrate", "glass-water", 6.5, 15.99, 1.1, 360, "bottle"],
      ["Maple Syrup 500 ml", "tree-deciduous", 7, 16.99, 0.7, 500, "bottle"],
      ["Frozen Berry Mix 1 kg", "cherry", 4.5, 10.99, 1.0, 400, "bag"],
      ["Greek Yogurt 12-pack", "milk", 9, 19.99, 2.0, 180, "case"],
      ["Fresh Salmon Fillets 2 kg", "fish", 28, 54, 2.1, 140, "case"],
    ],
  },
  "Sports & Outdoors": {
    prefix: "SPT",
    suppliers: ["SUP-1005"],
    rows: [
      ["Adjustable Dumbbells 25 lb", "dumbbell", 62, 149, 11.5, 24, "pair"],
      ["Yoga Mat 6 mm", "layers", 11, 32, 1.2, 160, "each"],
      ["2-Person Dome Tent", "tent", 58, 139, 2.8, 50, "each"],
      ["Insulated Water Bottle 1 L", "glass-water", 8, 27, 0.4, 500, "each"],
      ["Trekking Poles Pair", "mountain", 19, 49, 0.6, 200, "pair"],
      ["Sleeping Bag 20°F", "moon", 36, 89, 1.6, 60, "each"],
      ["Resistance Bands Set", "activity", 7, 24, 0.5, 400, "set"],
      ["Camping Lantern LED", "lamp", 12, 32, 0.5, 220, "each"],
      ["Bike Helmet MIPS", "bike", 31, 79, 0.45, 90, "each"],
      ["Foam Roller 18 in", "cylinder", 9, 26, 0.6, 140, "each"],
      ["Soccer Ball Size 5", "volleyball", 10, 29, 0.45, 160, "each"],
      ["Jump Rope Speed", "activity", 4, 14.99, 0.2, 800, "each"],
      ["Portable Camp Stove", "flame-kindling", 24, 59, 1.1, 120, "each"],
      ["Kayak Dry Bag 20 L", "waves-horizontal", 9, 24.99, 0.4, 300, "each"],
      ["Fishing Rod Combo", "fish-symbol", 33, 79, 1.4, 70, "each"],
    ],
  },
  "Office Supplies": {
    prefix: "OFF",
    suppliers: ["SUP-1011", "SUP-1001"],
    rows: [
      ["Copy Paper Letter, 10 reams", "file-text", 28, 54, 23, 40, "case"],
      ["Gel Pens 24-pack", "pen", 6, 15.99, 0.4, 900, "pack"],
      ["Hardcover Notebook A5", "notebook", 4, 13.99, 0.35, 700, "each"],
      ["Ergonomic Office Chair", "armchair", 118, 259, 17, 12, "each"],
      ["Height-Adjustable Desk", "monitor-up", 210, 449, 32, 8, "each"],
      ["Laser Printer Toner", "printer", 34, 79, 1.2, 160, "each"],
      ["Sticky Notes 12-pack", "sticky-note", 5, 12.99, 0.5, 800, "pack"],
      ["Document Shredder", "shredder", 46, 109, 7.5, 30, "each"],
      ["Desk Organizer Set", "inbox", 9, 24, 1.1, 200, "set"],
      ["Whiteboard 36x24 in", "presentation", 22, 54, 4.4, 50, "each"],
      ["Shipping Boxes 25-pack", "package", 14, 32, 6.5, 60, "bundle"],
      ["Packing Tape 6 rolls", "circle-dot", 6, 15.99, 1.4, 400, "pack"],
      ["Label Printer", "tag", 39, 89, 1.1, 120, "each"],
      ["Paper Clips 1000-ct", "paperclip", 2, 6.99, 0.6, 1500, "box"],
      ["Calculator Desktop", "calculator", 8, 19.99, 0.3, 500, "each"],
    ],
  },
  "Tools & Hardware": {
    prefix: "TLS",
    suppliers: ["SUP-1008"],
    rows: [
      ["Cordless Drill 20 V", "drill", 54, 129, 1.7, 80, "each"],
      ["Claw Hammer 16 oz", "hammer", 9, 24.99, 0.7, 300, "each"],
      ["Socket Wrench Set 40-pc", "wrench", 28, 69, 3.1, 90, "set"],
      ["Measuring Tape 25 ft", "ruler", 5, 14.99, 0.35, 600, "each"],
      ["LED Work Light", "lightbulb", 17, 44, 1.2, 140, "each"],
      ["Screwdriver Set 12-pc", "screw", 11, 29, 0.9, 260, "set"],
      ["Safety Glasses 12-pk", "glasses", 14, 34, 0.6, 300, "pack"],
      ["Extension Cord 50 ft", "unplug", 16, 39, 2.2, 120, "each"],
      ["Utility Knife", "slice", 4, 11.99, 0.15, 900, "each"],
      ["Step Ladder 6 ft", "chevrons-up", 38, 89, 7.8, 20, "each"],
      ["Work Boots Steel Toe", "hard-hat", 49, 119, 1.8, 60, "pair"],
      ["Duct Tape 3-pack", "circle-dot", 5, 13.49, 0.9, 500, "pack"],
      ["Circular Saw 7¼ in", "disc", 64, 149, 4.3, 40, "each"],
      ["Tool Box 22 in", "toolbox", 18, 44, 2.6, 80, "each"],
      ["Car Battery Charger", "battery-charging", 32, 74, 2.4, 90, "each"],
    ],
  },
}

export const CATEGORIES = Object.keys(PRODUCT_CATALOG) as Category[]
