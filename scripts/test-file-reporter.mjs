
export default async function* testFileReporter(source) {
  const started = new Map()
  const completed = new Set()
  const topLevelFailures = new Set()
  const fileCompletions = new Map()
  const summaries = new Map()

  const counts = {
    started: 0,
    passed: 0,
    failed: 0,
    skipped: 0,
    incomplete: 0,
  }

  const expectedFiles = Number.parseInt(
    process.env.DSH_TEST_EXPECTED_FILES || '0',
    10,
  )

  let lastSummary = 0
  let reporterError = false

  function emit(message) {
    process.stderr.write(`[test-file] ${message}\n`)
  }

  function fileFrom(data) {
    if (!data || typeof data.file !== 'string') return null
    return data.file
  }

  function isFileLevelEvent(data) {
    return (
      data &&
      typeof data.file === 'string' &&
      typeof data.name === 'string' &&
      data.name.endsWith('.test.mjs') &&
      data.nesting === 0 &&
      !data.entryFile
    )
  }

  function startFile(file) {
    if (completed.has(file) || started.has(file)) return

    started.set(file, Date.now())
    counts.started += 1
    emit(`START ${file}`)
  }

  function elapsedFor(file) {
    const completion = fileCompletions.get(file)

    if (
      Number.isFinite(completion?.durationMs) &&
      completion.durationMs >= 0
    ) {
      return Math.round(completion.durationMs)
    }

    const start = started.get(file)
    return start === undefined ? 0 : Date.now() - start
  }

  function maybeSummary() {
    const terminal =
      counts.passed + counts.failed + counts.skipped + counts.incomplete

    if (terminal - lastSummary < 25) return

    lastSummary = terminal
    emit(
      `summary started=${counts.started} passed=${counts.passed} `
      + `failed=${counts.failed} skipped=${counts.skipped} `
      + `incomplete=${counts.incomplete}`,
    )
  }

  function finishFile(file, status, elapsedMs = elapsedFor(file)) {
    if (completed.has(file)) {
      reporterError = true
      emit(
        `REPORTER-ERROR duplicate terminal status file=${file} status=${status}`,
      )
      return
    }

    if (!['PASS', 'FAIL', 'SKIP', 'INCOMPLETE'].includes(status)) {
      reporterError = true
      emit(`REPORTER-ERROR unknown terminal status=${status} file=${file}`)
      return
    }

    completed.add(file)
    started.delete(file)
    topLevelFailures.delete(file)
    fileCompletions.delete(file)
    summaries.delete(file)

    if (status === 'PASS') counts.passed += 1
    else if (status === 'FAIL') counts.failed += 1
    else if (status === 'SKIP') counts.skipped += 1
    else counts.incomplete += 1

    emit(`${status} ${file} elapsedMs=${elapsedMs}`)
    maybeSummary()
  }

  function maybeFinishSummary(file) {
    const summary = summaries.get(file)
    const completion = fileCompletions.get(file)

    if (!summary || !completion) return

    finishFile(
      file,
      summary.success ? 'PASS' : 'FAIL',
      elapsedFor(file),
    )
  }

  for await (const event of source) {
    try {
      const data = event?.data || {}
      const eventType = event?.type
      const file = fileFrom(data)

      if (!file) continue

      // Node's per-file summary carries entryFile, unlike file-level
      // enqueue/complete/pass/fail events. Handle it before child filtering.
      if (eventType === 'test:summary' && data.entryFile) {
        startFile(file)

        summaries.set(file, {
          success: data.success === true,
        })

        if (data.success !== true) {
          topLevelFailures.add(file)
        }

        maybeFinishSummary(file)
        continue
      }

      const fileLevel = isFileLevelEvent(data)

      // Only file-level enqueue establishes a file in the denominator.
      if (eventType === 'test:enqueue' && fileLevel) {
        startFile(file)
        continue
      }

      // Child test events have entryFile and must not terminate the file.
      if (!fileLevel) continue

      startFile(file)

      if (eventType === 'test:complete') {
        const durationMs = data.details?.duration_ms

        fileCompletions.set(file, {
          durationMs: Number.isFinite(durationMs) ? durationMs : null,
          hasError: Boolean(data.details?.error),
        })

        if (data.details?.error) {
          topLevelFailures.add(file)
        }

        // node:test summary arrives before file-level complete.
        // Plain scripts complete before their file-level pass/fail.
        maybeFinishSummary(file)
        continue
      }

      if (eventType === 'test:pass') {
        finishFile(file, 'PASS')
        continue
      }

      if (eventType === 'test:fail') {
        topLevelFailures.add(file)
        finishFile(file, 'FAIL')
        continue
      }
    } catch (error) {
      reporterError = true
      emit(`REPORTER-ERROR ${error?.stack || error?.message || error}`)
    }
  }

  // Reconcile files that did not reach a normal terminal event.
  for (const file of [...started.keys()]) {
    const summary = summaries.get(file)
    const completion = fileCompletions.get(file)

    if (summary) {
      finishFile(
        file,
        summary.success ? 'PASS' : 'FAIL',
        elapsedFor(file),
      )
      continue
    }

    if (topLevelFailures.has(file) || completion?.hasError) {
      finishFile(file, 'FAIL', elapsedFor(file))
      continue
    }

    finishFile(file, 'INCOMPLETE', elapsedFor(file))
  }

  const terminal =
    counts.passed + counts.failed + counts.skipped + counts.incomplete

  const conservationOk =
    terminal === counts.started &&
    (expectedFiles === 0 || terminal === expectedFiles)

  emit(
    `FINAL started=${counts.started} passed=${counts.passed} `
    + `failed=${counts.failed} skipped=${counts.skipped} `
    + `incomplete=${counts.incomplete} terminal=${terminal} `
    + `expected=${expectedFiles || 'unspecified'} `
    + `conservation=${conservationOk ? 'ok' : 'ERROR'}`,
  )

  if (!conservationOk || reporterError) {
    process.exitCode = 1
  }
}
