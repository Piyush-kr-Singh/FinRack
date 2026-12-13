export const CRYPTO_OK = !!(window.crypto && crypto.subtle && window.isSecureContext !== false);

export const MARKETS = {
  IN: { label: 'India', short: 'IN', cur: 'INR', sym: '₹' },
  US: { label: 'United States', short: 'US', cur: 'USD', sym: '$' },
};

export const TYPES = {
  stock: { label: 'Stocks', plural: 'Stocks', all: 'All stocks' },
  fund:  { label: 'Mutual Funds / ETFs', plural: 'Funds & ETFs', all: 'All funds & ETFs' },
  other: { label: 'Other', plural: 'Other', all: 'All other' },
};

export const AVATAR_COLORS = [
  '#5457f5', '#0d9488', '#d97706', '#db2777',
  '#0284c7', '#7c3aed', '#4d7c0f', '#ea580c',
];

export const K = {
  profiles: 'finrack.v1.profiles',
  ui: 'finrack.v1.ui',
  fx: 'finrack.v1.fx',
  data: id => 'finrack.v1.data.' + id,
};

export const DEFAULT_UI = {
  theme: 'system',
  withDemat: true,
  lastProfile: null,
  histScope: 'all',
};
