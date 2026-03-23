export const colors = {
  paper:  "#F7F4EF",
  warm:   "#EDE9E2",
  rule:   "#C8C2B8",
  muted:  "#9A9088",
  sepia:  "#7A6E62",
  ink:    "#1C1916",
  white:  "#FDFCFA",
  green:  "#2E6644",
  amber:  "#8A6E2F",
  blue:   "#2A5F7A",
  red:    "#C0392B",
};

export const fonts = {
  // Use system serif on mobile — feels native and elegant
  display: "Georgia",
  body:    "Georgia",
  mono:    "Courier New",
};

export const spacing = {
  xs:  4,
  sm:  8,
  md:  16,
  lg:  24,
  xl:  32,
  xxl: 48,
};

export const radius = {
  sm: 4,
  md: 8,
  lg: 16,
  full: 999,
};

export const shadow = {
  sm: {
    shadowColor: "#1C1916",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 3,
    elevation: 2,
  },
  md: {
    shadowColor: "#1C1916",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.09,
    shadowRadius: 8,
    elevation: 4,
  },
};

export const statusColors = {
  processing: { dot: colors.amber, text: colors.amber, label: "Getting ready" },
  shipped:    { dot: colors.blue,  text: colors.blue,  label: "On its way"    },
  delivered:  { dot: colors.green, text: colors.green, label: "Delivered ✓"   },
  cancelled:  { dot: colors.red,   text: colors.red,   label: "Cancelled"     },
  available:  { dot: colors.green, text: colors.green, label: "Available"     },
  sold:       { dot: colors.muted, text: colors.muted, label: "Sold out"      },
};
