/**
 * Sofreh's domain model. Every page reads these shapes; the mock API and the seed produce them.
 * Money is always an integer in the currency's minor units (cents for USD, Toman for IRT).
 * Timestamps are ISO strings in UTC.
 */

export type CurrencyCode = "USD" | "EUR" | "GBP" | "AED" | "TRY" | "IRT" | "IRR";
/** An integer amount in minor units of the record's currency. */
export type Minor = number;
export type Money = { amount: Minor; currency: CurrencyCode };
export type Localized = { en: string; fa: string };
export type Locale = "en" | "fa";

export type Channel = "dine_in" | "takeaway" | "delivery" | "qr";
export type Course = "starter" | "main" | "dessert" | "drink";
export type Allergen =
  | "gluten"
  | "crustaceans"
  | "eggs"
  | "fish"
  | "peanuts"
  | "soy"
  | "milk"
  | "nuts"
  | "celery"
  | "mustard"
  | "sesame"
  | "sulphites"
  | "lupin"
  | "molluscs";
export type DietTag = "vegetarian" | "vegan" | "halal" | "gluten_free" | "contains_meat" | "seafood" | "egg";
export type Unit = "g" | "kg" | "ml" | "l" | "pc";
export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6; // 0 = Sunday

/** Days × time ranges ("HH:mm" in store time). Empty = always. */
export type Schedule = { days: Weekday[]; from: string; to: string }[];

export type CategoryKey = "burgers" | "pizza" | "grill" | "bowls" | "pasta" | "sides" | "desserts" | "drinks";

export type BranchOverride = "hours" | "menu" | "prices" | "taxes" | "printers" | "receipt";

export interface Branch {
  id: string;
  name: Localized;
  address: Localized;
  timezone: string;
  currency: CurrencyCode;
  taxProfileId: string;
  open: boolean;
  phone?: string;
  managerId?: string;
  seats?: number;
  /** What this branch sets for itself; everything else follows the main store's settings. */
  overrides?: Partial<Record<BranchOverride, boolean>>;
}

export interface Station {
  id: string;
  code: string;
  name: Localized;
  color: string;
  slaWarnMin: number;
  slaLateMin: number;
}

export interface Category {
  id: string;
  key: CategoryKey;
  name: Localized;
  description: Localized;
  icon: string;
  heroImageId: string;
  plateTint: string;
  angle: number;
  sortOrder: number;
  active: boolean;
  defaultStationId: string;
  defaultCourse: Course;
  schedule?: Schedule;
  channels: Channel[];
}

export type Badge = "bestseller" | "new" | "chef" | "seasonal";

export interface MenuItem {
  id: string;
  sku: string;
  name: Localized;
  description: Localized;
  categoryId: string;
  images: string[];
  price: Money;
  channelPrices?: Partial<Record<Channel, Money>>;
  cost?: Money;
  taxClassId: string;
  diet: DietTag[];
  allergens: Allergen[];
  spice: 0 | 1 | 2 | 3;
  calories?: number;
  badges: Badge[];
  prepMinutes: number;
  stationId: string;
  defaultCourse: Course;
  modifierGroupIds: string[];
  recipe: RecipeLine[];
  availability: { status: "available" | "86" | "hidden"; until?: string; auto86?: boolean; reason?: string };
  schedule?: Schedule;
  visibility: Channel[];
  active: boolean;
  sortOrder: number;
  updatedAt: string;
  /** Price history for the sparkline in the item editor. */
  priceHistory?: { at: string; amount: Minor }[];
  /** Where `cost` comes from: the recipe (kept in sync on save) or a figure typed in. Unset = inferred. */
  costSource?: "recipe" | "manual";
  /** Per-dish overrides of an attached modifier group's rules, by group id. */
  modifierOverrides?: Record<string, { required?: boolean; min?: number; max?: number }>;
  /** A seasonal window ("MM-DD" to "MM-DD", repeating every year). */
  season?: { from: string; to: string };
  /** False keeps the dish on sale when an ingredient runs out (auto-86 is on by default). */
  autoEightySix?: boolean;
}

export interface ModifierOption {
  id: string;
  name: Localized;
  priceDelta: Money;
  isDefault?: boolean;
  /** When true the option can be taken more than once (e.g. an extra skewer × 2). */
  allowQty?: boolean;
  recipe?: RecipeLine[];
}

export interface ModifierGroup {
  id: string;
  name: Localized;
  selection: "single" | "multi";
  required: boolean;
  min: number;
  max: number;
  options: ModifierOption[];
  active: boolean;
}

export interface RecipeLine {
  ingredientId: string;
  qty: number;
  unit: Unit;
  wastePct?: number;
}

export interface ComboSlot {
  id: string;
  label: Localized;
  categoryIds: string[];
  itemIds?: string[];
  defaultItemId: string;
  required: boolean;
  upcharges?: Record<string, Minor>;
}

export interface Combo {
  id: string;
  name: Localized;
  description: Localized;
  imageIds: string[];
  slots: ComboSlot[];
  pricing: { type: "fixed" | "percent_off"; value: number };
  schedule?: Schedule;
  channels: Channel[];
  active: boolean;
}

export type Point = { x: number; y: number };

export interface Zone {
  id: string;
  code: string;
  name: Localized;
  color: string;
  outline: Point[];
  floor: "porcelain" | "stone" | "wood" | "carpet";
}

export type TableShape = "round" | "square" | "rect" | "booth" | "bar";
export type TableStatus =
  | "available"
  | "seated"
  | "ordered"
  | "served"
  | "dessert"
  | "bill_requested"
  | "cleaning"
  | "reserved"
  | "out_of_service";

export interface DiningTable {
  id: string;
  code: string;
  label: Localized;
  zoneId: string;
  seats: number;
  minParty: number;
  maxParty: number;
  shape: TableShape;
  x: number;
  y: number;
  w: number;
  h: number;
  rotation: number;
  mergeableWith: string[];
  onlineReservable: boolean;
  status: TableStatus;
  currentOrderId?: string;
  seatedAt?: string;
  guests?: number;
  serverId?: string;
  mergedInto?: string;
  note?: string;
}

export interface FloorElement {
  id: string;
  kind: "wall" | "window" | "door" | "bar_counter" | "kitchen_pass" | "plant" | "column" | "label";
  x: number;
  y: number;
  w: number;
  h: number;
  rotation: number;
  label?: Localized;
}

export type OrderStatus =
  | "draft"
  | "held"
  | "new"
  | "accepted"
  | "preparing"
  | "ready"
  | "served"
  | "out_for_delivery"
  | "completed"
  | "cancelled"
  | "refunded";

export type OrderSource = "pos" | "qr" | "phone" | "platform";

export interface AppliedDiscount {
  id: string;
  kind: "percent" | "amount";
  value: number;
  cap?: Minor;
  /** What the discount came from: a promotion, a coupon or a manual discount. */
  source: "promotion" | "coupon" | "manual" | "loyalty";
  promotionId?: string;
  code?: string;
  label: Localized;
  amount: Minor;
  approvedBy?: string;
}

export interface TaxLine {
  taxClassId: string;
  name: Localized;
  rate: number;
  base: Minor;
  amount: Minor;
}

export interface Totals {
  subtotal: Minor;
  lineDiscounts: Minor;
  orderDiscounts: Minor;
  serviceCharge: Minor;
  tax: Minor;
  taxes: TaxLine[];
  tip: Minor;
  rounding: Minor;
  total: Minor;
  paid: Minor;
  balance: Minor;
}

export type OrderEventKind =
  | "created"
  | "sent"
  | "accepted"
  | "fired"
  | "preparing"
  | "line_done"
  | "ready"
  | "served"
  | "out_for_delivery"
  | "paid"
  | "completed"
  | "cancelled"
  | "voided"
  | "refunded"
  | "moved"
  | "note"
  | "printed"
  | "recalled";

export interface OrderEvent {
  at: string;
  kind: OrderEventKind;
  by?: string;
  text?: Localized;
}

export interface OrderLineModifier {
  groupId: string;
  optionId: string;
  nameSnapshot: Localized;
  priceDelta: Minor;
  qty?: number;
}

export interface OrderLine {
  id: string;
  itemId?: string;
  comboId?: string;
  /** For combos: the chosen item in every slot. */
  comboChoices?: { slotId: string; itemId: string; nameSnapshot: Localized }[];
  nameSnapshot: Localized;
  qty: number;
  unitPrice: Minor;
  modifiers: OrderLineModifier[];
  note?: string;
  seat?: number;
  course: Course;
  stationId: string;
  kdsState: "queued" | "cooking" | "done";
  sentAt?: string;
  doneAt?: string;
  voided?: { reason: string; by: string; at: string };
  discount?: AppliedDiscount;
  allergy?: boolean;
}

export interface Order {
  id: string;
  number: number;
  currency: CurrencyCode;
  branchId: string;
  channel: Channel;
  source: OrderSource;
  tableIds?: string[];
  guests?: number;
  customerId?: string;
  guestName?: string;
  guestPhone?: string;
  serverId: string;
  registerId?: string;
  status: OrderStatus;
  lines: OrderLine[];
  firedCourses: Course[];
  discounts: AppliedDiscount[];
  couponCode?: string;
  serviceChargePct: number;
  tipAmount: Minor;
  totals: Totals;
  paymentIds: string[];
  invoiceId?: string;
  notes?: string;
  flags: ("rush" | "vip" | "allergy")[];
  delivery?: { address: string; zoneId: string; fee: Minor; etaMin: number; riderName?: string; platform?: string };
  pickupAt?: string;
  createdAt: string;
  acceptedAt?: string;
  readyAt?: string;
  servedAt?: string;
  closedAt?: string;
  timeline: OrderEvent[];
}

export type ReservationStatus = "pending" | "confirmed" | "arrived" | "seated" | "completed" | "no_show" | "cancelled";

export interface Reservation {
  id: string;
  code: string;
  customerId?: string;
  guestName: string;
  guestNameFa?: string;
  phone: string;
  partySize: number;
  startAt: string;
  durationMin: number;
  tableIds: string[];
  status: ReservationStatus;
  occasion?: "birthday" | "anniversary" | "business" | "date" | "other";
  tags: string[];
  notes?: string;
  deposit?: Minor;
  source: "phone" | "walk_in" | "website" | "social" | "partner";
  createdBy: string;
  createdAt: string;
  confirmation?: "sms" | "email" | "whatsapp";
  /** Only the team sees these (special requests from the guest go in `notes`). */
  internalNotes?: string;
  log: { at: string; text: Localized; by?: string }[];
}

export interface WaitlistEntry {
  id: string;
  guestName: string;
  guestNameFa?: string;
  phone: string;
  partySize: number;
  quotedMin: number;
  joinedAt: string;
  status: "waiting" | "notified" | "seated" | "left";
  notifiedAt?: string;
  notes?: string;
  customerId?: string;
}

export type Tier = "bronze" | "silver" | "gold" | "saffron";

export interface Person {
  name: string;
  nameFa: string;
}

export interface Customer extends Person {
  id: string;
  phone: string;
  email?: string;
  avatarId?: string;
  tags: string[];
  tier: Tier;
  points: number;
  allergies: { allergen: Allergen; severity: "mild" | "severe" }[];
  preferences?: Localized;
  notes?: string;
  marketingOptIn: boolean;
  createdAt: string;
  taxId?: string;
  company?: string;
  preferredTableId?: string;
  pointsLedger: { at: string; delta: number; reason: Localized; orderId?: string }[];
}

export interface Ingredient {
  id: string;
  name: Localized;
  category: "produce" | "meat" | "seafood" | "dairy" | "dry" | "bakery" | "beverage" | "spice" | "packaging";
  unit: Unit;
  onHand: number;
  par: number;
  min: number;
  max: number;
  costPerUnit: Minor;
  supplierId: string;
  storage: "walk_in" | "freezer" | "dry" | "bar";
  batches: { id: string; qty: number; expiresAt: string; receivedAt: string }[];
  imageId?: string;
  /** Average daily usage over the last 14 days, cached by the seed and the simulation. */
  dailyUsage: number;
}

export interface StockMovement {
  id: string;
  ingredientId: string;
  delta: number;
  reason: "sale" | "receive" | "waste" | "count" | "correction" | "transfer";
  refId?: string;
  at: string;
  by: string;
  note?: string;
}

export interface Supplier {
  id: string;
  name: Localized;
  contactName: string;
  phone: string;
  email: string;
  leadDays: number;
  rating: number;
  categories: Ingredient["category"][];
  monogram: string;
  color: string;
}

export interface PurchaseOrder {
  id: string;
  code: string;
  supplierId: string;
  lines: { ingredientId: string; qty: number; unitCost: Minor; receivedQty?: number }[];
  status: "draft" | "sent" | "partial" | "received" | "cancelled";
  expectedAt: string;
  createdAt: string;
  createdBy: string;
  sentAt?: string;
  receivedAt?: string;
  notes?: string;
}

export interface WasteEntry {
  id: string;
  ingredientId?: string;
  itemId?: string;
  qty: number;
  reason: "expired" | "spoiled" | "dropped" | "overcooked" | "returned";
  cost: Minor;
  at: string;
  by: string;
  note?: string;
  /** A small JPEG data URL taken when it was logged. */
  photo?: string;
}

export interface InvoiceLine {
  id: string;
  itemId?: string;
  description: Localized;
  qty: number;
  unitPrice: Minor;
  taxClassId: string;
  discount?: Minor;
}

export type InvoiceStatus = "paid" | "partial" | "unpaid" | "overdue" | "void" | "refunded";

export interface Invoice {
  id: string;
  code: string;
  orderId?: string;
  currency: CurrencyCode;
  customer: { name: string; phone?: string; email?: string; taxId?: string; address?: string; customerId?: string };
  lines: InvoiceLine[];
  totals: Totals;
  status: InvoiceStatus;
  issuedAt: string;
  dueAt?: string;
  notes?: string;
  paymentIds: string[];
  voidReason?: string;
}

export type PaymentMethod = "cash" | "card" | "wallet" | "qr" | "gift_card" | "points" | "bank_transfer";
export type PaymentStatus = "completed" | "pending" | "failed" | "refunded" | "partially_refunded";

export interface Refund {
  id: string;
  amount: Minor;
  reason: string;
  method: "original" | "cash" | "store_credit";
  at: string;
  by: string;
  approvedBy?: string;
  lines?: { lineId: string; qty: number }[];
  restock?: boolean;
}

export interface Payment {
  id: string;
  code: string;
  orderId?: string;
  invoiceId?: string;
  currency: CurrencyCode;
  method: PaymentMethod;
  amount: Minor;
  tip: Minor;
  status: PaymentStatus;
  at: string;
  shiftId?: string;
  reference?: string;
  note?: string;
  by: string;
  refunds: Refund[];
  /** Cash only: what the guest handed over. */
  tendered?: Minor;
}

export interface Register {
  id: string;
  name: Localized;
  branchId: string;
}

export interface Shift {
  id: string;
  registerId: string;
  openedBy: string;
  openedAt: string;
  openingFloat: Minor;
  movements: { id: string; type: "pay_in" | "pay_out"; amount: Minor; reason: string; at: string; by: string }[];
  closedAt?: string;
  closedBy?: string;
  /** denomination (minor units) → count */
  counted?: Record<string, number>;
  countedTotal?: Minor;
  expectedCash?: Minor;
}

export type Resource =
  | "pos"
  | "orders"
  | "kitchen"
  | "floor"
  | "reservations"
  | "menu"
  | "promotions"
  | "inventory"
  | "purchasing"
  | "customers"
  | "loyalty"
  | "reviews"
  | "invoices"
  | "payments"
  | "shifts"
  | "staff"
  | "schedule"
  | "roles"
  | "settings"
  | "reports";
export type Action = "view" | "create" | "edit" | "delete" | "approve" | "export";
export type SpecialPermission =
  | "discount_over_limit"
  | "void_after_send"
  | "open_cash_drawer"
  | "view_costs"
  | "issue_refunds"
  | "edit_timeclock";

export type RoleKey = "owner" | "manager" | "cashier" | "waiter" | "host" | "chef" | "bartender";

export interface Role {
  id: string;
  key: RoleKey | "custom";
  name: Localized;
  description: Localized;
  color: string;
  system: boolean;
  permissions: Partial<Record<Resource, Action[]>>;
  special: SpecialPermission[];
  landing: string;
}

export interface StaffMember extends Person {
  id: string;
  email: string;
  phone: string;
  avatarId?: string;
  roleId: string;
  stationIds: string[];
  pin: string;
  status: "active" | "on_leave" | "inactive";
  hourlyRate: Minor;
  hiredAt: string;
  lastLoginAt?: string;
}

export interface ScheduledShift {
  id: string;
  staffId: string;
  start: string;
  end: string;
  roleId: string;
  stationId?: string;
  published: boolean;
}

export interface TimeclockEntry {
  id: string;
  staffId: string;
  clockIn: string;
  clockOut?: string;
  breaks: { start: string; end?: string }[];
  edited?: { by: string; reason: string; at: string };
}

export type PromotionKind = "coupon" | "happy_hour" | "bogo" | "combo_price" | "item_discount";

export interface Promotion {
  id: string;
  kind: PromotionKind;
  code?: string;
  name: Localized;
  description: Localized;
  discount: { type: "percent" | "amount"; value: number; cap?: Minor };
  minOrder?: Minor;
  scope?: { categoryIds?: string[]; itemIds?: string[] };
  schedule?: Schedule;
  channels: Channel[];
  usageLimit?: number;
  perCustomerLimit?: number;
  used: number;
  startsAt?: string;
  endsAt?: string;
  active: boolean;
  stackable?: boolean;
  imageId?: string;
}

export type ReviewTag = "food" | "service" | "speed" | "ambience" | "value";

export interface Review {
  id: string;
  orderId?: string;
  customerId?: string;
  authorName: string;
  rating: 1 | 2 | 3 | 4 | 5;
  tags: ReviewTag[];
  comment?: string;
  locale: Locale;
  at: string;
  source: "qr" | "receipt" | "website" | "platform";
  reply?: { text: string; by: string; at: string };
}

export type NotificationKind =
  | "order_late"
  | "bill_requested"
  | "call_waiter"
  | "item_86"
  | "low_stock"
  | "out_of_stock"
  | "reservation_request"
  | "reservation_arrived"
  | "waitlist_ready"
  | "void_request"
  | "qr_order"
  | "review"
  | "staff_late"
  | "shift"
  | "system";

export interface AppNotification {
  id: string;
  kind: NotificationKind;
  category: "orders" | "reservations" | "inventory" | "team" | "system";
  priority: "low" | "normal" | "high";
  title: Localized;
  body: Localized;
  at: string;
  read: boolean;
  link?: string;
  refId?: string;
  actions?: { id: string; label: Localized; intent: "primary" | "secondary" | "danger" }[];
  resolved?: { action: string; at: string; by: string };
}

export interface AuditEvent {
  id: string;
  actorId: string;
  action: string;
  text: Localized;
  target: { type: string; id: string; label: string };
  diff?: Record<string, [unknown, unknown]>;
  at: string;
  replies?: { by: string; text: string; at: string }[];
}

export interface TaxClass {
  id: string;
  name: Localized;
  rate: number;
}

/** A ticket being built at a register, mirrored to the customer display. */
export interface PosDraft {
  id: string;
  registerId: string;
  orderId?: string;
  number?: number;
  channel: Channel;
  tableIds: string[];
  guests: number;
  customerId?: string;
  guestName?: string;
  guestPhone?: string;
  deliveryAddress?: string;
  deliveryZoneId?: string;
  pickupAt?: string;
  lines: OrderLine[];
  discounts: AppliedDiscount[];
  couponCode?: string;
  tipAmount: Minor;
  notes?: string;
  stage: "idle" | "ordering" | "payment" | "done";
  paidAmount?: Minor;
  changeDue?: Minor;
  pointsEarned?: number;
  updatedAt: string;
  heldAt?: string;
  name?: string;
}

export interface Settings {
  storeName: Localized;
  tagline: Localized;
  description: Localized;
  cuisines: string[];
  seatingCapacity: number;
  phone: string;
  email: string;
  website: string;
  address: Localized;
  businessId: string;
  taxId: string;
  socials: { kind: "instagram" | "x" | "facebook" | "tiktok" | "telegram"; handle: string }[];
  currency: CurrencyCode;
  timezone: string;
  locales: Locale[];
  defaultLocale: Locale;
  digits: "native" | "latin";
  calendar: { en: "gregorian" | "jalali"; fa: "gregorian" | "jalali" };
  weekStart: { en: Weekday; fa: Weekday };
  units: "metric" | "imperial";
  taxClasses: TaxClass[];
  taxInclusive: boolean;
  serviceCharge: { enabled: boolean; pct: number; minParty: number };
  cashRounding: number;
  invoicePrefix: string;
  invoiceNext: number;
  /** Start numbering again at 1 every January (the year is part of the code). */
  invoiceYearlyReset?: boolean;
  legalText: Localized;
  ordering: {
    autoAccept: Record<Channel, boolean>;
    qrEnabled: boolean;
    qrApproval: boolean;
    payAtTable: boolean;
    callWaiter: boolean;
    courseFiring: "manual" | "auto";
    /** Auto firing: minutes between courses. */
    courseTimerMin?: number;
    /** Tables whose QR code opens the guest menu (all when unset). */
    qrTableIds?: string[];
    packagingFee: Minor;
    scheduledOrders: boolean;
    deliveryZones: { id: string; name: Localized; radiusKm: number; fee: Minor; minOrder: Minor }[];
  };
  payments: {
    methods: { method: PaymentMethod; enabled: boolean; label?: string; detail?: string }[];
    tipping: { enabled: boolean; mode: "pre" | "post"; presets: number[]; base: "pre_tax" | "post_tax" };
    splitBills: boolean;
    refundDays: number;
    managerDiscountLimitPct: number;
  };
  hours: { day: Weekday; ranges: { from: string; to: string }[] }[];
  /** Channels that keep their own hours (missing = same as the store). */
  channelHours?: Partial<Record<Channel, { from: string; to: string }>>;
  holidays: { date: string; name: Localized; closed: boolean }[];
  lastOrderOffsetMin: number;
  reservations: {
    slotMin: number;
    durations: { maxParty: number; minutes: number }[];
    maxOnlineParty: number;
    bufferMin: number;
    depositFromParty: number;
    depositAmount: Minor;
    noShowFee: Minor;
  };
  receipt: {
    paperWidth: 58 | 80;
    showLogo: boolean;
    header: Localized;
    footer: Localized;
    showTaxBreakdown: boolean;
    showQr: boolean;
    bilingual: boolean;
    fontScale: number;
    kotGroupByCourse: boolean;
    kotInvertAllergies: boolean;
    kotFontScale: number;
  };
  devices: {
    printers: { id: string; name: string; kind: "receipt" | "kitchen" | "bar"; status: "online" | "offline" | "paper_low"; stationIds: string[] }[];
    kdsScreens: { id: string; name: string; stationId: string; theme: "midnight" | "saffron" }[];
    displays: { id: string; name: string; registerId: string }[];
    drawers?: { id: string; name: string; registerId: string; printerId: string }[];
  };
  notifications: Record<string, { inApp: boolean; email: boolean; sms: boolean; push: boolean }>;
  sounds: boolean;
  webhooks: { id: string; url: string; events: string[]; secret: string; active: boolean }[];
  apiKeys: { id: string; name: string; last4: string; createdAt: string }[];
  integrations: Record<string, boolean>;
  security: { twoFactor: boolean; autoLockMin: number; sessions: { id: string; device: string; place: Localized; location: Localized; lastActiveMin: number; current?: boolean }[] };
  dietMarking: "global" | "south_asia";
  guestMenu: { cover: string; accent: string };
  dailyGoal: Minor;
  /** Dishes promoted from the dashboard's "Dish of the day": the POS hero and the guest menu's pinned dish. */
  featured?: { pos?: string; guestMenu?: string };
  kitchenSla: Record<string, { warn: number; late: number }>;
  loyalty: LoyaltyProgram;
}

export interface LoyaltyProgram {
  enabled: boolean;
  /** Points earned per whole unit of the store currency (per 1,000 for IRT/IRR). */
  earnRate: number;
  /** What one point is worth when redeemed, in minor units. */
  pointValue: Minor;
  tiers: { tier: Tier; threshold: Minor; perks: Localized[] }[];
  rewards: { id: string; name: Localized; itemId?: string; points: number; active: boolean; redeemed: number }[];
}

export interface DemoState {
  seed: number;
  anchorDate: string;
  /** Simulated restaurant clock: sim time = simStart + (real now − realStart) × speed. */
  clock: { simStart: number; realStart: number; speed: 1 | 5 | 20; playing: boolean };
  latency: [number, number];
  failureRate: number;
  offline: boolean;
  queuedOffline: number;
  onboardingDone: boolean;
  onboardingSteps: Record<string, boolean>;
  counters: { order: number; reservation: number; invoice: number; payment: number; po: number };
}

export interface Db {
  branches: Record<string, Branch>;
  stations: Record<string, Station>;
  categories: Record<string, Category>;
  items: Record<string, MenuItem>;
  modifierGroups: Record<string, ModifierGroup>;
  combos: Record<string, Combo>;
  promotions: Record<string, Promotion>;
  zones: Record<string, Zone>;
  tables: Record<string, DiningTable>;
  floorElements: Record<string, FloorElement>;
  orders: Record<string, Order>;
  reservations: Record<string, Reservation>;
  waitlist: Record<string, WaitlistEntry>;
  customers: Record<string, Customer>;
  ingredients: Record<string, Ingredient>;
  movements: Record<string, StockMovement>;
  suppliers: Record<string, Supplier>;
  purchaseOrders: Record<string, PurchaseOrder>;
  waste: Record<string, WasteEntry>;
  invoices: Record<string, Invoice>;
  payments: Record<string, Payment>;
  registers: Record<string, Register>;
  shifts: Record<string, Shift>;
  staff: Record<string, StaffMember>;
  roles: Record<string, Role>;
  schedule: Record<string, ScheduledShift>;
  timeclock: Record<string, TimeclockEntry>;
  reviews: Record<string, Review>;
  notifications: Record<string, AppNotification>;
  audit: Record<string, AuditEvent>;
  drafts: Record<string, PosDraft>;
  settings: Settings;
  demo: DemoState;
}

export type CollectionKey = { [K in keyof Db]: Db[K] extends Record<string, unknown> ? (K extends "settings" | "demo" ? never : K) : never }[keyof Db];
