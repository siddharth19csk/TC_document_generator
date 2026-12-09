export const NORMAL_CUBEVIEW_CHECKLIST = [
  { sno: '1', parameter: 'Check the backup of the cube view is created as _ORG', severity: 'High' },
  { sno: '2', parameter: 'Validate that the changes made are reflected in the cube view', severity: 'Medium' },
  { sno: '3', parameter: 'Verify that both PDF and Excel format of the report execute properly', severity: 'High' },
  { sno: '4', parameter: 'Validate that both rows and columns foot correctly', severity: 'High' },
  { sno: '5', parameter: 'Validate that the requested change item has updated correctly by comparing it with the before one', severity: 'High' },
  { sno: '6', parameter: 'Verify that there is no error occur while running the cube view', severity: 'Medium' },
  { sno: '7', parameter: 'Validate all the customers are added by checking the sample QV', severity: 'High' },
  { sno: '8', parameter: 'Check Remediation files are created with all the screenshots of changes made', severity: 'Medium' },
  { sno: '9', parameter: 'Check whether the time taken to run the report are less than 2 mins', severity: 'High' },
];

export const SEVERITY_RULES = {
  BOOK: {
    1: 'High',
    2: 'Medium',
    3: 'High',
    4: 'Critical',
    5: 'High',
    6: 'High',
    7: 'Medium',
    8: 'High',
    9: 'High',
  },
  PARAMETER_CHANGE: {
    1: 'High',
    2: 'High',
    3: 'High',
    4: 'Critical',
  },
  CUBE_VIEW_NORMAL: {
    1: 'High',
    2: 'Medium',
    3: 'High',
    4: 'High',
    5: 'High',
    6: 'Medium',
    7: 'High',
    8: 'Medium',
    9: 'High',
  },
  CUBE_VIEW_FLASH: {
    1: 'High',
    2: 'Medium',
    3: 'High',
    4: 'High',
    5: 'High',
    6: 'High',
    7: 'High',
    8: 'Medium',
  },
  CUBE_VIEW_NEW_BUILD: {
    1: 'High',
    2: 'Medium',
    3: 'High',
    4: 'Critical',
    5: 'High',
    6: 'High',
    7: 'Medium',
    8: 'High',
    9: 'High',
  },
  DASHBOARD: {
    1: 'Critical',
    2: 'Medium',
    3: 'High',
    4: 'High',
    5: 'High',
    6: 'High',
    7: 'Medium',
    8: 'High',
    9: 'High',
    10: 'Medium',
    11: 'High',
    12: 'Medium',
  },
};

export function getSeverityRuleMap(ticketType, subtype, checklist = []) {
  if (ticketType === 'BOOK') return SEVERITY_RULES.BOOK;
  if (ticketType === 'PARAMETER_CHANGE') return SEVERITY_RULES.PARAMETER_CHANGE;
  if (ticketType === 'DASHBOARD') return SEVERITY_RULES.DASHBOARD;

  const sub = (subtype || '').toUpperCase();
  if (sub === 'FLASH' || checklist.some(i => /fits in one page/i.test(i.parameter || ''))) {
    return SEVERITY_RULES.CUBE_VIEW_FLASH;
  }
  if (sub === 'NEW_BUILD' || checklist.some(i => /profile group|source cube views|business rule/i.test(i.parameter || ''))) {
    return SEVERITY_RULES.CUBE_VIEW_NEW_BUILD;
  }
  return SEVERITY_RULES.CUBE_VIEW_NORMAL;
}

export function normalizeSeverity(rawSeverity, fallback = 'High') {
  const val = rawSeverity || fallback || 'High';
  if (/cric?tical/i.test(val)) return 'Critical';
  if (/high/i.test(val)) return 'High';
  if (/med/i.test(val)) return 'Medium';
  if (/low/i.test(val)) return 'Low';
  return fallback || 'High';
}
