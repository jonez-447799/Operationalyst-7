import { execFile } from 'child_process';
import path from 'path';
import { promisify } from 'util';

const execFileAsync = promisify(execFile);

export interface PythonAuditRequest {
  plantCode?: string;
  auditAsOf?: string;
  clientSalt?: string;
  rows: Array<Record<string, unknown>>;
  msmeInvoices?: Array<Record<string, unknown>>;
}

export interface PythonAuditResponse {
  ok: boolean;
  engine?: string;
  idempotencyKey?: string;
  rawInputSha256?: string;
  cleanOutputSha256?: string;
  strippedPiiColumns?: string[];
  validRowCount?: number;
  quarantinedRowCount?: number;
  workbookTabCount?: number;
  workbookTabs?: string[];
  pokaYokePassed?: boolean;
  delcertPurgeUtc?: string;
  rulesApplied?: string[];
  metricsInr?: Record<string, string>;
  p5Section43bh?: Record<string, string | number> | null;
  error?: string;
}

const ENGINE_CLI_PATH = path.resolve(process.cwd(), 'engine', 'cli.py');
const PYTHON_TIMEOUT_MS = 10_000;

/**
 * OP-11: Invokes the authoritative Python Decimal engine (`engine/cli.py --stdin`)
 * via child_process.execFile (no shell interpolation) to eliminate JS float drift.
 */
export async function runAuthoritativePythonAudit(
  payload: PythonAuditRequest
): Promise<PythonAuditResponse> {
  return new Promise<PythonAuditResponse>((resolve) => {
    const child = execFile(
      'python3',
      [ENGINE_CLI_PATH, '--stdin'],
      {
        cwd: process.cwd(),
        timeout: PYTHON_TIMEOUT_MS,
        maxBuffer: 5 * 1024 * 1024,
        env: {
          ...process.env,
          PYTHONPATH: process.cwd(),
        },
      },
      (error, stdout, stderr) => {
        if (stdout && stdout.trim()) {
          try {
            const parsed = JSON.parse(stdout.trim()) as PythonAuditResponse;
            resolve(parsed);
            return;
          } catch {
            // Fall through to error payload
          }
        }
        resolve({
          ok: false,
          error:
            (error && error.message) ||
            (stderr && stderr.trim()) ||
            'Python Decimal engine invocation failed.',
        });
      }
    );

    if (child.stdin) {
      child.stdin.write(JSON.stringify(payload));
      child.stdin.end();
    }
  });
}

export async function checkPythonDecimalEngineHealth(): Promise<boolean> {
  try {
    const { stdout } = await execFileAsync(
      'python3',
      ['-c', 'import engine.validation_gate as vg; print(len(vg.WORKBOOK_8_TABS))'],
      {
        cwd: process.cwd(),
        timeout: 5000,
        env: { ...process.env, PYTHONPATH: process.cwd() },
      }
    );
    return stdout.trim() === '8';
  } catch {
    return false;
  }
}
