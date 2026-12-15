package org.openmrs.module.pihmalawi.summary;

import org.openmrs.Obs;

/**
 * A chronic care diagnosis recorded on a card, with the diagnosis date recorded beside it, if any
 */
public class DiagnosisRow {

    private Obs diagnosis;
    private Obs diagnosisDate;

    public DiagnosisRow(Obs diagnosis) {
        this.diagnosis = diagnosis;
    }

    @Override
    public String toString() {
        return getDiagnosis().getValueCoded().getDisplayString()
                + (getDiagnosisDate() == null ? "" : " (" + getDiagnosisDate().getValueDate() + ")");
    }

    public Obs getDiagnosis() {
        return diagnosis;
    }

    public void setDiagnosis(Obs diagnosis) {
        this.diagnosis = diagnosis;
    }

    public Obs getDiagnosisDate() {
        return diagnosisDate;
    }

    public void setDiagnosisDate(Obs diagnosisDate) {
        this.diagnosisDate = diagnosisDate;
    }
}
