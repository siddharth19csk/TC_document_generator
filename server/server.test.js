import { describe, it, expect, vi, beforeEach } from 'vitest';

// ——— Input Validator Tests ———
describe('validateFormInput', () => {
  let validateFormInput;

  beforeEach(async () => {
    const mod = await import('./validators/inputValidator.js');
    validateFormInput = mod.validateFormInput;
  });

  it('accepts valid complete input', () => {
    const result = validateFormInput({
      reportCode: 'R117',
      ticketNumber: 'CHG0057554',
      projectModule: 'Auth Module',
      preparedBy: 'John',
      updates: 'Users should be able to log in with email and password.',
      additionalContext: 'SSO not required.',
    });
    expect(result.success).toBe(true);
    expect(result.data.reportCode).toBe('R117');
  });

  it('rejects missing reportCode', () => {
    const result = validateFormInput({
      reportCode: '',
      ticketNumber: 'CHG0057554',
      projectModule: 'Auth Module',
      updates: 'Some updates here that are long enough.',
    });
    expect(result.success).toBe(false);
    expect(result.errors.some((e) => e.field === 'reportCode')).toBe(true);
  });

  it('rejects missing ticketNumber', () => {
    const result = validateFormInput({
      reportCode: 'R117',
      ticketNumber: '',
      projectModule: 'Auth Module',
      updates: 'Some updates here that are long enough.',
    });
    expect(result.success).toBe(false);
    expect(result.errors.some((e) => e.field === 'ticketNumber')).toBe(true);
  });

  it('rejects updates shorter than 10 characters', () => {
    const result = validateFormInput({
      reportCode: 'R117',
      ticketNumber: 'CHG123',
      projectModule: 'Auth',
      updates: 'Short',
    });
    expect(result.success).toBe(false);
    expect(result.errors.some((e) => e.field === 'updates')).toBe(true);
  });

  it('accepts missing optional fields', () => {
    const result = validateFormInput({
      reportCode: 'R117',
      ticketNumber: 'CHG0057554',
      projectModule: 'Module',
      updates: 'Users should be able to log in with email and password authentication.',
    });
    expect(result.success).toBe(true);
  });
});

// ——— AI Response Validator Tests ———
describe('validateAiResponse', () => {
  let validateAiResponse;

  beforeEach(async () => {
    const mod = await import('./validators/aiResponseValidator.js');
    validateAiResponse = mod.validateAiResponse;
  });

  const validResponse = {
    objective: 'Verify user authentication flows.',
    scopeAndAssumptions: 'In scope: login, logout. Assumption: email is valid.',
    testCases: [
      {
        tcId: 'TC-001',
        scenario: 'Valid login',
        preconditions: 'User is registered.',
        steps: '1. Navigate to login\n2. Enter credentials\n3. Click submit',
        testData: 'Email: test@example.com, Password: Pass@123',
        expectedResult: 'User is redirected to dashboard.',
        priority: 'High',
      },
    ],
    executionNotes: 'Run on staging environment.',
  };

  it('validates a correct AI response', () => {
    const result = validateAiResponse(validResponse);
    expect(result.success).toBe(true);
  });

  it('rejects response with empty testCases array', () => {
    const result = validateAiResponse({ ...validResponse, testCases: [] });
    expect(result.success).toBe(false);
  });

  it('rejects response missing objective', () => {
    const { objective, ...rest } = validResponse;
    const result = validateAiResponse(rest);
    expect(result.success).toBe(false);
  });

  it('rejects invalid priority value', () => {
    const bad = {
      ...validResponse,
      testCases: [{ ...validResponse.testCases[0], priority: 'Critical' }],
    };
    const result = validateAiResponse(bad);
    expect(result.success).toBe(false);
  });

  it('rejects null/undefined response', () => {
    expect(validateAiResponse(null).success).toBe(false);
    expect(validateAiResponse(undefined).success).toBe(false);
  });
});

// ——— AI Service Tests (mocked) ———
describe('generateTestcases (mocked)', () => {
  it('throws when GEMINI_API_KEY is missing', async () => {
    const originalKey = process.env.GEMINI_API_KEY;
    delete process.env.GEMINI_API_KEY;

    const { generateTestcases } = await import('./services/aiService.js');

    await expect(generateTestcases({
      reportCode: 'R1',
      ticketNumber: 'T1',
      projectModule: 'M1',
      updates: 'Some feature update description for testing.',
    })).rejects.toThrow(/GEMINI_API_KEY/);

    process.env.GEMINI_API_KEY = originalKey;
  });
});

// ——— Cube View Sub-Type & Checklist Normalization Tests ———
describe('parseAndEnrich Cube View normalization', () => {
  it('forces misclassified NEW_BUILD back to NORMAL when updates only modify an existing report', async () => {
    const { parseAndEnrich } = await import('./services/aiService.js');
    const mockNewBuildOutput = JSON.stringify({
      rc: { report_name: 'OPUPLN_RPT_06_MTH_VAR', status: 'Approved', testing_type: 'Smoke', environment: 'QA', remarks: 'Updated cube view', changes_summary: ['Updated'] },
      ticket_type: 'CUBE_VIEW',
      cube_view_subtype: 'NEW_BUILD',
      tc_cube_view: {
        doc_title: 'ONESTREAM CUBEVIEW TASK REVIEW CHECKLIST',
        modules: [{
          module_name: 'OPUPLN_RPT_06_MTH_VAR',
          category_label: 'Cube View Configurations',
          checklist: [
            { sno: '1', parameter: 'Verify that the new Cube view profile group is created', severity: 'High', yes_mark: '\u2611', no_mark: '\u2610', na_mark: '\u2610' },
            { sno: '2', parameter: 'Validated cube view name and description matches with the sample spec provided', severity: 'Medium', yes_mark: '\u2611', no_mark: '\u2610', na_mark: '\u2610' },
            { sno: '3', parameter: 'Validate both the source cube views (DATA) are pulling the correct job and data', severity: 'High', yes_mark: '\u2611', no_mark: '\u2610', na_mark: '\u2610' },
            { sno: '4', parameter: 'Verify the Business Rule works without any syntax error', severity: 'Critical', yes_mark: '\u2611', no_mark: '\u2610', na_mark: '\u2610' },
            { sno: '5', parameter: 'Validated the Data Cube view created are working correctly and pulling the correct data', severity: 'High', yes_mark: '\u2611', no_mark: '\u2610', na_mark: '\u2610' },
            { sno: '6', parameter: 'Validate the main cube view executes correctly with the help of DATA cube views', severity: 'High', yes_mark: '\u2611', no_mark: '\u2610', na_mark: '\u2610' },
            { sno: '7', parameter: 'Check the rows and columns foots and displays correct jobs', severity: 'Medium', yes_mark: '\u2611', no_mark: '\u2610', na_mark: '\u2610' },
            { sno: '8', parameter: 'Validate the Excel and PDF format of the report', severity: 'High', yes_mark: '\u2611', no_mark: '\u2610', na_mark: '\u2610' },
            { sno: '9', parameter: 'Validate that the test file is created with all check', severity: 'High', yes_mark: '\u2611', no_mark: '\u2610', na_mark: '\u2610' },
          ],
        }],
      },
    });

    const result = parseAndEnrich(mockNewBuildOutput, {
      reportCode: 'R117',
      ticketNumber: 'CHG001',
      certifiedBy: 'QA Reviewer',
      updates: 'Updated OPUPLN_RPT_06_MTH_VAR cube view, created backup _ORG and updated UD8 members / FDX extract.',
    });

    expect(result.cube_view_subtype).toBe('NORMAL');
    const cl = result.tc_cube_view.modules[0].checklist;
    expect(cl).toHaveLength(9);
    expect(cl[0].parameter).toBe('Check the backup of the cube view is created as _ORG');
    expect(cl[8].parameter).toBe('Check whether the time taken to run the report are less than 2 mins');
    expect(result.tc_cube_view.tc_per_report).toBe(9);
    expect(result.rc.tc_executed).toBe(9);
  });

  it('keeps genuine NEW_BUILD at 9 questions and never appends a 10th question', async () => {
    const { parseAndEnrich } = await import('./services/aiService.js');
    const mockGenuineNewBuild = JSON.stringify({
      rc: { report_name: 'OPUPLN_RPT_99', status: 'Approved', testing_type: 'Smoke', environment: 'QA', remarks: 'Built new cube view', changes_summary: ['Created new cube view'] },
      ticket_type: 'CUBE_VIEW',
      cube_view_subtype: 'NEW_BUILD',
      tc_cube_view: {
        doc_title: 'ONESTREAM CUBEVIEW TASK REVIEW CHECKLIST',
        modules: [{
          module_name: 'OPUPLN_RPT_99',
          category_label: 'Cube View Configurations',
          checklist: [
            { sno: '1', parameter: 'Verify that the new Cube view profile group is created', severity: 'High', yes_mark: '\u2611', no_mark: '\u2610', na_mark: '\u2610' },
            { sno: '2', parameter: 'Validated cube view name and description matches with the sample spec provided', severity: 'Medium', yes_mark: '\u2611', no_mark: '\u2610', na_mark: '\u2610' },
            { sno: '3', parameter: 'Validate both the source cube views (DATA) are pulling the correct job and data', severity: 'High', yes_mark: '\u2611', no_mark: '\u2610', na_mark: '\u2610' },
            { sno: '4', parameter: 'Verify the Business Rule works without any syntax error', severity: 'Critical', yes_mark: '\u2611', no_mark: '\u2610', na_mark: '\u2610' },
            { sno: '5', parameter: 'Validated the Data Cube view created are working correctly and pulling the correct data', severity: 'High', yes_mark: '\u2611', no_mark: '\u2610', na_mark: '\u2610' },
            { sno: '6', parameter: 'Validate the main cube view executes correctly with the help of DATA cube views', severity: 'High', yes_mark: '\u2611', no_mark: '\u2610', na_mark: '\u2610' },
            { sno: '7', parameter: 'Check the rows and columns foots and displays correct jobs', severity: 'Medium', yes_mark: '\u2611', no_mark: '\u2610', na_mark: '\u2610' },
            { sno: '8', parameter: 'Validate the Excel and PDF format of the report', severity: 'High', yes_mark: '\u2611', no_mark: '\u2610', na_mark: '\u2610' },
            { sno: '9', parameter: 'Validate that the test file is created with all check', severity: 'High', yes_mark: '\u2611', no_mark: '\u2610', na_mark: '\u2610' },
          ],
        }],
      },
    });

    const result = parseAndEnrich(mockGenuineNewBuild, {
      reportCode: 'R118',
      ticketNumber: 'CHG002',
      certifiedBy: 'QA Reviewer',
      updates: 'Created new cube view OPUPLN_RPT_99 with new profile group and OPUPLN_RPT_99_DATA source cube view and new business rule.',
    });

    expect(result.cube_view_subtype).toBe('NEW_BUILD');
    const cl = result.tc_cube_view.modules[0].checklist;
    expect(cl).toHaveLength(9);
    expect(cl[0].parameter).toBe('Verify that the new Cube view profile group is created');
    expect(cl[8].parameter).toBe('Validate that the test file is created with all check');
    expect(result.tc_cube_view.tc_per_report).toBe(9);
  });

  it('keeps FLASH Cube View at 8 questions and never appends a 9th question', async () => {
    const { parseAndEnrich } = await import('./services/aiService.js');
    const mockFlash = JSON.stringify({
      rc: { report_name: 'FLH_Summary', status: 'Approved', testing_type: 'Smoke', environment: 'QA', remarks: 'Updated flash', changes_summary: ['Updated'] },
      ticket_type: 'CUBE_VIEW',
      cube_view_subtype: 'FLASH',
      tc_cube_view: {
        doc_title: 'ONESTREAM FLASH CUBEVIEW TASK REVIEW CHECKLIST',
        modules: [{
          module_name: 'FLH_Summary',
          category_label: 'Flash Cube View Configurations',
          checklist: Array.from({ length: 8 }, (_, i) => ({
            sno: String(i + 1),
            parameter: i === 5 ? 'For Flash Reports, Verify that the Report fits in one page in PDF Format' : `Flash check ${i + 1}`,
            severity: 'High',
            yes_mark: '\u2611',
            no_mark: '\u2610',
            na_mark: '\u2610',
          })),
        }],
      },
    });

    const result = parseAndEnrich(mockFlash, {
      reportCode: 'R119',
      ticketNumber: 'CHG003',
      certifiedBy: 'QA Reviewer',
      updates: 'Updated FLH_Summary flash report margins.',
    });

    expect(result.cube_view_subtype).toBe('FLASH');
    expect(result.tc_cube_view.modules[0].checklist).toHaveLength(8);
    expect(result.tc_cube_view.tc_per_report).toBe(8);
  });

  it('generates a valid 9-row docx for NORMAL Cube View after normalizing misclassified input', async () => {
    const { parseAndEnrich } = await import('./services/aiService.js');
    const { generateDocument } = await import('./services/documentService.js');
    const PizZip = (await import('pizzip')).default;

    const formData = {
      reportCode: 'R117',
      ticketNumber: 'CHG001',
      certifiedBy: 'QA Reviewer',
      updates: 'Updated OPUPLN_RPT_06_MTH_VAR cube view margins and FDX extract.',
    };

    const enriched = parseAndEnrich(JSON.stringify({
      rc: { report_name: 'OPUPLN_RPT_06_MTH_VAR', status: 'Approved', testing_type: 'Smoke', environment: 'QA', remarks: 'Updated', changes_summary: ['Updated'] },
      ticket_type: 'CUBE_VIEW',
      cube_view_subtype: 'NORMAL',
      tc_cube_view: {
        doc_title: 'ONESTREAM CUBEVIEW TASK REVIEW CHECKLIST',
        modules: [{
          module_name: 'OPUPLN_RPT_06_MTH_VAR',
          category_label: 'Cube View Configurations',
          checklist: [
            { sno: '1', parameter: 'Check the backup of the cube view is created as _ORG', yes_mark: '\u2611', no_mark: '\u2610', na_mark: '\u2610' },
          ],
        }],
      },
    }), formData);

    const { tcBuffer } = await generateDocument(formData, enriched);
    const zip = new PizZip(tcBuffer);
    const xml = zip.file('word/document.xml').asText();
    expect(xml).toContain('OPUPLN_RPT_06_MTH_VAR');
    expect(xml).toContain('Check whether the time taken to run the report are less than 2 mins');
    expect(xml).toContain('DC2626');
  });
});
