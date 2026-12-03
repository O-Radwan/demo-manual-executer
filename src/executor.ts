import { TestCase, TestExecution, TestResult } from './types';
import { v4 as uuidv4 } from 'crypto';

export class TestExecutor {
  private execution: TestExecution;
  private testCases: Map<string, TestCase>;

  constructor() {
    this.execution = {
      id: this.generateId(),
      startTime: new Date(),
      results: [],
      totalTests: 0,
      passedTests: 0,
      failedTests: 0,
      skippedTests: 0,
    };
    this.testCases = new Map();
  }

  private generateId(): string {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
  }

  addTestCase(testCase: TestCase): void {
    this.testCases.set(testCase.id, testCase);
  }

  recordTestResult(result: TestResult): void {
    this.execution.results.push(result);
    this.updateExecutionStats(result);
  }

  private updateExecutionStats(result: TestResult): void {
    this.execution.totalTests++;
    switch (result.status) {
      case 'pass':
        this.execution.passedTests++;
        break;
      case 'fail':
        this.execution.failedTests++;
        break;
      case 'skip':
        this.execution.skippedTests++;
        break;
      case 'blocked':
        this.execution.skippedTests++;
        break;
    }
  }

  completeExecution(): TestExecution {
    this.execution.endTime = new Date();
    return this.execution;
  }

  getExecutionReport(): TestExecution {
    return { ...this.execution };
  }

  getPassRate(): number {
    if (this.execution.totalTests === 0) return 0;
    return (this.execution.passedTests / this.execution.totalTests) * 100;
  }
}
