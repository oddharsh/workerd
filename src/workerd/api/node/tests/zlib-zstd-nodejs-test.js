// Copyright (c) 2026 Cloudflare, Inc.
// Licensed under the Apache 2.0 license found in the LICENSE file or at:
//     https://opensource.org/licenses/Apache-2.0
import assert from 'node:assert';
import { Buffer } from 'node:buffer';
import zlib from 'node:zlib';

// Basic sync compress/decompress test
export const zstdBasicSyncTest = {
  test() {
    const input = Buffer.from('Hello, Zstd compression!');
    const compressed = zlib.zstdCompressSync(input);
    assert(Buffer.isBuffer(compressed), 'Compressed output should be a buffer');
    assert(compressed.length > 0, 'Compressed output should not be empty');

    const decompressed = zlib.zstdDecompressSync(compressed);
    assert(
      Buffer.isBuffer(decompressed),
      'Decompressed output should be a buffer'
    );
    assert.strictEqual(
      decompressed.toString(),
      input.toString(),
      'Round-trip should match'
    );
  },
};

// Basic async compress/decompress test
export const zstdBasicAsyncTest = {
  async test() {
    const input = Buffer.from('Hello, async Zstd compression!');

    const {
      promise: compressPromise,
      resolve: compressResolve,
      reject: compressReject,
    } = Promise.withResolvers();
    zlib.zstdCompress(input, (err, res) => {
      if (err) compressReject(err);
      else compressResolve(res);
    });
    const compressed = await compressPromise;

    assert(Buffer.isBuffer(compressed), 'Compressed output should be a buffer');
    assert(compressed.length > 0, 'Compressed output should not be empty');

    const {
      promise: decompressPromise,
      resolve: decompressResolve,
      reject: decompressReject,
    } = Promise.withResolvers();
    zlib.zstdDecompress(compressed, (err, res) => {
      if (err) decompressReject(err);
      else decompressResolve(res);
    });
    const decompressed = await decompressPromise;

    assert(
      Buffer.isBuffer(decompressed),
      'Decompressed output should be a buffer'
    );
    assert.strictEqual(
      decompressed.toString(),
      input.toString(),
      'Round-trip should match'
    );
  },
};

// Test with string input
export const zstdStringInputTest = {
  test() {
    const input = 'This is a string input for Zstd compression';
    const compressed = zlib.zstdCompressSync(input);
    const decompressed = zlib.zstdDecompressSync(compressed);
    assert.strictEqual(
      decompressed.toString(),
      input,
      'String input round-trip should match'
    );
  },
};

// Test with larger data
export const zstdLargeDataTest = {
  test() {
    // Create a 100KB buffer with repetitive content (compresses well)
    const input = Buffer.alloc(100 * 1024);
    for (let i = 0; i < input.length; i++) {
      input[i] = i % 256;
    }

    const compressed = zlib.zstdCompressSync(input);
    assert(
      compressed.length < input.length,
      'Compressed should be smaller than input'
    );

    const decompressed = zlib.zstdDecompressSync(compressed);
    assert(input.equals(decompressed), 'Large data round-trip should match');
  },
};

// Test with different compression levels
export const zstdCompressionLevelsTest = {
  test() {
    const input = Buffer.from(
      'Test data for compression level testing'.repeat(100)
    );

    // Test compression level 1 (fastest)
    const compressedFast = zlib.zstdCompressSync(input, {
      params: { [zlib.constants.ZSTD_c_compressionLevel]: 1 },
    });

    // Test compression level 19 (best compression)
    const compressedBest = zlib.zstdCompressSync(input, {
      params: { [zlib.constants.ZSTD_c_compressionLevel]: 19 },
    });

    // Both should decompress correctly
    const decompressedFast = zlib.zstdDecompressSync(compressedFast);
    const decompressedBest = zlib.zstdDecompressSync(compressedBest);

    assert(
      input.equals(decompressedFast),
      'Fast compression should decompress correctly'
    );
    assert(
      input.equals(decompressedBest),
      'Best compression should decompress correctly'
    );

    // Higher compression level should typically produce smaller output
    assert(
      compressedBest.length <= compressedFast.length,
      'Higher compression level should produce smaller or equal output'
    );
  },
};

// Test with default compression level
export const zstdDefaultCompressionTest = {
  test() {
    const input = Buffer.from('Testing default compression level');
    const compressed = zlib.zstdCompressSync(input);
    const decompressed = zlib.zstdDecompressSync(compressed);
    assert.strictEqual(
      decompressed.toString(),
      input.toString(),
      'Default compression should work'
    );
  },
};

// Test stream API
export const zstdStreamTest = {
  async test() {
    const input = Buffer.from('Stream compression test data'.repeat(50));

    // Create compress stream
    const compress = zlib.createZstdCompress();
    const decompress = zlib.createZstdDecompress();

    const chunks = [];

    // Pipe through compress
    compress.on('data', (chunk) => chunks.push(chunk));

    await new Promise((resolve, reject) => {
      compress.on('end', resolve);
      compress.on('error', reject);
      compress.end(input);
    });

    const compressed = Buffer.concat(chunks);
    assert(compressed.length > 0, 'Stream should produce output');

    // Decompress
    const decompressedChunks = [];
    decompress.on('data', (chunk) => decompressedChunks.push(chunk));

    await new Promise((resolve, reject) => {
      decompress.on('end', resolve);
      decompress.on('error', reject);
      decompress.end(compressed);
    });

    const decompressed = Buffer.concat(decompressedChunks);
    assert(input.equals(decompressed), 'Stream round-trip should match');
  },
};

// Test empty input
export const zstdEmptyInputTest = {
  test() {
    const input = Buffer.alloc(0);
    const compressed = zlib.zstdCompressSync(input);
    const decompressed = zlib.zstdDecompressSync(compressed);
    assert.strictEqual(
      decompressed.length,
      0,
      'Empty input should produce empty output'
    );
  },
};

// Test invalid compressed data
export const zstdInvalidDataTest = {
  test() {
    const invalidData = Buffer.from('This is not valid zstd compressed data');
    assert.throws(
      () => zlib.zstdDecompressSync(invalidData),
      /Zstd decompression failed/,
      'Should throw on invalid compressed data'
    );
  },
};

// Test chunkSize option
export const zstdChunkSizeTest = {
  test() {
    const input = Buffer.from('Testing chunk size option'.repeat(100));
    const compressed = zlib.zstdCompressSync(input, { chunkSize: 1024 });
    const decompressed = zlib.zstdDecompressSync(compressed, {
      chunkSize: 1024,
    });
    assert(
      input.equals(decompressed),
      'Custom chunkSize should work correctly'
    );
  },
};

// Test maxOutputLength option
export const zstdMaxOutputLengthTest = {
  test() {
    const input = Buffer.from('A'.repeat(1000));
    const compressed = zlib.zstdCompressSync(input);

    // Try to decompress with a maxOutputLength that's too small
    assert.throws(
      () => zlib.zstdDecompressSync(compressed, { maxOutputLength: 10 }),
      {
        name: 'RangeError',
        code: 'ERR_BUFFER_TOO_LARGE',
        message: 'Cannot create a Buffer larger than 10 bytes',
      },
      'Should throw when maxOutputLength is exceeded'
    );
  },
};

// Test callback error handling
export const zstdCallbackErrorTest = {
  async test() {
    const invalidData = Buffer.from('invalid zstd data');

    const { promise, resolve, reject } = Promise.withResolvers();
    zlib.zstdDecompress(invalidData, (err, res) => {
      if (err) reject(err);
      else resolve(res);
    });

    try {
      await promise;
      assert.fail('Should have thrown');
    } catch (err) {
      assert(err instanceof Error, 'Should receive an error');
    }
  },
};

// Test with params for strategy
export const zstdStrategyTest = {
  test() {
    const input = Buffer.from('Testing compression strategy'.repeat(50));

    // Test with ZSTD_fast strategy
    const compressedFast = zlib.zstdCompressSync(input, {
      params: {
        [zlib.constants.ZSTD_c_strategy]: zlib.constants.ZSTD_fast,
      },
    });

    const decompressed = zlib.zstdDecompressSync(compressedFast);
    assert(input.equals(decompressed), 'Strategy option should work correctly');
  },
};

// Test with info option
export const zstdInfoOptionTest = {
  test() {
    const input = Buffer.from('Testing info option');
    const result = zlib.zstdCompressSync(input, { info: true });

    // When info is true, result should be an object with buffer and engine properties
    assert(
      typeof result === 'object',
      'Result should be an object when info is true'
    );
    assert(result.buffer, 'Result should have a buffer property');
    assert(result.engine, 'Result should have an engine property');
  },
};

// Test classes are exported
export const zstdClassesExportedTest = {
  test() {
    assert.strictEqual(
      typeof zlib.ZstdCompress,
      'function',
      'ZstdCompress should be exported'
    );
    assert.strictEqual(
      typeof zlib.ZstdDecompress,
      'function',
      'ZstdDecompress should be exported'
    );
    assert.strictEqual(
      typeof zlib.createZstdCompress,
      'function',
      'createZstdCompress should be exported'
    );
    assert.strictEqual(
      typeof zlib.createZstdDecompress,
      'function',
      'createZstdDecompress should be exported'
    );
  },
};

// Test sync functions are exported
export const zstdSyncFunctionsExportedTest = {
  test() {
    assert.strictEqual(
      typeof zlib.zstdCompressSync,
      'function',
      'zstdCompressSync should be exported'
    );
    assert.strictEqual(
      typeof zlib.zstdDecompressSync,
      'function',
      'zstdDecompressSync should be exported'
    );
    assert.strictEqual(
      typeof zlib.zstdCompress,
      'function',
      'zstdCompress should be exported'
    );
    assert.strictEqual(
      typeof zlib.zstdDecompress,
      'function',
      'zstdDecompress should be exported'
    );
  },
};

// Test sync decompression of truncated compressed data (EOF mid-frame)
export const zstdTruncatedSyncTest = {
  test() {
    const input = Buffer.from('Hello, Zstd truncation test!'.repeat(100));
    const compressed = zlib.zstdCompressSync(input);

    // Cut the compressed data in half
    const truncated = compressed.subarray(0, Math.floor(compressed.length / 2));
    assert.throws(
      () => zlib.zstdDecompressSync(truncated),
      (err) => err instanceof Error,
      'Should throw on truncated compressed data'
    );
  },
};

// Test async decompression of truncated compressed data
export const zstdTruncatedAsyncTest = {
  async test() {
    const input = Buffer.from('Hello, Zstd truncation test!'.repeat(100));
    const compressed = zlib.zstdCompressSync(input);
    const truncated = compressed.subarray(0, Math.floor(compressed.length / 2));

    const { promise, resolve, reject } = Promise.withResolvers();
    zlib.zstdDecompress(truncated, (err, res) => {
      if (err) reject(err);
      else resolve(res);
    });

    try {
      await promise;
      assert.fail('Should have thrown on truncated data');
    } catch (err) {
      assert(
        err instanceof Error,
        'Should receive an error for truncated data'
      );
    }
  },
};

// Test stream decompression of truncated compressed data
export const zstdTruncatedStreamTest = {
  async test() {
    const input = Buffer.from('Stream truncation test data'.repeat(100));
    const compressed = zlib.zstdCompressSync(input);
    const truncated = compressed.subarray(0, Math.floor(compressed.length / 2));

    const decompress = zlib.createZstdDecompress();

    let errored = false;
    decompress.on('error', () => {
      errored = true;
    });

    decompress.end(truncated);
    try {
      for await (const _chunk of decompress) {
        // consume chunks
      }
    } catch {
      errored = true;
    }

    assert(errored, 'Stream should error on truncated compressed data');
  },
};

// Test stream decompression with large output and small chunkSize to exercise
// the processCallback recursion path; verify we don't get a stack overflow.
export const zstdStreamLargeDecompressTest = {
  async test() {
    // 1MB of compressible data — compresses small, decompresses large.
    // With chunkSize=64, this requires ~16,000 output chunks, which triggers
    // deep recursion in processCallback if the callback is synchronous.
    const input = Buffer.alloc(1024 * 1024, 'A');
    const compressed = zlib.zstdCompressSync(input);

    const decompress = zlib.createZstdDecompress({ chunkSize: 64 });
    let totalBytes = 0;

    decompress.end(compressed);
    for await (const chunk of decompress) {
      totalBytes += chunk.length;
    }

    assert.strictEqual(
      totalBytes,
      input.length,
      `Decompressed size should be ${input.length}, got ${totalBytes}`
    );
  },
};

function xorshiftBytes(length) {
  const bytes = Buffer.allocUnsafe(length);
  let x = length;
  for (let i = 0; i < length; i++) {
    x ^= x << 13;
    x ^= x >>> 17;
    x ^= x << 5;
    bytes[i] = x & 0x7f;
  }
  return bytes;
}

// Writes each chunk to the stream, ends it and returns everything it outputs.
async function collectStream(stream, chunks) {
  const output = [];
  stream.on('data', (chunk) => output.push(chunk));
  const { promise, resolve, reject } = Promise.withResolvers();
  stream.on('end', resolve);
  stream.on('error', reject);
  for (const chunk of chunks) stream.write(chunk);
  stream.end();
  await promise;
  return Buffer.concat(output);
}

function zstdCompressStreaming(input, options, writeSize) {
  const chunks = [];
  for (let offset = 0; offset < input.length; offset += writeSize) {
    chunks.push(input.subarray(offset, offset + writeSize));
  }
  return collectStream(zlib.createZstdCompress(options), chunks);
}

export const zstdStreamFinalFlushOverflowsChunkTest = {
  async test() {
    const input = xorshiftBytes(200_000);
    const compressed = await zstdCompressStreaming(
      input,
      { chunkSize: 1024 },
      64 * 1024
    );
    assert(compressed.length > 1024);
    assert(input.equals(zlib.zstdDecompressSync(compressed)));
  },
};

export const zstdStreamFinalFlushCrossesMiBChunkBoundaryTest = {
  async test() {
    const input = xorshiftBytes(1_250_000);
    const compressed = await zstdCompressStreaming(
      input,
      {
        chunkSize: 1 << 20,
        params: { [zlib.constants.ZSTD_c_compressionLevel]: 1 },
      },
      64 * 1024
    );
    assert(compressed.length > 1 << 20);
    assert(input.equals(zlib.zstdDecompressSync(compressed)));
  },
};

export const zstdCompressSyncOutputLargerThanFirstBufferTest = {
  test() {
    for (const length of [100_000, 2_000_000]) {
      const input = xorshiftBytes(length);
      const compressed = zlib.zstdCompressSync(input);
      assert(compressed.length > 40 * 1024);
      assert(input.equals(zlib.zstdDecompressSync(compressed)));
    }
  },
};

export const zstdCompressCallbackOutputLargerThanFirstBufferTest = {
  async test() {
    for (const length of [100_000, 2_000_000]) {
      const input = xorshiftBytes(length);
      const { promise, resolve, reject } = Promise.withResolvers();
      zlib.zstdCompress(input, (err, res) => {
        if (err) reject(err);
        else resolve(res);
      });
      const compressed = await promise;
      assert(compressed.length > 40 * 1024);
      assert(input.equals(zlib.zstdDecompressSync(compressed)));
    }
  },
};

export const zstdCompressSyncMaxOutputLengthTest = {
  test() {
    assert.throws(
      () =>
        zlib.zstdCompressSync(xorshiftBytes(200_000), {
          maxOutputLength: 64 * 1024,
        }),
      {
        name: 'RangeError',
        code: 'ERR_BUFFER_TOO_LARGE',
        message: /^Cannot create a Buffer larger than \d+ bytes$/,
      }
    );
  },
};

export const zstdCompressSyncMaxOutputLengthAtBufferBoundaryTest = {
  test() {
    const syncFirstBufferSize = 40 * 1024;
    assert.throws(
      () =>
        zlib.zstdCompressSync(xorshiftBytes(200_000), {
          maxOutputLength: 2 * syncFirstBufferSize,
        }),
      {
        name: 'RangeError',
        code: 'ERR_BUFFER_TOO_LARGE',
        message: /^Cannot create a Buffer larger than \d+ bytes$/,
      }
    );
  },
};

// The sync output buffer starts at 40 KiB and doubles, so 1x, 2x and 4x fill it exactly.
export const zstdDecompressSyncOutputFillsBufferTest = {
  async test() {
    const syncFirstBufferSize = 40 * 1024;
    for (const multiple of [1, 2, 3, 4]) {
      for (const delta of [-1, 0, 1]) {
        const size = multiple * syncFirstBufferSize + delta;
        const input = xorshiftBytes(size);
        const compressed = zlib.zstdCompressSync(input);
        assert(
          input.equals(zlib.zstdDecompressSync(compressed)),
          `size ${size}`
        );

        const { promise, resolve, reject } = Promise.withResolvers();
        zlib.zstdDecompress(compressed, (err, res) => {
          if (err) reject(err);
          else resolve(res);
        });
        assert(input.equals(await promise), `size ${size}`);
      }
    }
  },
};

function zstdDecompressCallback(input, options = {}) {
  const { promise, resolve, reject } = Promise.withResolvers();
  zlib.zstdDecompress(input, options, (err, res) => {
    if (err) reject(err);
    else resolve(res);
  });
  return promise;
}

function zstdDecompressStreaming(chunks) {
  return collectStream(zlib.createZstdDecompress(), chunks);
}

// Decodes the input with zstdDecompressSync, zstdDecompress and a single stream write.
async function zstdDecompressAllWays(input) {
  return [
    zlib.zstdDecompressSync(input),
    await zstdDecompressCallback(input),
    await zstdDecompressStreaming([input]),
  ];
}

function skippableFrame(contentLength) {
  const frame = Buffer.alloc(8 + contentLength, 0xab);
  frame.writeUInt32LE(0x184d2a53, 0);
  frame.writeUInt32LE(contentLength, 4);
  return frame;
}

// Node decodes every frame of concatenated input, skipping skippable frames.
export const zstdDecompressConcatenatedFramesTest = {
  async test() {
    const parts = [
      xorshiftBytes(1000),
      xorshiftBytes(50_000),
      xorshiftBytes(7),
    ];
    const frames = parts.map((part) => zlib.zstdCompressSync(part));
    const cases = [
      [frames.slice(0, 2), parts.slice(0, 2)],
      [frames, parts],
      [[skippableFrame(16), frames[0]], [parts[0]]],
      [[frames[0], skippableFrame(0), frames[1]], parts.slice(0, 2)],
      [[frames[0], skippableFrame(16)], [parts[0]]],
    ];
    for (const [inputs, outputs] of cases) {
      const input = Buffer.concat(inputs);
      const expected = Buffer.concat(outputs);
      for (const output of await zstdDecompressAllWays(input)) {
        assert(expected.equals(output));
      }
    }
  },
};

export const zstdDecompressStreamFrameSplitAcrossWritesTest = {
  async test() {
    const parts = [xorshiftBytes(1000), xorshiftBytes(2000)];
    const first = zlib.zstdCompressSync(parts[0]);
    const input = Buffer.concat([first, zlib.zstdCompressSync(parts[1])]);
    const expected = Buffer.concat(parts);
    for (let offset = 1; offset <= 8; offset++) {
      const cut = first.length + offset;
      const output = await zstdDecompressStreaming([
        input.subarray(0, cut),
        input.subarray(cut),
      ]);
      assert(expected.equals(output), `offset ${offset}`);
    }
  },
};

// Like Node without rejectGarbageAfterEnd, input after the last frame that doesn't start another
// frame is ignored.
export const zstdDecompressTrailingJunkTest = {
  async test() {
    const part = xorshiftBytes(1000);
    const frame = zlib.zstdCompressSync(part);
    for (const junk of ['j', 'junk', 'not a zstd frame']) {
      const input = Buffer.concat([frame, Buffer.from(junk)]);
      for (const output of await zstdDecompressAllWays(input)) {
        assert(part.equals(output), junk);
      }
    }
  },
};

export const zstdDecompressTruncatedSecondFrameTest = {
  async test() {
    const frames = [xorshiftBytes(1000), xorshiftBytes(2000)].map((part) =>
      zlib.zstdCompressSync(part)
    );
    const second = frames[1].subarray(0, frames[1].length - 4);
    const input = Buffer.concat([frames[0], second]);
    assert.throws(
      () => zlib.zstdDecompressSync(input),
      /unexpected end of file/
    );
    await assert.rejects(
      zstdDecompressCallback(input),
      /unexpected end of file/
    );
    await assert.rejects(
      zstdDecompressStreaming([input]),
      /unexpected end of file/
    );
  },
};

export const zstdDecompressMaxOutputLengthAcrossFramesTest = {
  test() {
    const parts = [xorshiftBytes(1000), xorshiftBytes(2000)];
    const input = Buffer.concat(
      parts.map((part) => zlib.zstdCompressSync(part))
    );
    assert.throws(
      () => zlib.zstdDecompressSync(input, { maxOutputLength: 1000 }),
      { name: 'RangeError' }
    );
    assert(
      Buffer.concat(parts).equals(
        zlib.zstdDecompressSync(input, { maxOutputLength: 3000 })
      )
// The dictionary tests below share this pair. `input` repeats phrases that appear in
// `dictionary`, so a dictionary-aware encoder can reference them instead of emitting them,
// which is what makes the size assertions meaningful.
const DICTIONARY = Buffer.from(
  'Lorem ipsum dolor sit amet, consectetur adipiscing elit. ' +
    'Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. ' +
    'Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris.'
);

const DICT_INPUT =
  'Lorem ipsum dolor sit amet, consectetur adipiscing elit. ' +
  'Lorem ipsum dolor sit amet, consectetur adipiscing elit. ' +
  'Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. ' +
  'Duis aute irure dolor in reprehenderit in voluptate velit esse cillum.';

// A dictionary must shrink the output and must round-trip.
export const zstdDictionarySyncTest = {
  test() {
    const input = Buffer.from(DICT_INPUT);
    const plain = zlib.zstdCompressSync(input);
    const withDict = zlib.zstdCompressSync(input, { dictionary: DICTIONARY });

    assert(
      withDict.length < plain.length,
      `Dictionary should shrink the output, got ${withDict.length} with and ` +
        `${plain.length} without`
    );

    const decompressed = zlib.zstdDecompressSync(withDict, {
      dictionary: DICTIONARY,
    });
    assert.strictEqual(
      decompressed.toString(),
      input.toString(),
      'Dictionary round-trip should match'
    );
  },
};

// Ignored input after a frame doesn't count against maxOutputLength, even when the frame fills it.
export const zstdDecompressMaxOutputLengthFilledBeforeIgnoredInputTest = {
  test() {
    const part = xorshiftBytes(1000);
    const frame = zlib.zstdCompressSync(part);
    for (const after of [
      Buffer.from('junk'),
      Buffer.from([0x28, 0xb5]),
      skippableFrame(16),
    ]) {
      const input = Buffer.concat([frame, after]);
      assert(
        part.equals(zlib.zstdDecompressSync(input, { maxOutputLength: 1000 })),
        after.toString('hex')
// Compressing a buffer against itself is the sharpest form of the size check: every byte of
// the input is already in the dictionary, so the frame collapses to a few bytes. This is the
// feature-detect that a caller has to resort to when the option is silently dropped.
export const zstdDictionaryCollapseTest = {
  test() {
    const input = Buffer.from(
      'the quick brown fox jumps over the lazy dog '.repeat(200)
    );
    const params = { [zlib.constants.ZSTD_c_compressionLevel]: 19 };

    const none = zlib.zstdCompressSync(input, { params });
    const good = zlib.zstdCompressSync(input, { dictionary: input, params });

    assert(
      good.length < none.length / 2,
      `Self-dictionary should collapse the frame, got ${good.length} against ${none.length}`
    );

    // Parameters are applied after the dictionary is loaded, so this also proves the
    // compression level still reaches the encoder.
    const level1 = zlib.zstdCompressSync(input, {
      dictionary: input,
      params: { [zlib.constants.ZSTD_c_compressionLevel]: 1 },
    });
    assert.strictEqual(
      zlib.zstdDecompressSync(good, { dictionary: input }).toString(),
      input.toString(),
      'Self-dictionary round-trip should match'
    );
    assert.strictEqual(
      zlib.zstdDecompressSync(level1, { dictionary: input }).toString(),
      input.toString(),
      'Self-dictionary round-trip at level 1 should match'
    );
  },
};

// Buffer, TypedArray, DataView and ArrayBuffer all name the same bytes and must behave
// identically. Mirrors Node's test/parallel/test-zlib-zstd-dictionary.js.
export const zstdDictionaryTypesTest = {
  test() {
    const input = Buffer.from(DICT_INPUT);
    const baseline = zlib.zstdCompressSync(input, {
      dictionary: DICTIONARY,
    }).length;

    const arrayBuffer = DICTIONARY.buffer.slice(
      DICTIONARY.byteOffset,
      DICTIONARY.byteOffset + DICTIONARY.byteLength
    );
    const uint8 = new Uint8Array(arrayBuffer);
    const dataView = new DataView(arrayBuffer);

    for (const dictionary of [arrayBuffer, uint8, dataView]) {
      const compressed = zlib.zstdCompressSync(input, { dictionary });
      assert.strictEqual(
        compressed.length,
        baseline,
        'Every dictionary representation should compress identically'
      );
      assert.strictEqual(
        zlib.zstdDecompressSync(compressed, { dictionary }).toString(),
        input.toString(),
        'Every dictionary representation should decompress identically'
      );
    }
  },
};

// Node throws "unexpected end of file" here. workerd has always returned an empty buffer, and
// decoding several frames doesn't change that.
export const zstdDecompressEmptyInputTest = {
  test() {
    assert.strictEqual(zlib.zstdDecompressSync(Buffer.alloc(0)).length, 0);
  },
};

// A maxOutputLength the output fits in, but that leaves less than the 40 KiB the sync output
// buffer grows by, is enough.
export const zstdMaxOutputLengthAfterBufferGrowthTest = {
  test() {
    for (const size of [40961, 50000, 100000, 200000]) {
      const original = xorshiftBytes(size);
      const compressed = zlib.zstdCompressSync(original);
      for (const maxOutputLength of [size, size + 1, size + 20000]) {
        assert(
          original.equals(
            zlib.zstdDecompressSync(compressed, { maxOutputLength })
          ),
          `${size} bytes, maxOutputLength ${maxOutputLength}`
        );
      }
      assert.throws(
        () =>
          zlib.zstdDecompressSync(compressed, { maxOutputLength: size - 1 }),
        { name: 'RangeError', code: 'ERR_BUFFER_TOO_LARGE' }
      );
    }
  },
};

// Bytes that zstd cannot compress, so it stores them in raw blocks.
function incompressibleBytes(length) {
  const bytes = Buffer.allocUnsafe(length);
  let x = 0x9e3779b9;
  for (let i = 0; i < length; i++) {
    x ^= x << 13;
    x ^= x >>> 17;
    x ^= x << 5;
    bytes[i] = x & 0xff;
  }
  return bytes;
}

// When a frame ends exactly at the end of an output buffer, nothing follows it: in particular not
// the empty frame that a further ZSTD_e_end call would write. The sync output buffer starts at
// 40 KiB, and the stream's chunkSize defaults to 16 KiB.
export const zstdCompressFrameEndsAtOutputBufferEndTest = {
  async test() {
    // With a checksum, a frame holding 256 to 65791 incompressible bytes is 14 bytes longer than
    // its input: a 7-byte frame header, a 3-byte block header and a 4-byte checksum.
    const options = {
      params: {
        [zlib.constants.ZSTD_c_compressionLevel]: 1,
        [zlib.constants.ZSTD_c_checksumFlag]: 1,
      },
    };
    for (const frameSize of [16 * 1024, 32 * 1024, 40 * 1024]) {
      const input = incompressibleBytes(frameSize - 14);

      const sync = zlib.zstdCompressSync(input, options);
      assert.strictEqual(sync.length, frameSize, `sync, ${frameSize}`);
      assert(input.equals(zlib.zstdDecompressSync(sync)));

      const info = zlib.zstdCompressSync(input, { ...options, info: true });
      assert.strictEqual(info.buffer.length, frameSize, `info, ${frameSize}`);

      const { promise, resolve, reject } = Promise.withResolvers();
      zlib.zstdCompress(input, options, (err, res) => {
        if (err) reject(err);
        else resolve(res);
      });
      assert.strictEqual(
        (await promise).length,
        frameSize,
        `callback, ${frameSize}`
      );

      // A stream doesn't know its input size up front, so its frame header leaves out the content
      // size, which takes 2 bytes here, and has a 1-byte window descriptor instead.
      const streamInput = incompressibleBytes(frameSize - 13);
      const streamed = await zstdCompressStreaming(
        streamInput,
        options,
        streamInput.length
      );
      assert.strictEqual(streamed.length, frameSize, `stream, ${frameSize}`);
      assert(streamInput.equals(zlib.zstdDecompressSync(streamed)));
    }
// Node ignores a dictionary that is neither an ArrayBufferView nor an ArrayBuffer rather
// than throwing, on both the fast path and the stream path.
export const zstdDictionaryIgnoredTypeTest = {
// A dictionary that is neither an ArrayBufferView nor an ArrayBuffer is a TypeError on every
// entry point, and the async functions throw rather than calling back. Mirrors Node's
// test/parallel/test-zlib-zstd-dictionary.js.
export const zstdDictionaryInvalidTypeTest = {
  test() {
    const input = Buffer.from(DICT_INPUT);
    const expected = { code: 'ERR_INVALID_ARG_TYPE', name: 'TypeError' };
    const mustNotCall = () => assert.fail('The callback should not be called');

    for (const dictionary of [null, 'string', 123, true, {}, [1, 2, 3]]) {
      const options = { dictionary };
      assert.throws(() => zlib.createZstdCompress(options), expected);
      assert.throws(() => zlib.createZstdDecompress(options), expected);
      assert.throws(() => zlib.zstdCompressSync(input, options), expected);
      assert.throws(() => zlib.zstdDecompressSync(input, options), expected);
      assert.throws(
        () => zlib.zstdCompressSync(input, { ...options, info: true }),
        expected
      );
      assert.throws(
        () => zlib.zstdCompress(input, options, mustNotCall),
        expected
      );
      assert.throws(
        () => zlib.zstdDecompress(input, options, mustNotCall),
        expected
      );
    }
  },
};

// A frame written with a dictionary cannot be read without it. The checksum is enabled so
// that the mismatch is always detected rather than left to chance.
export const zstdDictionaryMismatchTest = {
  test() {
    const input = Buffer.from(DICT_INPUT);
    const other = Buffer.from('completely unrelated filler bytes '.repeat(20));
    const compressed = zlib.zstdCompressSync(input, {
      dictionary: DICTIONARY,
      params: { [zlib.constants.ZSTD_c_checksumFlag]: 1 },
    });

    assert.throws(
      () => zlib.zstdDecompressSync(compressed),
      (err) => err instanceof Error,
      'Decompressing without the dictionary should fail'
    );
    assert.throws(
      () => zlib.zstdDecompressSync(compressed, { dictionary: other }),
      (err) => err instanceof Error,
      'Decompressing with the wrong dictionary should fail'
    );
  },
};

// The async convenience functions take the same option.
export const zstdDictionaryAsyncTest = {
  async test() {
    const input = Buffer.from(DICT_INPUT);

    const compressed = await new Promise((resolve, reject) => {
      zlib.zstdCompress(input, { dictionary: DICTIONARY }, (err, res) => {
        if (err) reject(err);
        else resolve(res);
      });
    });

    assert(
      compressed.length < zlib.zstdCompressSync(input).length,
      'Async compression should honour the dictionary'
    );

    const decompressed = await new Promise((resolve, reject) => {
      zlib.zstdDecompress(
        compressed,
        { dictionary: DICTIONARY },
        (err, res) => {
          if (err) reject(err);
          else resolve(res);
        }
      );
    });

    assert.strictEqual(
      decompressed.toString(),
      input.toString(),
      'Async dictionary round-trip should match'
    );
  },
};

// And so do the streams, where the dictionary reaches the context through initialize().
export const zstdDictionaryStreamTest = {
  async test() {
    const input = Buffer.from(DICT_INPUT);

    const compress = zlib.createZstdCompress({ dictionary: DICTIONARY });
    compress.end(input);
    const compressedChunks = [];
    for await (const chunk of compress) {
      compressedChunks.push(chunk);
    }
    const compressed = Buffer.concat(compressedChunks);

    assert(
      compressed.length < zlib.zstdCompressSync(input).length,
      'Stream compression should honour the dictionary'
    );

    const decompress = zlib.createZstdDecompress({ dictionary: DICTIONARY });
    decompress.end(compressed);
    const decompressedChunks = [];
    for await (const chunk of decompress) {
      decompressedChunks.push(chunk);
    }

    assert.strictEqual(
      Buffer.concat(decompressedChunks).toString(),
      input.toString(),
      'Stream dictionary round-trip should match'
    );
  },
};

// Every dictionary above is raw content. A trained dictionary is a different path through
// zstd: it starts with the dictionary magic, carries entropy tables, and gives the frame a
// dictionary ID. This one was trained with `zstd --train --maxdict=256` on 400 lines shaped
// like TRAINED_INPUT.
const TRAINED_DICTIONARY = Buffer.from(
  'N6Qw7PgzMzEZEOAKlQ7/////66r6nNxy7y2TZK30a621FgMDAAAAQ4n6AQAABAAA' +
    'gC1bQAgAAAAAAAAGAAAAiEgFCQEAGAAAAAAAAAAAAID1BQAAAAAAhK/FKg0AAAAA' +
    'AAAAAAAAAAAAAAEAAAAEAAAACAAAADEvaXRlbXMvMjYiLCJzdGF0dXMiOjIwMCwi' +
    'bXMiOjI0fQp7ImlkIjoyMDcsImxldmVsMS9pdGVtcy8xMyIsInN0YXR1cyI6MjAw' +
    'LCJtcyI6MTJ9CnsiaWQiOjEzNSwibGV2ZWwxL2l0ZW1zLzE4Iiwic3RhdHVzIjoy' +
    'MDAsIm1zIjo0Mn0KeyJpZA==',
  'base64'
);

const TRAINED_INPUT =
  '{"id":5,"level":"info","service":"api","route":"/v1/items/5","status":200,"ms":35}\n';

// The dictionary magic, then bytes that cannot parse as entropy tables.
const CORRUPT_TRAINED_DICTIONARY = Buffer.concat([
  Buffer.from([0x37, 0xa4, 0x30, 0xec]),
  Buffer.alloc(60, 0xff),
]);

export const zstdTrainedDictionaryTest = {
  async test() {
    const input = Buffer.from(TRAINED_INPUT);
    const dictionary = TRAINED_DICTIONARY;
    assert.strictEqual(dictionary.readUInt32LE(0), 0xec30a437);
    const dictID = dictionary.readUInt32LE(4);

    const plain = zlib.zstdCompressSync(input);
    const withDict = zlib.zstdCompressSync(input, { dictionary });
    assert(
      withDict.length < plain.length,
      `Trained dictionary should shrink the output, got ${withDict.length} with and ` +
        `${plain.length} without`
    );

    // Bits 0-1 of the frame header descriptor give the size of the dictionary ID field, and
    // 3 means four bytes. A raw-content dictionary would leave it at 0.
    assert.strictEqual(
      withDict[4] & 0b11,
      3,
      'Frame should carry a 4-byte dictionary ID'
    );
    assert.strictEqual(
      withDict.readUInt32LE(5),
      dictID,
      'Frame should name the trained dictionary'
    );

    assert.strictEqual(
      zlib.zstdDecompressSync(withDict, { dictionary }).toString(),
      TRAINED_INPUT
    );

    const decompress = zlib.createZstdDecompress({ dictionary });
    decompress.end(withDict);
    const chunks = [];
    for await (const chunk of decompress) {
      chunks.push(chunk);
    }
    assert.strictEqual(Buffer.concat(chunks).toString(), TRAINED_INPUT);

    // Because the frame names its dictionary, reading it without that dictionary is refused
    // outright, with no checksum needed. Compare zstdDictionaryMismatchTest.
    for (const options of [{}, { dictionary: DICTIONARY }]) {
      assert.throws(
        () => zlib.zstdDecompressSync(withDict, options),
        /Dictionary mismatch/,
        'A frame naming a dictionary should be refused without it'
      );
    }
  },
};

// The decoder parses a trained dictionary when it is loaded, so a corrupt one fails before
// any data is read. Node 26.13 throws the same error from every API, with no errno.
export const zstdCorruptDictionaryDecoderTest = {
  async test() {
    const frame = zlib.zstdCompressSync(Buffer.from(TRAINED_INPUT));
    const dictionary = CORRUPT_TRAINED_DICTIONARY;
    const expected = {
      name: 'Error',
      code: 'ERR_ZLIB_INITIALIZATION_FAILED',
      message: 'Failed to load zstd dictionary',
      ownKeys: ['code'],
    };
    const shape = (err) => ({
      name: err.name,
      code: err.code,
      message: err.message,
      ownKeys: Object.keys(err),
    });
    const thrown = (fn) => {
      try {
        fn();
      } catch (err) {
        return shape(err);
      }
      assert.fail('Expected a throw');
    };

    assert.deepStrictEqual(
      thrown(() => zlib.zstdDecompressSync(frame, { dictionary })),
      expected,
      'The fast path should throw'
    );
    assert.deepStrictEqual(
      thrown(() => zlib.createZstdDecompress({ dictionary })),
      expected,
      'The stream constructor should throw'
    );
    assert.deepStrictEqual(
      thrown(() => zlib.zstdDecompressSync(frame, { dictionary, info: true })),
      expected,
      'The engine path should throw'
    );

    // Node throws this one synchronously too, because its constructor runs before the call
    // returns. Here the fast path hands it to the callback instead, with the same shape.
    const { promise, resolve } = Promise.withResolvers();
    zlib.zstdDecompress(frame, { dictionary }, resolve);
    assert.deepStrictEqual(shape(await promise), expected);
  },
};

// The encoder defers loading until the first frame begins, so the same corrupt dictionary
// is accepted at construction and fails on the first write. zstd reports it as an allocation
// failure, because the CDict it tried to build came back null. Node sees the same message.
export const zstdCorruptDictionaryEncoderTest = {
  async test() {
    const input = Buffer.from(TRAINED_INPUT);
    const dictionary = CORRUPT_TRAINED_DICTIONARY;

    assert.throws(
      () => zlib.zstdCompressSync(input, { dictionary }),
      /Allocation error/,
      'The fast path should fail when the frame begins'
    );

    const compress = zlib.createZstdCompress({ dictionary });
    const { promise, resolve, reject } = Promise.withResolvers();
    compress.on('error', resolve);
    compress.on('end', () => reject(new Error('Stream should not finish')));
    compress.resume();
    compress.end(input);
    const err = await promise;
    assert.match(err.message, /Allocation error/);
  },
};

// pledgedSrcSize is set after the dictionary is loaded. A correct size must still round-trip,
// and a wrong one must still be enforced, which proves the size reached the encoder. The
// stream is used for the wrong size because it feeds zstd in more than one call: a single
// ZSTD_e_end call makes zstd replace the pledge with the real input size.
export const zstdDictionaryPledgedSrcSizeTest = {
  async test() {
    const input = Buffer.from(DICT_INPUT);

    const compressed = zlib.zstdCompressSync(input, {
      dictionary: DICTIONARY,
      pledgedSrcSize: input.length,
    });
    assert.strictEqual(
      zlib
        .zstdDecompressSync(compressed, { dictionary: DICTIONARY })
        .toString(),
      DICT_INPUT
    );

    const compress = zlib.createZstdCompress({
      dictionary: DICTIONARY,
      pledgedSrcSize: input.length + 1,
    });
    const { promise, resolve, reject } = Promise.withResolvers();
    compress.on('error', resolve);
    compress.on('end', () => reject(new Error('Stream should not finish')));
    compress.resume();
    compress.end(input);
    const err = await promise;
    assert.match(
      err.message,
      /Src size is incorrect/,
      'A wrong pledgedSrcSize should be enforced alongside a dictionary'
    );
  },
};
