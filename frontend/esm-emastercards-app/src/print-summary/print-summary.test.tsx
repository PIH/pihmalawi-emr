import React from 'react';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { navigate } from '@openmrs/esm-framework';
import {
  appointmentAlert,
  formatAge,
  type HivSummary as HivSummaryData,
  lowBmi,
  type NcdSummary as NcdSummaryData,
  parseSummaryPath,
  usePatientSummary,
  yearlyWeightLossPercent,
} from './print-summary.resource';
import HivSummary from './hiv-summary.component';
import NcdSummary from './ncd-summary.component';
import PrintSummaryPage from './print-summary-page.component';
import { HivSummaryAction, NcdSummaryAction } from './print-summary-actions.component';

vi.mock('./print-summary.resource', async (importOriginal) => ({
  ...(await importOriginal<typeof import('./print-summary.resource')>()),
  usePatientSummary: vi.fn(),
}));

const base = {
  givenName: 'Mercy',
  familyName: 'Phiri',
  birthDate: '1992-03-12',
  ageYears: 34,
  ageMonths: 417,
  gender: 'F',
  identifiers: { arv: 'NNO-1234', hcc: null, cc: 'NNO-55 CCC' },
  height: { value: '162', date: '2026-08-05' },
  bmi: '17.5',
  weights: [
    { value: '46', date: '2026-08-05' },
    { value: '55', date: '2025-06-01' },
  ],
};

const hiv: HivSummaryData = {
  ...base,
  hiv: { name: 'On antiretrovirals', date: '2019-02-18' },
  ncd: null,
  artRegimens: [{ regimen: '13A: TDF / 3TC / DTG', date: '2019-02-18' }],
  encounters: [{ date: '2026-08-05', type: 'ART_FOLLOWUP' }],
  appointments: [
    { program: 'ART', encounterType: 'ART_FOLLOWUP', nextDate: '2026-11-05', daysToAppointment: -12 },
    { program: 'CCC', encounterType: 'DIABETES HYPERTENSION FOLLOWUP', nextDate: null, daysToAppointment: null },
  ],
  artInitiation: {
    date: '2019-02-18',
    whoConditions: null,
    stage: 'WHO stage 3',
    pshd: true,
    tb: null,
    cd4: '250',
    cd4Percent: null,
    cd4Date: '2019-02-01',
    ks: 'No',
    pregnantLactating: null,
  },
  cd4: null,
  viralLoad: { value: '1,420', date: '2026-09-02', high: true },
  tbStatus: { value: 'TB NOT suspected', date: '2026-08-05' },
  weight: { value: '46', date: '2026-08-05' },
  weightOneYearEarlier: { value: '55', date: '2025-06-01' },
};

const ncd: NcdSummaryData = {
  ...base,
  bmi: '23.2',
  village: 'Chifunga',
  chw: null,
  weight: { value: '61', date: '2026-08-05' },
  diagnoses: [
    {
      diagnosis: 'Hypertension',
      diagnosisDate: '2024-01-10',
      firstVisit: '2024-01-10',
      lastVisit: '2026-08-05',
      nextAppointment: '2026-11-05',
      programStatus: { name: 'On treatment', date: '2024-01-10' },
    },
  ],
  sections: [
    {
      key: 'htn',
      label: 'Hypertension',
      lastVisit: '2026-08-05',
      values: [{ label: 'Last Blood Pressure', value: '150 / 95' }],
      medications: ['Amlodipine', 'Hydrochlorothiazide'],
    },
  ],
  bpHistory: [
    { date: '2026-08-05', systolic: '150', diastolic: '95', fbs: '126', rbs: null },
    { date: '2026-05-01', systolic: '140', diastolic: '90', fbs: null, rbs: '180' },
  ],
  seizures: [],
};

describe('the summary rules', () => {
  it('flags a weight loss of 10% or more in a year, as the legacy summary does', () => {
    expect(yearlyWeightLossPercent(hiv)).toBe(16);
    expect(yearlyWeightLossPercent({ ...hiv, weight: { value: '50', date: '2026-08-05' } })).toBeNull();
    expect(yearlyWeightLossPercent({ ...hiv, weightOneYearEarlier: null })).toBeNull();
  });

  it('flags a BMI below 19', () => {
    expect(lowBmi('18.9')).toBe(true);
    expect(lowBmi('19.0')).toBe(false);
    expect(lowBmi(null)).toBe(false);
  });

  it('words appointments as the legacy summary does', () => {
    expect(appointmentAlert(-12)).toBe('Overdue. Expected 12 days ago');
    expect(appointmentAlert(5)).toBe('');
    expect(appointmentAlert(null)).toBe('No appointments scheduled');
  });

  it('gives a child under one their age in months', () => {
    expect(formatAge(base)).toBe('34 years');
    expect(formatAge({ ...base, ageYears: 0, ageMonths: 8 })).toBe('8 months');
  });

  it('reads the summary and the patient from the page path', () => {
    expect(parseSummaryPath('/openmrs/spa/pihmalawi-summary/ncd/abc-123')).toEqual({
      kind: 'ncd',
      patientUuid: 'abc-123',
    });
    expect(parseSummaryPath('/openmrs/spa/pihmalawi-summary/other/abc')).toBeNull();
  });
});

describe('HivSummary', () => {
  it('shows the legacy sections with their alerts', () => {
    render(<HivSummary summary={hiv} />);

    const programs = screen.getByRole('region', { name: 'Program enrolments' });
    expect(within(programs).getByText('On antiretrovirals on 18-Feb-2019 (NNO-1234)')).toBeInTheDocument();
    expect(within(programs).getByText('Never enrolled')).toBeInTheDocument();
    expect(screen.getByText('13A: TDF / 3TC / DTG on 18-Feb-2019')).toBeInTheDocument();

    const visits = screen.getByRole('region', { name: 'Past visits and appointments' });
    expect(within(visits).getByText('Overdue. Expected 12 days ago')).toBeInTheDocument();
    expect(within(visits).getByText('No appointments scheduled')).toBeInTheDocument();

    const initiation = screen.getByRole('region', { name: 'ART status at initiation' });
    expect(within(initiation).getByText('WHO stage 3 / PSHD')).toBeInTheDocument();

    const recent = screen.getByRole('region', { name: 'Most recent clinical data' });
    expect(within(recent).getByText('No CD4 recorded')).toBeInTheDocument();
    expect(within(recent).getByText('1,420 on 02-Sep-2026')).toBeInTheDocument();
    expect(within(recent).getByText('High viral load')).toBeInTheDocument();
    expect(within(recent).getByText('One year weight loss of 16%')).toBeInTheDocument();
    expect(within(recent).getByText('BMI < 19')).toBeInTheDocument();

    const weights = screen.getByRole('region', { name: 'Weight trend' });
    expect(within(weights).getByRole('img', { name: /Weights over time: 2 values/ })).toBeInTheDocument();
    expect(
      within(weights)
        .getAllByRole('row')
        .map((r) => r.textContent),
    ).toEqual(['DateWeight (kg)', '05-Aug-202646', '01-Jun-202555']);
  });

  it('leaves out ART status at initiation for a patient never started on ART', () => {
    render(<HivSummary summary={{ ...hiv, artInitiation: null }} />);
    expect(screen.queryByRole('region', { name: 'ART status at initiation' })).not.toBeInTheDocument();
  });
});

describe('NcdSummary', () => {
  it('shows the diagnoses, each diagnosis section and the blood pressure and sugar history', () => {
    render(<NcdSummary summary={ncd} />);

    const diagnoses = screen.getByRole('region', { name: 'Known diagnoses' });
    expect(within(diagnoses).getByText('On treatment since 10-Jan-2024')).toBeInTheDocument();

    const htn = screen.getByRole('region', { name: 'Hypertension' });
    expect(within(htn).getByText('150 / 95')).toBeInTheDocument();
    expect(within(htn).getByText('Amlodipine, Hydrochlorothiazide')).toBeInTheDocument();

    const history = screen.getByRole('region', { name: 'Blood pressure & blood glucose history' });
    const rows = within(history).getAllByRole('row').slice(2);
    expect(rows.map((r) => Array.from(r.querySelectorAll('td')).map((c) => c.textContent))).toEqual([
      ['05-Aug-2026', '150', '95', '126', ''],
      ['01-May-2026', '140', '90', '', '180'],
    ]);
    expect(screen.queryByRole('region', { name: 'Seizure history' })).not.toBeInTheDocument();
  });

  it('shows the seizure history for a patient with epilepsy', () => {
    render(
      <NcdSummary
        summary={{
          ...ncd,
          sections: [{ key: 'epilepsy', label: 'Epilepsy', lastVisit: null, values: [], medications: [] }],
          seizures: [{ value: '3', date: '2026-01-01' }],
        }}
      />,
    );
    expect(screen.getByRole('region', { name: 'Seizure history' })).toBeInTheDocument();
  });
});

describe('the Actions menu items', () => {
  it('close the menu and open the summary', async () => {
    const closeMenu = vi.fn();
    render(
      <ul>
        <HivSummaryAction patientUuid="p1" closeMenu={closeMenu} />
        <NcdSummaryAction patientUuid="p1" closeMenu={closeMenu} />
      </ul>,
    );

    await userEvent.click(screen.getByRole('menuitem', { name: 'Print NCD inward summary' }));

    expect(closeMenu).toHaveBeenCalled();
    expect(navigate).toHaveBeenCalledWith({ to: '${openmrsSpaBase}/pihmalawi-summary/ncd/p1' });
    expect(screen.getByRole('menuitem', { name: 'Print HIV patient summary' })).toBeInTheDocument();
  });
});

describe('PrintSummaryPage', () => {
  it('shows the summary named in the path, with the number the legacy page puts beside the name', async () => {
    window.history.pushState({}, '', '/openmrs/spa/pihmalawi-summary/hiv/p1');
    vi.mocked(usePatientSummary).mockReturnValue({ summary: hiv, error: undefined, isLoading: false } as never);
    const print = vi.fn();
    window.print = print; // the test DOM has no print

    render(<PrintSummaryPage />);

    expect(usePatientSummary).toHaveBeenCalledWith('hiv', 'p1');
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Mercy Phiri (NNO-1234)');
    await userEvent.click(screen.getByRole('button', { name: 'Print' }));
    expect(print).toHaveBeenCalled();
    await userEvent.click(screen.getByRole('button', { name: 'Back to chart' }));
    expect(navigate).toHaveBeenCalledWith({ to: '${openmrsSpaBase}/patient/p1/chart' });
  });

  it('says when there is no such summary', () => {
    window.history.pushState({}, '', '/openmrs/spa/pihmalawi-summary/other/p1');
    render(<PrintSummaryPage />);
    expect(screen.getByText('There is no such summary')).toBeInTheDocument();
  });
});
