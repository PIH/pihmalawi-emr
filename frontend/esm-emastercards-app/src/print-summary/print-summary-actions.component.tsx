import React from 'react';
import { useTranslation } from 'react-i18next';
import { navigate } from '@openmrs/esm-framework';
import { summaryPath, type SummaryKind } from './print-summary.resource';

interface ActionProps {
  patientUuid: string;
  closeMenu?: () => void;
}

/** An item of the patient banner's Actions menu, styled as the menu's other items */
const SummaryAction: React.FC<ActionProps & { kind: SummaryKind; label: string }> = ({
  patientUuid,
  closeMenu,
  kind,
  label,
}) => (
  <li className="cds--overflow-menu-options__option">
    <button
      className="cds--overflow-menu-options__btn"
      role="menuitem"
      onClick={() => {
        closeMenu?.();
        navigate({ to: summaryPath(kind, patientUuid) });
      }}>
      <span className="cds--overflow-menu-options__option-content">{label}</span>
    </button>
  </li>
);

export const HivSummaryAction: React.FC<ActionProps> = (props) => {
  const { t } = useTranslation();
  return <SummaryAction {...props} kind="hiv" label={t('printHivPatientSummary', 'Print HIV patient summary')} />;
};

export const NcdSummaryAction: React.FC<ActionProps> = (props) => {
  const { t } = useTranslation();
  return <SummaryAction {...props} kind="ncd" label={t('printNcdInwardSummary', 'Print NCD inward summary')} />;
};
