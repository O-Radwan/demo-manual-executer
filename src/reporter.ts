import { TestExecution } from './types';

export class ReportGenerator {
  generateMarkdownReport(execution: TestExecution): string {
    const passRate = this.calculatePassRate(execution);
    const duration = this.calculateDuration(execution);

    return `
# Test Execution Report

**Execution ID:** ${execution.id}
**Start Time:** ${execution.startTime.toISOString()}
**End Time:** ${execution.endTime?.toISOString() || 'In Progress'}
**Duration:** ${duration}

## Summary

| Metric | Count |
|--------|-------|
| Total Tests | ${execution.totalTests} |
| Passed | ${execution.passedTests} |
| Failed | ${execution.failedTests} |
| Skipped | ${execution.skippedTests} |
| Pass Rate | ${passRate.toFixed(2)}% |

## Detailed Results

${execution.results
  .map(
    (result) => `
### Test: ${result.caseId}
- **Status:** ${result.status.toUpperCase()}
- **Timestamp:** ${result.timestamp.toISOString()}
${result.notes ? `- **Notes:** ${result.notes}` : ''}
${result.errorMessage ? `- **Error:** ${result.errorMessage}` : ''}
`
  )
  .join('\n')}
`;
  }

  private calculatePassRate(execution: TestExecution): number {
    if (execution.totalTests === 0) return 0;
    return (execution.passedTests / execution.totalTests) * 100;
  }

  private calculateDuration(execution: TestExecution): string {
    if (!execution.endTime) return 'N/A';
    const ms = execution.endTime.getTime() - execution.startTime.getTime();
    const seconds = Math.floor(ms / 1000);
    const minutes = Math.floor(seconds / 60);
    return `${minutes}m ${seconds % 60}s`;
  }
}
