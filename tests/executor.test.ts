import { TestExecutor } from '../src/executor';
import { TestCase } from '../src/types';

describe('TestExecutor', () => {
  let executor: TestExecutor;

  beforeEach(() => {
    executor = new TestExecutor();
  });

  it('should create a new test executor', () => {
    expect(executor).toBeDefined();
  });

  it('should add a test case', () => {
    const testCase: TestCase = {
      id: 'test-1',
      name: 'Sample Test',
      description: 'A sample test case',
      steps: [
        {
          number: 1,
          action: 'Open application',
          expectedResult: 'Application opens successfully',
        },
      ],
      expectedResult: 'Test passes',
    };

    executor.addTestCase(testCase);
    expect(executor).toBeDefined();
  });

  it('should record test results', () => {
    executor.recordTestResult({
      caseId: 'test-1',
      status: 'pass',
      timestamp: new Date(),
      notes: 'Test passed successfully',
    });

    const report = executor.getExecutionReport();
    expect(report.totalTests).toBe(1);
    expect(report.passedTests).toBe(1);
  });

  it('should calculate pass rate correctly', () => {
    executor.recordTestResult({
      caseId: 'test-1',
      status: 'pass',
      timestamp: new Date(),
    });
    executor.recordTestResult({
      caseId: 'test-2',
      status: 'fail',
      timestamp: new Date(),
    });

    expect(executor.getPassRate()).toBe(50);
  });

  it('should handle empty execution', () => {
    expect(executor.getPassRate()).toBe(0);
  });

  it('should complete execution', () => {
    executor.recordTestResult({
      caseId: 'test-1',
      status: 'pass',
      timestamp: new Date(),
    });

    const completed = executor.completeExecution();
    expect(completed.endTime).toBeDefined();
  });
});
