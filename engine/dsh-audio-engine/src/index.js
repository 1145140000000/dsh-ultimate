'use strict';

const project = require('./project');
const graph = require('./filter-graph');
const { AudioEditor, CODECS_BY_EXTENSION } = require('./editor');
const errors = require('./errors');

module.exports = {
  AudioEditor,
  CODECS_BY_EXTENSION,
  ...project,
  ...graph,
  ...errors
};
