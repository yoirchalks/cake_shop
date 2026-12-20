import fs from 'node:fs';
import path from 'node:path';

const sourceDirectory = path.resolve('src');
const tokenFile = path.join(sourceDirectory, 'styles.css');

const namedColors = new Set(
  'aliceblue antiquewhite aqua aquamarine azure beige bisque black blanchedalmond blue blueviolet brown burlywood cadetblue chartreuse chocolate coral cornflowerblue cornsilk crimson cyan darkblue darkcyan darkgoldenrod darkgray darkgreen darkgrey darkkhaki darkmagenta darkolivegreen darkorange darkorchid darkred darksalmon darkseagreen darkslateblue darkslategray darkslategrey darkturquoise darkviolet deeppink deepskyblue dimgray dimgrey dodgerblue firebrick floralwhite forestgreen fuchsia gainsboro ghostwhite gold goldenrod gray green greenyellow grey honeydew hotpink indianred indigo ivory khaki lavender lavenderblush lawngreen lemonchiffon lightblue lightcoral lightcyan lightgoldenrodyellow lightgray lightgreen lightgrey lightpink lightsalmon lightseagreen lightskyblue lightslategray lightslategrey lightsteelblue lightyellow lime limegreen linen magenta maroon mediumaquamarine mediumblue mediumorchid mediumpurple mediumseagreen mediumslateblue mediumspringgreen mediumturquoise mediumvioletred midnightblue mintcream mistyrose moccasin navajowhite navy oldlace olive olivedrab orange orangered orchid palegoldenrod palegreen paleturquoise palevioletred papayawhip peru pink plum powderblue purple rebeccapurple red rosybrown royalblue saddlebrown salmon sandybrown seagreen seashell sienna silver skyblue slateblue slategray slategrey snow springgreen steelblue tan teal thistle tomato turquoise violet wheat white whitesmoke yellow yellowgreen'.split(
    ' ',
  ),
);

const hexColor = /#(?:[0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3,4})\b/gi;
const colorFunction = /\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color|color-mix)\s*\(/gi;
const colorAttribute =
  /\b(?:style|fill|stroke|stop-color|flood-color|lighting-color|color|bgcolor)\s*=\s*"([^"]*)"/gi;
const declaration = /(--[\w-]+|[a-z-]+)\s*:\s*([^;{}]+)/gi;

function listFiles(directory) {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const fullPath = path.join(directory, entry.name);
    return entry.isDirectory() ? listFiles(fullPath) : [fullPath];
  });
}

function lineOf(text, index) {
  return text.slice(0, index).split('\n').length;
}

function literalColors(text) {
  return [...text.matchAll(hexColor), ...text.matchAll(colorFunction)].map((match) => ({
    index: match.index,
    value: match[0],
  }));
}

function cssViolations(css, isTokenFile) {
  const violations = [];
  const withoutComments = css.replace(/\/\*[\s\S]*?\*\//g, (comment) => comment.replace(/[^\n]/g, ' '));
  for (const match of withoutComments.matchAll(declaration)) {
    const [, property, value] = match;
    if (isTokenFile && property.startsWith('--color-')) continue;
    const valueStart = match.index + match[0].indexOf(value);
    for (const found of literalColors(value)) {
      violations.push({ index: valueStart + found.index, value: found.value });
    }
    for (const word of value.matchAll(/(?<![\w.#-])[a-z]+(?![\w-])/gi)) {
      if (namedColors.has(word[0].toLowerCase())) {
        violations.push({ index: valueStart + word.index, value: word[0] });
      }
    }
  }
  return violations;
}

function htmlViolations(html) {
  return [...html.matchAll(colorAttribute)].flatMap((match) => {
    const valueStart = match.index + match[0].indexOf(match[1]);
    const values = match[0].toLowerCase().startsWith('style')
      ? cssViolations(`x{${match[1]}}`, false).map((found) => ({ ...found, index: found.index - 2 }))
      : literalColors(match[1]);
    return values.map((found) => ({ index: valueStart + found.index, value: found.value }));
  });
}

let failed = false;
for (const file of listFiles(sourceDirectory)) {
  const extension = path.extname(file);
  const text = fs.readFileSync(file, 'utf8');
  let violations = [];
  if (extension === '.css' || extension === '.scss') violations = cssViolations(text, file === tokenFile);
  else if (extension === '.html') violations = htmlViolations(text);
  else if (extension === '.ts') violations = literalColors(text);

  for (const { index, value } of violations) {
    failed = true;
    console.error(
      `${path.relative(process.cwd(), file)}:${lineOf(text, index)} color literal "${value}" — use a --color-* token from src/styles.css`,
    );
  }
}

if (failed) process.exitCode = 1;
