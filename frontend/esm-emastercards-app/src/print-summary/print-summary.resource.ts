import dayjs from 'dayjs';
import useSWR from 'swr';
import { openmrsFetch, restBaseUrl } from '@openmrs/esm-framework';

/** The two printable summaries, as on the legacy patient dashboard */
export type SummaryKind = 'hiv' | 'ncd';

/** The page route; the full path is {@link summaryPath} */
export const summaryRoute = 'pihmalawi-summary';

export function summaryPath(kind: SummaryKind, patientUuid: string) {
  return `\${openmrsSpaBase}/${summaryRoute}/${kind}/${patientUuid}`;
}

/** Reads the summary and the patient from a path such as /openmrs/spa/pihmalawi-summary/hiv/<patient uuid> */
export function parseSummaryPath(pathname: string): { kind: SummaryKind; patientUuid: string } | null {
  const match = new RegExp(`/${summaryRoute}/(hiv|ncd)/([^/?#]+)`).exec(pathname);
  return match ? { kind: match[1] as SummaryKind, patientUuid: match[2] } : null;
}

/** A value with the date it was recorded on, as yyyy-MM-dd */
export interface DatedValue {
  value: string;
  date: string;
}

export interface ProgramState {
  name: string;
  date: string | null;
}

/** What both summaries show */
interface SummaryBase {
  givenName: string;
  familyName: string;
  birthDate: string | null;
  ageYears: number | null;
  ageMonths: number | null;
  gender: string;
  identifiers: { arv: string | null; hcc: string | null; cc: string | null };
  height: DatedValue | null;
  bmi: string | null;
  /** Newest first */
  weights: Array<DatedValue>;
}

export interface HivSummary extends SummaryBase {
  hiv: ProgramState | null;
  ncd: ProgramState | null;
  /** Newest first */
  artRegimens: Array<{ regimen: string; date: string }>;
  /** The latest few, newest first */
  encounters: Array<{ date: string; type: string }>;
  appointments: Array<{
    program: string;
    encounterType: string;
    nextDate: string | null;
    daysToAppointment: number | null;
  }>;
  artInitiation: {
    date: string;
    whoConditions: string | null;
    stage: string | null;
    pshd: boolean;
    tb: string | null;
    cd4: string | null;
    cd4Percent: string | null;
    cd4Date: string | null;
    ks: string | null;
    pregnantLactating: string | null;
  } | null;
  cd4: DatedValue | null;
  viralLoad: { value: string; date: string; high: boolean } | null;
  tbStatus: DatedValue | null;
  weight: DatedValue | null;
  /** The latest weight recorded at least 12 months before the last one */
  weightOneYearEarlier: DatedValue | null;
}

export interface NcdDiagnosis {
  diagnosis: string;
  diagnosisDate: string | null;
  firstVisit: string | null;
  lastVisit: string | null;
  nextAppointment: string | null;
  programStatus: ProgramState | null;
}

export interface NcdSection {
  key: string;
  label: string;
  lastVisit: string | null;
  values: Array<{ label: string; value: string }>;
  medications: Array<string>;
}

export interface NcdSummary extends SummaryBase {
  village: string | null;
  chw: string | null;
  weight: DatedValue | null;
  diagnoses: Array<NcdDiagnosis>;
  sections: Array<NcdSection>;
  /** Newest first */
  bpHistory: Array<{
    date: string;
    systolic: string | null;
    diastolic: string | null;
    fbs: string | null;
    rbs: string | null;
  }>;
  seizures: Array<DatedValue>;
}

export type Summary<K extends SummaryKind> = K extends 'hiv' ? HivSummary : NcdSummary;

/** The summary's data, built on the server by the same code as the legacy summary pages */
export function usePatientSummary<K extends SummaryKind>(kind: K, patientUuid: string) {
  const { data, error, isLoading } = useSWR<{ data: Summary<K> }, Error>(
    patientUuid ? `${restBaseUrl}/pihmalawi/patientsummary/${kind}?patient=${patientUuid}` : null,
    openmrsFetch,
  );
  return { summary: data?.data, error, isLoading };
}

export function formatDate(date: string | null | undefined) {
  return date ? dayjs(date).format('DD-MMM-YYYY') : '';
}

/** "34 years", or "8 months" for a child under one, as the legacy summaries word it */
export function formatAge(s: SummaryBase) {
  if (s.ageYears > 0) {
    return `${s.ageYears} years`;
  }
  return s.ageMonths !== null && s.ageMonths !== undefined ? `${s.ageMonths} months` : '';
}

export function formatGender(gender: string) {
  return gender === 'M' ? 'Male' : gender === 'F' ? 'Female' : '';
}

/**
 * The weight lost over a year, in percent, when it is 10% or more, the threshold of the legacy HIV summary's alert;
 * otherwise null
 */
export function yearlyWeightLossPercent(s: HivSummary): number | null {
  const now = Number(s.weight?.value);
  const before = Number(s.weightOneYearEarlier?.value);
  if (!now || !before) {
    return null;
  }
  const change = ((now - before) * 100) / before;
  return change <= -10 ? Math.round(Math.abs(change)) : null;
}

/** Whether the BMI is below 19, the threshold of the legacy HIV summary's alert */
export function lowBmi(bmi: string | null) {
  return bmi !== null && Number(bmi) < 19;
}

/** The legacy summary's wording for an appointment: nothing when it is upcoming */
export function appointmentAlert(daysToAppointment: number | null) {
  if (daysToAppointment === null || daysToAppointment === undefined) {
    return 'No appointments scheduled';
  }
  return daysToAppointment < 0 ? `Overdue. Expected ${-daysToAppointment} days ago` : '';
}
