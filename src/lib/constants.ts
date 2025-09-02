

/**
 * Defines the canonical sort order for districts throughout the application.
 * This ensures consistency in all tables, charts, and reports.
 */
export const districtSortOrder = [
    "Bahawalnagar",
    "Bahawalpur",
    "Bhakkar",
    "DG Khan(Tribal Area)",
    "Khushab",
    "Layyah",
    "Mianwali",
    "Muzaffargarh",
    "Rahimyar Khan",
    "Rajanpur"
];

/**
 * Defines the mapping from full district names to their short codes.
 * This is used for generating and validating centre codes.
 */
export const districtCodeMap = {
    "Bahawalnagar": "BWN",
    "Bahawalpur": "BWP",
    "Khushab": "KSB",
    "Mianwali": "MLI",
    "Muzaffargarh": "MZG",
    "Layyah": "LYH",
    "Bhakkar": "BKR",
    "Rahimyar Khan": "RYK",
    "Rajanpur": "RJP",
    "DG Khan(Tribal Area)": "DGK",
};


/**
 * Defines which districts belong to the North region.
 */
export const northDistricts = ["Bhakkar", "DG Khan(Tribal Area)", "Khushab", "Layyah", "Mianwali"];

/**
 * Defines which districts belong to the South region.
 */
export const southDistricts = ["Bahawalnagar", "Bahawalpur", "Muzaffargarh", "Rahimyar Khan", "Rajanpur"];

/**
 * Defines the officer roles for direct messaging.
 */
export const officerRoles = ["ADM", "PC", "FM", "BDO", "MDO", "MIS"];

