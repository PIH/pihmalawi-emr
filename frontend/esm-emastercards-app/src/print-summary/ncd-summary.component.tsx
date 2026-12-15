import React from 'react';
import { useTranslation } from 'react-i18next';
import { formatAge, formatDate, formatGender, type NcdSummary as NcdSummaryData } from './print-summary.resource';
import { Row, Section, WeightTrend } from './summary-parts.component';
import TrendChart from './trend-chart.component';
import styles from './print-summary.scss';

/** The NCD Inward Summary, with the sections of the legacy page */
const NcdSummary: React.FC<{ summary: NcdSummaryData }> = ({ summary: s }) => {
  const { t } = useTranslation();
  const notRecorded = (what: string) => <span className={styles.alert}>{what}</span>;
  const hasEpilepsy = s.sections.some((section) => section.key === 'epilepsy');

  return (
    <>
      <div className={styles.columns}>
        <div>
          <Row label={t('age', 'Age')}>{formatAge(s)}</Row>
          <Row label={t('gender', 'Gender')}>{formatGender(s.gender)}</Row>
          <Row label={t('village', 'Village')}>{s.village}</Row>
        </div>
        <div>
          <Row label={t('lastHeight', 'Last height')}>
            {s.height
              ? t('cmOnDate', '{{value}} cm on {{date}}', {
                  interpolation: { escapeValue: false },
                  value: s.height.value,
                  date: formatDate(s.height.date),
                })
              : notRecorded(t('noHeightRecorded', 'No height recorded'))}
          </Row>
          <Row label={t('lastWeight', 'Last weight')}>
            {s.weight
              ? t('kgOnDate', '{{value}} kg on {{date}}', {
                  interpolation: { escapeValue: false },
                  value: s.weight.value,
                  date: formatDate(s.weight.date),
                })
              : notRecorded(t('noWeightRecorded', 'No weight recorded'))}
          </Row>
          <Row label={t('lastBmi', 'Last BMI')}>
            {s.bmi ? `${s.bmi} kg/m²` : notRecorded(t('summaryNotAvailable', 'N/A'))}
          </Row>
        </div>
        <div>
          <Row label={t('communityHealthWorker', 'Community health worker')}>
            {s.chw ?? t('summaryNotAvailable', 'N/A')}
          </Row>
        </div>
      </div>

      <Section title={t('knownDiagnoses', 'Known diagnoses')}>
        {s.diagnoses.length > 0 ? (
          <table className={styles.table}>
            <thead>
              <tr>
                <th>{t('diagnosis', 'Diagnosis')}</th>
                <th>{t('diagnosisDate', 'Diagnosis date')}</th>
                <th>{t('firstVisitDate', 'First visit date')}</th>
                <th>{t('lastVisitDate', 'Last visit date')}</th>
                <th>{t('nextAppointmentDate', 'Next appt date')}</th>
                <th>{t('programStatus', 'Program status')}</th>
              </tr>
            </thead>
            <tbody>
              {s.diagnoses.map((d, i) => (
                <tr key={i}>
                  <td>{d.diagnosis}</td>
                  <td className={styles.date}>{formatDate(d.diagnosisDate)}</td>
                  <td className={styles.date}>{formatDate(d.firstVisit)}</td>
                  <td className={styles.date}>{formatDate(d.lastVisit)}</td>
                  <td className={styles.date}>{formatDate(d.nextAppointment)}</td>
                  <td>
                    {d.programStatus &&
                      [
                        d.programStatus.name,
                        d.programStatus.date &&
                          t('summarySinceDate', 'since {{date}}', {
                            interpolation: { escapeValue: false },
                            date: formatDate(d.programStatus.date),
                          }),
                      ]
                        .filter(Boolean)
                        .join(' ')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          t('none', 'None')
        )}
      </Section>

      {s.sections.length > 0 && (
        <div className={styles.diagnosisSections}>
          {s.sections.map((section) => (
            <Section key={section.key} title={section.label}>
              <Row label={t('lastVisitDate', 'Last visit date')}>{formatDate(section.lastVisit)}</Row>
              {section.values.map((v) => (
                <Row key={v.label} label={v.label}>
                  {v.value}
                </Row>
              ))}
              <Row label={t('currentMedications', 'Current medications')}>{section.medications.join(', ')}</Row>
            </Section>
          ))}
        </div>
      )}

      <Section title={t('bpAndBloodGlucoseHistory', 'Blood pressure & blood glucose history')}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th rowSpan={2}>{t('date', 'Date')}</th>
              <th colSpan={2}>{t('bloodPressure', 'Blood pressure')}</th>
              <th colSpan={2}>{t('bloodSugarMgDl', 'Blood sugar (mg/dl)')}</th>
            </tr>
            <tr>
              <th>{t('systolic', 'Systolic')}</th>
              <th>{t('diastolic', 'Diastolic')}</th>
              <th>{t('fbs', 'FBS')}</th>
              <th>{t('rbs', 'RBS')}</th>
            </tr>
          </thead>
          <tbody>
            {s.bpHistory.length > 0 ? (
              s.bpHistory.map((r) => (
                <tr key={r.date}>
                  <td className={styles.date}>{formatDate(r.date)}</td>
                  <td>{r.systolic}</td>
                  <td>{r.diastolic}</td>
                  <td>{r.fbs}</td>
                  <td>{r.rbs}</td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={5}>{t('none', 'None')}</td>
              </tr>
            )}
          </tbody>
        </table>
      </Section>

      {(hasEpilepsy || s.seizures.length > 0) && (
        <Section title={t('seizureHistory', 'Seizure history')}>
          {s.seizures.length > 0 ? (
            <TrendChart points={s.seizures} label={t('numberOfSeizures', 'Number of seizures')} />
          ) : (
            t('none', 'None')
          )}
        </Section>
      )}

      <WeightTrend weights={s.weights} />
    </>
  );
};

export default NcdSummary;
