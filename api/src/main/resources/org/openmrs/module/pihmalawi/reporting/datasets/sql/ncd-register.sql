/*USE openmrs_warehouse;

SET @location = 'neno district hospital';
SET @endDate = '2026-11-30';*/

-- Register roster: every NCD patient (Chronic care + Mental Health Care programs) at the facility
CALL create_last_ncd_outcome_at_facility(@endDate, @location);
-- Latest state per condition workflow at the facility (one row per patient per workflow)
CALL create_chronic_care_outcome_by_workflow_at_facility(@endDate, @location);
CALL create_last_mental_health_outcome_by_workflow_at_facility(@endDate, @location);

SELECT
    lfo.identifier,
    op.start_date AS registration_date,
    mp.first_name,
    mp.last_name,
    mp.gender,
    FLOOR((DATEDIFF(@endDate, mp.birthdate) / 365.25)) AS current_age,
    FLOOR((DATEDIFF(op.start_date, mp.birthdate) / 365.25)) AS age_at_enrolment,
    CASE
        WHEN FLOOR((DATEDIFF(op.start_date, mp.birthdate) / 365.25)) <= 15 THEN FLOOR((DATEDIFF(op.start_date, mp.birthdate) / 365.25))
    END AS below_15_yrs,
    CASE
        WHEN FLOOR((DATEDIFF(op.start_date, mp.birthdate) / 365.25)) > 15 THEN FLOOR((DATEDIFF(op.start_date, mp.birthdate) / 365.25))
    END AS 15_yrs_older,
    mp.village,
    mp.traditional_authority,
    mp.district,
    hiv_diagnosis,
    hiv_diagnosis_date,
    dm_diagnosis,
    dm_diagnosis_date,
    CASE WHEN dm.patient_id IS NOT NULL THEN cc.dh_outcome END AS dm_outcome,
    CASE WHEN dm.patient_id IS NOT NULL THEN cc.dh_outcome_date END AS dm_outcome_date,
    htn_diagnosis,
    htn_diagnosis_date,
    CASE WHEN htn.patient_id IS NOT NULL THEN cc.dh_outcome END AS htn_outcome,
    CASE WHEN htn.patient_id IS NOT NULL THEN cc.dh_outcome_date END AS htn_outcome_date,
    asthma_copd_diagnosis,
    asthma_copd_diagnosis_date,
    CASE WHEN ast.patient_id IS NOT NULL THEN cc.asthma_outcome END AS asthma_copd_outcome,
    CASE WHEN ast.patient_id IS NOT NULL THEN cc.asthma_outcome_date END AS asthma_copd_outcome_date,
    ckd_diagnosis,
    ckd_diagnosis_date,
    CASE WHEN ckd.patient_id IS NOT NULL THEN cc.ckd_outcome END AS ckd_outcome,
    CASE WHEN ckd.patient_id IS NOT NULL THEN cc.ckd_outcome_date END AS ckd_outcome_date,
    chf_diagnosis,
    chf_diagnosis_date,
    CASE WHEN chf.patient_id IS NOT NULL THEN cc.chf_outcome END AS chf_outcome,
    CASE WHEN chf.patient_id IS NOT NULL THEN cc.chf_outcome_date END AS chf_outcome_date,
    ncd_other_diagnosis,
    ncd_other_diagnosis_date,
    CASE WHEN oth.patient_id IS NOT NULL THEN cc.ncd_other_outcome END AS ncd_other_outcome,
    CASE WHEN oth.patient_id IS NOT NULL THEN cc.ncd_other_outcome_date END AS ncd_other_outcome_date,
    scd_diagnosis,
    scd_diagnosis_date,
    CASE WHEN scd.patient_id IS NOT NULL THEN cc.scd_outcome END AS scd_outcome,
    CASE WHEN scd.patient_id IS NOT NULL THEN cc.scd_outcome_date END AS scd_outcome_date,
    mh_diagnosis,
    mh_diagnosis_date,
    CASE WHEN mh.patient_id IS NOT NULL THEN mho.mh_outcome END AS mh_outcome,
    CASE WHEN mh.patient_id IS NOT NULL THEN mho.mh_outcome_date END AS mh_outcome_date,
    epilepsy_diagnosis,
    epilepsy_diagnosis_date,
    CASE WHEN epi.patient_id IS NOT NULL THEN mho.epilepsy_outcome END AS epilepsy_outcome,
    CASE WHEN epi.patient_id IS NOT NULL THEN mho.epilepsy_outcome_date END AS epilepsy_outcome_date,
    lfo.location
FROM
    last_ncd_facility_outcome lfo
        JOIN
    mw_patient mp ON mp.patient_id = lfo.pat
        JOIN
    (SELECT
        patient_id,
            MIN(start_date) AS start_date,
            GROUP_CONCAT(DISTINCT program
                SEPARATOR ', ') AS programs_enrolled
    FROM
        omrs_program_state
    WHERE
        program IN ('Chronic care program' , 'Mental Health Care Program')
            AND start_date <= @endDate
    GROUP BY patient_id) op ON op.patient_id = lfo.pat
        LEFT JOIN
    -- Latest Chronic care state per condition workflow, one column pair per workflow
    -- (the temporary table can only be read once per query in MySQL, so it is pivoted here)
    (SELECT
        pat,
            MAX(CASE WHEN workflow = 'Diabetes Hypertension treatment' THEN state END) AS dh_outcome,
            MAX(CASE WHEN workflow = 'Diabetes Hypertension treatment' THEN start_date END) AS dh_outcome_date,
            MAX(CASE WHEN workflow = 'Asthma treatment' THEN state END) AS asthma_outcome,
            MAX(CASE WHEN workflow = 'Asthma treatment' THEN start_date END) AS asthma_outcome_date,
            MAX(CASE WHEN workflow = 'Chronic Kidney disease treatment' THEN state END) AS ckd_outcome,
            MAX(CASE WHEN workflow = 'Chronic Kidney disease treatment' THEN start_date END) AS ckd_outcome_date,
            MAX(CASE WHEN workflow = 'Chronic Heart Failure treatment' THEN state END) AS chf_outcome,
            MAX(CASE WHEN workflow = 'Chronic Heart Failure treatment' THEN start_date END) AS chf_outcome_date,
            MAX(CASE WHEN workflow = 'NCD Other treatment' THEN state END) AS ncd_other_outcome,
            MAX(CASE WHEN workflow = 'NCD Other treatment' THEN start_date END) AS ncd_other_outcome_date,
            MAX(CASE WHEN workflow = 'Sickle cell disease treatment' THEN state END) AS scd_outcome,
            MAX(CASE WHEN workflow = 'Sickle cell disease treatment' THEN start_date END) AS scd_outcome_date
    FROM
        chronic_care_last_workflow_outcome
    GROUP BY pat) cc ON cc.pat = lfo.pat
        LEFT JOIN
    -- Latest Mental Health Care Program state per workflow
    (SELECT
        pat,
            MAX(CASE WHEN workflow = 'Mental health treatment' THEN state END) AS mh_outcome,
            MAX(CASE WHEN workflow = 'Mental health treatment' THEN start_date END) AS mh_outcome_date,
            MAX(CASE WHEN workflow = 'Epilepsy treatment' THEN state END) AS epilepsy_outcome,
            MAX(CASE WHEN workflow = 'Epilepsy treatment' THEN start_date END) AS epilepsy_outcome_date
    FROM
        last_mental_health_workflow_outcome
    GROUP BY pat) mho ON mho.pat = lfo.pat
        LEFT JOIN
    (SELECT
        patient_id,
            MAX(CASE
                WHEN diagnosis_type_1_diabetes = 'Type 1 diabetes' THEN 'Type 1 diabetes'
                WHEN diagnosis_type_2_diabetes = 'Type 2 diabetes' THEN 'Type 2 diabetes'
            END) AS dm_diagnosis,
            MIN(visit_date) AS dm_diagnosis_date
    FROM
        mw_diabetes_hypertension_initial
    WHERE
        diagnosis_type_1_diabetes IS NOT NULL
            OR diagnosis_type_2_diabetes IS NOT NULL
    GROUP BY patient_id) dm ON dm.patient_id = lfo.pat
        LEFT JOIN
    (SELECT
        patient_id,
            MAX(diagnosis_hypertension) AS htn_diagnosis,
            MIN(visit_date) AS htn_diagnosis_date
    FROM
        mw_diabetes_hypertension_initial
    WHERE
        diagnosis_hypertension = 'Hypertension'
    GROUP BY patient_id) htn ON htn.patient_id = lfo.pat
        LEFT JOIN
    (SELECT
        patient_id,
            MAX(CASE
                WHEN diagnosis_asthma = 'Asthma' THEN 'Asthma'
                WHEN diagnosis_copd = 'Chronic obstructive pulmonary disease' THEN 'Chronic obstructive pulmonary disease'
            END) AS asthma_copd_diagnosis,
            MIN(visit_date) AS asthma_copd_diagnosis_date
    FROM
        mw_asthma_initial
    GROUP BY patient_id) ast ON ast.patient_id = lfo.pat
        LEFT JOIN
    (SELECT
        patient_id,
            'SCD' AS scd_diagnosis,
            MIN(visit_date) AS scd_diagnosis_date
    FROM
        mw_sickle_cell_disease_initial
    GROUP BY patient_id) scd ON scd.patient_id = lfo.pat
        LEFT JOIN
    (SELECT
        patient_id,
            'Mental Health' AS mh_diagnosis,
            MIN(visit_date) AS mh_diagnosis_date
    FROM
        mw_mental_health_initial
    GROUP BY patient_id) mh ON mh.patient_id = lfo.pat
        LEFT JOIN
    (SELECT
        patient_id,
            'Epilepsy' AS epilepsy_diagnosis,
            MIN(visit_date) AS epilepsy_diagnosis_date
    FROM
        mw_epilepsy_initial
    GROUP BY patient_id) epi ON epi.patient_id = lfo.pat
        LEFT JOIN
    (SELECT
        patient_id,
            'CKD' AS ckd_diagnosis,
            MIN(visit_date) AS ckd_diagnosis_date
    FROM
        mw_ckd_initial
    GROUP BY patient_id) ckd ON ckd.patient_id = lfo.pat
        LEFT JOIN
    (SELECT
        patient_id,
            'CHF' AS chf_diagnosis,
            MIN(visit_date) AS chf_diagnosis_date
    FROM
        mw_chf_initial
    GROUP BY patient_id) chf ON chf.patient_id = lfo.pat
        LEFT JOIN
    (SELECT
        patient_id,
            'NCD Other' AS ncd_other_diagnosis,
            MIN(visit_date) AS ncd_other_diagnosis_date
    FROM
        mw_ncd_other_initial
    GROUP BY patient_id) oth ON oth.patient_id = lfo.pat
        LEFT JOIN
    (SELECT
        patient_id,
            'HIV' AS hiv_diagnosis,
            MIN(visit_date) AS hiv_diagnosis_date
    FROM
        mw_art_initial
    GROUP BY patient_id) hv ON hv.patient_id = lfo.pat
GROUP BY lfo.pat , lfo.identifier
ORDER BY SUBSTRING_INDEX(lfo.identifier, ' ', 1) , CAST(TRIM(SUBSTRING_INDEX(SUBSTRING_INDEX(lfo.identifier, ' ', 2),
                ' ',
                - 1))
    AS UNSIGNED) , lfo.identifier , lfo.pat;