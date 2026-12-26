'use strict';

class AudioEngineError extends Error {
  constructor(message, code = 'AUDIO_ENGINE_ERROR', details = undefined) {
    super(message);
    this.name = 'AudioEngineError';
    this.code = code;
    if (details !== undefined) this.details = details;
  }
}

class AudioValidationError extends AudioEngineError {
  constructor(message, details) {
    super(message, 'AUDIO_VALIDATION_ERROR', details);
    this.name = 'AudioValidationError';
  }
}

class AudioProcessError extends AudioEngineError {
  constructor(message, details) {
    super(message, 'AUDIO_PROCESS_ERROR', details);
    this.name = 'AudioProcessError';
  }
}

module.exports = { AudioEngineError, AudioValidationError, AudioProcessError };
