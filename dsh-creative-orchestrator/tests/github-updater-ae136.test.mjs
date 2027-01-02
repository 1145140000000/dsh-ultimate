import test from 'node:test'
import assert from 'node:assert/strict'

import {
  mkdtemp,
  mkdir,
  readFile,
  readdir,
  readlink,
  rm,
  symlink,
  writeFile,
  lstat,
} from 'node:fs/promises'

import { tmpdir } from 'node:os'
import { basename, dirname, join } from 'node:path'

import {
  replaceDirectoryContents,
} from '../lib/github-updater.js'

async function createFixture() {
  const root = await mkdtemp(
    join(tmpdir(), 'dsh-ae136-test-'),
  )

  const parent = join(root, 'install')
  const destDir = join(parent, 'package')
  const srcDir = join(root, 'source')

  await mkdir(destDir, { recursive: true })
  await mkdir(srcDir, { recursive: true })

  return {
    root,
    parent,
    destDir,
    srcDir,
  }
}

async function cleanup(fixture) {
  await rm(fixture.root, {
    recursive: true,
    force: true,
  })
}

async function listTrash(parent) {
  const entries = await readdir(parent)

  return entries.filter(name =>
    name.startsWith('.dsh-ultimate-update-old-'),
  )
}

async function assertNoTrash(parent) {
  assert.deepEqual(
    await listTrash(parent),
    [],
    'replacement must not leave a sibling trash directory',
  )
}

async function writeText(file, content) {
  await mkdir(dirname(file), { recursive: true })
  await writeFile(file, content, 'utf8')
}

function makeExdevRename(recordedDestinations = []) {
  return async (src, dst) => {
    recordedDestinations.push(dst)

    const error = new Error('Simulated cross-device rename')
    error.code = 'EXDEV'
    throw error
  }
}

test('AE136: EXDEV move-out uses copy fallback and completes replacement', async () => {
  const fixture = await createFixture()

  try {
    const { parent, destDir, srcDir } = fixture

    // Existing installation contents.
    await writeText(join(destDir, 'README.md'), 'old readme')
    await writeText(join(destDir, 'obsolete.txt'), 'obsolete')

    await writeText(
      join(destDir, 'assets', 'old.txt'),
      'old asset',
    )

    // Preserved dependency directory.
    await writeText(
      join(destDir, 'node_modules', 'keep.txt'),
      'preserved dependency',
    )

    // New package contents.
    await writeText(join(srcDir, 'README.md'), 'new readme')

    await writeText(
      join(srcDir, 'assets', 'new.txt'),
      'new asset',
    )

    const recordedDestinations = []

    await replaceDirectoryContents(srcDir, destDir, {
      preserve: new Set(['node_modules', '.git']),
      renameImpl: makeExdevRename(recordedDestinations),
    })

    assert.equal(
      await readFile(join(destDir, 'README.md'), 'utf8'),
      'new readme',
    )

    assert.equal(
      await readFile(
        join(destDir, 'assets', 'new.txt'),
        'utf8',
      ),
      'new asset',
    )

    await assert.rejects(
      readFile(join(destDir, 'obsolete.txt'), 'utf8'),
      { code: 'ENOENT' },
    )

    await assert.rejects(
      readFile(join(destDir, 'assets', 'old.txt'), 'utf8'),
      { code: 'ENOENT' },
    )

    assert.equal(
      await readFile(
        join(destDir, 'node_modules', 'keep.txt'),
        'utf8',
      ),
      'preserved dependency',
    )

    assert.ok(
      recordedDestinations.length > 0,
      'EXDEV rename simulation should have been exercised',
    )

    // The staging directory must be a sibling of destDir,
    // not a directory under os.tmpdir().
    for (const destination of recordedDestinations) {
      const trashDir = dirname(destination)

      assert.match(
        basename(trashDir),
        /^\.dsh-ultimate-update-old-/,
      )

      assert.equal(
        dirname(trashDir),
        parent,
        'trash directory must be beside destDir',
      )
    }

    await assertNoTrash(parent)
  } finally {
    await cleanup(fixture)
  }
})

test('AE136: EXDEV rollback restores original files, directories and dangling symlinks', async () => {
  const fixture = await createFixture()

  try {
    const { parent, destDir, srcDir } = fixture

    await writeText(join(destDir, 'README.md'), 'original readme')
    await writeText(join(destDir, 'keep.txt'), 'original keep')

    await writeText(
      join(destDir, 'nested', 'original.txt'),
      'original nested content',
    )

    // A dangling symbolic link must be moved as a link, not followed.
    const danglingTarget = './target-that-does-not-exist'

    await symlink(
      danglingTarget,
      join(destDir, 'dangling-link'),
    )

    // Trigger the copy-in failure deterministically:
    // move-out completes first, then readdir(srcDir) fails because
    // srcDir does not exist.
    await rm(srcDir, {
      recursive: true,
      force: true,
    })

    let renameCalls = 0

    const renameImpl = async () => {
      renameCalls++

      const error = new Error('Simulated EXDEV')
      error.code = 'EXDEV'
      throw error
    }

    await assert.rejects(
      replaceDirectoryContents(srcDir, destDir, {
        preserve: new Set(),
        renameImpl,
      }),
      error => {
        assert.equal(error.code, 'ENOENT')
        return true
      },
    )

    assert.ok(
      renameCalls >= 2,
      'EXDEV must be exercised during move-out and rollback',
    )

    // Original file contents restored.
    assert.equal(
      await readFile(join(destDir, 'README.md'), 'utf8'),
      'original readme',
    )

    assert.equal(
      await readFile(join(destDir, 'keep.txt'), 'utf8'),
      'original keep',
    )

    // Original directory structure restored.
    assert.equal(
      await readFile(
        join(destDir, 'nested', 'original.txt'),
        'utf8',
      ),
      'original nested content',
    )

    // The dangling symlink itself must survive the round trip.
    const linkPath = join(destDir, 'dangling-link')
    const linkInfo = await lstat(linkPath)

    assert.equal(
      linkInfo.isSymbolicLink(),
      true,
      'restored entry must remain a symbolic link',
    )

    assert.equal(
      await readlink(linkPath),
      danglingTarget,
      'symbolic link target must be preserved',
    )

    // It must still be dangling, not replaced by a copied target.
    await assert.rejects(
      readFile(linkPath, 'utf8'),
      { code: 'ENOENT' },
    )

    await assertNoTrash(parent)
  } finally {
    await cleanup(fixture)
  }
})

test('AE136: EXDEV move preserves a valid symlink without following it', async () => {
  const fixture = await createFixture()

  try {
    const { parent, destDir, srcDir } = fixture

    await writeText(join(destDir, 'target.txt'), 'target content')

    await symlink(
      './target.txt',
      join(destDir, 'relative-link'),
    )

    // Force a rollback after the move-out so we can inspect the
    // symbolic link after an EXDEV round trip.
    await rm(srcDir, {
      recursive: true,
      force: true,
    })

    await assert.rejects(
      replaceDirectoryContents(srcDir, destDir, {
        preserve: new Set(),
        renameImpl: makeExdevRename(),
      }),
      { code: 'ENOENT' },
    )

    const linkPath = join(destDir, 'relative-link')
    const info = await lstat(linkPath)

    assert.equal(info.isSymbolicLink(), true)
    assert.equal(await readlink(linkPath), './target.txt')

    assert.equal(
      await readFile(linkPath, 'utf8'),
      'target content',
      'the restored link must still resolve to its original target',
    )

    await assertNoTrash(parent)
  } finally {
    await cleanup(fixture)
  }
})

test('AE136: non-EXDEV rename errors propagate without copy fallback', async () => {
  const fixture = await createFixture()

  try {
    const { parent, destDir, srcDir } = fixture

    await writeText(join(destDir, 'README.md'), 'original')
    await writeText(join(srcDir, 'README.md'), 'replacement')

    let renameCalls = 0

    const renameImpl = async () => {
      renameCalls++

      const error = new Error('Permission denied')
      error.code = 'EACCES'
      throw error
    }

    await assert.rejects(
      replaceDirectoryContents(srcDir, destDir, {
        preserve: new Set(),
        renameImpl,
      }),
      error => {
        assert.equal(error.code, 'EACCES')
        assert.equal(error.message, 'Permission denied')
        return true
      },
    )

    assert.equal(
      renameCalls,
      1,
      'non-EXDEV rename errors must not trigger a copy fallback or retry',
    )

    assert.equal(
      await readFile(join(destDir, 'README.md'), 'utf8'),
      'original',
      'destination must remain unchanged',
    )

    await assertNoTrash(parent)
  } finally {
    await cleanup(fixture)
  }
})

test('AE136: normal same-filesystem rename path still works', async () => {
  const fixture = await createFixture()

  try {
    const { parent, destDir, srcDir } = fixture

    await writeText(join(destDir, 'old.txt'), 'old content')

    await writeText(
      join(destDir, 'old-dir', 'nested.txt'),
      'old nested content',
    )

    await writeText(join(srcDir, 'new.txt'), 'new content')

    await replaceDirectoryContents(srcDir, destDir, {
      preserve: new Set(),
    })

    assert.equal(
      await readFile(join(destDir, 'new.txt'), 'utf8'),
      'new content',
    )

    await assert.rejects(
      readFile(join(destDir, 'old.txt'), 'utf8'),
      { code: 'ENOENT' },
    )

    await assert.rejects(
      readFile(join(destDir, 'old-dir', 'nested.txt'), 'utf8'),
      { code: 'ENOENT' },
    )

    await assertNoTrash(parent)
  } finally {
    await cleanup(fixture)
  }
})

test('AE136: successful EXDEV replacement leaves no sibling trash directory', async () => {
  const fixture = await createFixture()

  try {
    const { parent, destDir, srcDir } = fixture

    await writeText(join(destDir, 'old.txt'), 'old')
    await writeText(join(srcDir, 'new.txt'), 'new')

    await replaceDirectoryContents(srcDir, destDir, {
      preserve: new Set(),
      renameImpl: makeExdevRename(),
    })

    assert.equal(
      await readFile(join(destDir, 'new.txt'), 'utf8'),
      'new',
    )

    await assertNoTrash(parent)
  } finally {
    await cleanup(fixture)
  }
})

test('AE136: failed replacement leaves no sibling trash directory', async () => {
  const fixture = await createFixture()

  try {
    const { parent, destDir, srcDir } = fixture

    await writeText(join(destDir, 'original.txt'), 'original')

    await rm(srcDir, {
      recursive: true,
      force: true,
    })

    await assert.rejects(
      replaceDirectoryContents(srcDir, destDir, {
        preserve: new Set(),
        renameImpl: makeExdevRename(),
      }),
      { code: 'ENOENT' },
    )

    assert.equal(
      await readFile(join(destDir, 'original.txt'), 'utf8'),
      'original',
    )

    await assertNoTrash(parent)
  } finally {
    await cleanup(fixture)
  }
})
