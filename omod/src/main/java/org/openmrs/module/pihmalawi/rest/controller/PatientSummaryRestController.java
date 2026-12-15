package org.openmrs.module.pihmalawi.rest.controller;

import org.apache.commons.logging.Log;
import org.apache.commons.logging.LogFactory;
import org.openmrs.Patient;
import org.openmrs.api.PatientService;
import org.openmrs.api.context.Context;
import org.openmrs.module.pihmalawi.summary.PatientSummaryJson;
import org.openmrs.module.pihmalawi.summary.PatientSummaryService;
import org.openmrs.module.webservices.rest.SimpleObject;
import org.openmrs.module.webservices.rest.web.RestConstants;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestMethod;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseBody;

import java.util.Map;

/**
 * The printable patient summaries for the O3 patient chart: {@code GET /ws/rest/v1/pihmalawi/patientsummary/hiv?patient=<uuid>}
 * (the HIV Patient Summary) and {@code .../patientsummary/ncd?patient=<uuid>} (the NCD Inward Summary). They hold the
 * same data as the legacy printableSummary.page and ncdInwardSummary.page, and need the same privilege.
 */
@Controller
@RequestMapping("/rest/" + RestConstants.VERSION_1 + EMastercardRestController.PIHMALAWI + "/patientsummary")
public class PatientSummaryRestController {

	/** The privilege the legacy summary pages need */
	public static final String VIEW_CLINICAL_DATA = "View clinical data";

	protected static final Log log = LogFactory.getLog(PatientSummaryRestController.class);

	@Autowired
	private PatientService patientService;

	@Autowired
	private PatientSummaryService patientSummaryService;

	@RequestMapping(value = "/{summary}", method = RequestMethod.GET)
	@ResponseBody
	public ResponseEntity<Object> get(@PathVariable("summary") String summary, @RequestParam("patient") String patientUuid) {
		if (!Context.isAuthenticated()) {
			return error(HttpStatus.UNAUTHORIZED, "Not logged in");
		}
		if (!Context.hasPrivilege(VIEW_CLINICAL_DATA)) {
			return error(HttpStatus.FORBIDDEN, "Privileges required: " + VIEW_CLINICAL_DATA);
		}
		if (!"hiv".equals(summary) && !"ncd".equals(summary)) {
			return error(HttpStatus.NOT_FOUND, "No such summary: " + summary);
		}
		Patient patient = patientService.getPatientByUuid(patientUuid);
		if (patient == null || patient.getVoided()) {
			return error(HttpStatus.NOT_FOUND, "Patient not found");
		}
		try {
			Map<String, Object> body = "hiv".equals(summary)
			        ? PatientSummaryJson.hiv(patientSummaryService.getHivSummary(patient))
			        : PatientSummaryJson.ncd(patientSummaryService.getNcdSummary(patient, PatientSummaryJson.FORMATTER));
			return new ResponseEntity<Object>(body, HttpStatus.OK);
		}
		catch (Exception e) {
			log.error("Could not build the " + summary + " summary for patient " + patient.getId(), e);
			return error(HttpStatus.INTERNAL_SERVER_ERROR, "Could not build the summary: " + e.getMessage());
		}
	}

	private ResponseEntity<Object> error(HttpStatus status, String message) {
		return new ResponseEntity<Object>(new SimpleObject().add("error", new SimpleObject().add("message", message)), status);
	}
}
