import React from 'react';
import { useTranslation } from 'react-i18next';
import { type DatedValue, formatDate } from './print-summary.resource';
import TrendChart from './trend-chart.component';
import styles from './print-summary.scss';

export const Section: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
  <section className={styles.section} aria-label={title}>
    <h2 className={styles.sectionTitle}>{title}</h2>
    {children}
  </section>
);

/** A labelled value, with an alert beside it when there is one */
export const Row: React.FC<{ label: string; alert?: React.ReactNode; children: React.ReactNode }> = ({
  label,
  alert,
  children,
}) => (
  <div className={styles.row}>
    <span className={styles.label}>{label}</span>
    <span className={styles.value}>{children}</span>
    {alert ? <span className={styles.rowAlert}>{alert}</span> : null}
  </div>
);

export const Alert: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <span className={styles.alert}>{children}</span>
);

/** The weights over time, as a graph and a table, newest first */
export const WeightTrend: React.FC<{ weights: Array<DatedValue> }> = ({ weights }) => {
  const { t } = useTranslation();
  return (
    <Section title={t('weightTrend', 'Weight trend')}>
      {weights.length === 0 ? (
        t('none', 'None')
      ) : (
        <div className={styles.trend}>
          <TrendChart points={weights} label={t('weightsOverTime', 'Weights over time')} unit="kg" />
          <table className={styles.table}>
            <thead>
              <tr>
                <th>{t('date', 'Date')}</th>
                <th>{t('weightKg', 'Weight (kg)')}</th>
              </tr>
            </thead>
            <tbody>
              {weights.map((w, i) => (
                <tr key={i}>
                  <td className={styles.date}>{formatDate(w.date)}</td>
                  <td>{w.value}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Section>
  );
};
