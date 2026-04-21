export interface BankFieldConfig {
  key: string;
  label: string;
  placeholder: string;
  maxLength?: number;
  mono?: boolean;
  uppercase?: boolean;
}

export interface CountryBankConfig {
  required: BankFieldConfig[];
  optional: BankFieldConfig[];
}

const IBAN_FIELD: BankFieldConfig = { key: 'iban', label: 'IBAN', placeholder: 'e.g. AE070331234567890123456', maxLength: 34, mono: true, uppercase: true };
const SWIFT_FIELD: BankFieldConfig = { key: 'swift_code', label: 'SWIFT / BIC Code', placeholder: 'e.g. EABORAEAXXX', maxLength: 11, mono: true, uppercase: true };
const ACCOUNT_NUMBER_FIELD: BankFieldConfig = { key: 'account_number', label: 'Account Number', placeholder: 'Enter account number', maxLength: 30, mono: true };
const ROUTING_NUMBER_FIELD: BankFieldConfig = { key: 'routing_number', label: 'Routing Number (ABA)', placeholder: 'e.g. 021000021', maxLength: 9, mono: true };
const SORT_CODE_FIELD: BankFieldConfig = { key: 'sort_code', label: 'Sort Code', placeholder: 'e.g. 20-00-00', maxLength: 8, mono: true };
const IFSC_FIELD: BankFieldConfig = { key: 'ifsc_code', label: 'IFSC Code', placeholder: 'e.g. SBIN0001234', maxLength: 11, mono: true, uppercase: true };
const BRANCH_NAME_FIELD: BankFieldConfig = { key: 'branch_name', label: 'Branch Name', placeholder: 'e.g. Main Branch', maxLength: 100 };
const BSB_FIELD: BankFieldConfig = { key: 'bsb_number', label: 'BSB Number', placeholder: 'e.g. 062-000', maxLength: 7, mono: true };

const IBAN_COUNTRY: CountryBankConfig = {
  required: [IBAN_FIELD],
  optional: [SWIFT_FIELD],
};

const COUNTRY_BANK_FIELDS: Record<string, CountryBankConfig> = {
  // IBAN-based countries
  AE: IBAN_COUNTRY,
  SA: IBAN_COUNTRY,
  DE: IBAN_COUNTRY,
  FR: IBAN_COUNTRY,
  IT: IBAN_COUNTRY,
  ES: IBAN_COUNTRY,
  NL: IBAN_COUNTRY,
  BE: IBAN_COUNTRY,
  AT: IBAN_COUNTRY,
  PT: IBAN_COUNTRY,
  IE: IBAN_COUNTRY,
  FI: IBAN_COUNTRY,
  GR: IBAN_COUNTRY,
  SE: IBAN_COUNTRY,
  DK: IBAN_COUNTRY,
  NO: IBAN_COUNTRY,
  PL: IBAN_COUNTRY,
  CZ: IBAN_COUNTRY,
  HU: IBAN_COUNTRY,
  RO: IBAN_COUNTRY,
  BG: IBAN_COUNTRY,
  HR: IBAN_COUNTRY,
  SK: IBAN_COUNTRY,
  SI: IBAN_COUNTRY,
  LT: IBAN_COUNTRY,
  LV: IBAN_COUNTRY,
  EE: IBAN_COUNTRY,
  CY: IBAN_COUNTRY,
  MT: IBAN_COUNTRY,
  LU: IBAN_COUNTRY,
  QA: IBAN_COUNTRY,
  KW: IBAN_COUNTRY,
  BH: IBAN_COUNTRY,
  OM: IBAN_COUNTRY,
  JO: IBAN_COUNTRY,
  EG: IBAN_COUNTRY,
  TR: IBAN_COUNTRY,

  // Country-specific
  PK: { required: [IBAN_FIELD], optional: [SWIFT_FIELD, BRANCH_NAME_FIELD] },
  IN: { required: [ACCOUNT_NUMBER_FIELD, IFSC_FIELD], optional: [BRANCH_NAME_FIELD] },
  US: { required: [ACCOUNT_NUMBER_FIELD, ROUTING_NUMBER_FIELD], optional: [SWIFT_FIELD] },
  GB: { required: [ACCOUNT_NUMBER_FIELD, SORT_CODE_FIELD], optional: [SWIFT_FIELD] },
  AU: { required: [ACCOUNT_NUMBER_FIELD, BSB_FIELD], optional: [SWIFT_FIELD] },
};

const DEFAULT_CONFIG: CountryBankConfig = {
  required: [IBAN_FIELD],
  optional: [SWIFT_FIELD, ACCOUNT_NUMBER_FIELD],
};

export function getCountryBankConfig(countryCode: string): CountryBankConfig {
  return COUNTRY_BANK_FIELDS[countryCode] || DEFAULT_CONFIG;
}

export interface CountryOption {
  code: string;
  name: string;
}

export const COUNTRIES: CountryOption[] = [
  { code: 'AE', name: '🇦🇪 United Arab Emirates' },
  { code: 'SA', name: '🇸🇦 Saudi Arabia' },
  { code: 'IN', name: '🇮🇳 India' },
  { code: 'PK', name: '🇵🇰 Pakistan' },
  { code: 'US', name: '🇺🇸 United States' },
  { code: 'GB', name: '🇬🇧 United Kingdom' },
  { code: 'AU', name: '🇦🇺 Australia' },
  { code: 'DE', name: '🇩🇪 Germany' },
  { code: 'FR', name: '🇫🇷 France' },
  { code: 'IT', name: '🇮🇹 Italy' },
  { code: 'ES', name: '🇪🇸 Spain' },
  { code: 'NL', name: '🇳🇱 Netherlands' },
  { code: 'BE', name: '🇧🇪 Belgium' },
  { code: 'AT', name: '🇦🇹 Austria' },
  { code: 'PT', name: '🇵🇹 Portugal' },
  { code: 'IE', name: '🇮🇪 Ireland' },
  { code: 'FI', name: '🇫🇮 Finland' },
  { code: 'GR', name: '🇬🇷 Greece' },
  { code: 'SE', name: '🇸🇪 Sweden' },
  { code: 'DK', name: '🇩🇰 Denmark' },
  { code: 'NO', name: '🇳🇴 Norway' },
  { code: 'PL', name: '🇵🇱 Poland' },
  { code: 'CZ', name: '🇨🇿 Czech Republic' },
  { code: 'HU', name: '🇭🇺 Hungary' },
  { code: 'RO', name: '🇷🇴 Romania' },
  { code: 'BG', name: '🇧🇬 Bulgaria' },
  { code: 'HR', name: '🇭🇷 Croatia' },
  { code: 'SK', name: '🇸🇰 Slovakia' },
  { code: 'SI', name: '🇸🇮 Slovenia' },
  { code: 'LT', name: '🇱🇹 Lithuania' },
  { code: 'LV', name: '🇱🇻 Latvia' },
  { code: 'EE', name: '🇪🇪 Estonia' },
  { code: 'CY', name: '🇨🇾 Cyprus' },
  { code: 'MT', name: '🇲🇹 Malta' },
  { code: 'LU', name: '🇱🇺 Luxembourg' },
  { code: 'QA', name: '🇶🇦 Qatar' },
  { code: 'KW', name: '🇰🇼 Kuwait' },
  { code: 'BH', name: '🇧🇭 Bahrain' },
  { code: 'OM', name: '🇴🇲 Oman' },
  { code: 'JO', name: '🇯🇴 Jordan' },
  { code: 'EG', name: '🇪🇬 Egypt' },
  { code: 'TR', name: '🇹🇷 Turkey' },
];
