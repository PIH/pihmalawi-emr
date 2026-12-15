import { defineConfigSchema, getAsyncLifecycle, getSyncLifecycle } from '@openmrs/esm-framework';
import emastercardsDashboardLinkComponent from './dashboard/emastercards-dashboard-link.component';
import enrolmentsDashboardLinkComponent from './enrolments/enrolments-dashboard-link.component';
import hivCareDashboardLinkComponent from './art/hiv-care-dashboard-link.component';
import mentalHealthDashboardLinkComponent from './mental-health/mental-health-dashboard-link.component';
import chronicCareDashboardLinkComponent from './chronic-care/chronic-care-dashboard-link.component';
import pdcDashboardLinkComponent from './pdc/pdc-dashboard-link.component';
import { configSchema } from './config-schema';
import {
  CohortBuilderAppMenuLink,
  DictionaryAppMenuLink,
  HomeAppMenuLink,
  HomePatientsDashboardLink,
  ReportsAppMenuLink,
  SystemAdministrationAppMenuLink,
} from './home/home-links.component';
import { HivSummaryAction, NcdSummaryAction } from './print-summary/print-summary-actions.component';

const moduleName = '@pihmalawi/esm-emastercards-app';

const options = {
  featureName: 'pihmalawi-emastercards',
  moduleName,
};

export const importTranslation = require.context('../translations', false, /.json$/, 'lazy');

export function startupApp() {
  defineConfigSchema(moduleName, configSchema);
}

export const emastercardsDashboardLink = getSyncLifecycle(emastercardsDashboardLinkComponent, options);

export const emastercardsDashboard = getAsyncLifecycle(() => import('./dashboard/emastercards-dashboard.component'), options);

export const flowsheetWorkspace = getAsyncLifecycle(() => import('./workspace/flowsheet.workspace'), options);

/** Opened by the chart's "Edit this encounter": shows the eMastercard the encounter belongs to */
export const encounterEditWorkspace = getAsyncLifecycle(() => import('./workspace/encounter-edit.workspace'), options);

export const enrolmentsDashboardLink = getSyncLifecycle(enrolmentsDashboardLinkComponent, options);

export const enrolmentsDashboard = getAsyncLifecycle(() => import('./enrolments/enrolments-dashboard.component'), options);

/** Enrolls, changes state or exits, for the Enrolments page's program cards */
export const enrolmentWorkspace = getAsyncLifecycle(() => import('./enrolments/enrolment.workspace'), options);

export const hivCareDashboardLink = getSyncLifecycle(hivCareDashboardLinkComponent, options);

export const mentalHealthDashboardLink = getSyncLifecycle(mentalHealthDashboardLinkComponent, options);

export const mentalHealthDashboard = getAsyncLifecycle(() => import('./mental-health/mental-health-dashboard.component'), options);

/** The ART patient card, natively: its header sections, regimens, results and ART visits */
export const hivCareDashboard = getAsyncLifecycle(() => import('./hiv-care/hiv-care-page.component'), options);

/** Records or edits an ART visit natively */
export const artVisitWorkspace = getAsyncLifecycle(() => import('./art/art-visit.workspace'), options);

/** Edits a section of the ART card header (its ART initial encounter) natively */
export const artInitialWorkspace = getAsyncLifecycle(() => import('./art/art-initial.workspace'), options);

/** Records or edits a viral load test natively */
export const viralLoadWorkspace = getAsyncLifecycle(() => import('./art/viral-load.workspace'), options);

/** Records or edits ART follow-up tests natively */
export const followUpTestingWorkspace = getAsyncLifecycle(() => import('./art/follow-up-testing.workspace'), options);

export const mhHeaderWorkspace = getAsyncLifecycle(() => import('./mental-health/mh-header.workspace'), options);

export const mhVisitWorkspace = getAsyncLifecycle(() => import('./mental-health/mh-visit.workspace'), options);

export const mhScreeningWorkspace = getAsyncLifecycle(() => import('./mental-health/mh-screening.workspace'), options);

/** Edits a section of the epilepsy card header natively */
export const epHeaderWorkspace = getAsyncLifecycle(() => import('./epilepsy/ep-header.workspace'), options);

/** Records or edits an epilepsy visit natively */
export const epVisitWorkspace = getAsyncLifecycle(() => import('./epilepsy/ep-visit.workspace'), options);

export const chronicCareDashboardLink = getSyncLifecycle(chronicCareDashboardLinkComponent, options);

/** The Chronic Care Record: the hypertension and diabetes card natively, the other chronic care cards' flowsheets */
export const chronicCareDashboard = getAsyncLifecycle(() => import('./chronic-care/chronic-care-dashboard.component'), options);

/** Edits a section of the hypertension and diabetes card header natively */
export const htnHeaderWorkspace = getAsyncLifecycle(() => import('./chronic-care/htn-header.workspace'), options);

/** Records or edits a hypertension and diabetes visit natively */
export const htnVisitWorkspace = getAsyncLifecycle(() => import('./chronic-care/htn-visit.workspace'), options);

/** Records or edits the hypertension and diabetes quarterly laboratory tests natively */
export const htnQuarterlyLabsWorkspace = getAsyncLifecycle(() => import('./chronic-care/htn-quarterly-labs.workspace'), options);

/** Records or edits the hypertension and diabetes annual laboratory tests natively */
export const htnAnnualLabsWorkspace = getAsyncLifecycle(() => import('./chronic-care/htn-annual-labs.workspace'), options);

/** Records or edits a hypertension and diabetes hospitalisation natively */
export const htnHospitalisationWorkspace = getAsyncLifecycle(() => import('./chronic-care/htn-hospitalisation.workspace'), options);

/** Edits a section of the chronic lung disease card header natively */
export const cldHeaderWorkspace = getAsyncLifecycle(() => import('./chronic-care/cld-header.workspace'), options);

/** Records or edits a chronic lung disease visit natively */
export const cldVisitWorkspace = getAsyncLifecycle(() => import('./chronic-care/cld-visit.workspace'), options);

/** Records or edits a chronic lung disease peak flow natively */
export const cldPeakFlowWorkspace = getAsyncLifecycle(() => import('./chronic-care/cld-peak-flow.workspace'), options);

/** Records or edits a chronic lung disease hospitalisation natively */
export const cldHospitalisationWorkspace = getAsyncLifecycle(() => import('./chronic-care/cld-hospitalisation.workspace'), options);

/** Edits a section of the cardiac and vascular disease card header natively */
export const cvdHeaderWorkspace = getAsyncLifecycle(() => import('./chronic-care/cvd-header.workspace'), options);

/** Records or edits a cardiac and vascular disease visit natively */
export const cvdVisitWorkspace = getAsyncLifecycle(() => import('./chronic-care/cvd-visit.workspace'), options);

const cvdPanel = (
  name:
    | 'CvdEchoWorkspace'
    | 'CvdEkgWorkspace'
    | 'CvdChestXrayWorkspace'
    | 'CvdQuarterlyLabsWorkspace'
    | 'CvdProtocolLabsWorkspace'
    | 'CvdHospitalisationWorkspace',
) => getAsyncLifecycle(() => import('./chronic-care/cvd-encounter-workspaces').then((m) => ({ default: m[name] })), options);

/** Records or edits the cardiac and vascular disease card's imaging, laboratory tests and hospitalisations natively */
export const cvdEchoWorkspace = cvdPanel('CvdEchoWorkspace');
export const cvdEkgWorkspace = cvdPanel('CvdEkgWorkspace');
export const cvdChestXrayWorkspace = cvdPanel('CvdChestXrayWorkspace');
export const cvdQuarterlyLabsWorkspace = cvdPanel('CvdQuarterlyLabsWorkspace');
export const cvdProtocolLabsWorkspace = cvdPanel('CvdProtocolLabsWorkspace');
export const cvdHospitalisationWorkspace = cvdPanel('CvdHospitalisationWorkspace');

/** Edits a section of the chronic kidney disease card header natively */
export const ckdHeaderWorkspace = getAsyncLifecycle(() => import('./chronic-care/ckd-header.workspace'), options);

/** Records or edits a chronic kidney disease visit natively */
export const ckdVisitWorkspace = getAsyncLifecycle(() => import('./chronic-care/ckd-visit.workspace'), options);

const ckdPanel = (name: 'CkdQuarterlyLabsWorkspace' | 'CkdAnnualLabsWorkspace' | 'CkdImagingWorkspace' | 'CkdHospitalisationWorkspace') =>
  getAsyncLifecycle(() => import('./chronic-care/ckd-encounter-workspaces').then((m) => ({ default: m[name] })), options);

/** Records or edits the chronic kidney disease card's laboratory tests, ultrasounds and hospitalisations natively */
export const ckdQuarterlyLabsWorkspace = ckdPanel('CkdQuarterlyLabsWorkspace');
export const ckdAnnualLabsWorkspace = ckdPanel('CkdAnnualLabsWorkspace');
export const ckdImagingWorkspace = ckdPanel('CkdImagingWorkspace');
export const ckdHospitalisationWorkspace = ckdPanel('CkdHospitalisationWorkspace');

/** Edits a section of the sickle cell disease card header natively */
export const scdHeaderWorkspace = getAsyncLifecycle(() => import('./chronic-care/scd-header.workspace'), options);

/** Records or edits a sickle cell disease visit natively */
export const scdVisitWorkspace = getAsyncLifecycle(() => import('./chronic-care/scd-visit.workspace'), options);

const scdPanel = (name: 'ScdQuarterlyScreeningWorkspace' | 'ScdAnnualMonitoringWorkspace' | 'ScdHospitalisationWorkspace') =>
  getAsyncLifecycle(() => import('./chronic-care/scd-encounter-workspaces').then((m) => ({ default: m[name] })), options);

/** Records or edits the sickle cell disease card's screening, monitoring and hospitalisations natively */
export const scdQuarterlyScreeningWorkspace = scdPanel('ScdQuarterlyScreeningWorkspace');
export const scdAnnualMonitoringWorkspace = scdPanel('ScdAnnualMonitoringWorkspace');
export const scdHospitalisationWorkspace = scdPanel('ScdHospitalisationWorkspace');

/** Edits a section of the NCD other card header natively */
export const ncoHeaderWorkspace = getAsyncLifecycle(() => import('./chronic-care/nco-header.workspace'), options);

/** Records or edits an NCD other visit natively */
export const ncoVisitWorkspace = getAsyncLifecycle(() => import('./chronic-care/nco-visit.workspace'), options);

const ncoPanel = (name: 'NcoQuarterlyLabsWorkspace' | 'NcoAnnualLabsWorkspace' | 'NcoHospitalisationWorkspace') =>
  getAsyncLifecycle(() => import('./chronic-care/nco-encounter-workspaces').then((m) => ({ default: m[name] })), options);

/** Records or edits the NCD other card's laboratory tests and hospitalisations natively */
export const ncoQuarterlyLabsWorkspace = ncoPanel('NcoQuarterlyLabsWorkspace');
export const ncoAnnualLabsWorkspace = ncoPanel('NcoAnnualLabsWorkspace');
export const ncoHospitalisationWorkspace = ncoPanel('NcoHospitalisationWorkspace');

/** Edits the teen club card header (its intake / referral form) natively */
export const tcHeaderWorkspace = getAsyncLifecycle(() => import('./teen-club/tc-header.workspace'), options);

/** Records or edits a teen club visit natively */
export const tcVisitWorkspace = getAsyncLifecycle(() => import('./teen-club/tc-visit.workspace'), options);

/** Records or edits a teen club intake survey natively */
export const tcSurveyWorkspace = getAsyncLifecycle(() => import('./teen-club/tc-survey.workspace'), options);

/** The Pediatric Development entry in the chart's navigation, for children with a PDC card */
export const pdcDashboardLink = getSyncLifecycle(pdcDashboardLinkComponent, options);

/** The Pediatric Development Clinic Record: the PDC card natively, the condition cards' flowsheets */
export const pdcDashboard = getAsyncLifecycle(() => import('./pdc/pdc-dashboard.component'), options);

/** Edits a section of the PDC card header natively */
export const pdcHeaderWorkspace = getAsyncLifecycle(() => import('./pdc/pdc-header.workspace'), options);

const pdcConditionPanel = (key: string, panel: 'header' | 'visit' | 'labs') =>
  getAsyncLifecycle(() => import('./pdc/pdc-condition-workspaces').then((m) => ({ default: m.CONDITION_WORKSPACES[key][panel] })), options);

/** Edits a section of the HIE / developmental delay card header, records or edits its visits and lab tests natively */
export const hieHeaderWorkspace = pdcConditionPanel('pdc-developmental-delay', 'header');
export const hieVisitWorkspace = pdcConditionPanel('pdc-developmental-delay', 'visit');
export const hieLabsWorkspace = pdcConditionPanel('pdc-developmental-delay', 'labs');

/** Edits a section of the trisomy 21 card header, records or edits its visits and lab tests natively */
export const trisomyHeaderWorkspace = pdcConditionPanel('pdc-trisomy', 'header');
export const trisomyVisitWorkspace = pdcConditionPanel('pdc-trisomy', 'visit');
export const trisomyLabsWorkspace = pdcConditionPanel('pdc-trisomy', 'labs');

/** Edits a section of the cleft lip / palate card header, records or edits its visits and lab tests natively */
export const cleftHeaderWorkspace = pdcConditionPanel('pdc-cleft-lip-palate', 'header');
export const cleftVisitWorkspace = pdcConditionPanel('pdc-cleft-lip-palate', 'visit');
export const cleftLabsWorkspace = pdcConditionPanel('pdc-cleft-lip-palate', 'labs');

/** Edits the other diagnosis card header, records or edits its visits and lab tests natively */
export const otherDiagnosisHeaderWorkspace = pdcConditionPanel('pdc-other-diagnosis', 'header');
export const otherDiagnosisVisitWorkspace = pdcConditionPanel('pdc-other-diagnosis', 'visit');
export const otherDiagnosisLabsWorkspace = pdcConditionPanel('pdc-other-diagnosis', 'labs');

/** Records or edits the forms every PDC condition card shares (hospitalisations, complications, vision, hearing, radiology) natively */
export const pdcSharedWorkspace = getAsyncLifecycle(() => import('./pdc/pdc-shared.workspace'), options);

/** Edits a section of the exposed child card header natively */
export const ecHeaderWorkspace = getAsyncLifecycle(() => import('./exposed-child/ec-header.workspace'), options);

/** Records or edits an exposed child visit natively */
export const ecVisitWorkspace = getAsyncLifecycle(() => import('./exposed-child/ec-visit.workspace'), options);

/** Records or edits an exposed child's EID test natively */
export const ecEidWorkspace = getAsyncLifecycle(() => import('./exposed-child/ec-eid.workspace'), options);

/** The vitals and biometrics header, on every chart page but those in pagesWithoutVitalsHeader */
export const vitalsHeaderOnSomePages = getAsyncLifecycle(() => import('./vitals-header/vitals-header-on-some-pages.extension'), options);

/** Each vital and biometric from the latest time it was recorded, for the vitals header */
export const latestVitals = getAsyncLifecycle(() => import('./vitals-header/latest-vitals.extension'), options);

/** The latest viral load and CD4 count, under the vitals header, for patients in the HIV program */
export const hivSummary = getAsyncLifecycle(() => import('./vitals-header/hiv-summary.extension'), options);

/** The patient summary, as in the mockup, on the chart's Patient summary page */
export const patientSummary = getAsyncLifecycle(() => import('./patient-summary/patient-summary.extension'), options);

/** Beside the patient's name in the chart's banner, a tag for each program they are enrolled in */
export const bannerProgramTags = getAsyncLifecycle(() => import('./banner/program-tags.extension'), options);

/** After the identifiers in the chart's banner, the patient's village and traditional authority */
export const bannerAddress = getAsyncLifecycle(() => import('./banner/patient-address.extension'), options);

/** The home page's Find a patient dashboard, and its entry in the home app's navigation */
export const homePatientsDashboardLink = getSyncLifecycle(HomePatientsDashboardLink, options);

export const homePatientsDashboard = getAsyncLifecycle(() => import('./home/patient-search-home.component'), options);

/** The app menu's entries: O3 home, and the legacy pages O3 has no replacement for yet. The admin pages are in System administration. */
export const homeAppMenuLink = getSyncLifecycle(HomeAppMenuLink, options);

export const reportsAppMenuLink = getSyncLifecycle(ReportsAppMenuLink, options);

export const cohortBuilderAppMenuLink = getSyncLifecycle(CohortBuilderAppMenuLink, options);

export const dictionaryAppMenuLink = getSyncLifecycle(DictionaryAppMenuLink, options);

export const systemAdministrationAppMenuLink = getSyncLifecycle(SystemAdministrationAppMenuLink, options);

/** The printable HIV and NCD summaries of the legacy patient dashboard, opened from the patient banner's Actions menu */
export const printSummaryPage = getAsyncLifecycle(() => import('./print-summary/print-summary-page.component'), options);

export const hivSummaryActionButton = getSyncLifecycle(HivSummaryAction, options);

export const ncdSummaryActionButton = getSyncLifecycle(NcdSummaryAction, options);
