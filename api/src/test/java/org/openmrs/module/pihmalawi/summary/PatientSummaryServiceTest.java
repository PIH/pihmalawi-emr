package org.openmrs.module.pihmalawi.summary;

import org.junit.Assert;
import org.junit.Before;
import org.junit.Test;
import org.openmrs.Encounter;
import org.openmrs.EncounterType;
import org.openmrs.Location;
import org.openmrs.Patient;
import org.openmrs.PatientIdentifierType;
import org.openmrs.PatientProgram;
import org.openmrs.Program;
import org.openmrs.api.context.Context;
import org.openmrs.module.pihmalawi.BaseMalawiTest;
import org.openmrs.module.reporting.common.DateUtil;
import org.springframework.beans.factory.annotation.Autowired;

import java.util.Date;
import java.util.List;
import java.util.Map;

public class PatientSummaryServiceTest extends BaseMalawiTest {

    private static final String ON_ARVS_STATE = "6687fa7c-977f-11e1-8993-905e29aff6c1";

    @Autowired
    private PatientSummaryService patientSummaryService;

    private Location location;

    private EncounterType htnDm;

    @Before
    public void setUp() {
        location = Context.getLocationService().getLocation("Neno District Hospital");
        Assert.assertNotNull(location);
        htnDm = ccMetadata.getHtnDiabetesFollowupEncounterType();
    }

    @Test
    public void hivSummaryHasTheLegacyPagesKeysAndItsJsonTheDemographicsWeightsAndBmi() {
        Patient p = patient();
        enrollOnArvs(p, DateUtil.getDateTime(2025, 1, 1));
        Encounter older = encounter(p, DateUtil.getDateTime(2025, 1, 10));
        createObs(older, hivMetadata.getWeightConcept(), 60.0).save();
        Encounter latest = encounter(p, DateUtil.getDateTime(2026, 2, 20));
        createObs(latest, hivMetadata.getWeightConcept(), 50.0).save();
        createObs(latest, hivMetadata.getHeightConcept(), 160.0).save();

        Map<String, Object> m = patientSummaryService.getHivSummary(p);
        for (String key : new String[] { "firstName", "lastName", "arvNumber", "hivTxStatus", "artRegimens", "cd4s",
                "viralLoads", "lastViralLoadValue", "highViralLoad", "height", "weights", "lastWeight", "oneYearWeight",
                "bmi", "bmiValue", "reasonCd4", "encounters", "appointmentStatuses" }) {
            Assert.assertTrue(key, m.containsKey(key));
        }

        Map<String, Object> json = PatientSummaryJson.hiv(m);
        Assert.assertEquals("Summary", json.get("givenName"));
        Assert.assertEquals("Test", json.get("familyName"));
        Assert.assertEquals("F", json.get("gender"));
        Assert.assertEquals("as the legacy page shows it", "NNO-4242", ((Map) json.get("identifiers")).get("arv"));
        Assert.assertEquals("19.5", json.get("bmi"));
        Assert.assertEquals(value("50", "2026-02-20"), json.get("weight"));
        Assert.assertEquals(value("60", "2025-01-10"), json.get("weightOneYearEarlier"));
        Assert.assertEquals(value("160", "2026-02-20"), json.get("height"));
        List<Map<String, Object>> weights = (List<Map<String, Object>>) json.get("weights");
        Assert.assertEquals("newest first", "2026-02-20", weights.get(0).get("date"));
        Assert.assertEquals(2, weights.size());
        List<Map<String, Object>> encounters = (List<Map<String, Object>>) json.get("encounters");
        Assert.assertEquals("2026-02-20", encounters.get(0).get("date"));
        Assert.assertEquals(htnDm.getName(), encounters.get(0).get("type"));
        Assert.assertNotNull(((Map) json.get("hiv")).get("name"));
        Assert.assertEquals("2025-01-01", ((Map) json.get("hiv")).get("date"));
        Assert.assertEquals("2025-01-01", ((Map) json.get("artInitiation")).get("date"));
        Assert.assertNull(json.get("viralLoad"));
        Assert.assertNull(json.get("cd4"));
    }

    @Test
    public void ncdSummaryListsHypertensionWithItsBloodPressureAndTheBloodPressureHistory() {
        Patient p = patient();
        Encounter visit = encounter(p, DateUtil.getDateTime(2026, 3, 5));
        createObs(visit, ccMetadata.getChronicCareDiagnosisConcept(), ccMetadata.getHypertensionConcept()).save();
        createObs(visit, ccMetadata.getSystolicBloodPressureConcept(), 150.0).save();
        createObs(visit, ccMetadata.getDiastolicBloodPressureConcept(), 95.0).save();
        createObs(visit, ccMetadata.getNumberOfSeizuresConcept(), 2.0).save();

        Map<String, Object> json = PatientSummaryJson.ncd(patientSummaryService.getNcdSummary(p, PatientSummaryJson.FORMATTER));

        List<Map<String, Object>> diagnoses = (List<Map<String, Object>>) json.get("diagnoses");
        Assert.assertEquals(1, diagnoses.size());
        Assert.assertEquals(PatientSummaryJson.display(ccMetadata.getHypertensionConcept()), diagnoses.get(0).get("diagnosis"));
        Assert.assertEquals("2026-03-05", diagnoses.get(0).get("firstVisit"));
        Assert.assertEquals("2026-03-05", diagnoses.get(0).get("lastVisit"));

        List<Map<String, Object>> sections = (List<Map<String, Object>>) json.get("sections");
        Assert.assertEquals(1, sections.size());
        Assert.assertEquals("Hypertension", sections.get(0).get("label"));
        List<Map<String, Object>> values = (List<Map<String, Object>>) sections.get(0).get("values");
        Assert.assertEquals("Last Blood Pressure", values.get(0).get("label"));
        Assert.assertEquals("150 / 95", values.get(0).get("value"));

        List<Map<String, Object>> bp = (List<Map<String, Object>>) json.get("bpHistory");
        Assert.assertEquals(1, bp.size());
        Assert.assertEquals("2026-03-05", bp.get(0).get("date"));
        Assert.assertEquals("150", bp.get(0).get("systolic"));
        Assert.assertEquals("95", bp.get(0).get("diastolic"));
        Assert.assertEquals(value("2", "2026-03-05"), ((List) json.get("seizures")).get(0));
        Assert.assertNull("no weight recorded", json.get("weight"));
        Assert.assertNull(json.get("bmi"));
    }

    @Test
    public void ncdSummaryOfAPatientWithNothingRecordedIsEmpty() {
        Map<String, Object> json = PatientSummaryJson.ncd(patientSummaryService.getNcdSummary(patient(), PatientSummaryJson.FORMATTER));
        Assert.assertTrue(((List) json.get("diagnoses")).isEmpty());
        Assert.assertTrue(((List) json.get("sections")).isEmpty());
        Assert.assertTrue(((List) json.get("bpHistory")).isEmpty());
        Assert.assertTrue(((List) json.get("weights")).isEmpty());
    }

    private Patient patient() {
        PatientIdentifierType arv = Context.getPatientService().getPatientIdentifierTypeByName("ARV Number");
        return tdm.patient().name("Summary", "Test").gender("F").birthdate(DateUtil.getDateTime(1990, 1, 1))
                .identifier(arv, "NNO 4242", location).save();
    }

    private void enrollOnArvs(Patient p, Date date) {
        Program hiv = Context.getProgramWorkflowService().getProgramByName("HIV PROGRAM");
        PatientProgram pp = createPatientProgram(p, hiv, date, null).get();
        pp.setLocation(location);
        createState(pp, Context.getProgramWorkflowService().getStateByUuid(ON_ARVS_STATE), date);
    }

    private Encounter encounter(Patient p, Date date) {
        return createEncounter(p, htnDm, date).location(location).save();
    }

    private static Map<String, Object> value(String value, String date) {
        Map<String, Object> m = new java.util.LinkedHashMap<String, Object>();
        m.put("value", value);
        m.put("date", date);
        return m;
    }
}
