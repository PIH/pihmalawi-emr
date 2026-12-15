package org.openmrs.module.pihmalawi.summary;

import org.openmrs.Concept;
import org.openmrs.Encounter;
import org.openmrs.Obs;
import org.openmrs.module.pihmalawi.common.AppointmentInfo;
import org.openmrs.module.pihmalawi.common.ArtRegimen;

import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Date;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

/**
 * Turns the summaries of {@link PatientSummaryService} into plain values for the O3 summaries: dates as yyyy-MM-dd,
 * coded values as their names, numbers without a trailing ".0", lists newest first
 */
public class PatientSummaryJson {

    /** How many of the latest encounters the HIV summary shows, as on the legacy page */
    public static final int ENCOUNTERS_SHOWN = 4;

    /** Formats values inside text the server puts together (an NCD section's blood sugar result) */
    public static final PatientSummaryService.Formatter FORMATTER = new PatientSummaryService.Formatter() {
        @Override
        public String format(Object o) {
            if (o instanceof Date) {
                return new SimpleDateFormat("dd-MMM-yyyy", Locale.ENGLISH).format((Date) o);
            }
            return display(o);
        }
    };

    private PatientSummaryJson() {
    }

    public static Map<String, Object> hiv(Map<String, Object> m) {
        Map<String, Object> ret = demographics(m);

        ret.put("hiv", state(m.get("hivTxStatus"), m.get("hivTxStatusDate")));
        ret.put("ncd", state(m.get("ccTxStatus"), m.get("ccTxStatusDate")));

        List<Map<String, Object>> regimens = new ArrayList<Map<String, Object>>();
        List<ArtRegimen> artRegimens = list(m.get("artRegimens"));
        for (ArtRegimen r : artRegimens) {
            regimens.add(map("regimen", display(r.getRegimen()), "date", date(r.getRegimenDate())));
        }
        Collections.reverse(regimens);
        ret.put("artRegimens", regimens);

        List<Map<String, Object>> encounters = new ArrayList<Map<String, Object>>();
        for (Encounter e : PatientSummaryJson.<Encounter> list(m.get("encounters"))) {
            if (encounters.size() == ENCOUNTERS_SHOWN) {
                break;
            }
            encounters.add(map("date", date(e.getEncounterDatetime()), "type", e.getEncounterType().getName()));
        }
        ret.put("encounters", encounters);

        List<Map<String, Object>> appointments = new ArrayList<Map<String, Object>>();
        Map<String, List<AppointmentInfo>> statuses = (Map<String, List<AppointmentInfo>>) m.get("appointmentStatuses");
        if (statuses != null) {
            for (Map.Entry<String, List<AppointmentInfo>> e : statuses.entrySet()) {
                for (AppointmentInfo a : e.getValue()) {
                    appointments.add(map("program", e.getKey(), "encounterType", a.getEncounterType(), "nextDate",
                            date(a.getNextScheduledDate()), "daysToAppointment", a.getDaysToAppointment()));
                }
            }
        }
        ret.put("appointments", appointments);

        Map<String, Object> initiation = null;
        if (m.get("artStartDate") != null) {
            initiation = map("date", date((Date) m.get("artStartDate")), "whoConditions", display(m.get("reasonConditions")),
                    "stage", display(m.get("reasonStage")), "pshd", isYes(m.get("reasonPshd")), "tb",
                    display(m.get("reasonTb")), "cd4", display(m.get("reasonCd4")), "cd4Percent", display(m.get("reasonCd4Pct")),
                    "cd4Date", value(m.get("reasonCd4Date")), "ks", display(m.get("reasonKs")), "pregnantLactating",
                    display(m.get("reasonPregnantLactating")));
        }
        ret.put("artInitiation", initiation);

        List<Obs> cd4s = list(m.get("cd4s"));
        ret.put("cd4", cd4s.isEmpty() ? null : obs(cd4s.get(cd4s.size() - 1)));
        ret.put("viralLoad", m.get("lastViralLoadValue") == null ? null
                : map("value", m.get("lastViralLoadValue"), "date", date((Date) m.get("lastViralLoadDate")), "high",
                    Boolean.TRUE.equals(m.get("highViralLoad"))));
        ret.put("tbStatus", obs((Obs) m.get("tbStatus")));
        ret.put("weight", obs((Obs) m.get("lastWeight")));
        ret.put("weightOneYearEarlier", obs((Obs) m.get("oneYearWeight")));
        return ret;
    }

    public static Map<String, Object> ncd(Map<String, Object> m) {
        Map<String, Object> ret = demographics(m);
        ret.put("village", m.get("village"));
        ret.put("chw", display(m.get("chw")));
        ret.put("weight", obs((Obs) m.get("weight")));

        Map<String, Object> ccStatus = state(m.get("ccTxStatus"), m.get("ccTxStatusDate"));
        List<Map<String, Object>> diagnoses = new ArrayList<Map<String, Object>>();
        List<Map<String, Object>> sections = new ArrayList<Map<String, Object>>();
        for (DiagnosisSection s : PatientSummaryJson.<DiagnosisSection> list(m.get("diagnosisSections"))) {
            if (s.getRows().isEmpty()) {
                continue;
            }
            for (DiagnosisRow row : s.getRows()) {
                diagnoses.add(map("diagnosis", display(row.getDiagnosis()), "diagnosisDate", obsDate(row.getDiagnosisDate()),
                        "firstVisit", date(s.getEarliestEncounterDate()), "lastVisit", date(s.getLatestEncounterDate()),
                        "nextAppointment", date(s.getNextAppointmentDate()), "programStatus", ccStatus));
            }
            List<Map<String, Object>> values = new ArrayList<Map<String, Object>>();
            for (Map.Entry<String, Object> v : s.getObsValues().entrySet()) {
                values.add(map("label", v.getKey(), "value", display(v.getValue())));
            }
            List<String> medications = new ArrayList<String>();
            for (Obs med : PatientSummaryJson.<Obs> list(s.getCurrentMedications())) {
                medications.add(display(med));
            }
            sections.add(map("key", s.getKey(), "label", s.getLabel(), "lastVisit", date(s.getLatestEncounterDate()),
                    "values", values, "medications", medications));
        }
        if (m.get("hivTxStatus") != null) {
            AppointmentInfo art = (AppointmentInfo) m.get("artAppointmentStatus");
            diagnoses.add(map("diagnosis", "HIV", "diagnosisDate", date((Date) m.get("hivEnrollmentDate")), "firstVisit",
                    date((Date) m.get("hivFirstVisitDate")), "lastVisit", date((Date) m.get("hivLastVisitDate")),
                    "nextAppointment", art == null ? null : date(art.getNextScheduledDate()), "programStatus",
                    state(m.get("hivTxStatus"), m.get("hivTxStatusDate"))));
        }
        ret.put("diagnoses", diagnoses);
        ret.put("sections", sections);

        List<Map<String, Object>> bpHistory = new ArrayList<Map<String, Object>>();
        Map<Date, Map<String, Obs>> bpTable = (Map<Date, Map<String, Obs>>) m.get("bpTable");
        if (bpTable != null) {
            for (Map.Entry<Date, Map<String, Obs>> row : bpTable.entrySet()) {
                Map<String, Obs> v = row.getValue();
                String sugar = display(v.get("bs"));
                boolean fasting = "Fasting".equals(display(v.get("bst")));
                bpHistory.add(map("date", date(row.getKey()), "systolic", display(v.get("sbp")), "diastolic",
                        display(v.get("dbp")), "fbs", fasting ? sugar : null, "rbs", fasting ? null : sugar));
            }
        }
        ret.put("bpHistory", bpHistory);

        List<Map<String, Object>> seizures = new ArrayList<Map<String, Object>>();
        for (Obs o : PatientSummaryJson.<Obs> list(m.get("seizures"))) {
            seizures.add(obs(o));
        }
        ret.put("seizures", seizures);
        return ret;
    }

    /** Name, age, sex, identifiers, height, BMI and the weights, newest first: what both summaries show */
    private static Map<String, Object> demographics(Map<String, Object> m) {
        Map<String, Object> ret = new LinkedHashMap<String, Object>();
        ret.put("givenName", m.get("firstName"));
        ret.put("familyName", m.get("lastName"));
        ret.put("birthDate", date((Date) m.get("birthDate")));
        ret.put("ageYears", value(m.get("ageYears")));
        ret.put("ageMonths", value(m.get("ageMonths")));
        ret.put("gender", m.get("gender"));
        ret.put("identifiers", map("arv", display(m.get("arvNumber")), "hcc", display(m.get("hccNumber")), "cc",
                display(m.get("ccNumber"))));
        ret.put("height", obs((Obs) m.get("height")));
        Object bmi = m.get("bmi");
        ret.put("bmi", bmi == null || "".equals(bmi) ? null : bmi);
        List<Map<String, Object>> weights = new ArrayList<Map<String, Object>>();
        for (Obs o : PatientSummaryJson.<Obs> list(m.get("weights"))) {
            weights.add(obs(o));
        }
        Collections.reverse(weights);
        ret.put("weights", weights);
        return ret;
    }

    /**
     * Whether presumed severe HIV disease was answered Yes. (The legacy page shows "PSHD" for any answer, a No too.)
     */
    private static boolean isYes(Object answer) {
        String shown = display(answer);
        return "Yes".equalsIgnoreCase(shown) || "True".equalsIgnoreCase(shown);
    }

    private static Map<String, Object> state(Object name, Object date) {
        return name == null ? null : map("name", display(name), "date", date((Date) date));
    }

    private static Map<String, Object> obs(Obs o) {
        return o == null ? null : map("value", display(o), "date", date(o.getObsDatetime()));
    }

    private static String obsDate(Obs o) {
        if (o == null) {
            return null;
        }
        return o.getValueDatetime() != null ? date(o.getValueDatetime()) : display(o);
    }

    /** @return the value as JSON can carry it: dates as yyyy-MM-dd, everything else shown as text */
    private static Object value(Object o) {
        if (o instanceof Date) {
            return date((Date) o);
        }
        if (o instanceof Number) {
            return o;
        }
        return display(o);
    }

    static String display(Object o) {
        if (o == null) {
            return null;
        }
        if (o instanceof Obs) {
            Obs obs = (Obs) o;
            if (obs.getValueCoded() != null) {
                return display(obs.getValueCoded());
            }
            if (obs.getValueNumeric() != null) {
                return display(obs.getValueNumeric());
            }
            if (obs.getValueDatetime() != null) {
                return date(obs.getValueDatetime());
            }
            if (obs.getValueBoolean() != null) {
                return display(obs.getValueBoolean());
            }
            return obs.getValueText();
        }
        if (o instanceof Concept) {
            Concept c = (Concept) o;
            return c.getName() == null ? c.getDisplayString() : c.getName().getName();
        }
        if (o instanceof Double || o instanceof Float) {
            double d = ((Number) o).doubleValue();
            return d == Math.rint(d) ? String.valueOf((long) d) : String.valueOf(d);
        }
        if (o instanceof Date) {
            return date((Date) o);
        }
        if (o instanceof Boolean) {
            return (Boolean) o ? "Yes" : "No";
        }
        return o.toString();
    }

    static String date(Date d) {
        return d == null ? null : new SimpleDateFormat("yyyy-MM-dd").format(d);
    }

    private static <T> List<T> list(Object o) {
        return o == null ? Collections.<T> emptyList() : (List<T>) o;
    }

    private static Map<String, Object> map(Object... keysAndValues) {
        Map<String, Object> ret = new LinkedHashMap<String, Object>();
        for (int i = 0; i < keysAndValues.length; i += 2) {
            ret.put((String) keysAndValues[i], keysAndValues[i + 1]);
        }
        return ret;
    }
}
