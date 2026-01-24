export type FileType = 'inp' | 'out';

export interface ParsedFileName {
  type: FileType;
  index: number;
}

/**
 * Parses a test file name of the form {@code <base>.(inp|out).<number>}.
 *
 * The file name must contain:
 * - an arbitrary base name (e.g. {@code problem}, {@code test.case})
 * - a file type segment, either {@code inp} or {@code out}
 * - a numeric index segment
 *
 * Examples of valid file names:
 * - {@code "problem.inp.1"}  → { type: "inp", index: 1 }
 * - {@code "test.out.2"}     → { type: "out", index: 2 }
 *
 * Examples of invalid file names (return {@code null}):
 * - {@code "problem.inp"}      (missing numeric index)
 * - {@code "problem.txt.1"}    (unsupported type segment)
 * - {@code "problem.inp.one"}  (index is not numeric)
 *
 * @param fileName Full file name to parse, including type and numeric index.
 * @returns A {@link ParsedFileName} object when the name matches the expected
 *          pattern, or {@code null} if the file name is invalid.
 */

export function parseFileName(fileName: string): ParsedFileName | null {
  // Regex: <anything>.(inp|out).<number>
  const regex = /^.+\.(inp|out)\.(\d+)$/;
  const match = fileName.match(regex);

  if (!match) return null;

  const [, type, index] = match;

  return {
    type: type as FileType,
    index: Number(index),
  };
}
