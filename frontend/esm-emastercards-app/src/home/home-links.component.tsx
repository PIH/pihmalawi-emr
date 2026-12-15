import React from 'react';
import { BrowserRouter } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ConfigurableLink, DashboardExtension } from '@openmrs/esm-framework';
import { legacyLinks } from './home.resource';

/** The home page's "Find a patient" dashboard, in the home app's (hidden) left navigation */
export const HomePatientsDashboardLink: React.FC<{ basePath: string }> = ({ basePath }) => (
  <BrowserRouter>
    <DashboardExtension basePath={basePath} title="Find a patient" path="patients" icon="omrs-icon-search" />
  </BrowserRouter>
);

/** App menu entries. routes.json shows each only to roles with its privilege, as the legacy menu does. */
export const HomeAppMenuLink: React.FC = () => {
  const { t } = useTranslation();
  return (
    <ConfigurableLink to="${openmrsSpaBase}/home">
      {t('homeAndPatientSearch', 'Home and patient search')}
    </ConfigurableLink>
  );
};

export const ReportsAppMenuLink: React.FC = () => {
  const { t } = useTranslation();
  return <ConfigurableLink to={legacyLinks.reports.href}>{t('reports', 'Reports')}</ConfigurableLink>;
};

export const CohortBuilderAppMenuLink: React.FC = () => {
  const { t } = useTranslation();
  return (
    <ConfigurableLink to={legacyLinks.cohortBuilder.href}>{t('cohortBuilder', 'Cohort builder')}</ConfigurableLink>
  );
};

export const DictionaryAppMenuLink: React.FC = () => {
  const { t } = useTranslation();
  return <ConfigurableLink to={legacyLinks.dictionary.href}>{t('dictionary', 'Dictionary')}</ConfigurableLink>;
};

export const SystemAdministrationAppMenuLink: React.FC = () => {
  const { t } = useTranslation();
  return (
    <ConfigurableLink to={legacyLinks.systemAdministration.href}>
      {t('systemAdministration', 'System administration')}
    </ConfigurableLink>
  );
};
