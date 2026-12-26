'use strict';

const { spawn } = require('node:child_process');
const { AudioProcessError } = require('./errors');

function runProcess(command, args, {
  signal,
  timeoutMs = 0,
  maxOutputBytes = 8 * 1024 * 1024,
  cwd
} = {}) {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new AudioProcessError('Process was aborted before it started.', { command }));
      return;
    }

    let child;
    try {
      child = spawn(command, args, {
        cwd,
        windowsHide: true,
        stdio: ['ignore', 'pipe', 'pipe']
      });
    } catch (error) {
      reject(new AudioProcessError(`Could not start ${command}: ${error.message}`, {
        command,
        cause: error.message
      }));
      return;
    }

    let stdout = '';
    let stderr = '';
    let outputTooLarge = false;
    let settled = false;
    let timeout;

    const finish = (error, result) => {
      if (settled) return;
      settled = true;
      if (timeout) clearTimeout(timeout);
      signal?.removeEventListener('abort', onAbort);
      if (error) reject(error);
      else resolve(result);
    };

    const onAbort = () => {
      child.kill('SIGTERM');
      finish(new AudioProcessError('Process was aborted.', { command }));
    };

    signal?.addEventListener('abort', onAbort, { once: true });
    if (timeoutMs > 0) {
      timeout = setTimeout(() => {
        child.kill('SIGTERM');
        finish(new AudioProcessError(`Process timed out after ${timeoutMs} ms.`, {
          command,
          timeoutMs
        }));
      }, timeoutMs);
    }

    child.stdout.on('data', chunk => {
      stdout += chunk.toString();
      if (Buffer.byteLength(stdout) + Buffer.byteLength(stderr) > maxOutputBytes) {
        outputTooLarge = true;
        child.kill('SIGTERM');
      }
    });
    child.stderr.on('data', chunk => {
      stderr += chunk.toString();
      if (Buffer.byteLength(stdout) + Buffer.byteLength(stderr) > maxOutputBytes) {
        outputTooLarge = true;
        child.kill('SIGTERM');
      }
    });
    child.on('error', error => {
      finish(new AudioProcessError(`Could not execute ${command}: ${error.message}`, {
        command,
        cause: error.message
      }));
    });
    child.on('close', (code, childSignal) => {
      if (outputTooLarge) {
        finish(new AudioProcessError(`${command} produced too much output.`, {
          command,
          maxOutputBytes
        }));
      } else if (code === 0) {
        finish(null, { stdout, stderr, code });
      } else {
        finish(new AudioProcessError(`${command} exited with code ${code ?? 'null'}.`, {
          command,
          args,
          code,
          signal: childSignal,
          stderr: stderr.slice(-12000)
        }));
      }
    });
  });
}

module.exports = { runProcess };
