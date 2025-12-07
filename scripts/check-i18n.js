// i18n缺失映射检测工具
const fs = require('fs');
const path = require('path');

// 项目根目录
const projectRoot = path.resolve(__dirname, '..');
// i18n文件目录
const localesDir = path.join(projectRoot, 'src', 'locales');
// 源代码目录
const srcDir = path.join(projectRoot, 'src');

// 支持的语言
const languages = ['en-US', 'zh-CN'];

// 读取i18n JSON文件
function readI18nFile(lang) {
  const filePath = path.join(localesDir, `${lang}.json`);
  try {
    const content = fs.readFileSync(filePath, 'utf8');
    return JSON.parse(content);
  } catch (error) {
    console.error(`Error reading ${lang}.json:`, error.message);
    return {};
  }
}

// 递归获取所有i18n键
function getAllKeys(obj, prefix = '') {
  return Object.entries(obj).reduce((keys, [key, value]) => {
    const fullKey = prefix ? `${prefix}.${key}` : key;
    if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
      return [...keys, ...getAllKeys(value, fullKey)];
    } else {
      return [...keys, fullKey];
    }
  }, []);
}

// 从文件中提取t()函数调用的键
function extractTranslationKeys(fileContent) {
  const keys = new Set();

  // 匹配 t('key') 或 t("key") 或 t(`key`) 以及带默认值的情况 t('key', 'default')
  // 排除URL、文件路径、API端点等
  const regex = /t\s*\(\s*(['"`])(.*?)\1\s*(?:,\s*(['"`])(.*?)\3)?\s*\)/g;

  let match;
  while ((match = regex.exec(fileContent)) !== null) {
    const key = match[2];

    // 过滤掉明显不是翻译键的内容
    if (!isValidTranslationKey(key)) {
      continue;
    }

    keys.add(key);
  }

  return Array.from(keys);
}

// 判断是否为有效的翻译键
function isValidTranslationKey(key) {
  // 排除URL
  if (key.startsWith('http://') || key.startsWith('https://')) {
    return false;
  }

  // 排除文件路径
  if (
    key.startsWith('/') ||
    key.includes('./') ||
    key.includes('../') ||
    key.includes('@/')
  ) {
    return false;
  }

  // 排除API端点（通常以/开头且包含api或有参数）
  if (key.startsWith('/') && (key.includes('api') || key.includes('${'))) {
    return false;
  }

  // 排除只有特殊字符的键
  if (key.length <= 2 && !/^[a-zA-Z0-9]/.test(key)) {
    return false;
  }

  // 排除包含代码结构的键
  if (
    key.includes('{') ||
    key.includes('}') ||
    key.includes(')') ||
    key.includes('(') ||
    key.includes(',')
  ) {
    return false;
  }

  // 排除看起来是变量名的键
  if (key.includes('$') || key.includes(':') || key.includes(';')) {
    return false;
  }

  return true;
}

// 遍历目录，提取所有翻译键
function extractAllTranslationKeys(dir) {
  const keys = new Set();

  function traverse(currentDir) {
    const files = fs.readdirSync(currentDir);

    files.forEach(file => {
      const filePath = path.join(currentDir, file);
      const stats = fs.statSync(filePath);

      if (stats.isDirectory()) {
        traverse(filePath);
      } else if (file.endsWith('.ts') || file.endsWith('.tsx')) {
        const content = fs.readFileSync(filePath, 'utf8');
        const fileKeys = extractTranslationKeys(content);
        fileKeys.forEach(key => keys.add(key));
      }
    });
  }

  traverse(dir);
  return Array.from(keys);
}

// 检查缺失的翻译键
function checkMissingTranslations() {
  console.log('开始检测i18n缺失映射...\n');

  // 读取所有i18n文件
  const i18nData = {};
  const allI18nKeys = new Set();

  languages.forEach(lang => {
    const data = readI18nFile(lang);
    i18nData[lang] = data;
    getAllKeys(data).forEach(key => allI18nKeys.add(key));
  });

  // 提取代码中使用的所有翻译键
  const usedKeys = extractAllTranslationKeys(srcDir);

  console.log(`检测结果：`);
  console.log(`   代码中使用的翻译键数量：${usedKeys.length}`);
  console.log(`   i18n文件中定义的键数量：${allI18nKeys.size}`);
  console.log(`\n`);

  // 检查代码中使用但i18n文件中缺失的键
  const missingInI18n = usedKeys.filter(key => !allI18nKeys.has(key));

  if (missingInI18n.length > 0) {
    console.log('代码中使用但i18n文件中缺失的键：');
    missingInI18n.forEach(key => {
      console.log(`   - ${key}`);
    });
    console.log(`\n`);
  } else {
    console.log('所有代码中使用的翻译键都已在i18n文件中定义\n');
  }

  // 检查每种语言缺失的键
  languages.forEach(lang => {
    const langKeys = getAllKeys(i18nData[lang]);
    const missingInLang = usedKeys.filter(key => !langKeys.includes(key));

    if (missingInLang.length > 0) {
      console.log(`${lang} 缺失的翻译键：`);
      missingInLang.forEach(key => {
        console.log(`   - ${key}`);
      });
      console.log(`\n`);
    } else {
      console.log(`${lang} 所有翻译键都已定义\n`);
    }
  });

  // 检查i18n文件中存在但代码中未使用的键（可选）
  const unusedKeys = Array.from(allI18nKeys).filter(
    key => !usedKeys.includes(key),
  );

  if (unusedKeys.length > 0) {
    console.log('i18n文件中存在但代码中未使用的键（可能是冗余）：');
    unusedKeys.slice(0, 20).forEach(key => {
      // 只显示前20个
      console.log(`   - ${key}`);
    });
    if (unusedKeys.length > 20) {
      console.log(`   ... 还有 ${unusedKeys.length - 20} 个未使用的键`);
    }
    console.log(`\n`);
  }

  return {
    missingInI18n,
    missingByLanguage: languages.reduce((result, lang) => {
      const langKeys = getAllKeys(i18nData[lang]);
      result[lang] = usedKeys.filter(key => !langKeys.includes(key));
      return result;
    }, {}),
    unusedKeys,
  };
}

// 生成补全建议
function generateCompletionSuggestions(results) {
  console.log('补全建议：\n');

  // 为缺失的键生成默认值（使用键名作为默认值）
  const {missingInI18n, missingByLanguage} = results;

  if (missingInI18n.length > 0) {
    console.log('英语默认补全（en-US.json）：');
    missingInI18n.forEach(key => {
      // 使用键名作为默认值，转换格式（例如 "login.title" → "Login Title"）
      const defaultValue = key
        .split('.')
        .map(part => part.charAt(0).toUpperCase() + part.slice(1))
        .join(' ');
      console.log(`   "${key}": "${defaultValue}",`);
    });
    console.log(`\n`);

    console.log('中文默认补全（zh-CN.json）：');
    missingInI18n.forEach(key => {
      // 这里可以根据需要添加智能翻译建议或留空让人工翻译
      console.log(`   "${key}": "", // 需要翻译`);
    });
    console.log(`\n`);
  }

  // 为每种语言缺失的键生成补全
  Object.entries(missingByLanguage).forEach(([lang, keys]) => {
    if (keys.length > 0) {
      console.log(`${lang} 缺失键补全：`);
      keys.forEach(key => {
        console.log(`   "${key}": "", // 需要翻译`);
      });
      console.log(`\n`);
    }
  });
}

// 主函数
function main() {
  try {
    const results = checkMissingTranslations();
    generateCompletionSuggestions(results);

    // 统计总缺失数量
    const totalMissing = results.missingInI18n.length;
    const totalByLang = Object.values(results.missingByLanguage).reduce(
      (sum, keys) => sum + keys.length,
      0,
    );

    console.log('检测总结：');
    console.log(`   总缺失键数量：${totalMissing}`);
    console.log(`   各语言缺失键总数：${totalByLang}`);
    console.log(`   冗余键数量：${results.unusedKeys.length}`);

    if (totalMissing === 0 && totalByLang === 0) {
      console.log('\n恭喜！所有i18n映射都已完整！');
      process.exit(0);
    } else {
      console.log('\n检测完成，发现缺失的i18n映射需要补全！');
      process.exit(1);
    }
  } catch (error) {
    console.error('检测过程中发生错误：', error.message);
    process.exit(1);
  }
}

if (require.main === module) {
  main();
}
