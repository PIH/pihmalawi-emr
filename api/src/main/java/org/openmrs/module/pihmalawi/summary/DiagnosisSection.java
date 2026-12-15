package org.openmrs.module.pihmalawi.summary;

import org.openmrs.EncounterType;
import org.openmrs.Obs;

import java.util.ArrayList;
import java.util.Date;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * One chronic care diagnosis group on the NCD summary (Hypertension, Diabetes, Epilepsy, Asthma / COPD, Mental Health):
 * the diagnoses recorded on its cards, its visit and appointment dates, and its current medications
 */
public class DiagnosisSection {

    private String key;
    private String label;
    private List<EncounterType> types;
    private List<DiagnosisRow> rows;
    private Date earliestEncounterDate;
    private Date latestEncounterDate;
    private Date nextAppointmentDate;
    private Map<String, Object> obsValues;
    private List<Obs> currentMedications;

    public DiagnosisSection(String key, String label, List<EncounterType> types) {
        this.key = key;
        this.label = label;
        this.types = types;
    }

    @Override
    public String toString() {
        return getKey() + " (" + getLabel() + "): " + getRows();
    }

    public String getKey() {
        return key;
    }

    public void setKey(String key) {
        this.key = key;
    }

    public String getLabel() {
        return label;
    }

    public void setLabel(String label) {
        this.label = label;
    }

    public List<EncounterType> getTypes() {
        return types;
    }

    public void setTypes(List<EncounterType> types) {
        this.types = types;
    }

    public List<DiagnosisRow> getRows() {
        if (rows == null) {
            rows = new ArrayList<DiagnosisRow>();
        }
        return rows;
    }

    public void setRows(List<DiagnosisRow> rows) {
        this.rows = rows;
    }

    public void addRow(DiagnosisRow row) {
        getRows().add(row);
    }

    public Date getEarliestEncounterDate() {
        return earliestEncounterDate;
    }

    public void setEarliestEncounterDate(Date earliestEncounterDate) {
        this.earliestEncounterDate = earliestEncounterDate;
    }

    public Date getLatestEncounterDate() {
        return latestEncounterDate;
    }

    public void setLatestEncounterDate(Date latestEncounterDate) {
        this.latestEncounterDate = latestEncounterDate;
    }

    public Date getNextAppointmentDate() {
        return nextAppointmentDate;
    }

    public void setNextAppointmentDate(Date nextAppointmentDate) {
        this.nextAppointmentDate = nextAppointmentDate;
    }

    /**
     * @return the section's extra values, by label ("Last Blood Pressure", "Last HbA1c result", ...), in the order the
     *         summary shows them
     */
    public Map<String, Object> getObsValues() {
        if (obsValues == null) {
            obsValues = new LinkedHashMap<String, Object>();
        }
        return obsValues;
    }

    public void setObsValues(Map<String, Object> obsValues) {
        this.obsValues = obsValues;
    }

    public void addObsValue(String key, Object value) {
        if (value != null) {
            getObsValues().put(key, value);
        }
    }

    public List<Obs> getCurrentMedications() {
        return currentMedications;
    }

    public void setCurrentMedications(List<Obs> currentMedications) {
        this.currentMedications = currentMedications;
    }
}
