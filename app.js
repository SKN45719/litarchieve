/**
 * Main Application Logic
 */
const app = {
    // Temporary storage for file processing
    currentProcessedWork: null,

    router: {
        navigate(page, param = null) {
            $('.nav-link').removeClass('active');
            $(`.nav-link[data-page="${page}"]`).addClass('active');

            const $content = $('#pageContent');
            $content.hide().removeClass('fade-in');

            try {
                switch (page) {
                    case 'dashboard':
                        $content.html($('#dashboard-template').html());
                        UI.renderDashboard();
                        break;
                    case 'upload':
                        $content.html(UI.getUploadPageTemplate());
                        app.initUploadHandlers();
                        break;
                    case 'library':
                        $content.html(UI.getLibraryPageTemplate());
                        app.initLibraryHandlers();
                        UI.renderLibraryGrid(Storage.getWorks());
                        break;
                    case 'reader':
                        const work = Storage.getWork(param);
                        $content.html(UI.getReaderPageTemplate(work));
                        break;
                    case 'files':
                        app.router.navigate('literature');
                        return;
                    case 'literature':
                        app.router.navigate('library');
                        return;
                    case 'authors':
                        $content.html(UI.getAuthorsPageTemplate());
                        const allAuthors = Storage.getAuthors();
                        const works = Storage.getWorks();

                        UI.renderAuthorsList(allAuthors, works);

                        // Permission check for Add Author button
                        if (!Auth.hasPermission('manage_authors')) {
                            $('button[onclick="app.showAuthorModal()"]').hide();
                        }

                        // Bind Author Events
                        $('#btn-save-author').on('click', app.saveAuthor);
                        break;
                    case 'analytics':
                        $content.html(UI.getAnalyticsPageTemplate());
                        app.initAnalytics();
                        break;
                    case 'settings':
                        if (!Auth.hasPermission('settings')) {
                            $content.html('<div class="alert alert-danger">Access Denied</div>');
                            return;
                        }
                        $content.html(UI.getSettingsPageTemplate());
                        break;
                    default:
                        app.router.navigate('dashboard');
                        return;
                }
            } catch (e) {
                console.error("Navigation error:", e);
                $content.html('<div class="alert alert-danger">An error occurred while loading the page.</div>');
            }

            $content.show().addClass('fade-in');
        }
    },

    init() {
        // Auth Check
        if (!Auth.isLoggedIn()) {
            const modal = new bootstrap.Modal('#loginModal');
            modal.show();
        } else {
            app.updateUIForUser();
        }

        // Login Form Handler
        $('#loginForm').off('submit').on('submit', function (e) {
            e.preventDefault();
            const username = $('#loginUsername').val();
            const password = $('#loginPassword').val();

            const result = Auth.login(username, password);
            if (result.success) {
                bootstrap.Modal.getInstance('#loginModal').hide();
                app.updateUIForUser();
            } else {
                alert(result.message);
            }
        });

        // Register Form Handler
        $('#registerForm').off('submit').on('submit', function (e) {
            e.preventDefault();
            const name = $('#regName').val();
            const username = $('#regUsername').val();
            const password = $('#regPassword').val();
            const role = $('#regRole').val();

            const result = Auth.register({ name, username, password, role });

            if (result.success) {
                alert('Registration successful! Please sign in.');
                // Switch to login tab
                const loginTab = new bootstrap.Tab('#login-tab');
                loginTab.show();
                // Auto-fill
                $('#loginUsername').val(username);
                $('#loginPassword').val('');
            } else {
                alert(result.message);
            }
        });

        // Google Login Handler
        $('#btn-google-login').off('click').on('click', async function () {
            // Visual feedback
            const btn = $(this);
            const originalContent = btn.html();
            btn.html('<span class="spinner-border spinner-border-sm me-2"></span> Connecting...');
            btn.prop('disabled', true);

            const result = await Auth.mockGoogleLogin();

            if (result.success) {
                bootstrap.Modal.getInstance('#loginModal').hide();
                app.updateUIForUser();
                alert(`Welcome back, ${result.user.name}!`);
            }

            // Reset button
            btn.html(originalContent);
            btn.prop('disabled', false);
        });

        // Nav Click Handlers
        $(document).on('click', '[data-page]', function (e) {
            e.preventDefault();
            const page = $(this).data('page');
            app.router.navigate(page);
        });

        // Theme Toggle
        $('#themeToggle').on('click', function () {
            app.toggleTheme();
        });

        // Load saved theme
        const savedTheme = Storage.getSettings().theme;
        $('html').attr('data-bs-theme', savedTheme);
        $('#themeToggle').html(savedTheme === 'dark' ? '<i class="bi bi-sun"></i>' : '<i class="bi bi-moon-stars"></i>');

        // Initial Page
        if (Auth.isLoggedIn()) {
            app.router.navigate('dashboard');
        }
    },

    updateUIForUser() {
        const user = Auth.getCurrentUser();
        if (!user) return;

        $('#userDropdown').html(`<i class="bi bi-person-circle"></i> ${user.name}`);
        $('#userRoleBadge').text(`Role: ${user.role.toUpperCase()}`);

        // Hide Restricted Nav Items
        if (!Auth.hasPermission('upload')) {
            $('[data-auth="upload"]').hide();
        } else {
            $('[data-auth="upload"]').show();
        }

        if (!Auth.hasPermission('settings')) {
            $('#nav-settings').hide();
        } else {
            $('#nav-settings').show();
        }
    },

    // --- Theme Logic ---
    toggleTheme() {
        const html = $('html');
        const isDark = html.attr('data-bs-theme') === 'dark';
        const newTheme = isDark ? 'light' : 'dark';
        app.setTheme(newTheme);
    },

    setTheme(theme) {
        $('html').attr('data-bs-theme', theme);
        const settings = Storage.getSettings();
        settings.theme = theme;
        Storage.saveSettings(settings);
        $('#themeToggle').html(theme === 'dark' ? '<i class="bi bi-sun"></i>' : '<i class="bi bi-moon-stars"></i>');
    },

    // --- Author Logic ---
    showAuthorModal(id = null) {
        if (id) {
            const author = Storage.getAuthor(id);
            if (author) {
                $('#author-id').val(author.id);
                $('#author-name').val(author.name);
                $('#author-role').val(author.role);
                $('#author-genres').val(author.genres);
                $('#authorModalTitle').text('Edit Author');
            }
        } else {
            $('#author-id').val('');
            $('#author-name').val('');
            $('#author-role').val('Self');
            $('#author-genres').val('');
            $('#authorModalTitle').text('Add Author');
        }
        new bootstrap.Modal('#authorModal').show();
    },

    editAuthor(id) {
        app.showAuthorModal(id);
    },

    deleteAuthor(id) {
        if (confirm('Delete this author?')) {
            Storage.deleteAuthor(id);
            UI.renderAuthorsList(Storage.getAuthors(), Storage.getWorks());
        }
    },

    saveAuthor() {
        const id = $('#author-id').val() || crypto.randomUUID();
        const author = {
            id: id,
            name: $('#author-name').val(),
            role: $('#author-role').val(),
            genres: $('#author-genres').val()
        };

        if (!author.name) {
            alert('Name is required');
            return;
        }

        Storage.saveAuthor(author);
        bootstrap.Modal.getInstance('#authorModal').hide();
        UI.renderAuthorsList(Storage.getAuthors(), Storage.getWorks());
    },

    // --- Settings Logic ---
    exportLibrary() {
        const json = Storage.exportData();
        const blob = new Blob([json], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `archive_backup_${new Date().toISOString().slice(0, 10)}.json`;
        a.click();
        URL.revokeObjectURL(url);
    },

    async importLibrary() {
        const fileInput = document.getElementById('import-file');
        const file = fileInput.files[0];
        if (!file) {
            alert('Please select a JSON file.');
            return;
        }

        const text = await file.text();
        if (Storage.importData(text)) {
            alert('Library restored successfully!');
            location.reload();
        } else {
            alert('Failed to import data. Invalid format.');
        }
    },

    loadReader(id) {
        app.router.navigate('reader', id);
    },

    deleteWork(id) {
        const work = Storage.getWork(id);
        if (!work) return;

        if (!Auth.canModify(work)) {
            alert("You do not have permission to delete this work.");
            return;
        }

        if (confirm('Are you sure you want to delete this work?')) {
            Storage.deleteWork(id);
            // Refresh current view if it's library
            if ($('#library-grid').length) {
                UI.renderLibraryGrid(Storage.getWorks());
            } else {
                app.router.navigate('library');
            }
        }
    },

    clearAllData() {
        if (confirm('WARNING: This will delete ALL your stored literature and authors. This cannot be undone. Are you sure?')) {
            localStorage.clear();
            location.reload();
        }
    },

    initUploadHandlers() {
        const dropArea = document.getElementById('dropArea');
        const fileInput = document.getElementById('fileInput');

        if (!dropArea) return;

        ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
            dropArea.addEventListener(eventName, preventDefaults, false);
        });

        function preventDefaults(e) {
            e.preventDefault();
            e.stopPropagation();
        }

        ['dragenter', 'dragover'].forEach(eventName => {
            dropArea.addEventListener(eventName, () => dropArea.classList.add('dragover'), false);
        });

        ['dragleave', 'drop'].forEach(eventName => {
            dropArea.addEventListener(eventName, () => dropArea.classList.remove('dragover'), false);
        });

        dropArea.addEventListener('drop', handleDrop, false);
        dropArea.addEventListener('click', () => fileInput.click());
        fileInput.addEventListener('change', handleFiles);

        function handleDrop(e) {
            const dt = e.dataTransfer;
            const files = dt.files;
            handleFiles({ target: { files: files } });
        }

        function handleFiles(e) {
            const files = e.target.files;
            if (files && files.length > 0) {
                processFile(files[0]);
            }
        }

        async function processFile(file) {
            if (!file.name.endsWith('.docx')) {
                alert('Only .docx files are supported.');
                return;
            }

            // Show loading
            $('#uploadStatus').removeClass('d-none').html(`
                <div class="alert alert-info">
                    <span class="spinner-border spinner-border-sm" role="status"></span> Processing <strong>${file.name}</strong>...
                </div>
            `);

            try {
                const json = await Converter.processFile(file);
                app.currentProcessedWork = json; // Stored in memory until saved

                // Pre-fill modal
                $('#meta-title').val(json.metadata.title);
                $('#meta-author').val(json.metadata.author);

                // Simple text preview
                const previewText = json.content
                    .map(c => c.text)
                    .join('\n\n')
                    .substring(0, 500) + '...';

                $('#preview-text').text(previewText);

                // Show modal
                const modalEl = document.getElementById('metadataModal');
                const modal = new bootstrap.Modal(modalEl);
                modal.show();

                $('#uploadStatus').addClass('d-none');

            } catch (err) {
                console.error(err);
                $('#uploadStatus').html(`
                    <div class="alert alert-danger">Error processing file: ${err.message}</div>
                `);
            }
        }

        // Save Button in Modal
        $('#btn-save-record').off('click').on('click', function () {
            if (!app.currentProcessedWork) return;

            // Update metadata from form
            app.currentProcessedWork.metadata.title = $('#meta-title').val() || "Untitled";
            app.currentProcessedWork.metadata.author = $('#meta-author').val() || "Unknown";
            app.currentProcessedWork.metadata.type = $('#meta-type').val();

            // Save
            if (Storage.saveWork(app.currentProcessedWork)) {
                // Close modal
                const modalEl = document.getElementById('metadataModal');
                const modal = bootstrap.Modal.getInstance(modalEl);
                modal.hide();

                // Show success
                alert('Work saved successfully!');
                app.router.navigate('library');
            }
        });
    },

    initLibraryHandlers() {
        $('#library-search').on('keyup', function () {
            const term = $(this).val().toLowerCase();
            const type = $('#library-filter').val();
            app.filterLibrary(term, type);
        });

        $('#library-filter').on('change', function () {
            const term = $('#library-search').val() ? $('#library-search').val().toLowerCase() : '';
            const type = $(this).val();
            app.filterLibrary(term, type);
        });
    },

    filterLibrary(term, type) {
        let works = Storage.getWorks();
        if (type !== 'all') {
            works = works.filter(w => w.metadata.type === type);
        }
        if (term) {
            works = works.filter(w =>
                (w.metadata.title && w.metadata.title.toLowerCase().includes(term)) ||
                (w.metadata.author && w.metadata.author.toLowerCase().includes(term))
            );
        }
        UI.renderLibraryGrid(works);
    },

    initAnalytics() {
        // Analytics specific logic
        const works = Storage.getWorks();
        const types = {};
        works.forEach(w => {
            const t = w.metadata.type || 'Other';
            types[t] = (types[t] || 0) + 1;
        });

        const ctx = document.getElementById('chartTypes');
        if (ctx) {
            new Chart(ctx, {
                type: 'doughnut',
                data: {
                    labels: Object.keys(types),
                    datasets: [{
                        label: 'Works count',
                        data: Object.values(types),
                        backgroundColor: [
                            '#e74c3c', // Red
                            '#3498db', // Blue
                            '#f1c40f', // Yellow
                            '#2ecc71', // Green
                            '#9b59b6', // Purple
                            '#95a5a6'  // Grey
                        ]
                    }]
                },
                options: {
                    responsive: true,
                    plugins: {
                        legend: { position: 'bottom' }
                    }
                }
            });
        }

        // Calculate storage
        const totalChars = JSON.stringify(works).length;
        const limit = 5 * 1024 * 1024;
        const percent = Math.min(100, (totalChars / limit) * 100).toFixed(1);
        $('#storage-used').text(percent + '%');
    }
};

// Initialize
$(document).ready(() => {
    app.init();
});
