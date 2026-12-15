import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Button,
  DataTable,
  DataTableSkeleton,
  InlineLoading,
  InlineNotification,
  Search,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableHeader,
  TableRow,
  Tag,
} from '@carbon/react';
import { ConfigurableLink, navigate, useDebounce } from '@openmrs/esm-framework';
import {
  type SearchedPatient,
  searchLimit,
  useMinSearchCharacters,
  usePatientSearch,
  useRecentlyViewedPatients,
} from './home.resource';
import styles from './home.scss';

const chartUrl = '${openmrsSpaBase}/patient/${patientUuid}/chart';

/**
 * The home page: find a patient by name or any identifier, with the results updating as the user types, as the O3
 * top-nav search does. While the search is empty it lists the patients the user opened recently.
 */
const PatientSearchHome: React.FC = () => {
  const { t } = useTranslation();
  const [input, setInput] = useState('');
  const query = useDebounce(input.trim());
  const minCharacters = useMinSearchCharacters();
  const searching = query.length >= minCharacters;
  const { patients, error, isLoading } = usePatientSearch(query, minCharacters);
  const recent = useRecentlyViewedPatients();

  return (
    <div className={styles.page}>
      <div className={styles.pageHeader}>
        <h1 className={styles.title}>{t('findAPatient', 'Find a patient')}</h1>
        <Button kind="primary" onClick={() => navigate({ to: '${openmrsSpaBase}/patient-registration' })}>
          {t('registerNewPatient', 'Register new patient')}
        </Button>
      </div>

      <form role="search" className={styles.searchForm} onSubmit={(e) => e.preventDefault()}>
        <Search
          size="lg"
          labelText={t('searchByNameOrIdentifier', 'Search by name or identifier')}
          placeholder={t('searchByNameOrIdentifier', 'Search by name or identifier')}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onClear={() => setInput('')}
          autoFocus
        />
      </form>
      <p className={styles.helper}>{t('searchHelper', 'Patient Identifier or Patient Name')}</p>

      {searching ? (
        <section className={styles.results} aria-label={t('searchResults', 'Search results')} aria-busy={isLoading}>
          <div className={styles.sectionHeader}>
            <h2 className={styles.sectionTitle}>
              {!patients
                ? t('searchResults', 'Search results')
                : patients.length === 0
                  ? t('noPatientsFound', 'No patients found')
                  : patients.length >= searchLimit
                    ? t('firstPatientsFound', 'First {{count}} patients found, search more precisely to see others', {
                        count: patients.length,
                        interpolation: { escapeValue: false },
                      })
                    : t('patientsFound', '{{count}} patients found', {
                        count: patients.length,
                        interpolation: { escapeValue: false },
                      })}
            </h2>
            {isLoading && <InlineLoading className={styles.loading} description={t('searching', 'Searching...')} />}
          </div>
          {error && (
            <InlineNotification
              kind="error"
              lowContrast
              hideCloseButton
              title={t('searchError', 'Could not search for patients')}
              subtitle={error.message}
            />
          )}
          {patients?.length > 0 && <PatientTable patients={patients} onOpen={recent.addViewedPatient} />}
        </section>
      ) : (
        <section className={styles.results} aria-label={t('recentlyViewedPatients', 'Recently viewed patients')}>
          <h2 className={styles.sectionTitle}>{t('recentlyViewedPatients', 'Recently viewed patients')}</h2>
          {recent.isLoading ? (
            <DataTableSkeleton columnCount={4} rowCount={3} showHeader={false} showToolbar={false} />
          ) : recent.patients?.length > 0 ? (
            <PatientTable patients={recent.patients} onOpen={recent.addViewedPatient} />
          ) : (
            <p className={styles.empty}>
              {t('noRecentlyViewedPatients', 'Patients you open from this page or the patient search appear here.')}
            </p>
          )}
        </section>
      )}
    </div>
  );
};

/** One row per patient. Opening a patient's chart adds them to the user's recently viewed patients. */
const PatientTable: React.FC<{
  patients: Array<SearchedPatient>;
  onOpen: (patientUuid: string) => void;
}> = ({ patients, onOpen }) => {
  const { t } = useTranslation();
  const headers = [
    { key: 'name', header: t('name', 'Name') },
    { key: 'sexAge', header: t('sexAge', 'Sex · Age') },
    { key: 'identifiers', header: t('identifiers', 'Identifiers') },
    {
      key: 'address',
      header: t('villageTaDistrict', 'Village · TA · District'),
    },
  ];

  return (
    <DataTable rows={patients.map((p) => ({ id: p.uuid }))} headers={headers} size="md" useZebraStyles>
      {({ headers: tableHeaders, getHeaderProps, getTableProps }) => (
        <TableContainer>
          <Table {...getTableProps()}>
            <TableHead>
              <TableRow>
                {tableHeaders.map((h) => (
                  <TableHeader {...getHeaderProps({ header: h })} key={h.key}>
                    {h.header}
                  </TableHeader>
                ))}
              </TableRow>
            </TableHead>
            <TableBody>
              {patients.map((p) => (
                <TableRow key={p.uuid}>
                  <TableCell>
                    <ConfigurableLink
                      to={chartUrl}
                      templateParams={{ patientUuid: p.uuid }}
                      className={styles.patientLink}
                      onBeforeNavigate={() => onOpen(p.uuid)}>
                      {p.name}
                    </ConfigurableLink>
                    {p.dead && (
                      <Tag type="gray" size="sm" className={styles.deadTag}>
                        {t('deceased', 'Deceased')}
                      </Tag>
                    )}
                  </TableCell>
                  <TableCell>{[p.gender, p.age].filter((v) => v !== null && v !== '').join(' · ')}</TableCell>
                  <TableCell>
                    <ul className={styles.identifiers}>
                      {p.identifiers.map((i) => (
                        <li key={`${i.type}-${i.identifier}`}>
                          <span className={styles.identifierType}>{i.type}</span>{' '}
                          <span className={styles.identifier}>{i.identifier}</span>
                        </li>
                      ))}
                    </ul>
                  </TableCell>
                  <TableCell>{p.address || '–'}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}
    </DataTable>
  );
};

export default PatientSearchHome;
