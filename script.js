// Главный класс для управления файловой системой
class FileSystem {
    constructor() {
        this.files = new Map();
        this.folders = new Map();
        this.currentFile = null;
        this.currentFolder = null;
        this.openTabs = new Set();
        this.languageModules = new Map();
        this.allowedExtensions = new Set(['html', 'htm', 'css', 'js', 'txt', 'md', 'json', 'xml']);
        this.loadLanguageModules();
    }

    loadLanguageModules() {
        this.languageModules.set('html', window.HTMLLanguage || null);
        this.languageModules.set('css', window.CSSLanguage || null);
        this.languageModules.set('js', window.JSLanguage || null);
    }

    isFileAllowed(filename) {
        const extension = filename.toLowerCase().split('.').pop();
        return this.allowedExtensions.has(extension);
    }

    getAllowedExtensions() {
        return Array.from(this.allowedExtensions);
    }

    createFile(name, content = '', parentFolder = null) {
        if (!this.isFileAllowed(name)) {
            throw new Error(`Тип файла "${name}" не поддерживается. Разрешены: ${this.getAllowedExtensions().join(', ')}`);
        }

        const file = {
            id: this.generateId(),
            name,
            content,
            type: 'file',
            language: this.getFileLanguage(name),
            parentFolder: parentFolder ? parentFolder.id : null,
            lastModified: new Date()
        };
        this.files.set(file.id, file);
        
        if (parentFolder) {
            parentFolder.children.set(file.id, file);
        }
        
        return file;
    }

    createFolder(name, parentFolder = null) {
        const folder = {
            id: this.generateId(),
            name,
            type: 'folder',
            children: new Map(),
            parentFolder: parentFolder ? parentFolder.id : null,
            isOpen: false
        };
        this.folders.set(folder.id, folder);
        
        if (parentFolder) {
            parentFolder.children.set(folder.id, folder);
        }
        
        return folder;
    }

    openFolder(folder) {
        folder.isOpen = true;
        this.currentFolder = folder;
        return folder;
    }

    closeFolder(folder) {
        folder.isOpen = false;
        if (this.currentFolder && this.currentFolder.id === folder.id) {
            this.currentFolder = null;
        }
        return folder;
    }

    getVisibleItems() {
        if (this.currentFolder) {
            return Array.from(this.currentFolder.children.values());
        } else {
            const rootItems = [];
            
            this.folders.forEach(folder => {
                if (!folder.parentFolder) {
                    rootItems.push(folder);
                }
            });
            
            this.files.forEach(file => {
                if (!file.parentFolder) {
                    rootItems.push(file);
                }
            });
            
            return rootItems;
        }
    }

    getFile(id) {
        return this.files.get(id);
    }

    getFolder(id) {
        return this.folders.get(id);
    }

    getFileByName(name) {
        for (let file of this.files.values()) {
            if (file.name === name) return file;
        }
        return null;
    }

    getAllCSSFiles() {
        const cssFiles = [];
        this.files.forEach(file => {
            if (file.name.toLowerCase().endsWith('.css')) {
                cssFiles.push(file);
            }
        });
        return cssFiles;
    }

    getAllJSFiles() {
        const jsFiles = [];
        this.files.forEach(file => {
            if (file.name.toLowerCase().endsWith('.js')) {
                jsFiles.push(file);
            }
        });
        return jsFiles;
    }

    updateFile(id, content) {
        const file = this.files.get(id);
        if (file) {
            file.content = content;
            file.lastModified = new Date();
            return true;
        }
        return false;
    }

    deleteFile(id) {
        const file = this.files.get(id);
        if (file) {
            if (file.parentFolder) {
                const parent = this.folders.get(file.parentFolder);
                if (parent) {
                    parent.children.delete(id);
                }
            }
            
            this.files.delete(id);
            this.openTabs.delete(id);
            
            if (this.currentFile && this.currentFile.id === id) {
                this.currentFile = null;
            }
            return true;
        }
        return false;
    }

    deleteFolder(id) {
        const folder = this.folders.get(id);
        if (folder) {
            folder.children.forEach(child => {
                if (child.type === 'folder') {
                    this.deleteFolder(child.id);
                } else {
                    this.deleteFile(child.id);
                }
            });
            
            if (folder.parentFolder) {
                const parent = this.folders.get(folder.parentFolder);
                if (parent) {
                    parent.children.delete(id);
                }
            }
            
            this.folders.delete(id);
            
            if (this.currentFolder && this.currentFolder.id === id) {
                this.currentFolder = null;
            }
            return true;
        }
        return false;
    }

    getAllFiles() {
        return Array.from(this.files.values());
    }

    getFileLanguage(filename) {
        const extension = filename.toLowerCase().split('.').pop();
        return extension;
    }

    getLanguageModule(filename) {
        const language = this.getFileLanguage(filename);
        return this.languageModules.get(language);
    }

    isPreviewable(filename) {
        return filename.toLowerCase().endsWith('.html');
    }

    generateId() {
        return Date.now().toString(36) + Math.random().toString(36).substr(2);
    }

    getCurrentPath() {
        if (!this.currentFolder) return '/';
        
        let current = this.currentFolder;
        const pathParts = [current.name];
        
        while (current.parentFolder) {
            current = this.folders.get(current.parentFolder);
            if (current) {
                pathParts.unshift(current.name);
            } else {
                break;
            }
        }
        
        return '/' + pathParts.join('/');
    }
}

// Главный класс редактора
class CodeEditor {
    constructor() {
        this.fileSystem = new FileSystem();
        this.isPreviewActive = false;
        this.init();
        
    }

    init() {
        this.initEventListeners();
        this.initCodeEditor();
        this.updateUI();
    }

    initEventListeners() {
        document.getElementById('newFile').addEventListener('click', () => this.createNewFile());
        document.getElementById('newFolder').addEventListener('click', () => this.createNewFolder());
        document.getElementById('uploadFile').addEventListener('click', () => document.getElementById('fileInput').click());
        document.getElementById('uploadFolder').addEventListener('click', () => document.getElementById('folderInput').click());
        document.getElementById('downloadFile').addEventListener('click', () => this.downloadCurrentFile());
        document.getElementById('downloadAll').addEventListener('click', () => this.downloadAllFiles());
        document.getElementById('previewBtn').addEventListener('click', () => this.togglePreview());

        document.getElementById('fileInput').addEventListener('change', (e) => this.handleFileUpload(e.target.files));
        document.getElementById('folderInput').addEventListener('change', (e) => this.handleFolderUpload(e.target.files));

        document.getElementById('codeEditor').addEventListener('input', (e) => this.onCodeChange(e.target.value));

        document.getElementById('backBtn').addEventListener('click', () => this.navigateBack());
    }

    initCodeEditor() {
        this.codeEditor = document.getElementById('codeEditor');
        if (this.codeEditor) {
            this.codeEditor.style.fontFamily = 'Consolas, Monaco, monospace';
            this.codeEditor.style.fontSize = '14px';
            this.codeEditor.style.lineHeight = '1.5';
        }
    }

    createNewFile() {
        const name = prompt('Введите имя файла (с расширением):', 'new-file.txt');
        if (name) {
            try {
                const visibleItems = this.fileSystem.getVisibleItems();
                const existingFile = visibleItems.find(item => item.name === name && item.type !== 'folder');
                
                if (existingFile) {
                    alert('Файл с таким именем уже существует в этой папке!');
                    return;
                }

                const file = this.fileSystem.createFile(name, '', this.fileSystem.currentFolder);
                this.updateUI();
                this.openFile(file);
                this.showStatus(`Создан файл: ${name}`);
            } catch (error) {
                this.showError(error.message);
            }
        }
    }

    createNewFolder() {
        const name = prompt('Введите имя папки:', 'Новая папка');
        if (name) {
            const visibleItems = this.fileSystem.getVisibleItems();
            const existingFolder = visibleItems.find(item => item.name === name && item.type === 'folder');
            
            if (existingFolder) {
                alert('Папка с таким именем уже существует в этой папке!');
                return;
            }

            this.fileSystem.createFolder(name, this.fileSystem.currentFolder);
            this.updateUI();
            this.showStatus(`Создана папка: ${name}`);
        }
    }

    navigateBack() {
        if (this.fileSystem.currentFolder && this.fileSystem.currentFolder.parentFolder) {
            const parentFolder = this.fileSystem.getFolder(this.fileSystem.currentFolder.parentFolder);
            if (parentFolder) {
                this.fileSystem.openFolder(parentFolder);
                this.updateUI();
                this.showStatus(`Открыта папка: ${parentFolder.name}`);
            }
        } else if (this.fileSystem.currentFolder) {
            this.fileSystem.currentFolder = null;
            this.updateUI();
            this.showStatus('Открыта корневая папка');
        }
    }

    openFolder(folder) {
        this.fileSystem.openFolder(folder);
        this.updateUI();
        this.showStatus(`Открыта папка: ${folder.name}`);
    }

    async handleFileUpload(files) {
        for (let file of files) {
            try {
                if (!this.fileSystem.isFileAllowed(file.name)) {
                    this.showError(`Файл "${file.name}" не поддерживается. Разрешены: ${this.fileSystem.getAllowedExtensions().join(', ')}`);
                    continue;
                }

                const content = await this.readFileAsText(file);
                const newFile = this.fileSystem.createFile(file.name, content, this.fileSystem.currentFolder);
                this.showStatus(`Загружен файл: ${file.name}`);
            } catch (error) {
                this.showError(error.message);
            }
        }
        this.updateUI();
    }

    async handleFolderUpload(files) {
    let loadedCount = 0;
    let errorCount = 0;

    // Создаем структуру папок из пути файлов
    const folderStructure = this.buildFolderStructure(files);
    
    // Создаем папки и файлы
    for (let file of files) {
        try {
            if (!this.fileSystem.isFileAllowed(file.name)) {
                errorCount++;
                continue;
            }

            const content = await this.readFileAsText(file);
            const folder = this.getOrCreateFolder(file.webkitRelativePath, folderStructure);
            this.fileSystem.createFile(file.name, content, folder);
            loadedCount++;
        } catch (error) {
            errorCount++;
        }
    }
    
    this.updateUI();
    
    if (loadedCount > 0) {
        this.showStatus(`Загружена папка: ${loadedCount} файлов`);
    }
    if (errorCount > 0) {
        this.showError(`Не загружено ${errorCount} файлов (неподдерживаемый формат)`);
    }
}

// Вспомогательные методы для работы с папками
buildFolderStructure(files) {
    const structure = { name: '', children: {} };
    
    files.forEach(file => {
        const path = file.webkitRelativePath.split('/');
        let current = structure;
        
        for (let i = 0; i < path.length - 1; i++) {
            const folderName = path[i];
            if (!current.children[folderName]) {
                current.children[folderName] = { name: folderName, children: {} };
            }
            current = current.children[folderName];
        }
    });
    
    return structure;
}

getOrCreateFolder(filePath, folderStructure) {
    const path = filePath.split('/').slice(0, -1); // убираем имя файла
    let currentFolder = this.fileSystem.currentFolder;
    
    if (path.length === 0) return currentFolder;
    
    // Находим или создаем папки по пути
    let currentStructure = folderStructure;
    for (const folderName of path) {
        if (currentStructure.children[folderName]) {
            currentStructure = currentStructure.children[folderName];
            
            // Ищем существующую папку или создаем новую
            let existingFolder = null;
            const visibleItems = currentFolder ? 
                Array.from(currentFolder.children.values()) : 
                this.fileSystem.getVisibleItems();
                
            existingFolder = visibleItems.find(item => 
                item.type === 'folder' && item.name === folderName
            );
            
            if (!existingFolder) {
                existingFolder = this.fileSystem.createFolder(folderName, currentFolder);
            }
            
            currentFolder = existingFolder;
        }
    }
    
    return currentFolder;
}

    readFileAsText(file) {
        return new Promise((resolve) => {
            const reader = new FileReader();
            reader.onload = (e) => resolve(e.target.result);
            reader.readAsText(file);
        });
    }

    openFile(file) {
        this.fileSystem.currentFile = file;
        this.fileSystem.openTabs.add(file.id);
        
        if (this.codeEditor) {
            this.codeEditor.value = file.content;
            this.codeEditor.disabled = false;
        }
        
        this.updateButtonStates();
        this.updateTabs();
        this.updateFileTree();
        
        this.showStatus(`Открыт файл: ${file.name}`);
    }

    onCodeChange(content) {
        if (this.fileSystem.currentFile) {
            this.fileSystem.updateFile(this.fileSystem.currentFile.id, content);
            
            if (this.isPreviewActive && this.fileSystem.isPreviewable(this.fileSystem.currentFile.name)) {
                this.updatePreview();
            }
        }
    }

    downloadFile(file) {
    const blob = new Blob([file.content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = file.name;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    this.showStatus(`Скачан файл: ${file.name}`);
}

    downloadCurrentFile() {
        if (!this.fileSystem.currentFile) return;
        this.downloadFile(this.fileSystem.currentFile);
    }

    async downloadAllFiles() {
    const files = this.fileSystem.getAllFiles();
    if (files.length === 0) {
        alert('Нет файлов для скачивания');
        return;
    }

    try {
        const zip = new JSZip();
        
        // Рекурсивно добавляем файлы с сохранением структуры папок
        this.addFilesToZip(zip, files);
        
        // Генерируем ZIP архив
        const content = await zip.generateAsync({ type: 'blob' });
        
        // Скачиваем архив
        saveAs(content, 'scriptcraft_project.zip');
        this.showStatus(`Создан ZIP архив с ${files.length} файлами`);
        
    } catch (error) {
        this.showError('Ошибка при создании ZIP архива: ' + error.message);
        
        // Fallback
        files.forEach(file => {
            this.downloadFile(file);
        });
    }
}

// Рекурсивный метод для добавления файлов в ZIP с путями
addFilesToZip(zip, files, currentPath = '') {
    files.forEach(file => {
        const filePath = currentPath ? `${currentPath}/${file.name}` : file.name;
        zip.file(filePath, file.content);
    });
    
    // Добавляем файлы из папок
    this.fileSystem.folders.forEach(folder => {
        if (!folder.parentFolder && currentPath === '') {
            // Корневая папка
            const folderFiles = Array.from(folder.children.values()).filter(item => item.type !== 'folder');
            this.addFilesToZip(zip, folderFiles, folder.name);
        }
    });
}

    togglePreview() {
        if (!this.fileSystem.currentFile) return;

        const previewArea = document.getElementById('previewArea');
        const editorArea = document.getElementById('editorArea');
        
        if (!previewArea || !editorArea) return;
        
        if (this.fileSystem.isPreviewable(this.fileSystem.currentFile.name)) {
            if (!this.isPreviewActive) {
                previewArea.style.display = 'block';
                editorArea.classList.add('split-view');
                this.isPreviewActive = true;
                this.updatePreview();
                this.showStatus('Режим предпросмотра активирован');
            } else {
                previewArea.style.display = 'none';
                editorArea.classList.remove('split-view');
                this.isPreviewActive = false;
                this.showStatus('Режим предпросмотра деактивирован');
            }
        } else {
            alert('Предпросмотр доступен только для HTML файлов');
        }
    }

    updatePreview() {
        if (!this.fileSystem.currentFile) return;

        const iframe = document.getElementById('previewFrame');
        if (!iframe) return;

        const htmlFile = this.fileSystem.currentFile;
        const cssFiles = this.fileSystem.getAllCSSFiles();
        const jsFiles = this.fileSystem.getAllJSFiles();
        
        let htmlContent = this.injectAssetsIntoHTML(htmlFile.content, cssFiles, jsFiles);
        
        const blob = new Blob([htmlContent], { type: 'text/html' });
        iframe.src = URL.createObjectURL(blob);
    }

    injectAssetsIntoHTML(htmlContent, cssFiles, jsFiles) {
        let cssTags = '';
        cssFiles.forEach(cssFile => {
            cssTags += `<style>${cssFile.content}</style>\n`;
        });

        let jsTags = '';
        jsFiles.forEach(jsFile => {
            jsTags += `<script>${jsFile.content}</script>\n`;
        });

        let modifiedHTML = htmlContent;
        
        if (modifiedHTML.includes('</head>')) {
            modifiedHTML = modifiedHTML.replace('</head>', `${cssTags}</head>`);
        } else {
            if (modifiedHTML.includes('<body>')) {
                modifiedHTML = modifiedHTML.replace('<body>', `<head>${cssTags}</head><body>`);
            } else {
                modifiedHTML = `${cssTags}${modifiedHTML}`;
            }
        }

        if (modifiedHTML.includes('</body>')) {
            modifiedHTML = modifiedHTML.replace('</body>', `${jsTags}</body>`);
        } else {
            modifiedHTML += jsTags;
        }

        return modifiedHTML;
    }

    closeTab(fileId) {
        this.fileSystem.openTabs.delete(fileId);
        
        if (this.fileSystem.currentFile && this.fileSystem.currentFile.id === fileId) {
            this.fileSystem.currentFile = null;
            if (this.codeEditor) {
                this.codeEditor.value = '';
                this.codeEditor.disabled = true;
            }
            this.updateButtonStates();
        }
        
        this.updateTabs();
        this.updateFileTree();
    }

    deleteFile(fileId) {
        const file = this.fileSystem.getFile(fileId);
        if (file && confirm(`Удалить файл "${file.name}"?`)) {
            this.fileSystem.deleteFile(fileId);
            this.updateUI();
            this.showStatus(`Удален файл: ${file.name}`);
        }
    }

    deleteFolder(folderId) {
        const folder = this.fileSystem.getFolder(folderId);
        if (folder && confirm(`Удалить папку "${folder.name}" и все её содержимое?`)) {
            this.fileSystem.deleteFolder(folderId);
            this.updateUI();
            this.showStatus(`Удалена папка: ${folder.name}`);
        }
    }

    updateUI() {
        this.updateFileTree();
        this.updateTabs();
        this.updateButtonStates();
    }

    updateFileTree() {
        const fileTree = document.getElementById('fileTree');
        if (!fileTree) return;

        const visibleItems = this.fileSystem.getVisibleItems();
        
        if (visibleItems.length === 0) {
            fileTree.innerHTML = `
                <div class="empty-state">
                    <h3>Папка пуста</h3>
                    <p>Создайте новый файл или загрузите существующий</p>
                </div>
            `;
            return;
        }

        let html = '';

        const folders = visibleItems.filter(item => item.type === 'folder');
        const files = visibleItems.filter(item => item.type !== 'folder');

        folders.forEach(folder => {
            html += `
                <div class="file-item folder">
                    <div class="folder-header" onclick="editor.openFolder(editor.fileSystem.getFolder('${folder.id}'))">
                        <span class="folder-icon">${folder.isOpen ? '📂' : '📁'}</span>
                        ${folder.name}
                        <div class="file-actions">
                            <button class="file-action-btn" onclick="event.stopPropagation(); editor.deleteFolder('${folder.id}')">🗑️</button>
                        </div>
                    </div>
                </div>
            `;
        });

        files.forEach(file => {
            const isActive = this.fileSystem.currentFile === file;
            
            // Для файлов
            html += `
                <div class="file-item ${isActive ? 'active' : ''}" onclick="editor.openFile(editor.fileSystem.getFile('${file.id}'))">
                    <span class="file-icon">${this.getFileIcon(file.name)}</span>
                    ${file.name}
                    <div class="file-actions">
                        <button class="file-action-btn" onclick="event.stopPropagation(); editor.downloadFile(editor.fileSystem.getFile('${file.id}'))">💾</button>
                        <button class="file-action-btn" onclick="event.stopPropagation(); editor.deleteFile('${file.id}')">🗑️</button>
                    </div>
                </div>
            `;
        });

        fileTree.innerHTML = html;
    }

    getFileIcon(filename) {
    const extension = filename.toLowerCase().split('.').pop();
    const iconMap = {
        'html': '📄',  // Документ
        'htm': '📄',
        'css': '🎨',   // Палитра
        'js': '⚡',    // Молния
        'txt': '📝',   // Записка
        'md': '📖',    // Книга
        'json': '📊',  // График
        'xml': '📋',   // Клипборд
        'folder': '📁',
        'folder-open': '📂'
    };
    
    return iconMap[extension] || '📄'; // По умолчанию документ
}

    updateTabs() {
        const tabsContainer = document.getElementById('tabsContainer');
        if (!tabsContainer) return;

        tabsContainer.innerHTML = '';

        this.fileSystem.openTabs.forEach(fileId => {
            const file = this.fileSystem.getFile(fileId);
            if (!file) return;

            const isActive = this.fileSystem.currentFile === file;
            
            const tab = document.createElement('div');
            tab.className = `tab ${isActive ? 'active' : ''}`;
            tab.innerHTML = `
                ${file.name}
                <span class="tab-close" onclick="event.stopPropagation(); editor.closeTab('${file.id}')">×</span>
            `;
            tab.addEventListener('click', () => this.openFile(file));
            tabsContainer.appendChild(tab);
        });
    }

    updateButtonStates() {
    const hasCurrentFile = !!this.fileSystem.currentFile;
    const isPreviewable = hasCurrentFile && this.fileSystem.isPreviewable(this.fileSystem.currentFile.name);
    
    document.getElementById('downloadFile').disabled = !hasCurrentFile;
    document.getElementById('previewBtn').disabled = !isPreviewable;
    document.getElementById('backBtn').disabled = !this.fileSystem.currentFolder;
}

    showStatus(message) {
        console.log(`Status: ${message}`);
    }

    showError(message) {
    console.error(`Error: ${message}`);
    
    if (message.includes('не поддерживается')) {
        const userChoice = confirm(
            `${message}\n\nХотите посмотреть список поддерживаемых расширений?`
        );
        if (userChoice) {
            window.open('Расширения.html', '_blank');
        }
    } else {
        alert(message);
    }
}
    
    navigateBack() {
    if (this.fileSystem.currentFolder && this.fileSystem.currentFolder.parentFolder) {
        const parentFolder = this.fileSystem.getFolder(this.fileSystem.currentFolder.parentFolder);
        if (parentFolder) {
            this.fileSystem.openFolder(parentFolder);
            this.updateUI();
            this.showStatus(`Открыта папка: ${parentFolder.name}`);
        }
    } else if (this.fileSystem.currentFolder) {
        this.fileSystem.currentFolder = null;
        this.updateUI();
        this.showStatus('Открыта корневая папка');
    }
}
}

// Инициализация редактора
document.addEventListener('DOMContentLoaded', function() {
    window.editor = new CodeEditor();
});