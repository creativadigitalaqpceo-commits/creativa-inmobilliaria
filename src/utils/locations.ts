import { ManagedLocation, Property, Tenant } from '../types';

export const DEFAULT_AREQUIPA_DISTRICTS: string[] = [
  'Cayma',
  'Yanahuara',
  'Cerro Colorado',
  'José Luis Bustamante y Rivero',
  'Sachaca',
  'Vallecito',
  'Cercado',
  'Miraflores',
  'Tiabaya',
  'Alto Selva Alegre',
  'Paucarpata',
];

export const getDefaultManagedLocations = (primaryCity?: string): ManagedLocation[] => {
  const cleanCity = primaryCity?.trim() || 'Arequipa, Perú';
  const isArequipa = cleanCity.toLowerCase().includes('arequipa');

  if (isArequipa) {
    return [
      {
        id: 'loc-arequipa',
        city: cleanCity,
        districts: [...DEFAULT_AREQUIPA_DISTRICTS],
      },
    ];
  }

  return [
    {
      id: `loc-${cleanCity.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'principal'}`,
      city: cleanCity,
      districts: ['Centro'],
    },
    {
      id: 'loc-arequipa',
      city: 'Arequipa, Perú',
      districts: [...DEFAULT_AREQUIPA_DISTRICTS],
    },
  ];
};

export const normalizeManagedLocations = (
  raw: unknown,
  fallbackCity?: string
): ManagedLocation[] => {
  if (!Array.isArray(raw) || raw.length === 0) {
    return getDefaultManagedLocations(fallbackCity);
  }

  const cleaned: ManagedLocation[] = [];
  const seenCities = new Set<string>();

  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const city = typeof (item as any).city === 'string' ? (item as any).city.trim() : '';
    if (!city) continue;

    const cityKey = city.toLowerCase();
    if (seenCities.has(cityKey)) continue;
    seenCities.add(cityKey);

    const rawDistricts = Array.isArray((item as any).districts) ? (item as any).districts : [];
    const seenDistricts = new Set<string>();
    const districts: string[] = [];

    for (const d of rawDistricts) {
      if (typeof d !== 'string') continue;
      const trimmed = d.trim();
      if (!trimmed) continue;
      const dKey = trimmed.toLowerCase();
      if (seenDistricts.has(dKey)) continue;
      seenDistricts.add(dKey);
      districts.push(trimmed);
    }

    cleaned.push({
      id:
        typeof (item as any).id === 'string' && (item as any).id.trim()
          ? (item as any).id.trim()
          : `loc-${cityKey.replace(/[^a-z0-9]+/g, '-')}`,
      city,
      districts,
    });
  }

  return cleaned.length > 0 ? cleaned : getDefaultManagedLocations(fallbackCity);
};

export const getTenantLocations = (tenant?: Tenant | null): ManagedLocation[] => {
  if (!tenant) return getDefaultManagedLocations();
  return normalizeManagedLocations(tenant.managed_locations, tenant.location);
};

export const getAllTenantDistricts = (
  tenant?: Tenant | null,
  properties?: Property[]
): string[] => {
  const locations = getTenantLocations(tenant);
  const result: string[] = [];
  const seen = new Set<string>();

  for (const loc of locations) {
    for (const d of loc.districts) {
      const clean = d.trim();
      if (clean && !seen.has(clean.toLowerCase())) {
        seen.add(clean.toLowerCase());
        result.push(clean);
      }
    }
  }

  if (properties && tenant) {
    for (const prop of properties) {
      if (prop.tenant_id !== tenant.id) continue;
      const clean = (prop.district || '').trim();
      if (clean && !seen.has(clean.toLowerCase())) {
        seen.add(clean.toLowerCase());
        result.push(clean);
      }
    }
  }

  return result;
};

export const findCityForDistrict = (
  locations: ManagedLocation[],
  district?: string,
  fallbackCity?: string
): string => {
  if (district) {
    const target = district.trim().toLowerCase();
    const match = locations.find((loc) =>
      loc.districts.some((d) => d.trim().toLowerCase() === target)
    );
    if (match) return match.city;
  }
  return fallbackCity?.trim() || locations[0]?.city || 'Arequipa, Perú';
};
