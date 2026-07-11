/**
 * Mapping from FIFA country codes to ISO 3166-1 alpha-2 codes (lowercase)
 * Used for flagcdn.com: https://flagcdn.com/{iso_code}.svg
 */
export const FIFA_TO_ISO: Record<string, string> = {
    // Group A
    MEX: 'mx',  // Mexico
    RSA: 'za',  // South Africa
    URU: 'uy',  // Uruguay
    PAN: 'pa',  // Panama
    // Group B
    POR: 'pt',  // Portugal
    NOR: 'no',  // Norway
    TUR: 'tr',  // Turkey
    GUA: 'gt',  // Guatemala
    // Group C
    ARG: 'ar',  // Argentina
    EGY: 'eg',  // Egypt
    UZB: 'uz',  // Uzbekistan
    INO: 'id',  // Indonesia
    // Group D
    FRA: 'fr',  // France
    COL: 'co',  // Colombia
    BHR: 'bh',  // Bahrain
    NZL: 'nz',  // New Zealand
    // Group E
    BRA: 'br',  // Brazil
    AUS: 'au',  // Australia
    TUN: 'tn',  // Tunisia
    ECU: 'ec',  // Ecuador
    // Group F
    ENG: 'gb-eng',  // England (special flag)
    DEN: 'dk',  // Denmark
    PAR: 'py',  // Paraguay
    ALB: 'al',  // Albania
    // Group G
    GER: 'de',  // Germany
    CHI: 'cl',  // Chile
    SRB: 'rs',  // Serbia
    THA: 'th',  // Thailand
    // Group H
    ESP: 'es',  // Spain
    NGA: 'ng',  // Nigeria
    BOL: 'bo',  // Bolivia
    ALG: 'dz',  // Algeria
    // Group I
    ITA: 'it',  // Italy
    QAT: 'qa',  // Qatar
    CRC: 'cr',  // Costa Rica
    KEN: 'ke',  // Kenya
    // Group J
    NED: 'nl',  // Netherlands
    JPN: 'jp',  // Japan
    IRN: 'ir',  // Iran
    SEN: 'sn',  // Senegal
    // Group K
    USA: 'us',  // United States
    WAL: 'gb-wls',  // Wales (special flag)
    CAN: 'ca',  // Canada
    CMR: 'cm',  // Cameroon
    // Group L
    BEL: 'be',  // Belgium
    MOR: 'ma',  // Morocco
    SCO: 'gb-sct',  // Scotland (special flag)
    KOR: 'kr',  // South Korea
};

/**
 * Get the flag URL for a given FIFA country code
 */
export function getFlagUrl(fifaCode: string, size: 'svg' | 'w320' | 'w640' = 'w320'): string {
    const isoCode = FIFA_TO_ISO[fifaCode];
    if (!isoCode) {
        return `https://flagcdn.com/${size === 'svg' ? 'w320' : size}/un.png`;
    }
    if (size === 'svg') {
        return `https://flagcdn.com/${isoCode}.svg`;
    }
    return `https://flagcdn.com/${size}/${isoCode}.png`;
}

/**
 * Get the country name from FIFA code
 */
export const FIFA_NAMES: Record<string, string> = {
    MEX: 'Mexico', RSA: 'South Africa', URU: 'Uruguay', PAN: 'Panama',
    POR: 'Portugal', NOR: 'Norway', TUR: 'Turkey', GUA: 'Guatemala',
    ARG: 'Argentina', EGY: 'Egypt', UZB: 'Uzbekistan', INO: 'Indonesia',
    FRA: 'France', COL: 'Colombia', BHR: 'Bahrain', NZL: 'New Zealand',
    BRA: 'Brazil', AUS: 'Australia', TUN: 'Tunisia', ECU: 'Ecuador',
    ENG: 'England', DEN: 'Denmark', PAR: 'Paraguay', ALB: 'Albania',
    GER: 'Germany', CHI: 'Chile', SRB: 'Serbia', THA: 'Thailand',
    ESP: 'Spain', NGA: 'Nigeria', BOL: 'Bolivia', ALG: 'Algeria',
    ITA: 'Italy', QAT: 'Qatar', CRC: 'Costa Rica', KEN: 'Kenya',
    NED: 'Netherlands', JPN: 'Japan', IRN: 'Iran', SEN: 'Senegal',
    USA: 'United States', WAL: 'Wales', CAN: 'Canada', CMR: 'Cameroon',
    BEL: 'Belgium', MOR: 'Morocco', SCO: 'Scotland', KOR: 'South Korea',
};
