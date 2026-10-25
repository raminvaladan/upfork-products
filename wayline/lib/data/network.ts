/**
 * The physical network the demo runs on: four warehouses in New York and New Jersey, the delivery sites the
 * clients own, and the shape of today's routes. Coordinates are street-level; road geometry between them is
 * precomputed once by `scripts/generate-geometry.ts` (never fetched at runtime).
 */

export type WarehouseCode = "WH-NY-B" | "WH-NJ-N" | "WH-NY-K" | "WH-NY-Q"

export type LngLat = [number, number]

export interface WarehouseSite {
  code: WarehouseCode
  name: string
  short: string
  street: string
  city: string
  state: "NY" | "NJ"
  zip: string
  lngLat: LngLat
  /** Pallet positions in the racking. */
  positions: number
  docks: number
}

export const WAREHOUSE_SITES: WarehouseSite[] = [
  { code: "WH-NY-B", name: "Bronx DC", short: "Bronx", street: "1200 Oak Point Ave", city: "Bronx", state: "NY", zip: "10474", lngLat: [-73.8868, 40.8072], positions: 4800, docks: 12 },
  { code: "WH-NJ-N", name: "Newark Hub", short: "Newark", street: "400 Doremus Ave", city: "Newark", state: "NJ", zip: "07105", lngLat: [-74.1345, 40.7185], positions: 6000, docks: 14 },
  { code: "WH-NY-K", name: "Brooklyn Fulfillment", short: "Brooklyn", street: "200 39th St", city: "Brooklyn", state: "NY", zip: "11232", lngLat: [-74.009, 40.656], positions: 3200, docks: 8 },
  { code: "WH-NY-Q", name: "Queens Cross-dock", short: "Queens", street: "150-10 Rockaway Blvd", city: "Jamaica", state: "NY", zip: "11434", lngLat: [-73.786, 40.6685], positions: 2400, docks: 10 },
]

export interface DeliverySite {
  id: string
  street: string
  city: string
  state: "NY" | "NJ"
  zip: string
  area: string
  lngLat: LngLat
  /** The warehouse that normally serves this site. */
  wh: WarehouseCode
}

type Row = [id: string, street: string, city: string, state: "NY" | "NJ", zip: string, area: string, lat: number, lng: number, wh: WarehouseCode]

const ROWS: Row[] = [
  ["A01", "412 W 23rd St", "New York", "NY", "10011", "Chelsea", 40.7466, -74.0012, "WH-NY-K"],
  ["A02", "85 Broad St", "New York", "NY", "10004", "Financial District", 40.7041, -74.011, "WH-NY-K"],
  ["A03", "250 Hudson St", "New York", "NY", "10013", "Hudson Square", 40.7259, -74.008, "WH-NY-K"],
  ["A04", "360 W 34th St", "New York", "NY", "10001", "Hudson Yards", 40.7527, -73.996, "WH-NJ-N"],
  ["A05", "520 8th Ave", "New York", "NY", "10018", "Garment District", 40.7536, -73.9921, "WH-NJ-N"],
  ["A06", "145 E 57th St", "New York", "NY", "10022", "Midtown East", 40.7614, -73.969, "WH-NJ-N"],
  ["A07", "1250 Broadway", "New York", "NY", "10001", "Koreatown", 40.7477, -73.9883, "WH-NJ-N"],
  ["A08", "77 Delancey St", "New York", "NY", "10002", "Lower East Side", 40.7193, -73.9905, "WH-NY-K"],
  ["A09", "200 Park Ave S", "New York", "NY", "10003", "Union Square", 40.7369, -73.9887, "WH-NY-K"],
  ["A10", "2290 Broadway", "New York", "NY", "10024", "Upper West Side", 40.7856, -73.9785, "WH-NY-B"],
  ["A11", "1585 Lexington Ave", "New York", "NY", "10029", "East Harlem", 40.7869, -73.9497, "WH-NY-B"],
  ["A12", "2100 Frederick Douglass Blvd", "New York", "NY", "10026", "Harlem", 40.8032, -73.9561, "WH-NY-B"],
  ["A13", "501 W 125th St", "New York", "NY", "10027", "Manhattanville", 40.8146, -73.955, "WH-NY-B"],
  ["A14", "4000 Broadway", "New York", "NY", "10032", "Washington Heights", 40.8395, -73.9416, "WH-NY-B"],
  ["A15", "600 W 181st St", "New York", "NY", "10033", "Hudson Heights", 40.8504, -73.9339, "WH-NY-B"],
  ["A16", "330 E 38th St", "New York", "NY", "10016", "Murray Hill", 40.7469, -73.9729, "WH-NJ-N"],
  ["A17", "455 Grand St", "New York", "NY", "10002", "Lower East Side", 40.7154, -73.9837, "WH-NY-K"],
  ["A18", "15 W 47th St", "New York", "NY", "10036", "Midtown", 40.7568, -73.9798, "WH-NJ-N"],
  ["A19", "160 Varick St", "New York", "NY", "10013", "SoHo", 40.7262, -74.0057, "WH-NY-K"],
  ["A20", "1440 York Ave", "New York", "NY", "10075", "Upper East Side", 40.7706, -73.95, "WH-NY-B"],
  ["A21", "101 Avenue A", "New York", "NY", "10009", "East Village", 40.7263, -73.9837, "WH-NY-K"],
  ["A22", "245 W 17th St", "New York", "NY", "10011", "Chelsea", 40.7409, -73.9985, "WH-NY-K"],
  ["A23", "88 Pine St", "New York", "NY", "10005", "Financial District", 40.7058, -74.0068, "WH-NY-K"],
  ["A24", "780 Columbus Ave", "New York", "NY", "10025", "Manhattan Valley", 40.7949, -73.9665, "WH-NY-B"],
  ["A25", "45 E 125th St", "New York", "NY", "10035", "Harlem", 40.8059, -73.9405, "WH-NY-B"],
  ["A26", "210 E 86th St", "New York", "NY", "10028", "Yorkville", 40.7784, -73.9529, "WH-NY-B"],
  ["A27", "330 Flatbush Ave", "Brooklyn", "NY", "11238", "Prospect Heights", 40.6774, -73.9706, "WH-NY-K"],
  ["A28", "495 Flatbush Ave", "Brooklyn", "NY", "11225", "Prospect Lefferts", 40.6625, -73.9618, "WH-NY-K"],
  ["A29", "120 N 6th St", "Brooklyn", "NY", "11249", "Williamsburg", 40.7194, -73.959, "WH-NY-K"],
  ["A30", "850 Manhattan Ave", "Brooklyn", "NY", "11222", "Greenpoint", 40.729, -73.9545, "WH-NY-K"],
  ["A31", "1 Main St", "Brooklyn", "NY", "11201", "DUMBO", 40.7033, -73.9903, "WH-NY-K"],
  ["A32", "445 Albee Square W", "Brooklyn", "NY", "11201", "Downtown Brooklyn", 40.6912, -73.983, "WH-NY-K"],
  ["A33", "180 7th Ave", "Brooklyn", "NY", "11215", "Park Slope", 40.6726, -73.9773, "WH-NY-K"],
  ["A34", "5404 4th Ave", "Brooklyn", "NY", "11220", "Sunset Park", 40.6445, -74.0137, "WH-NY-K"],
  ["A35", "8701 5th Ave", "Brooklyn", "NY", "11209", "Bay Ridge", 40.6227, -74.0258, "WH-NY-K"],
  ["A36", "1900 Kings Hwy", "Brooklyn", "NY", "11229", "Midwood", 40.6084, -73.955, "WH-NY-K"],
  ["A37", "1601 Neptune Ave", "Brooklyn", "NY", "11224", "Coney Island", 40.5795, -73.9851, "WH-NY-K"],
  ["A38", "1520 Rockaway Pkwy", "Brooklyn", "NY", "11236", "Canarsie", 40.6382, -73.9035, "WH-NY-K"],
  ["A39", "2875 Atlantic Ave", "Brooklyn", "NY", "11207", "East New York", 40.6767, -73.8885, "WH-NY-K"],
  ["A40", "1266 Myrtle Ave", "Brooklyn", "NY", "11221", "Bushwick", 40.6979, -73.9301, "WH-NY-K"],
  ["A41", "75 Flushing Ave", "Brooklyn", "NY", "11205", "Navy Yard", 40.6987, -73.9752, "WH-NY-K"],
  ["A42", "620 Fulton St", "Brooklyn", "NY", "11217", "Fort Greene", 40.687, -73.9776, "WH-NY-K"],
  ["A43", "1475 Bedford Ave", "Brooklyn", "NY", "11216", "Crown Heights", 40.674, -73.9553, "WH-NY-K"],
  ["A44", "3100 Ocean Ave", "Brooklyn", "NY", "11235", "Sheepshead Bay", 40.5871, -73.9548, "WH-NY-K"],
  ["A45", "2201 Avenue U", "Brooklyn", "NY", "11229", "Homecrest", 40.5996, -73.9497, "WH-NY-K"],
  ["A46", "1100 Broadway", "Brooklyn", "NY", "11221", "Bushwick", 40.6939, -73.9306, "WH-NY-K"],
  ["A47", "355 Bedford Ave", "Brooklyn", "NY", "11211", "Williamsburg", 40.7117, -73.9614, "WH-NY-K"],
  ["A48", "9201 4th Ave", "Brooklyn", "NY", "11209", "Bay Ridge", 40.6174, -74.0283, "WH-NY-K"],
  ["A49", "31-00 47th Ave", "Long Island City", "NY", "11101", "Long Island City", 40.7425, -73.9364, "WH-NY-Q"],
  ["A50", "43-01 21st St", "Long Island City", "NY", "11101", "Queensbridge", 40.7494, -73.9445, "WH-NY-Q"],
  ["A51", "37-20 Steinway St", "Astoria", "NY", "11101", "Astoria", 40.7553, -73.9213, "WH-NY-Q"],
  ["A52", "30-30 Steinway St", "Astoria", "NY", "11103", "Astoria", 40.7636, -73.9147, "WH-NY-Q"],
  ["A53", "82-11 37th Ave", "Jackson Heights", "NY", "11372", "Jackson Heights", 40.7494, -73.8835, "WH-NY-Q"],
  ["A54", "40-20 Main St", "Flushing", "NY", "11354", "Flushing", 40.7579, -73.8299, "WH-NY-Q"],
  ["A55", "136-20 Roosevelt Ave", "Flushing", "NY", "11354", "Flushing", 40.7593, -73.8303, "WH-NY-Q"],
  ["A56", "61-35 Junction Blvd", "Rego Park", "NY", "11374", "Rego Park", 40.731, -73.8635, "WH-NY-Q"],
  ["A57", "107-16 71st Ave", "Forest Hills", "NY", "11375", "Forest Hills", 40.7203, -73.8448, "WH-NY-Q"],
  ["A58", "90-15 Queens Blvd", "Elmhurst", "NY", "11373", "Elmhurst", 40.7337, -73.8712, "WH-NY-Q"],
  ["A59", "165-02 Jamaica Ave", "Jamaica", "NY", "11432", "Jamaica", 40.7059, -73.7924, "WH-NY-Q"],
  ["A60", "147-10 Archer Ave", "Jamaica", "NY", "11435", "Jamaica Center", 40.702, -73.8073, "WH-NY-Q"],
  ["A61", "59-15 Myrtle Ave", "Ridgewood", "NY", "11385", "Ridgewood", 40.7, -73.9, "WH-NY-Q"],
  ["A62", "118-02 Liberty Ave", "Richmond Hill", "NY", "11419", "Richmond Hill", 40.6847, -73.8268, "WH-NY-Q"],
  ["A63", "253-01 Northern Blvd", "Little Neck", "NY", "11362", "Little Neck", 40.7631, -73.7347, "WH-NY-Q"],
  ["A64", "39-01 Bell Blvd", "Bayside", "NY", "11361", "Bayside", 40.7635, -73.7703, "WH-NY-Q"],
  ["A65", "184-10 Horace Harding Expy", "Fresh Meadows", "NY", "11365", "Fresh Meadows", 40.7387, -73.7853, "WH-NY-Q"],
  ["A66", "69-02 Grand Ave", "Maspeth", "NY", "11378", "Maspeth", 40.7255, -73.8998, "WH-NY-Q"],
  ["A67", "25-02 Broadway", "Astoria", "NY", "11106", "Astoria", 40.7616, -73.9254, "WH-NY-Q"],
  ["A68", "104-01 Northern Blvd", "Corona", "NY", "11368", "Corona", 40.7577, -73.8635, "WH-NY-Q"],
  ["A69", "233-10 Hillside Ave", "Queens Village", "NY", "11427", "Queens Village", 40.7385, -73.7311, "WH-NY-Q"],
  ["A70", "131-01 Rockaway Blvd", "South Ozone Park", "NY", "11420", "South Ozone Park", 40.672, -73.8105, "WH-NY-Q"],
  ["A71", "20-12 Mott Ave", "Far Rockaway", "NY", "11691", "Far Rockaway", 40.6052, -73.7546, "WH-NY-Q"],
  ["A72", "48-18 Van Dam St", "Long Island City", "NY", "11101", "Long Island City", 40.74, -73.936, "WH-NY-Q"],
  ["A73", "2475 Grand Concourse", "Bronx", "NY", "10468", "Fordham", 40.8622, -73.8994, "WH-NY-B"],
  ["A74", "2700 E Tremont Ave", "Bronx", "NY", "10461", "Westchester Square", 40.8402, -73.837, "WH-NY-B"],
  ["A75", "1500 Pelham Pkwy S", "Bronx", "NY", "10461", "Pelham Parkway", 40.8572, -73.8459, "WH-NY-B"],
  ["A76", "610 Exterior St", "Bronx", "NY", "10451", "Mott Haven", 40.8214, -73.9306, "WH-NY-B"],
  ["A77", "2965 3rd Ave", "Bronx", "NY", "10455", "Melrose", 40.8194, -73.9138, "WH-NY-B"],
  ["A78", "410 E Fordham Rd", "Bronx", "NY", "10458", "Belmont", 40.8611, -73.8875, "WH-NY-B"],
  ["A79", "3400 Boston Rd", "Bronx", "NY", "10469", "Williamsbridge", 40.8749, -73.8572, "WH-NY-B"],
  ["A80", "5500 Broadway", "Bronx", "NY", "10463", "Kingsbridge", 40.8774, -73.9054, "WH-NY-B"],
  ["A81", "1776 Westchester Ave", "Bronx", "NY", "10472", "Parkchester", 40.8333, -73.8637, "WH-NY-B"],
  ["A82", "2049 Bartow Ave", "Bronx", "NY", "10475", "Co-op City", 40.8696, -73.8292, "WH-NY-B"],
  ["A83", "750 Southern Blvd", "Bronx", "NY", "10455", "Longwood", 40.8153, -73.8956, "WH-NY-B"],
  ["A84", "3300 Jerome Ave", "Bronx", "NY", "10467", "Norwood", 40.8806, -73.8857, "WH-NY-B"],
  ["A85", "1100 Castle Hill Ave", "Bronx", "NY", "10462", "Castle Hill", 40.8345, -73.851, "WH-NY-B"],
  ["A86", "4401 White Plains Rd", "Bronx", "NY", "10470", "Wakefield", 40.9008, -73.8547, "WH-NY-B"],
  ["A87", "30 Montgomery St", "Jersey City", "NJ", "07302", "Exchange Place", 40.7154, -74.0369, "WH-NJ-N"],
  ["A88", "525 Washington Blvd", "Jersey City", "NJ", "07310", "Newport", 40.727, -74.0347, "WH-NJ-N"],
  ["A89", "2901 Kennedy Blvd", "Jersey City", "NJ", "07306", "Journal Square", 40.7302, -74.064, "WH-NJ-N"],
  ["A90", "200 Washington St", "Hoboken", "NJ", "07030", "Hoboken", 40.7383, -74.0295, "WH-NJ-N"],
  ["A91", "1500 Hudson St", "Hoboken", "NJ", "07030", "North Hoboken", 40.7537, -74.0259, "WH-NJ-N"],
  ["A92", "800 Broad St", "Newark", "NJ", "07102", "Downtown Newark", 40.7357, -74.1723, "WH-NJ-N"],
  ["A93", "60 Ferry St", "Newark", "NJ", "07105", "Ironbound", 40.7322, -74.158, "WH-NJ-N"],
  ["A94", "1000 Elizabeth Ave", "Elizabeth", "NJ", "07201", "Elizabeth", 40.665, -74.209, "WH-NJ-N"],
  ["A95", "700 Kapkowski Rd", "Elizabeth", "NJ", "07201", "Elizabeth Port", 40.6606, -74.1735, "WH-NJ-N"],
  ["A96", "550 Broadway", "Bayonne", "NJ", "07002", "Bayonne", 40.6663, -74.1145, "WH-NJ-N"],
  ["A97", "8500 River Rd", "North Bergen", "NJ", "07047", "North Bergen", 40.7989, -73.9995, "WH-NJ-N"],
  ["A98", "3801 Bergenline Ave", "Union City", "NJ", "07087", "Union City", 40.768, -74.03, "WH-NJ-N"],
  ["A99", "210 Main St", "Hackensack", "NJ", "07601", "Hackensack", 40.8823, -74.0436, "WH-NJ-N"],
  ["A100", "400 Plaza Dr", "Secaucus", "NJ", "07094", "Secaucus", 40.7826, -74.071, "WH-NJ-N"],
  ["A101", "1000 Clifton Ave", "Clifton", "NJ", "07013", "Clifton", 40.857, -74.163, "WH-NJ-N"],
  ["A102", "200 Market St", "Paterson", "NJ", "07505", "Paterson", 40.9156, -74.172, "WH-NJ-N"],
  ["A103", "500 Bloomfield Ave", "Montclair", "NJ", "07042", "Montclair", 40.8133, -74.214, "WH-NJ-N"],
  ["A104", "600 Kearny Ave", "Kearny", "NJ", "07032", "Kearny", 40.7685, -74.146, "WH-NJ-N"],
  ["A105", "800 Frank E Rodgers Blvd S", "Harrison", "NJ", "07029", "Harrison", 40.738, -74.1525, "WH-NJ-N"],
  ["A106", "1201 W Elizabeth Ave", "Linden", "NJ", "07036", "Linden", 40.63, -74.248, "WH-NJ-N"],
  ["A107", "1800 Springfield Ave", "Maplewood", "NJ", "07040", "Maplewood", 40.729, -74.273, "WH-NJ-N"],
  ["A108", "1000 Stuyvesant Ave", "Union", "NJ", "07083", "Union", 40.697, -74.265, "WH-NJ-N"],
  ["A109", "2050 Center Ave", "Fort Lee", "NJ", "07024", "Fort Lee", 40.851, -73.9701, "WH-NJ-N"],
  ["A110", "2655 Richmond Ave", "Staten Island", "NY", "10314", "New Springville", 40.5822, -74.168, "WH-NY-K"],
  ["A111", "300 Bay St", "Staten Island", "NY", "10301", "Tompkinsville", 40.6366, -74.0759, "WH-NY-K"],
  ["A112", "1550 Hylan Blvd", "Staten Island", "NY", "10305", "Dongan Hills", 40.593, -74.086, "WH-NY-K"],
  ["A113", "1700 Forest Ave", "Staten Island", "NY", "10302", "Mariners Harbor", 40.626, -74.14, "WH-NY-K"],
  ["A114", "4000 Amboy Rd", "Staten Island", "NY", "10308", "Great Kills", 40.556, -74.152, "WH-NY-K"],
  ["A115", "2500 Central Park Ave", "Yonkers", "NY", "10710", "Yonkers", 40.969, -73.835, "WH-NY-B"],
  ["A116", "120 S Broadway", "Yonkers", "NY", "10701", "Getty Square", 40.931, -73.8988, "WH-NY-B"],
  ["A117", "150 Mamaroneck Ave", "White Plains", "NY", "10601", "White Plains", 41.0285, -73.766, "WH-NY-B"],
  ["A118", "500 Main St", "New Rochelle", "NY", "10801", "New Rochelle", 40.911, -73.781, "WH-NY-B"],
  ["A119", "100 S 4th Ave", "Mount Vernon", "NY", "10550", "Mount Vernon", 40.91, -73.839, "WH-NY-B"],
  ["A120", "250 Fulton Ave", "Hempstead", "NY", "11550", "Hempstead", 40.708, -73.62, "WH-NY-Q"],
  ["A121", "1255 Old Country Rd", "Westbury", "NY", "11590", "Westbury", 40.748, -73.565, "WH-NY-Q"],
  ["A122", "50 Rockaway Ave", "Valley Stream", "NY", "11580", "Valley Stream", 40.664, -73.705, "WH-NY-Q"],
  ["A123", "175 Jericho Tpke", "Mineola", "NY", "11501", "Mineola", 40.747, -73.64, "WH-NY-Q"],
  ["A124", "25 Middle Neck Rd", "Great Neck", "NY", "11021", "Great Neck", 40.8, -73.729, "WH-NY-Q"],
]

export const DELIVERY_SITES: DeliverySite[] = ROWS.map(([id, street, city, state, zip, area, lat, lng, wh]) => ({
  id,
  street,
  city,
  state,
  zip,
  area,
  lngLat: [lng, lat],
  wh,
}))

export type Profile = "driving" | "bike"

export interface RouteTemplate {
  /** Key shared with the geometry file. */
  key: string
  vehicle: string
  wh: WarehouseCode
  stops: string[]
  profile: Profile
  returnToBase: boolean
  /**
   * When today's run of this route starts, in minutes relative to "now". Clamped to the operating day at
   * materialisation. `story` routes position the vehicle at an exact point instead (see seed/today.ts).
   */
  departOffset: number
}

/** Today's dispatched, loading and completed routes. Five vehicles have none (idle, blocked, maintenance, out of service). */
export const ROUTE_TEMPLATES: RouteTemplate[] = [
  // Bronx DC
  { key: "B1", vehicle: "TRK-201", wh: "WH-NY-B", stops: ["A85", "A74", "A81", "A75", "A82", "A79"], profile: "driving", returnToBase: true, departOffset: -150 },
  { key: "B2", vehicle: "TRK-202", wh: "WH-NY-B", stops: ["A119", "A118", "A117", "A115"], profile: "driving", returnToBase: true, departOffset: -120 },
  { key: "B3", vehicle: "TRK-203", wh: "WH-NY-B", stops: ["A13", "A14", "A15", "A24"], profile: "driving", returnToBase: true, departOffset: -70 },
  { key: "B4", vehicle: "VAN-011", wh: "WH-NY-B", stops: ["A80", "A84", "A73", "A78"], profile: "driving", returnToBase: true, departOffset: -95 },
  { key: "B5", vehicle: "VAN-012", wh: "WH-NY-B", stops: ["A10", "A26", "A20", "A12"], profile: "driving", returnToBase: true, departOffset: -40 },
  { key: "B6", vehicle: "RFR-301", wh: "WH-NY-B", stops: ["A83", "A11", "A25"], profile: "driving", returnToBase: true, departOffset: -55 },
  { key: "B7", vehicle: "RFR-302", wh: "WH-NY-B", stops: ["A86", "A116"], profile: "driving", returnToBase: true, departOffset: -260 },
  // Newark Hub
  { key: "N1", vehicle: "TRK-204", wh: "WH-NJ-N", stops: ["A93", "A92", "A95", "A94", "A106"], profile: "driving", returnToBase: true, departOffset: -130 },
  { key: "N2", vehicle: "TRK-205", wh: "WH-NJ-N", stops: ["A87", "A88", "A90", "A91"], profile: "driving", returnToBase: true, departOffset: -85 },
  { key: "N3", vehicle: "TRK-206", wh: "WH-NJ-N", stops: ["A104", "A101", "A102", "A103", "A99"], profile: "driving", returnToBase: true, departOffset: -165 },
  { key: "N4", vehicle: "VAN-013", wh: "WH-NJ-N", stops: ["A105", "A107", "A108"], profile: "driving", returnToBase: true, departOffset: -60 },
  { key: "N5", vehicle: "VAN-014", wh: "WH-NJ-N", stops: ["A98", "A97", "A109", "A100"], profile: "driving", returnToBase: true, departOffset: -110 },
  { key: "N6", vehicle: "VAN-015", wh: "WH-NJ-N", stops: ["A04", "A05", "A07", "A18", "A06", "A16"], profile: "driving", returnToBase: true, departOffset: -145 },
  { key: "N7", vehicle: "RFR-303", wh: "WH-NJ-N", stops: ["A89", "A96", "A113"], profile: "driving", returnToBase: true, departOffset: 35 },
  // Brooklyn Fulfillment
  { key: "K1", vehicle: "TRK-207", wh: "WH-NY-K", stops: ["A35", "A48", "A36", "A45", "A44", "A37"], profile: "driving", returnToBase: true, departOffset: -175 },
  { key: "K2", vehicle: "TRK-208", wh: "WH-NY-K", stops: ["A33", "A42", "A47", "A53", "A52", "A76", "A77"], profile: "driving", returnToBase: true, departOffset: -100 },
  { key: "K3", vehicle: "VAN-016", wh: "WH-NY-K", stops: ["A43", "A40", "A46", "A39", "A38"], profile: "driving", returnToBase: true, departOffset: -155 },
  { key: "K4", vehicle: "VAN-017", wh: "WH-NY-K", stops: ["A111", "A112", "A114", "A110"], profile: "driving", returnToBase: true, departOffset: -80 },
  { key: "K5", vehicle: "BIKE-025", wh: "WH-NY-K", stops: ["A31", "A32", "A41"], profile: "bike", returnToBase: true, departOffset: -65 },
  { key: "K6", vehicle: "BIKE-026", wh: "WH-NY-K", stops: ["A29", "A30", "A49"], profile: "bike", returnToBase: true, departOffset: -90 },
  { key: "K7", vehicle: "BIKE-027", wh: "WH-NY-K", stops: ["A34", "A27", "A28"], profile: "bike", returnToBase: true, departOffset: -35 },
  { key: "K8", vehicle: "BIKE-028", wh: "WH-NY-K", stops: ["A23", "A02", "A17", "A08", "A21"], profile: "bike", returnToBase: true, departOffset: -125 },
  // Queens Cross-dock
  { key: "Q1", vehicle: "TRK-209", wh: "WH-NY-Q", stops: ["A122", "A120", "A121", "A123", "A124"], profile: "driving", returnToBase: true, departOffset: -140 },
  { key: "Q2", vehicle: "TRK-210", wh: "WH-NY-Q", stops: ["A58", "A56", "A57", "A66"], profile: "driving", returnToBase: true, departOffset: 70 },
  { key: "Q3", vehicle: "VAN-018", wh: "WH-NY-Q", stops: ["A54", "A55", "A64", "A63", "A65"], profile: "driving", returnToBase: true, departOffset: -115 },
  { key: "Q4", vehicle: "VAN-019", wh: "WH-NY-Q", stops: ["A69", "A71", "A70"], profile: "driving", returnToBase: true, departOffset: -160 },
  { key: "Q5", vehicle: "VAN-020", wh: "WH-NY-Q", stops: ["A72", "A50", "A67"], profile: "driving", returnToBase: true, departOffset: -240 },
  { key: "Q6", vehicle: "RFR-304", wh: "WH-NY-Q", stops: ["A68", "A61", "A51"], profile: "driving", returnToBase: true, departOffset: -75 },
  { key: "Q7", vehicle: "BIKE-030", wh: "WH-NY-Q", stops: ["A60", "A59", "A62"], profile: "bike", returnToBase: true, departOffset: -50 },
]

export const SITE_BY_ID = new Map(DELIVERY_SITES.map((s) => [s.id, s]))
export const WAREHOUSE_BY_CODE = new Map(WAREHOUSE_SITES.map((w) => [w.code, w]))

/** Every warehouse → site pair an order can ship on, so order maps always have real road geometry. */
export function requiredPairs(): Array<{ wh: WarehouseCode; site: string }> {
  const seen = new Set<string>()
  const out: Array<{ wh: WarehouseCode; site: string }> = []
  const add = (wh: WarehouseCode, site: string) => {
    const k = `${wh}>${site}`
    if (seen.has(k)) return
    seen.add(k)
    out.push({ wh, site })
  }
  for (const s of DELIVERY_SITES) add(s.wh, s.id)
  for (const r of ROUTE_TEMPLATES) for (const s of r.stops) add(r.wh, s)
  return out
}
