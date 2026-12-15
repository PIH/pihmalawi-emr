import React from 'react';
import { useTranslation } from 'react-i18next';
import { Button, InlineLoading, InlineNotification } from '@carbon/react';
import { ArrowLeft, Printer } from '@carbon/react/icons';
import { navigate, useSession } from '@openmrs/esm-framework';
import {
  formatDate,
  type HivSummary as HivSummaryData,
  type NcdSummary as NcdSummaryData,
  parseSummaryPath,
  type SummaryKind,
  usePatientSummary,
} from './print-summary.resource';
import HivSummary from './hiv-summary.component';
import NcdSummary from './ncd-summary.component';
import styles from './print-summary.scss';

/**
 * A printable summary of the patient: the HIV Patient Summary or the NCD Inward Summary of the legacy patient
 * dashboard, opened from the patient chart's Actions menu. Printing leaves out the navigation and the buttons.
 */
const PrintSummaryPage: React.FC = () => {
  const { t } = useTranslation();
  const target = parseSummaryPath(window.location.pathname);

  if (!target) {
    return (
      <div className={styles.page}>
        <InlineNotification
          kind="error"
          lowContrast
          hideCloseButton
          title={t('summaryNotFound', 'There is no such summary')}
        />
      </div>
    );
  }
  return <SummaryPage kind={target.kind} patientUuid={target.patientUuid} />;
};

const SummaryPage: React.FC<{ kind: SummaryKind; patientUuid: string }> = ({ kind, patientUuid }) => {
  const { t } = useTranslation();
  const session = useSession();
  const { summary, error, isLoading } = usePatientSummary(kind, patientUuid);
  const title =
    kind === 'hiv' ? t('hivPatientSummary', 'HIV patient summary') : t('ncdInwardSummary', 'NCD inward summary');
  const ids = summary?.identifiers;
  // the number each legacy summary puts beside the name
  const identifier = ids && (kind === 'hiv' ? (ids.arv ?? ids.hcc ?? ids.cc) : (ids.cc ?? ids.arv ?? ids.hcc));

  return (
    <div className={styles.page}>
      <div className={styles.toolbar}>
        <Button
          kind="ghost"
          renderIcon={ArrowLeft}
          onClick={() => navigate({ to: `\${openmrsSpaBase}/patient/${patientUuid}/chart` })}>
          {t('backToChart', 'Back to chart')}
        </Button>
        <Button kind="primary" renderIcon={Printer} disabled={!summary} onClick={() => window.print()}>
          {t('print', 'Print')}
        </Button>
      </div>

      <article className={styles.sheet} aria-label={title}>
        <header className={styles.sheetHeader}>
          <div>
            <p className={styles.kind}>{title}</p>
            {summary && (
              <h1 className={styles.name}>
                {summary.givenName} {summary.familyName}{' '}
                <span className={styles.identifier}>({identifier ?? '?'})</span>
              </h1>
            )}
          </div>
          <div className={styles.printed}>
            <div>
              {t('printedOn', 'Printed {{date}}', {
                interpolation: { escapeValue: false },
                date: formatDate(new Date().toISOString()),
              })}
            </div>
            {session?.sessionLocation?.display && <div>{session.sessionLocation.display}</div>}
          </div>
        </header>

        {isLoading && <InlineLoading description={t('loadingSummary', 'Loading the summary...')} />}
        {error && (
          <InlineNotification
            kind="error"
            lowContrast
            hideCloseButton
            title={t('summaryError', 'Could not load the summary')}
            subtitle={error.message}
          />
        )}
        {summary &&
          (kind === 'hiv' ? (
            <HivSummary summary={summary as HivSummaryData} />
          ) : (
            <NcdSummary summary={summary as NcdSummaryData} />
          ))}
      </article>
    </div>
  );
};

export default PrintSummaryPage;
