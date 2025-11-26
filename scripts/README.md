# i18n检测工具使用说明

## 工具功能

这个工具用于检测React Native项目中i18n翻译的完整性，主要功能包括：

1. **检测缺失翻译**：找出代码中使用但i18n文件中缺失的翻译键
2. **检测语言不一致**：检查不同语言文件之间的翻译键是否一致
3. **检测冗余翻译**：找出i18n文件中存在但代码中未使用的翻译键
4. **生成补全建议**：为缺失的翻译键生成默认的英文翻译建议
5. **支持带默认值的t()函数**：能够识别 `t('key', 'defaultValue')` 这种带默认值的翻译调用

## 运行方式

### 方式一：使用npm脚本（推荐）

```bash
npm run check-i18n
```

### 方式二：直接运行Node脚本

```bash
node scripts/check-i18n.js
```

## 输出结果说明

运行工具后，会显示以下信息：

### 1. 检测结果统计
- 代码中使用的翻译键数量
- i18n文件中定义的键数量

### 2. 缺失翻译检测
- 代码中使用但i18n文件中缺失的键
- 每种语言文件中缺失的键

### 3. 冗余翻译检测
- i18n文件中存在但代码中未使用的键（可能是冗余）

### 4. 补全建议
- 为缺失的键生成英文默认翻译
- 为每种语言生成补全模板

## 补全翻译步骤

1. 运行检测工具，获取缺失的翻译键列表
2. 根据补全建议，在对应的i18n JSON文件中添加缺失的键
3. 手动翻译中文部分（英文部分已有默认值）
4. 再次运行检测工具，确认所有翻译键都已补全

## i18n文件结构

项目的i18n文件位于 `src/locales/` 目录下：

- `en-US.json`：英文翻译
- `zh-CN.json`：中文翻译

文件采用层级结构，例如：

```json
{
  "common": {
    "loading": "Loading...",
    "error": "Error"
  },
  "login": {
    "title": "Login",
    "username": "Username"
  }
}
```

## 代码中使用翻译的方式

在代码中使用 `useTranslation` hook 或 `i18n.t()` 函数来获取翻译：

```javascript
import { useTranslation } from 'react-i18next';

function MyComponent() {
  const { t } = useTranslation();

  return (
    <Text>{t('common.loading')}</Text>
  );
}
```

或直接使用i18n实例：

```javascript
import i18n from '@/i18n';

console.log(i18n.t('common.error'));
```

## 工具配置

工具会自动读取以下配置：

- 项目根目录：自动识别
- i18n文件目录：`src/locales/`
- 源代码目录：`src/`
- 支持的语言：`en-US`, `zh-CN`

## 注意事项

1. **JSON格式**：确保i18n JSON文件格式正确，避免重复键名
2. **键名规范**：使用点分隔的层级结构，如 `common.loading`
3. **动态键**：工具会自动过滤掉包含变量的键名（如 `user.${id}.name`）
4. **URL和路径**：工具会自动排除URL、文件路径等非翻译内容
5. **定期检测**：建议在每次代码提交前运行检测工具，确保翻译完整性

## 常见问题

### Q: 工具误报了一些键怎么办？
A: 工具会自动过滤掉明显不是翻译键的内容（如URL、文件路径等），如果还有误报，可以修改 `scripts/check-i18n.js` 中的 `isValidTranslationKey` 函数来调整过滤规则。

### Q: 如何添加新的语言支持？
A: 在 `src/locales/` 目录下添加新的语言文件（如 `ja-JP.json`），然后在 `scripts/check-i18n.js` 中的 `languages` 数组中添加新的语言代码。

### Q: 工具运行缓慢怎么办？
A: 工具会遍历整个 `src/` 目录，对于大型项目可能需要较长时间。可以修改 `scripts/check-i18n.js` 中的目录遍历逻辑，只检查特定的文件或目录。