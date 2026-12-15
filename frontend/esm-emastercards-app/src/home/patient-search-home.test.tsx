import React from 'react';
import { render, renderHook, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { openmrsFetch, useSession } from '@openmrs/esm-framework';
import {
  toSearchedPatient,
  useMinSearchCharacters,
  usePatientSearch,
  useRecentlyViewedPatients,
} from './home.resource';
import PatientSearchHome from './patient-search-home.component';

vi.mock('./home.resource', async (importOriginal) => ({
  ...(await importOriginal<typeof import('./home.resource')>()),
  usePatientSearch: vi.fn(),
  useMinSearchCharacters: vi.fn(),
  useRecentlyViewedPatients: vi.fn(),
}));

const mercy = toSearchedPatient({
  uuid: 'p1',
  identifiers: [
    {
      identifier: 'NNO 1234',
      preferred: false,
      identifierType: { display: 'ARV Number' },
    },
    {
      identifier: 'P-0001',
      preferred: true,
      identifierType: { display: 'National ID' },
    },
  ],
  person: {
    display: 'Mercy Phiri',
    gender: 'F',
    age: 34,
    dead: false,
    preferredAddress: {
      cityVillage: 'Chifunga',
      countyDistrict: 'Symon',
      stateProvince: 'Neno',
    },
  },
});

const john = toSearchedPatient({
  uuid: 'p2',
  identifiers: [
    {
      identifier: 'NNO 99',
      preferred: true,
      identifierType: { display: 'ARV Number' },
    },
  ],
  person: {
    display: 'John Banda',
    gender: 'M',
    age: 50,
    dead: true,
    preferredAddress: null,
  },
});

const addViewedPatient = vi.fn();

function setUp({ results = [mercy], recent = [john], minCharacters = 1 } = {}) {
  vi.mocked(useMinSearchCharacters).mockReturnValue(minCharacters);
  vi.mocked(usePatientSearch).mockImplementation(
    (query: string, min: number) =>
      (query.length >= min
        ? { patients: results, error: undefined, isLoading: false }
        : { patients: undefined, error: undefined, isLoading: false }) as never,
  );
  vi.mocked(useRecentlyViewedPatients).mockReturnValue({
    patients: recent,
    isLoading: false,
    addViewedPatient,
  });
}

describe('PatientSearchHome', () => {
  beforeEach(() => addViewedPatient.mockReset());

  it('lists the patients found as the user types, without pressing Enter', async () => {
    setUp();
    render(<PatientSearchHome />);

    expect(screen.queryByRole('region', { name: 'Search results' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Search' })).not.toBeInTheDocument();
    await userEvent.type(screen.getByRole('searchbox'), 'Phiri');

    expect(usePatientSearch).toHaveBeenLastCalledWith('Phiri', 1);
    const results = screen.getByRole('region', { name: 'Search results' });
    expect(within(results).getByRole('heading', { name: '1 patients found' })).toBeInTheDocument();
    expect(within(results).getByRole('link', { name: 'Mercy Phiri' })).toBeInTheDocument();
    expect(within(results).getByText('F · 34')).toBeInTheDocument();
    expect(within(results).getByText('Chifunga · Symon · Neno')).toBeInTheDocument();
  });

  it('lists the preferred identifier first', () => {
    expect(mercy.identifiers.map((i) => i.type)).toEqual(['National ID', 'ARV Number']);
  });

  it('says when no patient is found', async () => {
    setUp({ results: [] });
    render(<PatientSearchHome />);

    await userEvent.type(screen.getByRole('searchbox'), 'Nobody');

    expect(screen.getByRole('heading', { name: 'No patients found' })).toBeInTheDocument();
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
  });

  it('shows the recently viewed patients until the search is long enough', async () => {
    setUp({ minCharacters: 3 });
    render(<PatientSearchHome />);

    const recent = screen.getByRole('region', {
      name: 'Recently viewed patients',
    });
    expect(within(recent).getByRole('link', { name: 'John Banda' })).toBeInTheDocument();
    expect(within(recent).getByText('Deceased')).toBeInTheDocument();

    await userEvent.type(screen.getByRole('searchbox'), 'Ph');
    expect(screen.getByRole('region', { name: 'Recently viewed patients' })).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Search results' })).not.toBeInTheDocument();

    await userEvent.type(screen.getByRole('searchbox'), 'i');
    expect(screen.queryByRole('region', { name: 'Recently viewed patients' })).not.toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Search results' })).toBeInTheDocument();

    await userEvent.clear(screen.getByRole('searchbox'));
    expect(screen.getByRole('region', { name: 'Recently viewed patients' })).toBeInTheDocument();
  });

  it('explains the recently viewed list when it is empty', () => {
    setUp({ recent: [] });
    render(<PatientSearchHome />);

    expect(screen.getByText('Patients you open from this page or the patient search appear here.')).toBeInTheDocument();
  });

  it('adds a patient opened from the results to the recently viewed patients', async () => {
    setUp();
    render(<PatientSearchHome />);

    await userEvent.type(screen.getByRole('searchbox'), 'Phiri');
    await userEvent.click(screen.getByRole('link', { name: 'Mercy Phiri' }));

    expect(addViewedPatient).toHaveBeenCalledWith('p1');
  });
});

describe('useRecentlyViewedPatients', () => {
  it('puts the opened patient first, keeps 10, and saves the other user properties unchanged', async () => {
    const { useRecentlyViewedPatients: realHook } =
      await vi.importActual<typeof import('./home.resource')>('./home.resource');
    vi.mocked(useSession).mockReturnValue({ user: { uuid: 'u1' } } as never);
    const visited = Array.from({ length: 10 }, (_, i) => `v${i}`);
    const userProperties = {
      lastLoginTimestamp: '123',
      patientsVisited: visited.join(','),
    };
    vi.mocked(openmrsFetch).mockImplementation(((url: string, init?: { method?: string }) => {
      if (init?.method === 'POST') {
        return Promise.resolve({ data: {} });
      }
      if (url.includes('/user/u1')) {
        return Promise.resolve({ data: { userProperties } });
      }
      return Promise.reject(new Error('not found'));
    }) as never);

    const { result } = renderHook(() => realHook());
    await result.current.addViewedPatient('new');

    await waitFor(() =>
      expect(openmrsFetch).toHaveBeenCalledWith(expect.stringMatching(/\/user\/u1$/), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: {
          userProperties: {
            lastLoginTimestamp: '123',
            patientsVisited: ['new', ...visited.slice(0, 9)].join(','),
          },
        },
      }),
    );
  });
});
