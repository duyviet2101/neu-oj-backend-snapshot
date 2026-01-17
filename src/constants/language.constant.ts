export interface LanguageInfo {
  id: number;
  name: string;
  monacoLanguage: string;
  compilerOptions?: string;
}

export const LANGUAGE_MAP: Record<string, LanguageInfo> = {
  asm: { id: 45, name: 'Assembly (NASM 2.14.02)', monacoLanguage: 'asm' },
  sh: { id: 46, name: 'Bash (5.0.0)', monacoLanguage: 'shell' },
  bas: { id: 47, name: 'Basic (FBC 1.07.1)', monacoLanguage: 'plaintext' },
  c: {
    id: 50,
    name: 'C (GCC 9.2.0)',
    monacoLanguage: 'c',
    compilerOptions: '-lm',
  },
  cpp: {
    id: 54,
    name: 'C++ (GCC 9.2.0)',
    monacoLanguage: 'cpp',
    compilerOptions: '-lm',
  },
  cc: {
    id: 54,
    name: 'C++ (GCC 9.2.0)',
    monacoLanguage: 'cpp',
    compilerOptions: '-lm',
  },
  cxx: {
    id: 54,
    name: 'C++ (GCC 9.2.0)',
    monacoLanguage: 'cpp',
    compilerOptions: '-lm',
  },
  clj: { id: 86, name: 'Clojure (1.10.1)', monacoLanguage: 'clojure' },
  cs: { id: 51, name: 'C# (Mono 6.6.0.161)', monacoLanguage: 'csharp' },
  cob: { id: 77, name: 'COBOL (GnuCOBOL 2.2)', monacoLanguage: 'plaintext' },
  lisp: { id: 55, name: 'Common Lisp (SBCL 2.0.0)', monacoLanguage: 'lisp' },
  d: { id: 56, name: 'D (DMD 2.089.1)', monacoLanguage: 'plaintext' },
  ex: { id: 57, name: 'Elixir (1.9.4)', monacoLanguage: 'elixir' },
  exs: { id: 57, name: 'Elixir (1.9.4)', monacoLanguage: 'elixir' },
  erl: { id: 58, name: 'Erlang (OTP 22.2)', monacoLanguage: 'erlang' },
  fs: { id: 87, name: 'F# (.NET Core SDK 3.1.202)', monacoLanguage: 'fsharp' },
  f: { id: 59, name: 'Fortran (GFortran 9.2.0)', monacoLanguage: 'plaintext' },
  f90: {
    id: 59,
    name: 'Fortran (GFortran 9.2.0)',
    monacoLanguage: 'plaintext',
  },
  go: { id: 60, name: 'Go (1.13.5)', monacoLanguage: 'go' },
  groovy: { id: 88, name: 'Groovy (3.0.3)', monacoLanguage: 'groovy' },
  hs: { id: 61, name: 'Haskell (GHC 8.8.1)', monacoLanguage: 'haskell' },
  java: { id: 90, name: 'Java (OpenJDK 21.0.2)', monacoLanguage: 'java' },
  js: {
    id: 63,
    name: 'JavaScript (Node.js 12.14.0)',
    monacoLanguage: 'javascript',
  },
  jsx: {
    id: 63,
    name: 'JavaScript (Node.js 12.14.0)',
    monacoLanguage: 'javascript',
  },
  jl: { id: 91, name: 'Julia (v1.10.2)', monacoLanguage: 'julia' },
  kt: { id: 78, name: 'Kotlin (1.3.70)', monacoLanguage: 'kotlin' },
  lua: { id: 64, name: 'Lua (5.3.5)', monacoLanguage: 'lua' },
  m: {
    id: 79,
    name: 'Objective-C (Clang 7.0.1)',
    monacoLanguage: 'objective-c',
  },
  ml: { id: 65, name: 'OCaml (4.09.0)', monacoLanguage: 'ocaml' },
  octave: { id: 66, name: 'Octave (5.1.0)', monacoLanguage: 'plaintext' },
  pas: { id: 67, name: 'Pascal (FPC 3.0.4)', monacoLanguage: 'pascal' },
  pl: { id: 85, name: 'Perl (5.28.1)', monacoLanguage: 'perl' },
  php: { id: 68, name: 'PHP (7.4.1)', monacoLanguage: 'php' },
  txt: { id: 43, name: 'Plain Text', monacoLanguage: 'plaintext' },
  pro: { id: 69, name: 'Prolog (GNU Prolog 1.4.5)', monacoLanguage: 'prolog' },
  py: { id: 92, name: 'Python (3.12.9 ML)', monacoLanguage: 'python' },
  r: { id: 80, name: 'R (4.0.0)', monacoLanguage: 'r' },
  rb: { id: 72, name: 'Ruby (2.7.0)', monacoLanguage: 'ruby' },
  rs: { id: 73, name: 'Rust (1.40.0)', monacoLanguage: 'rust' },
  scala: { id: 81, name: 'Scala (2.13.2)', monacoLanguage: 'scala' },
  sql: { id: 82, name: 'SQL (SQLite 3.27.2)', monacoLanguage: 'sql' },
  swift: { id: 83, name: 'Swift (5.2.3)', monacoLanguage: 'swift' },
  ts: { id: 74, name: 'TypeScript (3.7.4)', monacoLanguage: 'typescript' },
  tsx: { id: 74, name: 'TypeScript (3.7.4)', monacoLanguage: 'typescript' },
  vb: {
    id: 84,
    name: 'Visual Basic.Net (vbnc 0.0.0.5943)',
    monacoLanguage: 'vb',
  },
  html: { id: 999, name: 'HTML', monacoLanguage: 'html' },
  css: { id: 998, name: 'CSS', monacoLanguage: 'css' },
  mongodb: {
    id: 92,
    name: 'MongoDB Shell (mongosh 2.6)',
    monacoLanguage: 'plaintext',
  },
};

export const LANGUAGE_MAP_MULTIPLE_FILES: Record<string, LanguageInfo> = {
  html: { id: 999, name: 'HTML', monacoLanguage: 'html' },
  // css: { id: 1000, name: 'CSS', monacoLanguage: 'css' },
  java: {
    id: 90,
    name: 'Java (OpenJDK 21.0.2)',
    monacoLanguage: 'java',
  },
  // c: { id: 50, name: 'C (GCC 9.2.0)', monacoLanguage: 'c' },
  // cpp: { id: 54, name: 'C++ (GCC 9.2.0)', monacoLanguage: 'cpp' },
  py: {
    id: 91,
    name: 'Python (3.12.9 ML)',
    monacoLanguage: 'python',
  },
};

export interface ScriptCode {
  run: string;
  compile?: string;
}

export const MULTIPLE_FILES_SCRIPTS: Record<number, ScriptCode> = {
  [LANGUAGE_MAP_MULTIPLE_FILES.java.id]: {
    run: '/usr/lib/jvm/jdk-21.0.2/bin/java -cp /usr/lib/jvm/edgar-libs/edgar.jar:. {{filename}}',
    compile: '/usr/lib/jvm/jdk-21.0.2/bin/javac -Xlint:none {{filename}}',
  },
  [LANGUAGE_MAP_MULTIPLE_FILES.py.id]: {
    // run: '/usr/local/miniconda/bin/python {{filename}}',
    run: `/usr/local/miniconda/bin/python {{filename}}
for img in $(ls -tr ./*.png ./*.jpg ./*.jpeg ./*.gif ./*.bmp 2>/dev/null); do
  if [ -f "\$img" ]; then
    echo "===START:\${img##*/}===" 1>&2
    base64 -w0 "\$img" 1>&2
    echo "===END:\${img##*/}===" 1>&2
  fi
done`,
  },
};

export const getScriptCode = ({
  languageId,
  filename = '',
}: {
  languageId: number;
  isMultipleFiles?: boolean;
  filename?: string;
}): ScriptCode => {
  const script = MULTIPLE_FILES_SCRIPTS[languageId];

  if (!script) {
    return { run: '', compile: '' };
  }

  let runFilename = filename;
  if (runFilename.includes('.java') && runFilename.endsWith('.java')) {
    runFilename = runFilename.replace('.java', '');
  }

  // Replace filename placeholder if provided
  return {
    run: script.run.replace('{{filename}}', runFilename),
    compile: script?.compile?.replace('{{filename}}', filename) || '',
  };
};
