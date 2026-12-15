import React from 'react';
import { useTranslation } from 'react-i18next';
import {
  appointmentAlert,
  formatAge,
  formatDate,
  formatGender,
  type HivSummary as HivSummaryData,
  lowBmi,
  type ProgramState,
  yearlyWeightLossPercent,
} from './print-summary.resource';
import { Alert, Row, Section, WeightTrend } from './summary-parts.component';
import styles from './print-summary.scss';

/** The HIV Patient Summary, with the sections and alerts of the legacy page */
const HivSummary: React.FC<{ summary: HivSummaryData }> = ({ summary: s }) => {
  const { t } = useTranslation();
  const weightLoss = yearlyWeightLossPercent(s);
  const notRecorded = (what: string) => <span className={styles.alert}>{what}</span>;

  const programState = (state: ProgramState | null, identifier: string | null) =>
    state
      ? [
          state.name,
          state.date &&
            t('onDate', 'on {{date}}', { interpolation: { escapeValue: false }, date: formatDate(state.date) }),
          identifier && `(${identifier})`,
        ]
          .filter(Boolean)
          .join(' ')
      : t('neverEnrolled', 'Never enrolled');

  return (
    <>
      <div className={styles.columns}>
        <Section title={t('demographics', 'Demographics')}>
          <Row label={t('age', 'Age')}>{formatAge(s)}</Row>
          <Row label={t('gender', 'Gender')}>{formatGender(s.gender)}</Row>
        </Section>
        <Section title={t('programEnrolments', 'Program enrolments')}>
          <Row label={t('hiv', 'HIV')}>{programState(s.hiv, s.identifiers.arv ?? s.identifiers.hcc)}</Row>
          <Row label={t('ncd', 'NCD')}>{programState(s.ncd, s.identifiers.cc)}</Row>
        </Section>
        <Section title={t('arvRegimens', 'ARV regimens')}>
          {s.artRegimens.length > 0 ? (
            <ul className={styles.plainList}>
              {s.artRegimens.map((r) => (
                <li key={`${r.regimen}-${r.date}`}>
                  {r.regimen}{' '}
                  {t('onDate', 'on {{date}}', { interpolation: { escapeValue: false }, date: formatDate(r.date) })}
                </li>
              ))}
            </ul>
          ) : (
            t('none', 'None')
          )}
        </Section>
      </div>

      <Section title={t('pastVisitsAndAppointments', 'Past visits and appointments')}>
        <div className={styles.stacked}>
          <div>
            <h3 className={styles.subTitle}>
              {t('lastEncounters', 'Last {{count}} encounters', { interpolation: { escapeValue: false }, count: 4 })}
            </h3>
            {s.encounters.length > 0 ? (
              <table className={styles.table}>
                <tbody>
                  {s.encounters.map((e, i) => (
                    <tr key={i}>
                      <td className={styles.date}>{formatDate(e.date)}</td>
                      <td>{e.type}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              t('none', 'None')
            )}
          </div>
          <div>
            <h3 className={styles.subTitle}>{t('appointments', 'Appointments')}</h3>
            {s.appointments.length > 0 ? (
              <table className={styles.table}>
                <tbody>
                  {s.appointments.map((a, i) => (
                    <tr key={i}>
                      <td className={styles.date}>{formatDate(a.nextDate)}</td>
                      <td>{a.encounterType}</td>
                      <td className={`${styles.alert} ${styles.date}`}>{appointmentAlert(a.daysToAppointment)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              t('none', 'None')
            )}
          </div>
        </div>
      </Section>

      {s.artInitiation && (
        <Section title={t('artStatusAtInitiation', 'ART status at initiation')}>
          <Row label={t('artInitiationDate', 'ART initiation date')}>{formatDate(s.artInitiation.date)}</Row>
          <Row label={t('whoClinicalConditions', 'WHO clinical conditions')}>
            {s.artInitiation.whoConditions ?? '_____'}
          </Row>
          <Row label={t('clinicalStage', 'Clinical stage')}>
            {[s.artInitiation.stage, s.artInitiation.pshd && 'PSHD'].filter(Boolean).join(' / ')}
          </Row>
          <Row label={t('tbStatusAtInitiation', 'TB status at initiation')}>{s.artInitiation.tb ?? '_____'}</Row>
          <Row label={t('cd4Tlc', 'CD4/TLC')}>
            {s.artInitiation.cd4 ?? '_____'} / {s.artInitiation.cd4Percent ?? '_____'}%{'  '}
            {t('dateValue', 'Date: {{date}}', {
              interpolation: { escapeValue: false },
              date: formatDate(s.artInitiation.cd4Date) || '_____',
            })}
          </Row>
          <Row label={t('ks', 'KS')}>{s.artInitiation.ks ?? '_____'}</Row>
          <Row label={t('pregnantLactating', 'Pregnant/Lactating')}>{s.artInitiation.pregnantLactating ?? '_____'}</Row>
        </Section>
      )}

      <Section title={t('mostRecentClinicalData', 'Most recent clinical data')}>
        <Row label={t('lastCd4', 'Last CD4')}>
          {s.cd4
            ? t('valueOnDate', '{{value}} on {{date}}', {
                interpolation: { escapeValue: false },
                value: s.cd4.value,
                date: formatDate(s.cd4.date),
              })
            : notRecorded(t('noCd4Recorded', 'No CD4 recorded'))}
        </Row>
        <Row
          label={t('lastViralLoad', 'Last viral load')}
          alert={s.viralLoad?.high && <Alert>{t('summaryHighViralLoad', 'High viral load')}</Alert>}>
          {s.viralLoad
            ? t('valueOnDate', '{{value}} on {{date}}', {
                interpolation: { escapeValue: false },
                value: s.viralLoad.value,
                date: formatDate(s.viralLoad.date),
              })
            : notRecorded(t('noViralLoadRecorded', 'No viral load recorded'))}
        </Row>
        <Row label={t('lastTbStatus', 'Last TB status')}>
          {s.tbStatus
            ? t('valueOnDate', '{{value}} on {{date}}', {
                interpolation: { escapeValue: false },
                value: s.tbStatus.value,
                date: formatDate(s.tbStatus.date),
              })
            : notRecorded(t('noTbStatusRecorded', 'No TB status recorded'))}
        </Row>
        <Row label={t('lastHeight', 'Last height')}>
          {s.height
            ? t('cmOnDate', '{{value}} cm on {{date}}', {
                interpolation: { escapeValue: false },
                value: s.height.value,
                date: formatDate(s.height.date),
              })
            : notRecorded(t('noHeightRecorded', 'No height recorded'))}
        </Row>
        <Row
          label={t('lastWeight', 'Last weight')}
          alert={
            weightLoss !== null && (
              <Alert>
                {t('summaryOneYearWeightLoss', 'One year weight loss of {{percent}}%', {
                  interpolation: { escapeValue: false },
                  percent: weightLoss,
                })}
              </Alert>
            )
          }>
          {s.weight
            ? t('kgOnDate', '{{value}} kg on {{date}}', {
                interpolation: { escapeValue: false },
                value: s.weight.value,
                date: formatDate(s.weight.date),
              })
            : notRecorded(t('noWeightRecorded', 'No weight recorded'))}
        </Row>
        <Row
          label={t('lastBmi', 'Last BMI')}
          alert={lowBmi(s.bmi) && <Alert>{t('summaryBmiBelow19', 'BMI < 19')}</Alert>}>
          {s.bmi ? `${s.bmi} kg/m²` : notRecorded(t('summaryNotAvailable', 'N/A'))}
        </Row>
      </Section>

      <WeightTrend weights={s.weights} />
    </>
  );
};

export default HivSummary;
