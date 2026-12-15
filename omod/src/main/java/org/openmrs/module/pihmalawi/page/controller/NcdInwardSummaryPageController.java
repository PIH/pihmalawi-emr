/**
 * The contents of this file are subject to the OpenMRS Public License
 * Version 1.0 (the "License"); you may not use this file except in
 * compliance with the License. You may obtain a copy of the License at
 * http://license.openmrs.org
 *
 * Software distributed under the License is distributed on an "AS IS"
 * basis, WITHOUT WARRANTY OF ANY KIND, either express or implied. See the
 * License for the specific language governing rights and limitations
 * under the License.
 *
 * Copyright (C) OpenMRS, LLC.  All Rights Reserved.
 */
package org.openmrs.module.pihmalawi.page.controller;

import org.apache.commons.logging.Log;
import org.apache.commons.logging.LogFactory;
import org.openmrs.Patient;
import org.openmrs.api.context.Context;
import org.openmrs.module.emrapi.patient.PatientDomainWrapper;
import org.openmrs.module.pihmalawi.summary.PatientSummaryService;
import org.openmrs.module.reporting.common.DateUtil;
import org.openmrs.ui.framework.UiUtils;
import org.openmrs.ui.framework.annotation.InjectBeans;
import org.openmrs.ui.framework.annotation.SpringBean;
import org.openmrs.ui.framework.page.PageModel;
import org.springframework.web.bind.annotation.RequestParam;

/**
 * The legacy NCD Inward Summary. Its data comes from {@link PatientSummaryService}, which the O3 summary also reads.
 */
public class NcdInwardSummaryPageController {

    protected static final Log log = LogFactory.getLog(NcdInwardSummaryPageController.class);

	public String controller(@RequestParam(value="patientId", required=false) Patient patient,
                           final UiUtils ui, PageModel model,
                           @SpringBean("patientSummaryService") PatientSummaryService patientSummaryService,
	                       @InjectBeans PatientDomainWrapper patientDomainWrapper) {

        if (Context.getUserContext().hasPrivilege("View clinical data")) {
            patientDomainWrapper.setPatient(patient);
            model.addAttribute("patient", patientDomainWrapper);
            model.addAttribute("dateUtil", new DateUtil());
            try {
                model.putAll(patientSummaryService.getNcdSummary(patient, new PatientSummaryService.Formatter() {
                    @Override
                    public String format(Object o) {
                        return ui.format(o);
                    }
                }));
            } catch (Exception e) {
                model.addAttribute("errors", e.getMessage());
                log.error("An error occured while evaluating data for patient " + patient.getId() + " for printable summary", e);
            }
        } else {
            return "redirect:/index.htm";
        }
        return null;
    }
}
