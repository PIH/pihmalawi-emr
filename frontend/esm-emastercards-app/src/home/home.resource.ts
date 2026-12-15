import { useCallback, useMemo } from 'react';
import useSWR from 'swr';
import { openmrsFetch, restBaseUrl, useSession } from '@openmrs/esm-framework';

/** The legacy pages the app menu opens. routes.json gives each the privilege the legacy menu shows it for. */
export const legacyLinks = {
  reports: { href: '${openmrsBase}/module/reporting/dashboard/index.form' },
  cohortBuilder: { href: '${openmrsBase}/cohortBuilder.list' },
  dictionary: { href: '${openmrsBase}/dictionary/index.htm' },
  systemAdministration: { href: '${openmrsSpaBase}/system-administration' },
} as const;

export interface SearchedPatient {
  uuid: string;
  name: string;
  gender: string;
  age: number | null;
  dead: boolean;
  identifiers: Array<{ type: string; identifier: string }>;
  /** Village · TA · District, whichever of them are set */
  address: string;
}

interface RestPatient {
  uuid: string;
  identifiers: Array<{
    identifier: string;
    preferred: boolean;
    identifierType: { display: string };
  }>;
  person: {
    display: string;
    gender: string;
    age: number | null;
    dead: boolean;
    preferredAddress: {
      cityVillage?: string;
      countyDistrict?: string;
      stateProvince?: string;
    } | null;
  };
}

const representation =
  'custom:(uuid,identifiers:(identifier,preferred,identifierType:(display)),' +
  'person:(display,gender,age,dead,preferredAddress:(cityVillage,countyDistrict,stateProvince)))';

export const searchLimit = 50;

/** How many recently viewed patients are kept: the same number the O3 top-nav search keeps */
export const recentlyViewedLimit = 10;

/** Used until the minSearchCharacters setting is loaded, or when it isn't set */
const defaultMinSearchCharacters = 2;

export function toSearchedPatient(p: RestPatient): SearchedPatient {
  const address = p.person.preferredAddress;
  return {
    uuid: p.uuid,
    name: p.person.display,
    gender: p.person.gender,
    age: p.person.age ?? null,
    dead: Boolean(p.person.dead),
    identifiers: [...p.identifiers]
      .sort((a, b) => Number(b.preferred) - Number(a.preferred))
      .map((i) => ({
        type: i.identifierType.display,
        identifier: i.identifier,
      })),
    address: [address?.cityVillage, address?.countyDistrict, address?.stateProvince].filter(Boolean).join(' · '),
  };
}

/** The fewest characters a search needs before it runs, from the setting the O3 top-nav search also reads */
export function useMinSearchCharacters(): number {
  const { data } = useSWR<{ data: { results: Array<{ value?: string }> } }>(
    `${restBaseUrl}/systemsetting?q=minSearchCharacters&v=custom:(property,value)`,
    openmrsFetch,
  );
  const value = parseInt(data?.data?.results?.[0]?.value ?? '', 10);
  return Number.isFinite(value) && value > 0 ? value : defaultMinSearchCharacters;
}

/**
 * Finds patients by name or any identifier. A plain search goes to the Malawi search on the server (the one the
 * legacy Find Patient page uses), so the two find the same patients. Nothing is searched for while the query is
 * shorter than minCharacters. The last results stay shown while the next search loads, so they don't flicker as
 * the user types.
 */
export function usePatientSearch(query: string, minCharacters: number) {
  const q = query.trim();
  const url =
    q.length >= minCharacters
      ? `${restBaseUrl}/patient?q=${encodeURIComponent(q)}&includeDead=true&limit=${searchLimit}&v=${representation}`
      : null;
  const { data, error, isLoading, isValidating } = useSWR<{ data: { results: Array<RestPatient> } }, Error>(
    url,
    openmrsFetch,
    { keepPreviousData: true },
  );
  return {
    patients: url ? data?.data?.results?.map(toSearchedPatient) : undefined,
    error: url ? error : undefined,
    isLoading: Boolean(url) && (isLoading || isValidating),
  };
}

type UserProperties = Record<string, string>;

const userPropertiesUrl = (userUuid: string) => `${restBaseUrl}/user/${userUuid}?v=custom:(userProperties)`;

/** The patients the user opened most recently, newest first, stored as the O3 top-nav search stores them */
export function parseVisited(properties: UserProperties | undefined): Array<string> {
  return (properties?.patientsVisited ?? '').split(',').filter(Boolean);
}

async function fetchPatients(uuids: Array<string>): Promise<Array<SearchedPatient>> {
  const found = await Promise.all(
    uuids.map((uuid) =>
      openmrsFetch<RestPatient>(`${restBaseUrl}/patient/${uuid}?v=${representation}`).then(
        (res) => toSearchedPatient(res.data),
        () => null, // a patient since deleted, or one the user may no longer see
      ),
    ),
  );
  return found.filter(Boolean);
}

/**
 * The patients the user opened recently. The list is the patientsVisited user property, which the O3 top-nav
 * search also reads and writes, so both show the same patients. Saving it needs a role that may edit users; for
 * other users the list stays as it is and nothing is shown as an error.
 */
export function useRecentlyViewedPatients() {
  const session = useSession();
  const userUuid = session?.user?.uuid;

  const properties = useSWR<{ data: { userProperties: UserProperties } }>(
    userUuid ? userPropertiesUrl(userUuid) : null,
    openmrsFetch,
  );
  const visited = useMemo(() => parseVisited(properties.data?.data?.userProperties), [properties.data]);

  const patients = useSWR(visited.length ? ['pihmalawi-recently-viewed', ...visited] : null, () =>
    fetchPatients(visited),
  );

  const { mutate } = properties;
  const addViewedPatient = useCallback(
    async (patientUuid: string) => {
      if (!userUuid) {
        return;
      }
      try {
        // Read the properties again just before saving: the server replaces them all, and logging in may have
        // changed others since the page loaded
        const latest = (await openmrsFetch<{ userProperties: UserProperties }>(userPropertiesUrl(userUuid))).data
          ?.userProperties;
        const patientsVisited = Array.from(new Set([patientUuid, ...parseVisited(latest)]))
          .slice(0, recentlyViewedLimit)
          .join(',');
        await openmrsFetch(`${restBaseUrl}/user/${userUuid}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: { userProperties: { ...latest, patientsVisited } },
        });
        await mutate();
      } catch {
        // The user may not be allowed to edit their own user; the list just isn't updated
      }
    },
    [userUuid, mutate],
  );

  return {
    patients: visited.length ? patients.data : [],
    isLoading: properties.isLoading || patients.isLoading,
    addViewedPatient,
  };
}
