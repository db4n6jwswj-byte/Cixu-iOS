(() => {
  "use strict";

  const aliases = {
    word: ["单词", "词条", "英文", "英语", "word", "term", "front", "english"],
    meaning: ["释义", "中文", "中文释义", "解释", "词义", "翻译", "意思", "meaning", "definition", "translation", "back", "chinese"],
    phonetic: ["音标", "发音", "phonetic", "phonetics", "ipa", "pronunciation"],
    example: ["例句", "例子", "示例", "example", "sentence", "example sentence"]
  };
  const fields = Object.keys(aliases);
  const normalize = value => value.trim().toLowerCase().replace(/[\s_-]+/g, "");
  const names = new Map();
  for (const [field, synonyms] of Object.entries(aliases)) {
    for (const synonym of synonyms) names.set(normalize(synonym), field);
  }
  for (const name of ['例句译文','例句翻译','exampleTranslation','sentenceTranslation']) names.set(normalize(name),'exampleTranslation');
  for (const name of ['examples','多组例句']) names.set(normalize(name),'examples');

  function normalizeExamples(rows) {
    if (!Array.isArray(rows)) throw new Error('多组例句须为数组。');
    return rows.map((row, i) => {
      if (!row || typeof row.en !== 'string' || !row.en.trim() ||
          [row.zh, row.usage].some(value => value != null && typeof value !== 'string')) {
        throw new Error(`第 ${i + 1} 组例句须有英文原句，译文和用法须为文本。`);
      }
      const result = {en:row.en.trim(), zh:(row.zh || '').trim(), usage:(row.usage || '').trim()};
      if (row.source && typeof row.source === 'object' && !Array.isArray(row.source)) {
        result.source = Object.fromEntries(Object.entries(row.source).filter(([key, value]) =>
          /^[a-zA-Z][a-zA-Z0-9]*$/.test(key) && ['string','number','boolean'].includes(typeof value)));
      }
      return result;
    });
  }

  function addCard(result, data, location) {
    const card = {};
    for (const field of fields) {
      const value = data[field] ?? "";
      if (typeof value !== "string") {
        result.errors.push(`${location}的“${aliases[field][0]}”必须是文本。`);
        return;
      }
      card[field] = value.trim();
    }
    if (!card.word || !card.meaning) {
      result.errors.push(`${location}缺少单词或释义。`);
      return;
    }
    try {
      if (data.examples != null) {
        card.examples = normalizeExamples(typeof data.examples === 'string' ? JSON.parse(data.examples) : data.examples);
        if (!card.example) card.example = card.examples[0]?.en || '';
      }
      if (data.exampleTranslation != null && data.exampleTranslation !== '') {
        if (!card.example || typeof data.exampleTranslation !== 'string') throw new Error('例句译文需搭配英文例句。');
        card.examples ||= [];
        const first = card.examples.find(row => row.en === card.example);
        if (first) first.zh = data.exampleTranslation.trim();
        else card.examples.unshift({en:card.example, zh:data.exampleTranslation.trim(), usage:''});
      }
    } catch (error) {
      result.errors.push(location + '的例句格式有误。' + error.message);
      return;
    }
    result.cards.push(card);
  }

  function readJson(source, result) {
    let parsed;
    try {
      parsed = JSON.parse(source);
    } catch {
      result.errors.push("JSON 格式无效。请检查引号、逗号和括号。");
      return;
    }
    const entries = Array.isArray(parsed) ? parsed : parsed?.cards;
    if (!Array.isArray(entries)) {
      result.errors.push("请使用词条对象数组，或包含 cards 数组的 JSON 对象。");
      return;
    }
    entries.forEach((entry, index) => {
      const location = `第 ${index + 1} 项`;
      if (!entry || typeof entry !== "object" || Array.isArray(entry)) {
        result.errors.push(`${location}需要使用包含单词和释义的对象。`);
        return;
      }
      const data = {};
      for (const [key, value] of Object.entries(entry)) {
        const field = names.get(normalize(key));
        if (field) data[field] = value;
      }
      addCard(result, data, location);
    });
  }

  function chooseDelimiter(source, filename) {
    if (/\.tsv$/i.test(filename)) return "\t";
    const firstRecord = source.replace(/^(?:[^\S\n]*\n)+/, "");
    let quoted = false;
    let commas = 0;
    let tabs = 0;
    for (const char of firstRecord) {
      if (char === '"') quoted = !quoted;
      if (quoted) continue;
      if (char === "\n") break;
      if (char === ",") commas++;
      if (char === "\t") tabs++;
    }
    if (/\.csv$/i.test(filename) && commas) return ",";
    return tabs ? "\t" : ",";
  }

  // Report physical line numbers, including embedded newlines in quoted cells.
  function readRows(source, separator, visit) {
    let cells = [];
    let cell = "";
    let line = 1;
    let rowLine = 1;
    let quoted = false;
    let closed = false;
    let problem = "";

    const endCell = () => {
      cells.push(cell);
      cell = "";
      closed = false;
    };
    const endRow = () => {
      endCell();
      if (problem || cells.some(value => value.trim())) visit(cells, rowLine, problem);
      cells = [];
      problem = "";
      rowLine = line + 1;
    };
    for (let index = 0; index < source.length; index++) {
      const char = source[index];
      if (quoted) {
        if (char !== '"') {
          cell += char;
          if (char === "\n") line++;
        } else if (source[index + 1] === '"') {
          cell += '"';
          index++;
        } else {
          quoted = false;
          closed = true;
        }
      } else if (char === separator) {
        endCell();
      } else if (char === "\n") {
        endRow();
        line++;
      } else if (closed) {
        if (char !== " " && char !== "\t") problem = "结束引号后有多余字符。";
      } else if (char === '"' && cell === "") {
        quoted = true;
      } else {
        cell += char;
      }
    }
    if (quoted) problem = "字段的双引号没有闭合。";
    endRow();
  }

  function readTable(source, filename, result) {
    source = source.replace(/\r\n?/g, "\n");
    let columns;
    let invalidHeader = false;
    readRows(source, chooseDelimiter(source, filename), (cells, line, problem) => {
      if (invalidHeader) return;
      const location = `第 ${line} 行`;
      if (problem) {
        result.errors.push(location + problem);
        return;
      }
      if (!columns) {
        const mapped = cells.map(cell => names.get(normalize(cell)));
        const recognized = mapped.filter(Boolean);
        const hasRequired = mapped.includes("word") && mapped.includes("meaning");
        const header = hasRequired || (recognized.length === cells.length && new Set(recognized).size > 1);
        if (header) {
          if (!hasRequired || new Set(recognized).size !== recognized.length) {
            result.errors.push(location + "表头必须分别包含一个单词列和一个释义列，每个字段只能出现一次。");
            invalidHeader = true;
          }
          columns = mapped;
          return;
        }
        columns = [...fields, 'exampleTranslation'];
      }
      if (cells.length > columns.length) {
        result.errors.push(location + "列数过多。包含分隔符的字段请用双引号包裹。");
        return;
      }
      const data = {};
      cells.forEach((value, index) => {
        if (columns[index]) data[columns[index]] = value;
      });
      addCard(result, data, location);
    });
  }

  function parse(text, filename = "") {
    const result = { cards: [], errors: [] };
    const source = typeof text === "string" ? text.replace(/^\uFEFF/, "") : "";
    if (source.trim()) {
      const json = /\.json$/i.test(filename) || (!/\.(csv|tsv)$/i.test(filename) && /^\s*[\[{]/.test(source));
      if (json) readJson(source, result);
      else readTable(source, filename, result);
    }
    if (!result.cards.length && !result.errors.length) result.errors.push("没有找到可导入的词条。");
    return result;
  }

  globalThis.WordImporter = Object.freeze({ parse, normalizeExamples });
})();
