export const SEVERITIES = ['Low', 'Medium', 'High', 'Critical'];
export const STATUSES = ['Open', 'In Progress', 'Resolved'];

export const EMPTY_BUG = {
  title: '',
  description: '',
  project: '',
  severity: 'Medium',
  owner: '',
  status: 'Open',
  cause: '',
  fix: '',
};

// Checks the form before sending it. The server checks again,
// because a request can also come from outside this page.
export function validateBug(bug) {
  const errors = {};
  if (!bug.title.trim()) errors.title = 'Write what is broken';
  else if (bug.title.trim().length > 120) errors.title = 'Use 120 characters or less';
  if (!bug.description.trim()) errors.description = 'Describe the problem';
  if (!bug.project.trim()) errors.project = 'Write the project name';
  if (!bug.owner.trim()) errors.owner = 'Every bug must have an owner';
  if (bug.status === 'Resolved') {
    if (!bug.cause.trim()) errors.cause = 'Write the cause before you mark it Resolved';
    if (!bug.fix.trim()) errors.fix = 'Write the fix before you mark it Resolved';
  }
  return errors;
}
