import { ReportGenerator } from '../src/reporter';
import { TestExecution } from '../src/types';

describe('ReportGenerator', () => {
  let generator: ReportGenerator;

  beforeEach(() => {
    generator = new ReportGenerator();
  });

  it('should generate markdown report', () => {
    const execution: TestExecution = {
      id: 'exec-1',
      startTime: new Date('2024-01-01T10:00:00Z'),
      endTime: new Date('2024-01-01T10:05:00Z'),
      results: [
        {
          caseId: 'test-1',
          status: 'pass',
          timestamp: new Date('2024-01-01T10:01:00Z'),
          notes: 'Test passed',
        },
        {
          caseId: 'test-2',
          status: 'fail',
          timestamp: new Date('2024-01-01T10:03:00Z'),
          errorMessage: 'Expected value not found',
        },
      ],
      totalTests: 2,
      passedTests: 1,
      failedTests: 1,
      skippedTests: 0,
    };

    const report = generator.generateMarkdownReport(execution);

    expect(report).toContain('Test Execution Report');
    expect(report).toContain('exec-1');
    expect(report).toContain('2');
    expect(report).toContain('pass');
    expect(report).toContain('fail');
  });

  it('should handle empty execution', () => {
    const execution: TestExecution = {
      id: 'exec-empty',
      startTime: new Date(),
      results: [],
      totalTests: 0,
      passedTests: 0,
      failedTests: 0,
      skippedTests: 0,
    };

    const report = generator.generateMarkdownReport(execution);
    expect(report).toContain('0');
  });
});
