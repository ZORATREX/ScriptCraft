// ScriptCraft - HTML Language Module
window.HTMLLanguage = {
    name: 'html',
    extensions: ['html', 'htm'],
    
    // Правила синтаксиса для подсветки
    syntax: {
        tags: [
            'html', 'head', 'body', 'title', 'meta', 'link', 'script', 'style',
            'div', 'span', 'p', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
            'a', 'img', 'ul', 'ol', 'li', 'table', 'tr', 'td', 'th',
            'form', 'input', 'button', 'textarea', 'select', 'option',
            'header', 'footer', 'nav', 'section', 'article', 'aside',
            'main', 'figure', 'figcaption', 'details', 'summary',
            'canvas', 'svg', 'audio', 'video', 'source', 'track',
            'iframe', 'embed', 'object', 'param',
            'strong', 'em', 'mark', 'small', 'del', 'ins', 'sub', 'sup',
            'code', 'pre', 'kbd', 'samp', 'var',
            'br', 'hr', 'wbr'
        ],
        attributes: [
            'class', 'id', 'src', 'href', 'alt', 'title', 'style',
            'width', 'height', 'type', 'value', 'name', 'placeholder',
            'rows', 'cols', 'checked', 'disabled', 'required', 'readonly',
            'maxlength', 'min', 'max', 'step', 'pattern', 'multiple',
            'selected', 'size', 'target', 'rel', 'download', 'media',
            'lang', 'dir', 'charset', 'content', 'http-equiv',
            'async', 'defer', 'crossorigin', 'integrity',
            'aria-label', 'aria-hidden', 'role',
            'data-'
        ],
        events: [
            'onclick', 'ondblclick', 'onmousedown', 'onmouseup', 'onmousemove',
            'onmouseover', 'onmouseout', 'onkeydown', 'onkeyup', 'onkeypress',
            'onsubmit', 'onchange', 'onfocus', 'onblur', 'onload', 'onunload',
            'onresize', 'onscroll', 'onerror'
        ]
    },

    // Цвета для подсветки
    colors: {
        tag: '#569CD6',
        attribute: '#9CDCFE', 
        string: '#CE9178',
        comment: '#6A9955',
        doctype: '#569CD6',
        entity: '#569CD6',
        punctuation: '#D4D4D4',
        keyword: '#C586C0',
        number: '#B5CEA8',
        function: '#DCDCAA'
    },

    // Метод для отладки с валидацией
    debug(code, cssFiles = [], jsFiles = []) {
        const validation = this.validate(code);
        let htmlContent = code;
        
        // Добавляем CSS файлы
        let cssContent = '';
        cssFiles.forEach(cssFile => {
            cssContent += `/* ${cssFile.name} */\n${cssFile.content}\n`;
        });
        
        // Добавляем JS файлы
        let jsContent = '';
        jsFiles.forEach(jsFile => {
            jsContent += `/* ${jsFile.name} */\n${jsFile.content}\n`;
        });
        
        // Встраиваем ресурсы в HTML
        if (htmlContent.includes('</head>')) {
            htmlContent = htmlContent.replace('</head>', `<style>${cssContent}</style></head>`);
        } else if (htmlContent.includes('<head>')) {
            htmlContent = htmlContent.replace('<head>', `<head><style>${cssContent}</style>`);
        } else {
            // Если нет тега head, создаем его
            if (htmlContent.includes('<body>')) {
                htmlContent = htmlContent.replace('<body>', `<head><style>${cssContent}</style></head><body>`);
            } else if (htmlContent.includes('<html>')) {
                htmlContent = htmlContent.replace('<html>', `<html><head><style>${cssContent}</style></head>`);
            } else {
                htmlContent = `<head><style>${cssContent}</style></head><body>${htmlContent}</body>`;
            }
        }
        
        if (htmlContent.includes('</body>')) {
            htmlContent = htmlContent.replace('</body>', `<script>${jsContent}</script></body>`);
        } else if (htmlContent.includes('<body>')) {
            htmlContent = htmlContent.replace('<body>', `<body><script>${jsContent}</script>`);
        } else {
            htmlContent += `<script>${jsContent}</script>`;
        }
        
        return {
            html: htmlContent,
            errors: validation.errors,
            warnings: validation.warnings,
            highlighted: this.highlightWithErrors(code, validation.errors)
        };
    },

    // Подсветка синтаксиса с выделением ошибок
    highlightWithErrors(code, errors) {
        let highlighted = this.highlight(code);
        
        // Добавляем подсветку ошибок
        errors.forEach(error => {
            if (error.position) {
                const errorHtml = `<span class="sc-error" title="${error.message}">`;
                highlighted = this.insertAtPosition(highlighted, errorHtml, error.position);
                highlighted = this.insertAtPosition(highlighted, '</span>', error.position + error.length);
            }
        });
        
        return highlighted;
    },

    // Вставка HTML в определенную позицию
    insertAtPosition(text, insert, position) {
        return text.slice(0, position) + insert + text.slice(position);
    },

    // Основная подсветка синтаксиса
    highlight(code) {
        let highlighted = this.escapeHTML(code);
        
        // Подсветка doctype
        highlighted = highlighted.replace(/&lt;!DOCTYPE[^&gt;]*&gt;/gi, 
            match => `&lt;<span class="sc-doctype">!DOCTYPE${match.slice(8, -1)}</span>&gt;`);
        
        // Подсветка комментариев
        highlighted = highlighted.replace(/&lt;!--[\s\S]*?--&gt;/g, 
            match => `<span class="sc-comment">${match}</span>`);
        
        // Подсветка тегов
        this.syntax.tags.forEach(tag => {
            const regex = new RegExp(`(&lt;\/?${tag})(?=[\\s&gt;])`, 'gi');
            highlighted = highlighted.replace(regex, 
                match => `<span class="sc-tag">${match}</span>`);
        });
        
        // Подсветка атрибутов
        this.syntax.attributes.forEach(attr => {
            const regex = new RegExp(`(\\s)(${attr})(?=\\s*=)`, 'gi');
            highlighted = highlighted.replace(regex, 
                match => `${match[0]}<span class="sc-attribute">${match.slice(1)}</span>`);
        });
        
        // Подсветка событий
        this.syntax.events.forEach(event => {
            const regex = new RegExp(`(\\s)(${event})(?=\\s*=)`, 'gi');
            highlighted = highlighted.replace(regex, 
                match => `${match[0]}<span class="sc-keyword">${match.slice(1)}</span>`);
        });
        
        // Подсветка строк в атрибутах
        highlighted = highlighted.replace(/=\s*"([^"]*)"/g, 
            match => `= "<span class="sc-string">${match.slice(3, -1)}</span>"`);
        
        highlighted = highlighted.replace(/=\s*'([^']*)'/g, 
            match => `= '<span class="sc-string">${match.slice(3, -1)}</span>'`);
        
        // Подсветка HTML entities
        highlighted = highlighted.replace(/&(\w+);/g, 
            match => `<span class="sc-entity">${match}</span>`);
        
        return highlighted;
    },

    // Экранирование HTML
    escapeHTML(html) {
        const div = document.createElement('div');
        div.textContent = html;
        return div.innerHTML;
    },

    // Валидация кода
    validate(code) {
        const errors = [];
        const warnings = [];
        
        // Проверка на незакрытые теги
        const tagStack = [];
        const voidElements = new Set([
            'area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 
            'link', 'meta', 'param', 'source', 'track', 'wbr'
        ]);
        
        const tagRegex = /<(\/?)([\w\-]+)([^>]*)>/g;
        let match;
        let position = 0;
        
        while ((match = tagRegex.exec(code)) !== null) {
            const [fullMatch, isClosing, tagName, attributes] = match;
            const lowerTagName = tagName.toLowerCase();
            const tagPosition = match.index;
            
            if (!isClosing && !voidElements.has(lowerTagName)) {
                // Открывающий тег (не void)
                tagStack.push({
                    tag: lowerTagName,
                    position: tagPosition,
                    length: fullMatch.length
                });
            } else if (isClosing) {
                // Закрывающий тег
                if (tagStack.length === 0) {
                    errors.push({
                        message: `Лишний закрывающий тег: </${tagName}>`,
                        position: tagPosition,
                        length: fullMatch.length,
                        type: 'error'
                    });
                } else {
                    const lastTag = tagStack.pop();
                    if (lastTag.tag !== lowerTagName) {
                        errors.push({
                            message: `Несоответствие тегов: <${lastTag.tag}> и </${tagName}>`,
                            position: tagPosition,
                            length: fullMatch.length,
                            type: 'error'
                        });
                    }
                }
            }
            
            // Проверка атрибутов
            this.validateAttributes(attributes, tagName, tagPosition, code, warnings, errors);
            
            position = tagRegex.lastIndex;
        }
        
        // Проверка на оставшиеся незакрытые теги
        tagStack.forEach(tag => {
            errors.push({
                message: `Незакрытый тег: <${tag.tag}>`,
                position: tag.position,
                length: tag.length,
                type: 'error'
            });
        });
        
        // Проверка на наличие обязательных тегов
        if (!code.includes('<html')) {
            warnings.push({
                message: 'Рекомендуется использовать тег <html>',
                type: 'warning'
            });
        }
        
        if (!code.includes('<head')) {
            warnings.push({
                message: 'Рекомендуется использовать тег <head>',
                type: 'warning'
            });
        }
        
        if (!code.includes('<body')) {
            warnings.push({
                message: 'Рекомендуется использовать тег <body>',
                type: 'warning'
            });
        }
        
        // Проверка на наличие title в head
        if (code.includes('<head') && !code.includes('<title')) {
            warnings.push({
                message: 'Рекомендуется добавить тег <title> в <head>',
                type: 'warning'
            });
        }
        
        return { errors, warnings };
    },

    // Валидация атрибутов
    validateAttributes(attributes, tagName, position, code, warnings, errors) {
        const attrRegex = /(\w+)\s*=\s*("[^"]*"|'[^']*'|[^"'\s>]*)/g;
        let attrMatch;
        
        while ((attrMatch = attrRegex.exec(attributes)) !== null) {
            const [fullAttr, attrName, attrValue] = attrMatch;
            const attrPosition = position + attrMatch.index + 1; // +1 для <
            
            // Проверка на кавычки
            if (!attrValue.startsWith('"') && !attrValue.startsWith("'")) {
                warnings.push({
                    message: `Атрибут ${attrName} должен быть в кавычках`,
                    position: attrPosition,
                    length: fullAttr.length,
                    type: 'warning'
                });
            }
            
            // Проверка обязательных атрибутов
            if (tagName.toLowerCase() === 'img' && attrName.toLowerCase() === 'alt') {
                if (!attrValue || attrValue === '""' || attrValue === "''") {
                    warnings.push({
                        message: 'Тег <img> должен иметь атрибут alt с описанием',
                        position: attrPosition,
                        length: fullAttr.length,
                        type: 'warning'
                    });
                }
            }
            
            if (tagName.toLowerCase() === 'a' && attrName.toLowerCase() === 'href') {
                if (attrValue === '#') {
                    warnings.push({
                        message: 'Избегайте использования "href="#"',
                        position: attrPosition,
                        length: fullAttr.length,
                        type: 'warning'
                    });
                }
            }
        }
    },

    // Форматирование кода
    format(code) {
        let formatted = '';
        let indentLevel = 0;
        const lines = code.split('\n');
        
        lines.forEach((line, index) => {
            let trimmed = line.trim();
            
            if (trimmed === '') {
                formatted += '\n';
                return;
            }
            
            // Уменьшаем отступ для закрывающих тегов
            if (trimmed.startsWith('</')) {
                indentLevel = Math.max(0, indentLevel - 1);
            }
            
            // Добавляем отступ
            formatted += '  '.repeat(indentLevel) + trimmed + '\n';
            
            // Увеличиваем отступ для открывающих тегов
            if (trimmed.startsWith('<') && !trimmed.startsWith('</') && 
                !trimmed.endsWith('/>') && !this.isVoidElement(trimmed)) {
                indentLevel++;
            }
        });
        
        return formatted;
    },

    // Проверка void элементов
    isVoidElement(tag) {
        const voidElements = new Set([
            'area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 
            'link', 'meta', 'param', 'source', 'track', 'wbr'
        ]);
        
        const tagMatch = tag.match(/<(\w+)/);
        return tagMatch && voidElements.has(tagMatch[1].toLowerCase());
    },

    // Автодополнение
    autoComplete(tag) {
        const completions = {
            '!': '<!DOCTYPE html>',
            'd': '<div></div>',
            'p': '<p></p>',
            's': '<span></span>',
            'a': '<a href=""></a>',
            'i': '<img src="" alt="">',
            'u': '<ul></ul>',
            'o': '<ol></ol>',
            'l': '<li></li>',
            'f': '<form action=""></form>',
            'in': '<input type="text">',
            'b': '<button></button>',
            't': '<textarea></textarea>',
            'se': '<select></select>',
            'h1': '<h1></h1>',
            'h2': '<h2></h2>',
            'h3': '<h3></h3>',
            'h4': '<h4></h4>',
            'h5': '<h5></h5>',
            'h6': '<h6></h6>',
            'ta': '<table></table>',
            'tr': '<tr></tr>',
            'td': '<td></td>',
            'th': '<th></th>'
        };
        
        return completions[tag] || null;
    },

    // Сниппеты для быстрой вставки
    getSnippets() {
        return {
            'html5': `<!DOCTYPE html>
<html lang="ru">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Document</title>
</head>
<body>
    
</body>
</html>`,
            'div': '<div></div>',
            'link': '<link rel="stylesheet" href="">',
            'script': '<script src=""></script>',
            'img': '<img src="" alt="">',
            'a': '<a href=""></a>',
            'form': `<form action="">
    
</form>`,
            'table': `<table>
    <tr>
        <th></th>
    </tr>
    <tr>
        <td></td>
    </tr>
</table>`
        };
    },

    // CSS стили для подсветки
    getStyles() {
        return `
            .sc-tag { color: #569CD6; font-weight: bold; }
            .sc-attribute { color: #9CDCFE; }
            .sc-string { color: #CE9178; }
            .sc-comment { color: #6A9955; font-style: italic; }
            .sc-doctype { color: #569CD6; }
            .sc-entity { color: #569CD6; }
            .sc-keyword { color: #C586C0; }
            .sc-error { background-color: #ff000033; border-bottom: 2px wavy red; }
            .sc-warning { background-color: #ffff0033; border-bottom: 2px wavy yellow; }
        `;
    }
};

console.log('ScriptCraft HTML module loaded');