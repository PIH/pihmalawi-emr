package org.openmrs.module.pihmalawi.summary;

import org.apache.commons.collections.comparators.ReverseComparator;
import org.openmrs.Cohort;
import org.openmrs.Concept;
import org.openmrs.Encounter;
import org.openmrs.EncounterType;
import org.openmrs.Obs;
import org.openmrs.Patient;
import org.openmrs.ProgramWorkflowState;
import org.openmrs.api.context.Context;
import org.openmrs.module.pihmalawi.common.AppointmentInfo;
import org.openmrs.module.pihmalawi.common.ViralLoad;
import org.openmrs.module.pihmalawi.metadata.ChronicCareMetadata;
import org.openmrs.module.pihmalawi.metadata.HivMetadata;
import org.openmrs.module.pihmalawi.reporting.library.BasePatientDataLibrary;
import org.openmrs.module.pihmalawi.reporting.library.ChronicCarePatientDataLibrary;
import org.openmrs.module.pihmalawi.reporting.library.DataFactory;
import org.openmrs.module.pihmalawi.reporting.library.HivPatientDataLibrary;
import org.openmrs.module.reporting.common.DateUtil;
import org.openmrs.module.reporting.common.ObjectUtil;
import org.openmrs.module.reporting.common.TimeQualifier;
import org.openmrs.module.reporting.data.converter.ObsValueConverter;
import org.openmrs.module.reporting.data.patient.PatientData;
import org.openmrs.module.reporting.data.patient.definition.PatientDataDefinition;
import org.openmrs.module.reporting.data.patient.definition.PersonToPatientDataDefinition;
import org.openmrs.module.reporting.data.patient.library.BuiltInPatientDataLibrary;
import org.openmrs.module.reporting.data.patient.service.PatientDataService;
import org.openmrs.module.reporting.data.person.definition.ObsForPersonDataDefinition;
import org.openmrs.module.reporting.evaluation.EvaluationContext;
import org.openmrs.module.reporting.evaluation.EvaluationException;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.Date;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;

/**
 * The data of the two printable patient summaries: the HIV Patient Summary and the NCD Inward Summary. The legacy pages
 * (printableSummary.page, ncdInwardSummary.page) and the O3 summaries (through PatientSummaryRestController) both read
 * it from here, so the two show the same thing. Each summary is a map with the keys the legacy pages' views use.
 */
@Component("patientSummaryService")
public class PatientSummaryService {

    /** Formats a value for display, as the legacy pages' UiUtils.format does */
    public interface Formatter {
        String format(Object o);
    }

    @Autowired
    private DataFactory df;

    @Autowired
    private HivMetadata hivMetadata;

    @Autowired
    private ChronicCareMetadata ccMetadata;

    @Autowired
    private BuiltInPatientDataLibrary builtInData;

    @Autowired
    private BasePatientDataLibrary baseData;

    @Autowired
    private HivPatientDataLibrary hivData;

    @Autowired
    private ChronicCarePatientDataLibrary ccData;

    /**
     * @return the HIV Patient Summary's data: demographics, identifiers, program states, ARV regimens, CD4, viral loads,
     *         TB status, height, weights and BMI, ART status at initiation, encounters (newest first) and the
     *         appointment status of each program the patient is in
     */
    public Map<String, Object> getHivSummary(Patient patient) {
        Map<String, Object> model = new LinkedHashMap<String, Object>();
        EvaluationContext context = getSinglePatientEvaluationContext(patient.getPatientId());

        model.put("firstName", getData(builtInData.getPreferredGivenName(), context));
        model.put("lastName", getData(builtInData.getPreferredFamilyName(), context));
        model.put("birthDate", getData(baseData.getBirthdate(), context));
        model.put("ageYears", getData(baseData.getAgeAtEndInYears(), context));
        model.put("ageMonths", getData(baseData.getAgeAtEndInMonths(), context));
        model.put("gender", getData(builtInData.getGender(), context));
        model.put("hccNumber", getData(hivData.getHccNumberAtLocation(), context));
        model.put("arvNumber", getData(hivData.getArvNumberAtLocation(), context));
        model.put("ccNumber", getData(ccData.getChronicCareNumberAtLocation(), context));
        model.put("hivTxStatus", getData(hivData.getMostRecentHivTreatmentStatusStateNameByEndDate(), context));
        model.put("hivTxStatusDate", getData(hivData.getMostRecentHivTreatmentStatusStateStartDateByEndDate(), context));
        model.put("ccTxStatus", getData(ccData.getMostRecentChronicCareTreatmentStatusStateAtLocationByEndDate(), context));
        model.put("ccTxStatusDate", getData(ccData.getMostRecentChronicCareTreatmentStatusStateStartDateAtLocationByEndDate(), context));
        model.put("artStartDate", getData(hivData.getEarliestOnArvsStateStartDateByEndDate(), context));
        model.put("artRegimens", getData(hivData.getArvRegimenChangesByEndDate(), context));
        model.put("cd4s", getData(hivData.getCd4CountObservations(), context));
        model.put("tbStatus", getData(hivData.getLatestTbStatusObs(), context));

        List<ViralLoad> viralLoads = getData(hivData.getAllViralLoadsByEndDate(), context);
        String lastViralLoadValue = null;
        Date lastViralLoadDate = null;
        Boolean highViralLoad = false;

        if (viralLoads != null) {
            for (ViralLoad vl : viralLoads) {
                if (vl.getResultLdl() != null || vl.getLessThanResultNumeric() != null || vl.getResultNumeric() != null) {
                    lastViralLoadDate = vl.getResultDate();
                    if (vl.getResultNumeric() != null) {
                        lastViralLoadValue = ObjectUtil.formatNumber(vl.getResultNumeric(), "1", Context.getLocale());
                        highViralLoad = (vl.getResultNumeric() >= 1000);
                    } else if (vl.getLessThanResultNumeric() != null) {
                        lastViralLoadValue = "< " + vl.getLessThanResultNumeric();
                        highViralLoad = false;
                    } else if (vl.getResultLdl()) {
                        lastViralLoadValue = "LDL";
                        highViralLoad = false;
                    }
                }
            }
        }

        model.put("viralLoads", viralLoads);
        model.put("lastViralLoadValue", lastViralLoadValue);
        model.put("lastViralLoadDate", lastViralLoadDate);
        model.put("highViralLoad", highViralLoad);

        Obs ht = getData(baseData.getLatestHeightObs(), context);
        model.put("height", ht);

        List<Obs> weights = getData(baseData.getAllWeightObservations(), context);
        Obs wt = getLastValue(weights);
        Obs oneYearWt = getValueAtLeastXMonthsBeforeLastValue(weights, 12);
        model.put("weights", weights);
        model.put("lastWeight", wt);
        model.put("oneYearWeight", oneYearWt);

        model.put("bmi", "");
        model.put("bmiValue", null);
        if (ht != null && wt != null) {
            double bmi = wt.getValueNumeric() / Math.pow(ht.getValueNumeric() / 100, 2);
            model.put("bmi", ObjectUtil.format(bmi, "1"));
            model.put("bmiValue", bmi);
        }

        Date aid = getData(hivData.getFirstArtInitialEncounterDateByEndDate(), context);
        model.put("reasonCd4", getObsValueOnDate(hivMetadata.getCd4CountConcept(), aid, context));
        model.put("reasonCd4Pct", getObsValueOnDate(hivMetadata.getCd4PercentConcept(), aid, context));
        model.put("reasonCd4Date", getObsValueOnDate(hivMetadata.getCd4DateConcept(), aid, context));
        model.put("reasonKs", getObsValueOnDate(hivMetadata.getKsSideEffectsWorseningOnArvsConcept(), aid, context));
        model.put("reasonTb", getObsValueOnDate(hivMetadata.getTbTreatmentStatusConcept(), aid, context));
        model.put("reasonStage", getObsValueOnDate(hivMetadata.getWhoStageConcept(), aid, context));
        model.put("reasonPshd", getObsValueOnDate(hivMetadata.getPresumedSevereHivCriteriaPresentConcept(), aid, context));
        model.put("reasonConditions", getObsValueOnDate(hivMetadata.getWhoClinicalConditionsConcept(), aid, context));
        model.put("reasonPregnantLactating", getObsValueOnDate(hivMetadata.getPregnantOrLactatingConcept(), aid, context));

        List<Encounter> encounters = getData(baseData.getAllEncounters(), context);
        if (encounters != null) {
            Collections.reverse(encounters);
        }
        model.put("encounters", encounters);

        Map<String, List<AppointmentInfo>> appts = new LinkedHashMap<String, List<AppointmentInfo>>();

        AppointmentInfo eidApp = getData(hivData.getEidAppointmentStatus(), context);
        if (eidApp.isCurrentlyEnrolled()) {
            appts.put("EID", Arrays.asList(eidApp));
        }

        AppointmentInfo artApp = getData(hivData.getArtAppointmentStatus(), context);
        if (artApp.isCurrentlyEnrolled()) {
            appts.put("ART", Arrays.asList(artApp));
        }

        List<AppointmentInfo> ncdList = new ArrayList<AppointmentInfo>();
        List<ProgramWorkflowState> activeNcdStates = ccMetadata.getActiveChronicCareStates();
        List<EncounterType> ncdTypes = new ArrayList<EncounterType>();
        ncdTypes.add(ccMetadata.getHtnDiabetesFollowupEncounterType());
        ncdTypes.add(ccMetadata.getEpilepsyFollowupEncounterType());
        ncdTypes.add(ccMetadata.getAsthmaFollowupEncounterType());
        ncdTypes.add(ccMetadata.getCkdFollowupEncounterType());
        ncdTypes.add(ccMetadata.getPalliativeCareFollowupEncounterType());
        ncdTypes.add(ccMetadata.getChfFollowupEncounterType());
        ncdTypes.add(ccMetadata.getNcdOtherFollowupEncounterType());
        ncdTypes.add(ccMetadata.getMentalHealthFollowupEncounterType());
        for (EncounterType et : ncdTypes) {
            AppointmentInfo ncdApp = getData(df.getAppointmentStatus(activeNcdStates, et), context);
            if (ncdApp.isCurrentlyEnrolled() && ncdApp.getLastEncounterDate() != null) {
                ncdList.add(ncdApp);
            }
        }
        appts.put("CCC", ncdList);

        model.put("appointmentStatuses", appts);
        return model;
    }

    /**
     * @param formatter formats the HbA1c and blood sugar results a diagnosis section shows
     * @return the NCD Inward Summary's data: demographics, identifiers, HIV and chronic care program states, weights,
     *         height and BMI, the diagnosis sections, the blood pressure and blood sugar history (newest first) and
     *         the seizures recorded
     */
    public Map<String, Object> getNcdSummary(Patient patient, Formatter formatter) {
        Map<String, Object> model = new LinkedHashMap<String, Object>();
        EvaluationContext context = getSinglePatientEvaluationContext(patient.getPatientId());

        // Demographics, identifiers

        model.put("firstName", getData(builtInData.getPreferredGivenName(), context));
        model.put("lastName", getData(builtInData.getPreferredFamilyName(), context));
        model.put("birthDate", getData(baseData.getBirthdate(), context));
        model.put("village", getData(baseData.getVillage(), context));
        model.put("chw", getData(baseData.getChw(), context));
        model.put("ageYears", getData(baseData.getAgeAtEndInYears(), context));
        model.put("ageMonths", getData(baseData.getAgeAtEndInMonths(), context));
        model.put("gender", getData(builtInData.getGender(), context));
        model.put("hccNumber", getData(hivData.getHccNumberAtLocation(), context));
        model.put("arvNumber", getData(hivData.getArvNumberAtLocation(), context));
        model.put("ccNumber", getData(ccData.getChronicCareNumberAtLocation(), context));

        // Program enrollment status

        model.put("hivEnrollmentDate", getData(hivData.getEarliestHivProgramEnrollmentDateByEndDate(), context));
        model.put("hivTxStatus", getData(hivData.getMostRecentHivTreatmentStatusStateNameByEndDate(), context));
        model.put("hivTxStatusDate", getData(hivData.getMostRecentHivTreatmentStatusStateStartDateByEndDate(), context));
        model.put("hivFirstVisitDate", getData(hivData.getFirstHivEncounterDateByEndDate(), context));
        model.put("hivLastVisitDate", getData(hivData.getMostRecentHivEncounterDateByEndDate(), context));
        model.put("artAppointmentStatus", getData(hivData.getArtAppointmentStatus(), context));
        model.put("ccTxStatus", getData(ccData.getMostRecentChronicCareTreatmentStatusStateAtLocationByEndDate(), context));
        model.put("ccTxStatusDate", getData(ccData.getMostRecentChronicCareTreatmentStatusStateStartDateAtLocationByEndDate(), context));
        List<Obs> dxObs = getData(ccData.getAllChronicCareDiagnosisObsByEndDate(), context);
        model.put("ccDxObs", dxObs);

        // Weight, height, BMI

        List<Obs> weights = getData(baseData.getAllWeightObservations(), context);
        Obs weight = getLastValue(weights);
        Obs height = getData(baseData.getLatestHeightObs(), context);
        model.put("weights", weights);
        model.put("height", height);
        model.put("weight", weight);
        model.put("bmi", "");
        if (weight != null && height != null) {
            double bmi = weight.getValueNumeric() / Math.pow(height.getValueNumeric() / 100, 2);
            model.put("bmi", ObjectUtil.format(bmi, "1"));
            model.put("bmiValue", bmi);
        }

        // Diagnoses and mastercard dates

        DiagnosisSection htnSection = new DiagnosisSection("htn", "Hypertension", ccMetadata.getHtnDiabetesEncounterTypes());
        DiagnosisSection diabetesSection = new DiagnosisSection("diabetes", "Diabetes", ccMetadata.getHtnDiabetesEncounterTypes());
        DiagnosisSection epilepsySection = new DiagnosisSection("epilepsy", "Epilepsy", ccMetadata.getEpilepsyEncounterTypes());
        DiagnosisSection asthmaSection = new DiagnosisSection("asthma", "Asthma / COPD", ccMetadata.getAsthmaEncounterTypes());
        DiagnosisSection mhSection = new DiagnosisSection("mh", "Mental Health", ccMetadata.getMentalHealthEncounterTypes());

        List<DiagnosisSection> diagnosisSections = Arrays.asList(htnSection, diabetesSection, epilepsySection, asthmaSection, mhSection);
        if (dxObs != null) {
            for (DiagnosisSection section : diagnosisSections) {
                for (Obs o : dxObs) {
                    if (o.getEncounter() != null && section.getTypes().contains(o.getEncounter().getEncounterType())) {
                        boolean add = true;
                        if ((section.getKey().equals("htn") && !o.getValueCoded().equals(ccMetadata.getHypertensionConcept()))
                                || (section.getKey().equals("diabetes") && o.getValueCoded().equals(ccMetadata.getHypertensionConcept()))) {
                            add = false;
                        }
                        if (add) {
                            DiagnosisRow diagnosisRow = new DiagnosisRow(o);
                            diagnosisRow.setDiagnosisDate(getSibling(o, ccMetadata.getDiagnosisDateConcept()));
                            section.addRow(diagnosisRow);
                        }
                    }
                }
            }
        }

        for (DiagnosisSection section : diagnosisSections) {
            if (section.getRows().size() > 0) {
                section.setEarliestEncounterDate((Date) getData(ccData.getFirstEncounterDateByEndDate(section.getTypes()), context));
                Encounter latestEncounter = getData(df.getMostRecentEncounterOfTypesByEndDate(section.getTypes(), null), context);
                if (latestEncounter != null) {
                    section.setLatestEncounterDate(latestEncounter.getEncounterDatetime());
                    Obs nextApptDateObs = getData(df.getMostRecentObsOnGivenDate(ccMetadata.getAppointmentDateConcept(), latestEncounter.getEncounterDatetime()), context);
                    if (nextApptDateObs != null) {
                        section.setNextAppointmentDate(nextApptDateObs.getValueDatetime());
                    }

                    if (section.getKey().equals("htn") || section.getKey().equals("diabetes")) {
                        String bp = "None recorded";
                        Obs lastSystolicBp = getData(df.getMostRecentObsByEndDate(ccMetadata.getSystolicBloodPressureConcept(), null, null), context);
                        Obs lastDiastolicBp = getData(df.getMostRecentObsByEndDate(ccMetadata.getDiastolicBloodPressureConcept(), null, null), context);
                        if (lastSystolicBp != null && lastDiastolicBp != null) {
                            bp = lastSystolicBp.getValueNumeric().intValue() + " / " + lastDiastolicBp.getValueNumeric().intValue();
                        }
                        section.addObsValue("Last Blood Pressure", bp);
                    }
                    if (section.getKey().equals("diabetes")) {
                        Obs lastHba1cResult = getData(df.getMostRecentObsByEndDate(ccMetadata.getHbA1cConcept(), null, null), context);
                        section.addObsValue("Last HbA1c result", formatter.format(lastHba1cResult));

                        Obs bloodSugarResult = getData(df.getMostRecentObsByEndDate(ccMetadata.getBloodSugarTestResultConcept(), null, null), context);
                        if (bloodSugarResult != null) {
                            Obs bloodSugarTestType = getSibling(bloodSugarResult, ccMetadata.getBloodSugarTestTypeConcept());
                            String resultStr = formatter.format(bloodSugarResult) + " on " + formatter.format(bloodSugarResult.getObsDatetime());
                            if (bloodSugarTestType != null) {
                                resultStr += " (" + formatter.format(bloodSugarTestType) + ")";
                            }
                            section.addObsValue("Last Blood sugar result", resultStr);
                        }
                    }

                    List<Obs> meds = getData(df.getAllObsOnGivenDate(ccMetadata.getCurrentDrugsUsedConcept(), latestEncounter.getEncounterDatetime()), context);
                    section.setCurrentMedications(meds);
                }
            }
        }

        model.put("diagnosisSections", diagnosisSections);

        List<List<DiagnosisSection>> sectionLayout = new ArrayList<List<DiagnosisSection>>();
        List<DiagnosisSection> sectionRow1 = new ArrayList<DiagnosisSection>();
        for (DiagnosisSection ds : diagnosisSections) {
            model.put(ds.getKey() + "Section", ds);
            if (ds.getRows().size() > 0) {
                sectionRow1.add(ds);
            }
        }
        sectionLayout.add(sectionRow1);
        model.put("sectionLayout", sectionLayout);

        Map<Date, Map<String, Obs>> bpTable = new TreeMap<Date, Map<String, Obs>>(new ReverseComparator());
        addObsToTable(bpTable, "sbp", (List<Obs>) getData(df.getAllObsByEndDate(ccMetadata.getSystolicBloodPressureConcept(), null, null), context));
        addObsToTable(bpTable, "dbp", (List<Obs>) getData(df.getAllObsByEndDate(ccMetadata.getDiastolicBloodPressureConcept(), null, null), context));
        addObsToTable(bpTable, "bs", (List<Obs>) getData(df.getAllObsByEndDate(ccMetadata.getBloodSugarTestResultConcept(), null, null), context));
        addObsToTable(bpTable, "bst", (List<Obs>) getData(df.getAllObsByEndDate(ccMetadata.getBloodSugarTestTypeConcept(), null, null), context));
        model.put("bpTable", bpTable);

        List<Obs> seizures = getData(df.getAllObsByEndDate(ccMetadata.getNumberOfSeizuresConcept(), null, null), context);
        model.put("seizures", seizures);
        return model;
    }

    protected <T> T getLastValue(List<Obs> l) {
        if (l != null && l.size() > 0) {
            return (T) l.get(l.size() - 1);
        }
        return null;
    }

    protected Obs getValueAtLeastXMonthsBeforeLastValue(List<Obs> values, int numMonths) {
        if (values != null && values.size() > 1) {
            Obs latestValue = values.get(values.size() - 1);
            for (int i = values.size() - 2; i >= 0; i--) {
                Obs previousValue = values.get(i);
                if (DateUtil.monthsBetween(previousValue.getObsDatetime(), latestValue.getObsDatetime()) >= numMonths) {
                    return previousValue;
                }
            }
        }
        return null;
    }

    protected EvaluationContext getSinglePatientEvaluationContext(Integer patientId) {
        EvaluationContext context = new EvaluationContext();
        context.setBaseCohort(new Cohort());
        context.getBaseCohort().addMember(patientId);
        return context;
    }

    protected <T> T getObsValueOnDate(Concept question, Date date, EvaluationContext context) {
        ObsForPersonDataDefinition def = new ObsForPersonDataDefinition();
        def.setWhich(TimeQualifier.LAST);
        def.setQuestion(question);
        def.setOnOrAfter(date);
        def.setOnOrBefore(date);
        Obs o = getData(new PersonToPatientDataDefinition(def), context);
        ObsValueConverter converter = new ObsValueConverter();
        return (T) converter.convert(o);
    }

    protected Obs getSibling(Obs o, Concept siblingConcept) {
        Obs groupingObs = o.getObsGroup();
        if (groupingObs != null) {
            for (Obs childObs : groupingObs.getGroupMembers()) {
                if (childObs.getConcept().equals(siblingConcept)) {
                    return childObs;
                }
            }
        }
        return null;
    }

    protected void addObsToTable(Map<Date, Map<String, Obs>> table, String key, List<Obs> obsToAdd) {
        if (obsToAdd != null) {
            for (Obs o : obsToAdd) {
                Date d = DateUtil.getStartOfDay(o.getObsDatetime());
                Map<String, Obs> dateRow = table.get(d);
                if (dateRow == null) {
                    dateRow = new HashMap<String, Obs>();
                    table.put(d, dateRow);
                }
                dateRow.put(key, o);
            }
        }
    }

    /**
     * @return the result of evaluating the given definition against the given patient, cast to the given type
     */
    protected <T> T getData(PatientDataDefinition definition, EvaluationContext context) {
        if (context.getBaseCohort().getMemberIds().size() != 1) {
            throw new IllegalArgumentException("Single patient base cohort expected");
        }
        try {
            PatientData data = Context.getService(PatientDataService.class).evaluate(definition, context);
            return (T) data.getData().get(context.getBaseCohort().getMemberIds().iterator().next());
        }
        catch (EvaluationException e) {
            throw new IllegalArgumentException("Unable to evaluate definition for patient", e);
        }
    }
}
