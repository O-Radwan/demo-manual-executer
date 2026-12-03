export interface TestCase {
  id: string;
  name: string;
  description: string;
  steps: TestStep[];
  expectedResult: string;
}

export interface TestStep {
  number: number;
  action: string;
  expectedResult?: string;
}

export interface TestResult {
  caseId: string;
  status: 'pass' | 'fail' | 'skip' | 'blocked';
  timestamp: Date;
  notes?: string;
  errorMessage?: string;
}

export interface TestExecution {
  id: string;
  startTime: Date;
  endTime?: Date;
  results: TestResult[];
  totalTests: number;
  passedTests: number;
  failedTests: number;
  skippedTests: number;
}
