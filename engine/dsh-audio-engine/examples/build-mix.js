'use strict';

const path = require('node:path');
const {
  AudioEditor,
  createProject,
  createTrack,
  addTrack
} = require('../src');

async function main() {
  const [musicFile, voiceFile, outputFile = 'mix.wav'] = process.argv.slice(2);
  if (!musicFile || !voiceFile) {
    process.stderr.write('Usage: node examples/build-mix.js <music-file> <voice-file> [output-file]\n');
    process.exitCode = 2;
    return;
  }

  const editor = new AudioEditor();
  const [music, voice] = await Promise.all([
    editor.makeClip(path.resolve(musicFile), {
      sourceIn: 0,
      gainDb: -8,
      fadeIn: 0.25,
      fadeOut: 0.5,
      label: 'Background music'
    }),
    editor.makeClip(path.resolve(voiceFile), {
      sourceIn: 0,
      gainDb: 0,
      fadeIn: 0.15,
      fadeOut: 0.35,
      label: 'Voice-over'
    })
  ]);

  let project = createProject({ name: 'Voice over + music bed', sampleRate: 48000 });
  project = addTrack(project, createTrack({ id: 'music', name: 'Music', gainDb: 0 }));
  project = addTrack(project, createTrack({ id: 'voice', name: 'Voice-over', gainDb: 0 }));
  project = require('../src').addClip(project, 'music', music);
  project = require('../src').addClip(project, 'voice', { ...voice, at: 0.8 });

  const outputPath = path.resolve(outputFile);
  const outputParsed = path.parse(outputPath);
  const projectPath = path.join(outputParsed.dir, `${outputParsed.name}.dsh-audio.json`);
  await editor.saveProject(project, projectPath);
  const rendered = await editor.render(project, outputPath);
  process.stdout.write(`${JSON.stringify(rendered, null, 2)}\n`);
}

main().catch(error => {
  process.stderr.write(`${error.name}: ${error.message}\n`);
  if (error.details) process.stderr.write(`${JSON.stringify(error.details, null, 2)}\n`);
  process.exitCode = 1;
});
